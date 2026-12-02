import json
import tempfile
import unittest
from pathlib import Path

from scripts.record_daily_timeseries import upsert_daily_observation
from scripts.timesfm_forecast_worker import MIN_HISTORY_POINTS, generate_forecasts


class TimeSeriesPipelineTests(unittest.TestCase):
    def _seed_mock_db(self, db_dir: Path, facts_count: int = 12) -> None:
        (db_dir / "autonomous_verified_facts.json").write_text(
            json.dumps(
                {
                    "totalVerifiedFacts": facts_count,
                    "newlyPromotedInLastRun": 3,
                    "facts": [
                        {"productId": "crowdstrike-falcon", "supportLevel": "full"},
                        {"productId": "netskope-one-sse", "supportLevel": "partial"},
                    ],
                }
            ),
            encoding="utf-8",
        )
        (db_dir / "autonomous_discovered_sources.json").write_text(
            json.dumps({"totalDiscoveredSources": 871, "productsCovered": 80}),
            encoding="utf-8",
        )
        (db_dir / "microsoft_roadmap_snapshot.json").write_text(
            json.dumps(
                {
                    "totalRoadmapFeaturesTracked": 2,
                    "items": [
                        {"status": "In development", "products": ["Microsoft Purview", "Microsoft Copilot"]},
                        {"status": "Rolling out", "products": ["Microsoft Defender for Endpoint"]},
                    ],
                }
            ),
            encoding="utf-8",
        )
        (db_dir / "official_watchlist_snapshot.json").write_text(
            json.dumps(
                {
                    "total_watched_urls": 230,
                    "reachable_verified_urls": 225,
                    "detected_changes_count": 4,
                }
            ),
            encoding="utf-8",
        )

    def test_daily_upsert_is_idempotent_by_date(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db_dir = Path(tmp)
            ts_path = db_dir / "ecosystem_timeseries.json"
            self._seed_mock_db(db_dir, facts_count=100)

            first = upsert_daily_observation(ts_path, db_dir, metric_date="2026-12-01")
            self.assertEqual(first["totalObservations"], 1)
            self.assertEqual(first["observations"][0]["metrics"]["verified_facts_total"], 100)

            # Same date overwrites cleanly without duplicating
            self._seed_mock_db(db_dir, facts_count=125)
            second = upsert_daily_observation(ts_path, db_dir, metric_date="2026-12-01")
            self.assertEqual(second["totalObservations"], 1)
            self.assertEqual(second["observations"][0]["metrics"]["verified_facts_total"], 125)

            # Next day appends in chronological order
            third = upsert_daily_observation(ts_path, db_dir, metric_date="2026-12-02")
            self.assertEqual(third["totalObservations"], 2)
            self.assertEqual([r["date"] for r in third["observations"]], ["2026-12-01", "2026-12-02"])

    def test_timesfm_cold_start_guard_blocks_under_min_history(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db_dir = Path(tmp)
            ts_path = db_dir / "ecosystem_timeseries.json"
            out_path = db_dir / "ecosystem_forecasts.json"
            self._seed_mock_db(db_dir, facts_count=661)

            for day in range(1, 6):
                upsert_daily_observation(ts_path, db_dir, metric_date=f"2026-12-{day:02d}")

            result = generate_forecasts(ts_path, out_path, horizon=14)
            self.assertEqual(result["status"], "collecting_history")
            self.assertEqual(result["classification"], "probabilistic_forecast")
            self.assertEqual(result["license"], "Apache-2.0")

            facts_series = result["series"]["metrics.verified_facts_total"]
            self.assertEqual(facts_series["status"], "collecting_history")
            self.assertEqual(facts_series["observedPoints"], 5)
            self.assertEqual(facts_series["pointsRemaining"], MIN_HISTORY_POINTS - 5)
            self.assertIsNone(facts_series["forecast"])


if __name__ == "__main__":
    unittest.main()
