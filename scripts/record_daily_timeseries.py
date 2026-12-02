#!/usr/bin/env python3
"""
Capagraph Daily Ecosystem Time-Series Collector (Zero-Hallucination)
====================================================================
Reads verified daily snapshot artifacts under `db/` and upserts a single
clean, auditable daily observation into `db/ecosystem_timeseries.json`.

This real observed time-series history feeds the offline TimesFM 2.5
(Apache-2.0) batch forecaster once >= 21 daily observations accumulate.
Never fabricates historical points or extrapolates missing days.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
DB_DIR = REPO_ROOT / "db"
TIMESERIES_PATH = DB_DIR / "ecosystem_timeseries.json"

VERIFIED_FACTS_PATH = DB_DIR / "autonomous_verified_facts.json"
DISCOVERED_SOURCES_PATH = DB_DIR / "autonomous_discovered_sources.json"
ROADMAP_SNAPSHOT_PATH = DB_DIR / "microsoft_roadmap_snapshot.json"
WATCHLIST_SNAPSHOT_PATH = DB_DIR / "official_watchlist_snapshot.json"

SCHEMA_VERSION = 1


def _read_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def build_daily_observation(
    db_dir: Path = DB_DIR,
    metric_date: str | None = None,
) -> dict[str, Any]:
    """Compute today's verified, strictly observed ecosystem metrics."""
    obs_date = metric_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")

    verified = _read_json(db_dir / VERIFIED_FACTS_PATH.name)
    discovered = _read_json(db_dir / DISCOVERED_SOURCES_PATH.name)
    roadmap = _read_json(db_dir / ROADMAP_SNAPSHOT_PATH.name)
    watchlist = _read_json(db_dir / WATCHLIST_SNAPSHOT_PATH.name)

    facts = verified.get("facts") or []
    support_counts = Counter(
        str(f.get("supportLevel", "unknown")).lower()
        for f in facts
        if isinstance(f, dict)
    )
    products_with_facts = len(
        {
            str(f.get("productId"))
            for f in facts
            if isinstance(f, dict) and f.get("productId")
        }
    )

    roadmap_items = roadmap.get("items") or []
    roadmap_status_counts = Counter(
        str(item.get("status", "unknown"))
        for item in roadmap_items
        if isinstance(item, dict)
    )
    roadmap_product_counts = Counter()
    for item in roadmap_items:
        if isinstance(item, dict):
            for prod in item.get("products") or []:
                roadmap_product_counts[str(prod)] += 1

    # Track top security & AI workload velocities relevant to Capagraph's focus
    tracked_workloads = {
        "copilot": sum(
            c for name, c in roadmap_product_counts.items() if "copilot" in name.lower()
        ),
        "purview": sum(
            c for name, c in roadmap_product_counts.items() if "purview" in name.lower()
        ),
        "defender": sum(
            c for name, c in roadmap_product_counts.items() if "defender" in name.lower()
        ),
        "entra": sum(
            c for name, c in roadmap_product_counts.items() if "entra" in name.lower()
        ),
        "intune": sum(
            c for name, c in roadmap_product_counts.items() if "intune" in name.lower()
        ),
        "teams": sum(
            c for name, c in roadmap_product_counts.items() if "teams" in name.lower()
        ),
    }

    return {
        "date": obs_date,
        "recordedAt": datetime.now(timezone.utc).isoformat(),
        "metrics": {
            "verified_facts_total": int(verified.get("totalVerifiedFacts", len(facts))),
            "verified_facts_newly_promoted": int(verified.get("newlyPromotedInLastRun", 0)),
            "verified_products_count": products_with_facts,
            "verified_support_full": int(support_counts.get("full", 0)),
            "verified_support_partial": int(support_counts.get("partial", 0)),
            "verified_support_none": int(support_counts.get("none", 0)),
            "discovered_sources_total": int(discovered.get("totalDiscoveredSources", 0)),
            "discovered_products_covered": int(discovered.get("productsCovered", 0)),
            "roadmap_tracked_total": int(
                roadmap.get("totalRoadmapFeaturesTracked", len(roadmap_items))
            ),
            "roadmap_in_development": int(roadmap_status_counts.get("In development", 0)),
            "roadmap_rolling_out": int(roadmap_status_counts.get("Rolling out", 0)),
            "roadmap_launched": int(roadmap_status_counts.get("Launched", 0)),
            "watchlist_urls_total": int(watchlist.get("total_watched_urls", 0)),
            "watchlist_urls_reachable": int(watchlist.get("reachable_verified_urls", 0)),
            "watchlist_changes_detected": int(watchlist.get("detected_changes_count", 0)),
        },
        "roadmapByWorkload": tracked_workloads,
    }


def upsert_daily_observation(
    timeseries_path: Path = TIMESERIES_PATH,
    db_dir: Path = DB_DIR,
    metric_date: str | None = None,
) -> dict[str, Any]:
    """Idempotently upsert today's observation into ecosystem_timeseries.json."""
    existing = _read_json(timeseries_path)
    observations: list[dict[str, Any]] = existing.get("observations") or []
    by_date: dict[str, dict[str, Any]] = {
        str(row["date"]): row
        for row in observations
        if isinstance(row, dict) and row.get("date")
    }

    today_obs = build_daily_observation(db_dir=db_dir, metric_date=metric_date)
    by_date[today_obs["date"]] = today_obs

    ordered = [by_date[d] for d in sorted(by_date.keys())]
    payload = {
        "schemaVersion": SCHEMA_VERSION,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "totalObservations": len(ordered),
        "observations": ordered,
    }

    timeseries_path.parent.mkdir(parents=True, exist_ok=True)
    timeseries_path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return payload


def main() -> int:
    payload = upsert_daily_observation()
    latest = payload["observations"][-1]
    print(
        f"[timeseries] Recorded {latest['date']} "
        f"(total days={payload['totalObservations']}, "
        f"verified_facts={latest['metrics']['verified_facts_total']}, "
        f"discovered_sources={latest['metrics']['discovered_sources_total']}, "
        f"roadmap_items={latest['metrics']['roadmap_tracked_total']}, "
        f"watchlist_changes={latest['metrics']['watchlist_changes_detected']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
