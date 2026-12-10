from copy import deepcopy
from datetime import date
import json
from pathlib import Path
import unittest

from scripts.social_evidence_preview import build_preview


class PreviewGates(unittest.TestCase):
    def setUp(self):
        self.q = json.loads(Path("config/social-evidence-queue.json").read_text())["entries"]
        self.e = json.loads(Path("config/catalog_editorial_evidence.json").read_text())["records"]
        self.day = date(2026, 12, 11)

    def test_reviewed_pilot_is_draft_with_channel_utms(self):
        p = build_preview(self.q, self.e, self.day)
        self.assertEqual(p["status"], "draft_only")
        self.assertIn("utm_source=x", p["landing_pages"]["x"])
        self.assertIn("not a lab test", p["evidence_scope"])

    def test_no_repeat_the_following_day(self):
        self.assertEqual(build_preview(self.q, self.e, date(2026, 12, 12))["status"], "no_eligible_draft")

    def test_duplicate_day_rejected(self):
        with self.assertRaises(ValueError):
            build_preview(self.q * 2, self.e, self.day)

    def test_missing_or_changed_evidence_rejected(self):
        with self.assertRaises(ValueError):
            build_preview(self.q, [], self.day)
        q = deepcopy(self.q)
        q[0]["reviewedOn"] = "2026-12-08"
        with self.assertRaises(ValueError):
            build_preview(q, self.e, self.day)

    def test_wrong_destination_rejected(self):
        q = deepcopy(self.q)
        q[0]["comparisonUrl"] = "https://example.com/"
        with self.assertRaises(ValueError):
            build_preview(q, self.e, self.day)
