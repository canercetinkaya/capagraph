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
from collections import deque
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from lib.safe_http import redact_secrets  # noqa: E402
from lib.runtime_budget import RuntimeBudget  # noqa: E402

LEDGER_FILE = ROOT / "db" / "autonomous_sync_ledger.json"


def _run_step(name: str, cmd: list[str], *, live: bool = False, timeout: float = 180,
              optional: bool = False) -> dict:
    t0 = time.monotonic()
    print(f"[START] {name}", flush=True)
    status = "passed"
    exit_code = None
    tail = deque(maxlen=4)
    try:
        if live:
            with subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                  encoding="utf-8", errors="replace") as proc:
                watchdog = threading.Timer(timeout, proc.kill)
                watchdog.start()
                try:
                    for line in proc.stdout:
                        safe_line = redact_secrets(line.rstrip())[:300]
                        tail.append(safe_line)
                        print(f"    {safe_line}", flush=True)
                    exit_code = proc.wait()
                finally:
                    watchdog.cancel()
        else:
            proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, encoding="utf-8",
                                  errors="replace", timeout=timeout)
            exit_code = proc.returncode
            raw_lines = proc.stdout.strip().splitlines()
            if exit_code and proc.stderr.strip():
                raw_lines.extend(proc.stderr.strip().splitlines()[-2:])
            tail.extend(redact_secrets(line)[:300] for line in raw_lines[-4:])
        if exit_code:
            status = "failed"
    except subprocess.TimeoutExpired:
        status = "deferred" if optional else "failed"
        exit_code = 124
        tail.append(f"Stage exceeded its {timeout:.1f}s process limit.")
    elapsed = round(time.monotonic() - t0, 2)
    print(f"[{status.upper()}] {name} ({elapsed}s)", flush=True)
    if not live:
        for line in tail:
            print(f"    {line}")
    return {
        "step": name,
        "status": status,
        "durationSec": elapsed,
        "exitCode": exit_code,
        "logTail": list(tail),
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
    enrichment_budget = RuntimeBudget.from_environment()
    s2 = _run_step(
        "Agent 2 & 3 — 35-Vendor SHA-256 Watcher, Extractor & Literal-Quote Critic",
        [sys.executable, "-u", "scripts/capagraph_agent_pipeline.py"],
        live=True, timeout=enrichment_budget.remaining() + 300,
    )
    steps_log.append(s2)

    # 3. Demand-Driven Auto-Onboarding Agent
    onboarding_name = "Agent 4 — Demand-Queue Vendor Auto-Onboarding & Verification"
    remaining = enrichment_budget.remaining()
    if remaining > 0:
        s3 = _run_step(onboarding_name, [sys.executable, "scripts/auto_onboard_vendor_agent.py"],
                       timeout=min(120, remaining), optional=True)
    else:
        print(f"[DEFERRED] {onboarding_name}: enrichment time budget exhausted.", flush=True)
        s3 = {"step": onboarding_name, "status": "deferred", "durationSec": 0,
              "exitCode": None, "logTail": ["Enrichment time budget exhausted."]}
    steps_log.append(s3)
    steps_log.append(_run_step(
        "Record Daily Ecosystem Time-Series",
        [sys.executable, "scripts/record_daily_timeseries.py"],
    ))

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

    hard_gates_passed = all(st["status"] == "passed" or st is s3 and s3["status"] == "deferred"
                            for st in steps_log)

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
            "budgetExhausted": bool(vf.get("budgetExhausted", False)),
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

    from lib.llm_router import flush_router_telemetry

    telemetry_doc = flush_router_telemetry()
    today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_telemetry = telemetry_doc.get("days", {}).get(today_key, {})

    ledger = {
        "orchestratorVersion": "1.3.0",
        "mode": "ZERO_TOUCH_SELF_VALIDATING_AUTONOMOUS",
        "scheduleCron": "37 4, 23 11 * * * (Daily UTC)",
        "startedAt": started_at,
        "completedAt": datetime.now(timezone.utc).isoformat(),
        "autoDeployApproved": hard_gates_passed,
        "microsoftCatalog": ms_stats,
        "microsoftRoadmapTracked": roadmap_count,
        "extractorCritic": verified_facts_meta,
        "autoOnboarding": onboarded_meta,
        "routerTelemetry": today_telemetry,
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
