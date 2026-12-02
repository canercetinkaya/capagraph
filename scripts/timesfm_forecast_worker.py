#!/usr/bin/env python3
"""
Capagraph Offline TimesFM 2.5 Batch Forecaster (Apache-2.0)
===========================================================
Generates probabilistic P10 / P50 / P90 forecasts from verified daily
observations in `db/ecosystem_timeseries.json` (or an optional CSV).

Strict Capagraph Constitution Guards:
1. Cold-Start Guard: Refuses to forecast any series with < 21 historical points.
2. Zero-Hallucination Labeling: Every forecast output is tagged
   `classification: "probabilistic_forecast"` and NEVER mixed with verified facts.
3. Offline CPU Execution: Never imported into the Next.js runtime; runs strictly
   in GitHub Actions or offline Python batch environments.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
DB_DIR = REPO_ROOT / "db"
DEFAULT_TIMESERIES_PATH = DB_DIR / "ecosystem_timeseries.json"
DEFAULT_OUTPUT_PATH = DB_DIR / "ecosystem_forecasts.json"

MODEL_ID = "google/timesfm-2.5-200m-pytorch"
MODEL_LICENSE = "Apache-2.0"
MIN_HISTORY_POINTS = 21
DEFAULT_HORIZON_DAYS = 14

TARGET_SERIES = [
    ("verified_facts_total", "metrics"),
    ("discovered_sources_total", "metrics"),
    ("roadmap_tracked_total", "metrics"),
    ("watchlist_changes_detected", "metrics"),
    ("copilot", "roadmapByWorkload"),
    ("purview", "roadmapByWorkload"),
    ("defender", "roadmapByWorkload"),
]


def extract_series(
    observations: list[dict[str, Any]],
    key: str,
    bucket: str,
) -> tuple[list[str], list[float]]:
    """Extract aligned (dates, values) from ordered daily observations."""
    dates: list[str] = []
    values: list[float] = []
    for row in observations:
        if not isinstance(row, dict) or not row.get("date"):
            continue
        section = row.get(bucket)
        if not isinstance(section, dict) or key not in section:
            continue
        try:
            val = float(section[key])
        except (TypeError, ValueError):
            continue
        dates.append(str(row["date"]))
        values.append(val)
    return dates, values


def _try_run_timesfm(values: list[float], horizon: int) -> dict[str, list[float]] | None:
    """Run TimesFM 2.5 (Apache-2.0) on CPU if installed; return None if unavailable."""
    try:
        import numpy as np  # type: ignore
        import timesfm  # type: ignore
    except ImportError:
        return None

    model = timesfm.TimesFM_2p5_200M_torch.from_pretrained(MODEL_ID)
    model.compile(
        timesfm.ForecastConfig(
            max_context=min(1024, max(64, len(values))),
            max_horizon=horizon,
            normalize_inputs=True,
            use_continuous_quantile_head=True,
            force_flip_invariance=True,
            infer_is_positive=True,
        )
    )
    point_forecast, quantile_forecast = model.forecast(
        horizon=horizon,
        inputs=[np.array(values, dtype=np.float32)],
    )
    # TimesFM 2.5 quantile head outputs mean + deciles (P10..P90)
    p50 = [round(float(x), 2) for x in point_forecast[0][:horizon]]
    q = quantile_forecast[0][:horizon]
    p10 = [round(float(row[1]), 2) for row in q]
    p90 = [round(float(row[-1]), 2) for row in q]
    return {"p10": p10, "p50": p50, "p90": p90}


def generate_forecasts(
    timeseries_path: Path = DEFAULT_TIMESERIES_PATH,
    output_path: Path = DEFAULT_OUTPUT_PATH,
    horizon: int = DEFAULT_HORIZON_DAYS,
    min_history_points: int = MIN_HISTORY_POINTS,
) -> dict[str, Any]:
    """Evaluate history readiness and produce probabilistic forecasts when eligible."""
    if timeseries_path.exists():
        raw = json.loads(timeseries_path.read_text(encoding="utf-8"))
        observations = raw.get("observations") or []
    else:
        observations = []

    series_results: dict[str, dict[str, Any]] = {}
    ready_count = 0

    for key, bucket in TARGET_SERIES:
        dates, values = extract_series(observations, key, bucket)
        n = len(values)
        series_id = f"{bucket}.{key}"

        if n < min_history_points:
            series_results[series_id] = {
                "status": "collecting_history",
                "classification": "probabilistic_forecast",
                "observedPoints": n,
                "minRequiredPoints": min_history_points,
                "pointsRemaining": min_history_points - n,
                "lastObservedDate": dates[-1] if dates else None,
                "lastObservedValue": values[-1] if values else None,
                "forecast": None,
            }
            continue

        quantiles = _try_run_timesfm(values, horizon=horizon)
        if quantiles is None:
            series_results[series_id] = {
                "status": "runtime_not_installed",
                "classification": "probabilistic_forecast",
                "observedPoints": n,
                "minRequiredPoints": min_history_points,
                "lastObservedDate": dates[-1],
                "lastObservedValue": values[-1],
                "note": "Install timesfm>=2.0 + torch (CPU) in batch runner to compute P10/P50/P90 quantiles.",
                "forecast": None,
            }
        else:
            ready_count += 1
            series_results[series_id] = {
                "status": "forecast_ready",
                "classification": "probabilistic_forecast",
                "observedPoints": n,
                "horizonDays": horizon,
                "lastObservedDate": dates[-1],
                "lastObservedValue": values[-1],
                "forecast": quantiles,
            }

    overall_status = (
        "forecast_ready"
        if ready_count > 0
        else "collecting_history"
        if len(observations) < min_history_points
        else "runtime_not_installed"
    )

    payload = {
        "schemaVersion": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "classification": "probabilistic_forecast",
        "model": MODEL_ID,
        "license": MODEL_LICENSE,
        "minHistoryPoints": min_history_points,
        "horizonDays": horizon,
        "status": overall_status,
        "disclaimer": (
            "Probabilistic time-series forecasts only (P10/P50/P90). "
            "Never represents official Microsoft or vendor pricing, SKU, or roadmap commitments."
        ),
        "series": series_results,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return payload


def main() -> int:
    parser = argparse.ArgumentParser(description="Capagraph Offline TimesFM 2.5 Forecaster")
    parser.add_argument("--input", type=Path, default=DEFAULT_TIMESERIES_PATH)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT_PATH)
    parser.add_argument("--horizon", type=int, default=DEFAULT_HORIZON_DAYS)
    args = parser.parse_args()

    payload = generate_forecasts(
        timeseries_path=args.input,
        output_path=args.output,
        horizon=args.horizon,
    )
    print(
        f"[timesfm-worker] status={payload['status']} "
        f"(model={payload['model']}, series={len(payload['series'])}, "
        f"min_history={payload['minHistoryPoints']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
