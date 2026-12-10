"""Publish one editorially scoped X post, only when the protected workflow is enabled."""
import base64
import datetime as dt
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

from scripts.social_evidence_preview import EVIDENCE, QUEUE, build_preview


class Halt(RuntimeError):
    """Message is safe to expose in GitHub logs."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def http(method, url, token=None, payload=None, form=None, basic=None, headers=None):
    h = {"Accept": "application/json", **(headers or {})}
    data = None
    if token:
        h["Authorization"] = f"Bearer {token}"
    if basic:
        h["Authorization"] = f"Basic {basic}"
    if payload is not None:
        data = json.dumps(payload).encode()
        h["Content-Type"] = "application/json"
    if form is not None:
        data = urllib.parse.urlencode(form).encode()
        h["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=25) as resp:
            return resp.status, json.load(resp)
    except urllib.error.HTTPError as exc:
        return exc.code, {}
    except (OSError, ValueError) as exc:
        raise Halt("API response uncertain; do not replay an attempted post.") from None


def vault_access(vault, secret_name):
    def az(*args):
        q = subprocess.run(["az", "keyvault", "secret", *args, "--vault-name", vault,
                            "--name", secret_name, "--only-show-errors"],
                           text=True, capture_output=True, timeout=40)
        if q.returncode != 0:
            raise Halt("X refresh-token vault operation failed; check access and rotation before enabling.")
        return q.stdout.strip()

    current = az("show", "--query", "value", "-o", "tsv")
    if not current:
        raise Halt("X refresh token is not configured.")
    cid = os.environ["X_CLIENT_ID"]
    cs = os.environ["X_CLIENT_SECRET"]
    basic = base64.b64encode(f"{cid}:{cs}".encode()).decode()
    status, obj = http("POST", "https://api.x.com/2/oauth2/token", basic=basic,
                       form={"grant_type": "refresh_token", "refresh_token": current, "client_id": cid})
    access = obj.get("access_token")
    if status != 200 or not isinstance(access, str) or not access:
        raise Halt(f"X authorization failed (HTTP {status}); no post attempted.")
    rotated = obj.get("refresh_token")
    if isinstance(rotated, str) and rotated and rotated != current:
        # Store the replacement before making any public request. Never put its value in argv.
        with tempfile.NamedTemporaryFile(mode="w") as f:
            f.write(rotated)
            f.flush()
            az("set", "--file", f.name, "--encoding", "utf-8", "-o", "none")
    return access


class Ledger:
    def __init__(self, repo, sha, token, call=http):
        if repo.lower() != "canercetinkaya/capagraph" or not re.fullmatch(r"[a-f0-9]{40}", sha):
            raise Halt("Unexpected GitHub repository or commit.")
        self.url = f"https://api.github.com/repos/{repo}/git"
        self.sha, self.token, self.call = sha, token, call
        self.headers = {"X-GitHub-Api-Version": "2026-03-10"}

    def read(self, p):
        state, obj = self.call("GET", f"{self.url}/ref/tags/capagraph-social/{p}",
                               token=self.token, headers=self.headers)
        if state == 404:
            return False
        if state == 200 and isinstance(obj, dict) and obj.get("ref") == f"refs/tags/capagraph-social/{p}":
            return True
        raise Halt(f"Unexpected GitHub ledger response (HTTP {state}).")

    def claim(self, p):
        state, _ = self.call("POST", f"{self.url}/refs", token=self.token,
                             headers=self.headers, payload={
                                 "ref": f"refs/tags/capagraph-social/{p}", "sha": self.sha})
        if state == 201:
            return True
        if state == 422 and self.read(p):
            return False
        raise Halt(f"Could not safely reserve this post (HTTP {state}).")


def choose(entries, evidence, day, already_attempted):
    approved = []
    ids = set()
    for e in entries:
        if e.get("publishX") is not True:
            continue
        key = e.get("id", "")
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,70}", key) or key in ids:
            raise Halt("Invalid or duplicate approved topic ID.")
        ids.add(key)
        try:
            start = dt.date.fromisoformat(e["notBefore"])
            reviewed = dt.date.fromisoformat(e["reviewedOn"])
        except (KeyError, ValueError):
            raise Halt("An approved topic needs a valid date.") from None
        if day < start or not 0 <= (day - reviewed).days <= 30:
            continue
        if already_attempted(key):
            continue
        try:
            draft = build_preview([{**e, "previewOn": day.isoformat()}], evidence, day)
        except (KeyError, ValueError, TypeError):
            raise Halt("Approved social evidence changed; review before publishing.") from None
        copy = e.get("xText", "")
        if (not isinstance(copy, str) or not copy.isascii() or len(copy) > 254 or
            len(copy) < 12 or re.search(r"https?://|[@\x00-\x1f]", copy)):
            raise Halt("X copy must be valid English plain text and fit with the tracked link.")
        approved.append((key, copy + " " + draft["landing_pages"]["x"]))
        break
    return approved[0] if approved else None


def publish_one(day, entries, evidence, book, token_factory, expected_id, call=http):
    date_key = f"x/date/{day.isoformat()}"
    if book.read(date_key):
        return {"status": "day_already_claimed"}
    picked = choose(entries, evidence, day, lambda key: book.read(f"x/topic/{key}"))
    if not picked:
        return {"status": "no_eligible_post"}
    key, text = picked
    token = token_factory()
    st, data = call("GET", "https://api.x.com/2/users/me", token=token)
    identity = data.get("data") or {}
    if (st != 200 or identity.get("id") != expected_id or
        identity.get("username", "").casefold() != "capagraph"):
        raise Halt(f"X account verification failed (HTTP {st}); no post attempted.")
    if not book.claim(date_key) or not book.claim(f"x/topic/{key}"):
        return {"status": "reservation_conflict"}
    # Locks are deliberately permanent. No retry after an uncertain or rejected create.
    st, data = call("POST", "https://api.x.com/2/tweets", token=token, payload={"text": text})
    post_id = (data.get("data") or {}).get("id", "")
    if st != 201 or not isinstance(post_id, str) or not re.fullmatch(r"[0-9]{4,32}", post_id):
        raise Halt(f"X publication requires reconciliation (HTTP {st}); don't remove reservation or rerun blindly.")
    if not book.claim(f"x/published/{key}/{post_id}"):
        raise Halt("X returned a post ID, but the publication log conflicted; reconcile on X.")
    return {"status": "published", "url": f"https://x.com/capagraph/status/{post_id}"}


def main():
    if os.getenv("SOCIAL_X_ENABLED") != "true":
        print("X publication disabled.")
        return 0
    needs = ("GITHUB_REPOSITORY", "GITHUB_SHA", "SOCIAL_GITHUB_TOKEN", "X_ACCOUNT_ID", "X_CLIENT_ID",
             "X_CLIENT_SECRET", "X_KEY_VAULT", "X_REFRESH_SECRET_NAME")
    if any(not os.getenv(n) for n in needs) or not os.environ["X_ACCOUNT_ID"].isdigit():
        print("X publication prerequisites are not configured.", file=sys.stderr)
        return 1
    env = os.environ
    try:
        book = Ledger(env["GITHUB_REPOSITORY"], env["GITHUB_SHA"], env["SOCIAL_GITHUB_TOKEN"])
        today = dt.datetime.now(ZoneInfo("Europe/Istanbul")).date()
        r = publish_one(today, json.loads(QUEUE.read_text())["entries"], json.loads(EVIDENCE.read_text())["records"],
                        book, lambda: vault_access(env["X_KEY_VAULT"], env["X_REFRESH_SECRET_NAME"]), env["X_ACCOUNT_ID"])
        line = json.dumps(r)
        print(line)
        if env.get("GITHUB_STEP_SUMMARY"):
            with open(env["GITHUB_STEP_SUMMARY"], "a") as out:
                out.write("Capagraph X dispatch: " + line + "\n")
        return 0
    except Halt as exc:
        print(str(exc), file=sys.stderr)
        return 1
    except (OSError, ValueError, KeyError, subprocess.SubprocessError):
        print("X dispatch stopped safely; inspect configuration before retrying.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
