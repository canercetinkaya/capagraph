"""Unit tests for scripts/evidence_publish_guard.py covering all delivery criteria."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))

import evidence_publish_guard as guard  # noqa: E402


def _make_fact(
    product_id: str,
    node_id: str,
    level: str = "full",
    url: str = "https://docs.vendor.example/feature",
    sha: str = "a" * 64,
    verified_at: str = "2026-12-15T10:00:00Z",
) -> dict:
    return {
        "productId": product_id,
        "capabilityNodeId": node_id,
        "supportLevel": level,
        "factSummaryTr": "Resmi belge kaniti.",
        "factSummaryEn": "Official documentation evidence.",
        "officialSourceUrl": url,
        "sourceSha256": sha,
        "verifiedAt": verified_at,
        "verificationMethod": "extractor-critic",
    }


class EvidencePublishGuardTests(unittest.TestCase):
    def test_real_f55cf8b_diff_is_blocked(self) -> None:
        """Real 39a6f2c -> f55cf8b regression (-410 net, 435 lost, 16 conflicts) must be blocked."""
        scoped = guard.load_scoped_keys(ROOT)
        base = guard._load_facts_from_ref("39a6f2c", ROOT)
        cand = guard._load_facts_from_ref("f55cf8b", ROOT)
        res = guard.evaluate_publish_guard(base, cand, scoped)

        self.assertFalse(res["allowed"])
        s = res["summary"]
        self.assertEqual(s["scopedTotal"], 2362)
        self.assertEqual(s["baselineVerified"], 1670)
        self.assertEqual(s["candidateVerified"], 1260)
        self.assertEqual(s["netDelta"], -410)
        self.assertEqual(s["lostRawAbsent"], 419)
        self.assertEqual(s["lostConflict"], 16)
        self.assertEqual(s["gainedNewCells"], 25)
        self.assertEqual(s["keptUrlChanged"], 128)
        self.assertEqual(s["keptLevelChanged"], 18)
        self.assertIn("unexplained_losses:435", res["blockReasons"])
        self.assertIn("unresolved_conflicts:16", res["blockReasons"])

    def test_noop_same_data_passes(self) -> None:
        """Identical baseline and candidate data passes cleanly."""
        scoped = {("p1", "d.g.f1"), ("p1", "d.g.f2")}
        facts = [_make_fact("p1", "d.g.f1"), _make_fact("p1", "d.g.f2")]
        res = guard.evaluate_publish_guard(facts, facts, scoped)
        self.assertTrue(res["allowed"])
        self.assertEqual(res["summary"]["netDelta"], 0)
        self.assertEqual(res["summary"]["unexplainedLosses"], 0)

    def test_new_records_cannot_mask_unexplained_loss(self) -> None:
        """Adding 2 new cells while losing 1 unexplained cell (+1 net) must still block."""
        scoped = {("p1", "d.g.f1"), ("p1", "d.g.f2"), ("p1", "d.g.f3")}
        base = [_make_fact("p1", "d.g.f1")]
        cand = [_make_fact("p1", "d.g.f2"), _make_fact("p1", "d.g.f3")]
        res = guard.evaluate_publish_guard(base, cand, scoped)
        self.assertFalse(res["allowed"])
        self.assertEqual(res["summary"]["netDelta"], +1)
        self.assertEqual(res["summary"]["gainedNewCells"], 2)
        self.assertEqual(res["summary"]["unexplainedLosses"], 1)

    def test_same_cell_url_or_digest_change_not_counted_as_new_cell(self) -> None:
        """Changing URL and SHA256 on an already-verified cell is a kept mutation, not a new cell."""
        scoped = {("p1", "d.g.f1")}
        base = [_make_fact("p1", "d.g.f1", url="https://docs.vendor.example/v1", sha="a" * 64)]
        cand = [_make_fact("p1", "d.g.f1", url="https://docs.vendor.example/v2", sha="b" * 64)]
        res = guard.evaluate_publish_guard(base, cand, scoped)
        self.assertTrue(res["allowed"])
        self.assertEqual(res["summary"]["gainedNewCells"], 0)
        self.assertEqual(res["summary"]["keptCells"], 1)
        self.assertEqual(res["summary"]["keptUrlChanged"], 1)
        self.assertEqual(res["summary"]["keptDigestChanged"], 1)

    def test_document_access_outage_cannot_become_none(self) -> None:
        """Unreadable/restricted source must be pending_recheck and block if turned into supportLevel='none'."""
        scoped = {("p1", "d.g.f1")}
        base = []
        cand = [_make_fact("p1", "d.g.f1", level="none")]
        status = {"p1": {"accessStatus": "http_403"}}
        res = guard.evaluate_publish_guard(base, cand, scoped, source_status_by_product=status)
        self.assertFalse(res["allowed"])
        self.assertEqual(res["summary"]["outageMisclassifiedAsNone"], 1)
        self.assertEqual(res["outageMisclassifiedAsNone"][0]["recommendedState"], "pending_recheck")

    def test_justified_corrections_reported_separately_and_allowed(self) -> None:
        """Explicitly justified removals with official source & reason are reported separately and do not block."""
        scoped = {("p1", "d.g.f1"), ("p1", "d.g.f2")}
        base = [_make_fact("p1", "d.g.f1"), _make_fact("p1", "d.g.f2")]
        cand = [_make_fact("p1", "d.g.f2")]
        decisions = {
            ("p1", "d.g.f1"): {
                "reason": "Official docs confirm feature is outside product scope.",
                "officialSourceUrl": "https://docs.vendor.example/scope",
                "section": "Supported Capabilities",
            }
        }
        res = guard.evaluate_publish_guard(base, cand, scoped, justified_decisions=decisions)
        self.assertTrue(res["allowed"])
        self.assertEqual(res["summary"]["justifiedLosses"], 1)
        self.assertEqual(res["summary"]["unexplainedLosses"], 0)
        self.assertEqual(len(res["justifiedLosses"]), 1)

    def test_unexpected_source_product_mapping_blocks(self) -> None:
        """A fact citing an unapproved host for its product must block."""
        scoped = {("p1", "d.g.f1")}
        base = [_make_fact("p1", "d.g.f1", url="https://docs.vendor.example/f1")]
        cand = [_make_fact("p1", "d.g.f1", url="https://unrelated-blog.example/f1")]
        res = guard.evaluate_publish_guard(
            base,
            cand,
            scoped,
            allowed_hosts_by_product={"p1": {"vendor.example"}},
        )
        self.assertFalse(res["allowed"])
        self.assertEqual(res["summary"]["unexpectedSourceMappings"], 1)


if __name__ == "__main__":
    unittest.main()
