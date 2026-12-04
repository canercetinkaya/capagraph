import datetime as dt
import unittest

from scripts.social_content_engine import (
    build_deterministic_bundle,
    build_oauth1_header,
    build_preview_email_html,
    clamp_x_post,
    collect_grounded_metrics,
    select_theme,
)


class TestSocialContentEngine(unittest.TestCase):
    def test_collect_grounded_metrics_from_live_db(self) -> None:
        metrics = collect_grounded_metrics(dt.date(2026, 12, 4))
        self.assertGreater(metrics["total_verified_facts"], 0)
        self.assertGreater(metrics["official_m365_skus"], 0)
        self.assertGreater(metrics["roadmap_total_tracked"], 0)

    def test_all_themes_respect_x_limit_and_reddit_draft_only(self) -> None:
        today = dt.date(2026, 12, 4)
        metrics = collect_grounded_metrics(today)
        for theme in ("poc", "evidence", "roadmap"):
            bundle = build_deterministic_bundle(metrics, theme, today)
            x_text = bundle["platforms"]["x"]["text"]
            self.assertLessEqual(len(x_text), 280)
            self.assertEqual(
                bundle["platforms"]["reddit"]["mode"],
                "DRAFT_ONLY_NEVER_AUTO_POST",
            )
            html_preview = build_preview_email_html(
                bundle,
                {
                    "x": {"status": "draft_only", "reason": "test"},
                    "reddit": {"status": "draft_only", "reason": "anti_ban"},
                },
            )
            self.assertIn("Capagraph Social Dispatch", html_preview)

    def test_select_theme_auto_deterministic(self) -> None:
        self.assertIn(select_theme("auto", dt.date(2026, 12, 4)), ("poc", "evidence", "roadmap"))
        self.assertEqual(select_theme("poc", dt.date(2026, 12, 4)), "poc")

    def test_clamp_x_post(self) -> None:
        long_text = "word " * 100
        clamped = clamp_x_post(long_text)
        self.assertLessEqual(len(clamped), 280)
        self.assertTrue(clamped.endswith("…"))

    def test_oauth1_header_format(self) -> None:
        header = build_oauth1_header(
            "POST",
            "https://api.x.com/2/tweets",
            "ck",
            "cs",
            "tk",
            "ts",
        )
        self.assertTrue(header.startswith("OAuth "))
        self.assertIn('oauth_signature_method="HMAC-SHA1"', header)
        self.assertIn("oauth_signature=", header)


if __name__ == "__main__":
    unittest.main()
