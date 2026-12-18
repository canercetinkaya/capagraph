"""Offline tests for the embedded Azure deployment scripts. Never contact Azure."""
import os
from pathlib import Path
import subprocess
import textwrap
import unittest

WORKFLOW = (Path(__file__).resolve().parents[2] / '.github/workflows/capagraph-azure-deploy.yml').read_text()
PREFLIGHT = textwrap.dedent(WORKFLOW.split('          # Keep existing exact rules')[0].split('          LOCKS=$(')[-1])
CHECK = 'LOCKS=$(' + PREFLIGHT
CLEAN = textwrap.dedent(WORKFLOW.split('      - name: Clean Up Temporary PostgreSQL Runner Firewall Rule')[1].split('run: |')[1].split('      - name: Roll Out')[0])
MOCK = r"""
set -eo pipefail
sleep() { :; }
az() {
  case "$*" in
    'lock list '*) echo "$LOCKS_FIXTURE";;
    *'firewall-rule list '*)
      if [[ "$REMOVED" == 1 ]]; then echo '[]'; else echo '[{"name":"gh-runner-42"}]'; fi;;
    *'firewall-rule delete '*)
      echo "delete $*"
      if [[ "$MODE" == locked ]]; then return 1; fi
      if [[ "$MODE" == success ]]; then REMOVED=1; fi;;
    *) exit 42;;
  esac
}
REMOVED=0
"""

class FirewallTests(unittest.TestCase):
    def execute(self, script, **kwargs):
        env = dict(PATH=os.environ["PATH"], RG_NAME="rg", PG_SERVER="db", GITHUB_RUN_ID="42",
                   RULE_NAME="gh-runner-42", MODE="success", LOCKS_FIXTURE="[]")
        env.update(kwargs)
        return subprocess.run(["bash", "-c", MOCK + script], env=env, capture_output=True, text=True)

    def test_preflight(self):
        self.assertEqual(WORKFLOW.count('LOCKS=$(az lock list'), 2)
        self.assertEqual(self.execute(CHECK).returncode, 0)
        for locks in ('[{"level":"CanNotDelete"}]', 'null', 'invalid'):
            self.assertNotEqual(self.execute(CHECK, LOCKS_FIXTURE=locks).returncode, 0)

    def test_confirmed_cleanup(self):
        result = self.execute(CLEAN)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('--name gh-runner-42', result.stdout)

    def test_no_silent_failure(self):
        for mode in ('locked', 'no-op'):
            result = self.execute(CLEAN, MODE=mode)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('Unable to confirm', result.stdout)

    def test_unrelated_rule(self):
        result = self.execute(CLEAN, RULE_NAME='gh-runner-123')
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('delete ', result.stdout)
