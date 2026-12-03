#!/usr/bin/env python3
"""
Capagraph Zero-Touch Autonomous Multi-Agent Orchestrator (scripts/autonomous_orchestrator.py)

Executes the complete scheduled unattended intelligence cycle:
  Step 1 [Microsoft Catalog & Roadmap Agent]: Syncs 620+ official SKUs, 796+ Service Plan GUIDs & 2,400+ Roadmap items
  Step 2 [35-Vendor Watcher + Extractor + Critic Agent]: Audits all official doc URLs, SHA-256 diffs & quote-verified claims
  Step 3 [Demand-Driven Vendor Onboarding Agent]: Evaluates & promotes top Tier B/C candidate dossiers
  Step 4 [Self-Healing Regression & Compliance Gate]: Runs compliance_ci_gate, 115-Q accuracy benchmark & 25-case MILP proof
  Step 5 [Telemetry Ledger]: Writes db/autonomous_sync_ledger.json for live UI & /api/autonomous-status visibility
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from lib.safe_http import redact_secrets  # noqa: E402

LEDGER_FILE = ROOT / "db" / "autonomous_sync_ledger.json"


def _run_step(name: str, cmd: list[str], *, timeout: int = 180) -> dict:
    started = time.monotonic()
    print(f"[START] {name}", flush=True)
    try:
        proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, timeout=timeout)
        exit_code = proc.returncode
        raw_lines = proc.stdout.strip().splitlines()
        if exit_code and proc.stderr.strip():
            raw_lines.extend(proc.stderr.strip().splitlines()[-2:])
    except subprocess.TimeoutExpired as exc:
        exit_code = 124
        captured = (exc.stdout or b"").decode("utf-8", errors="replace")
        raw_lines = captured.strip().splitlines() + [f"Stage exceeded its {timeout}s process limit."]
    elapsed = round(time.monotonic() - started, 2)
    ok = exit_code == 0
    tail = [redact_secrets(line)[:300] for line in raw_lines[-4:]]
    print(f"[{'PASS' if ok else 'FAIL'}] {name} ({elapsed}s)")
    for line in tail:
        print(f"    {line}")
    return {
        "step": name,
        "status": "passed" if ok else "failed",
        "durationSec": elapsed,
        "exitCode": exit_code,
        "logTail": tail,
    }


def main() -> int:
    started_at = datetime.now(timezone.utc).isoformat()
    steps_log = []

    # 1. Official Microsoft SKU CSV & Live M365 Roadmap Ingestion Agent
    s1 = _run_step(
        "Agent 1 — Microsoft Official SKU CSV & Live Roadmap Sync",
        [sys.executable, "scripts/ingest_microsoft_official_catalog.py"],
    )
    steps_log.append(s1)
    steps_log.append(_run_step(
        "Project Microsoft Service Plan evidence onto atomic features",
        [sys.executable, "scripts/generate_ontology_subfeatures.py"],
    ))

    # 2. Multi-Vendor Watcher + Dual Extractor/Critic Agent
    s2 = _run_step(
        "Agent 2 & 3 — 35-Vendor SHA-256 Watcher, Extractor & Literal-Quote Critic",
        [sys.executable, "scripts/capagraph_agent_pipeline.py"],
        timeout=2400,
    )
    steps_log.append(s2)

    # 3. Demand-Driven Auto-Onboarding Agent
    s3 = _run_step(
        "Agent 4 — Demand-Queue Vendor Auto-Onboarding & Verification",
        [sys.executable, "scripts/auto_onboard_vendor_agent.py"],
    )
    steps_log.append(s3)

    # 4. Mandatory Hard Gates BEFORE allowing zero-touch auto-deployment!
    g1 = _run_step(
        "Gate A — Compliance-as-Code Policy & Copyright Verification",
        [sys.executable, "scripts/compliance_ci_gate.py"],
    )
    steps_log.append(g1)

    g2 = _run_step(
        "Gate B — 115-Question Ground-Truth Licensing Accuracy Benchmark",
        [sys.executable, "scripts/run_accuracy_benchmark.py", "--require-perfect"],
    )
    steps_log.append(g2)

    g3 = _run_step(
        "Gate C — 25-Scenario Piecewise-TUM MILP Mathematical Optimality Proof",
        [sys.executable, "scripts/verify_milp_solver.py"],
    )
    steps_log.append(g3)

    hard_gates_passed = all(st["status"] == "passed" for st in steps_log)

    ms_stats = {}
    roadmap_count = 0
    verified_facts_meta = {}
    onboarded_meta = {}

    try:
        ms_stats = json.loads(
            (ROOT / "db" / "microsoft_official_skus_index.json").read_text(encoding="utf-8")
        ).get("stats", {})
    except Exception:
        pass

    try:
        roadmap_count = json.loads(
            (ROOT / "db" / "microsoft_roadmap_snapshot.json").read_text(encoding="utf-8")
        ).get("totalRoadmapFeaturesTracked", 0)
    except Exception:
        pass

    try:
        vf = json.loads(
            (ROOT / "db" / "autonomous_verified_facts.json").read_text(encoding="utf-8")
        )
        verified_facts_meta = {
            "activeProvider": vf.get("activeProvider"),
            "totalVerifiedFacts": vf.get("totalVerifiedFacts", 0),
            "newlyPromotedInLastRun": vf.get("newlyPromotedInLastRun", 0),
        }
    except Exception:
        pass

    try:
        ob = json.loads(
            (ROOT / "db" / "autonomous_onboarded_vendors.json").read_text(encoding="utf-8")
        )
        onboarded_meta = {
            "totalAutoOnboardedDossiers": ob.get("totalAutoOnboardedDossiers", 0),
            "newlyVerifiedInLastRun": ob.get("newlyVerifiedInLastRun", 0),
        }
    except Exception:
        pass

    ledger = {
        "orchestratorVersion": "1.2.0",
        "mode": "ZERO_TOUCH_SELF_VALIDATING_AUTONOMOUS",
        "scheduleCron": "15 3 * * * (Daily 03:15 UTC)",
        "startedAt": started_at,
        "completedAt": datetime.now(timezone.utc).isoformat(),
        "autoDeployApproved": hard_gates_passed,
        "microsoftCatalog": ms_stats,
        "microsoftRoadmapTracked": roadmap_count,
        "extractorCritic": verified_facts_meta,
        "autoOnboarding": onboarded_meta,
        "steps": steps_log,
    }

    LEDGER_FILE.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")

    if not hard_gates_passed:
        print("❌ AUTONOMOUS ORCHESTRATOR BLOCKED PROMOTION: One or more hard verification gates failed!")
        return 1

    print("✅ ZERO-TOUCH AUTONOMOUS ORCHESTRATOR SUCCEEDED: All agents & hard gates passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
