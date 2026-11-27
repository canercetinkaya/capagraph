"""Product evidence acceptance and publication regressions."""
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from capagraph_agent_pipeline import OfficialSourceRedirect, PolicyViolationError  # noqa: E402
from lib.product_evidence import PILOTS, evidence_record, reconcile_evidence  # noqa: E402


class ProductEvidenceTests(unittest.TestCase):
    now = datetime(2026, 11, 27, tzinfo=timezone.utc)
    url = "https://official.example/product"
    product_id = "product"
    node_id = "domain.feature.atomic"
    quote = "Product Enterprise explicitly includes configurable external shared channels."
    notes = ("Enterprise, harici ortak kanalları destekler.", "Enterprise supports configurable external shared channels.")

    def target(self, **changes):
        return {"url": self.url, "vendor": "vendor", "ok": True, "cleaned_text": self.quote,
                "checked_at": self.now.isoformat(), "sha256": "a" * 64, **changes}

    def reconcile(self, *, previous=None, target=None, answers=(), bindings=None):
        target = target or self.target()
        items = iter(answers)
        calls = []

        def call(*_):
            calls.append(True)
            return next(items, (None, "unavailable"))

        result = reconcile_evidence(
            previous or {}, [target], bindings or {target["url"]: {self.product_id}},
            {self.product_id: {"id": self.product_id, "name": "Product Enterprise"}},
            {self.product_id: {self.node_id: "External shared channels"}},
            {self.node_id: "External shared channels"}, {"vendor": 7}, self.now, 6, call, lambda *_: True,
        )
        return (*result, len(calls))

    def claim(self, **changes):
        return {"nodeId": self.node_id, "quote": self.quote, "level": "full",
                "noteTr": self.notes[0], "noteEn": self.notes[1], **changes}

    def certified(self, **changes):
        return {"schemaVersion": 2, "facts": [{
            **evidence_record(self.target(), self.product_id, self.node_id, "full",
                              *self.notes, "extractor-critic"), **changes,
        }]}

    def test_redirect_cannot_leave_the_registered_publisher(self):
        policy = {"vendorSlug": "vendor"}
        redirect = OfficialSourceRedirect({"official.example": policy}, policy)
        with self.assertRaises(PolicyViolationError):
            redirect.redirect_request(None, None, 302, "", {}, "https://unregistered.example/redirect")

    def test_exact_product_node_uses_extractor_and_critic(self):
        result, quarantine, calls = self.reconcile(answers=[
            ({"facts": [self.claim()]}, "model"), ({"approved": [0]}, "model"),
        ])
        self.assertEqual(calls, 2)
        self.assertEqual(quarantine, [])
        self.assertEqual(result["facts"][0]["capabilityNodeId"], self.node_id)
        self.assertEqual(result["facts"][0]["productId"], self.product_id)
        self.assertEqual(result["facts"][0]["supportLevel"], "full")
        self.assertNotIn("quote", result["facts"][0])

    def test_invalid_node_bad_quote_and_model_fallback_are_never_promoted(self):
        for claim in (self.claim(nodeId="wrong"), self.claim(quote="Invented quotation not in the source passage.")):
            result, quarantine, calls = self.reconcile(answers=[({"facts": [claim]}, "model")])
            self.assertEqual(calls, 1)
            self.assertEqual(result["facts"], [])
            self.assertEqual(quarantine[0]["reason"], "claim-not-verified")
        result, quarantine, _ = self.reconcile(previous={"facts": self.certified()["facts"]})
        self.assertEqual(result["facts"], [])
        self.assertEqual(quarantine[0]["reason"], "extractor-or-critic-unavailable")

    def test_present_quote_is_not_enough_or_silence_cannot_be_promoted(self):
        result, quarantine, calls = self.reconcile(answers=[
            ({"facts": [self.claim(level="none")]}, "model"), ({"approved": []}, "model"),
        ])
        self.assertEqual(calls, 2)
        self.assertEqual(result["facts"], [])
        self.assertEqual(quarantine[0]["reason"], "claim-not-verified")

    def test_changed_or_expired_source_removes_previous_certificate(self):
        for target, previous in [
            (self.target(sha256="b" * 64), self.certified()),
            (self.target(cleaned_text=""), self.certified(verifiedAt=(self.now - timedelta(days=8)).isoformat())),
            (self.target(ok=False), self.certified()),
        ]:
            result, _, _ = self.reconcile(previous=previous, target=target)
            self.assertEqual(result["facts"], [])

    def test_shared_product_sources_are_not_attributed_to_one_edition(self):
        result, _, calls = self.reconcile(previous=self.certified(), bindings={self.url: {self.product_id, "other"}})
        self.assertEqual(result["facts"], [])
        self.assertEqual(calls, 0)

    def test_legal_hold_pilot_is_related_and_never_inherits_a_level(self):
        url, pilot = next(iter(PILOTS.items()))
        product_id, node_id, _, anchors, *_ = pilot
        result, _, calls = self.reconcile(target=self.target(url=url, cleaned_text=" ".join(anchors)),
                                          bindings={url: {product_id}})
        self.assertEqual(calls, 0)
        self.assertEqual(result["facts"][0]["productId"], product_id)
        self.assertEqual(result["facts"][0]["capabilityNodeId"], node_id)
        self.assertEqual(result["facts"][0]["supportLevel"], "related")

    def test_safe_http_blocks_non_https_private_ips_and_redacts_secrets(self):
        from lib.safe_http import SafeHttpViolationError, assert_public_https_url, redact_secrets

        for blocked in ("http://learn.microsoft.com/en-us", "https://127.0.0.1/admin", "https://169.254.169.254/latest"):
            with self.assertRaises(SafeHttpViolationError):
                assert_public_https_url(blocked)

        scrubbed = redact_secrets(
            "Error calling https://api.example/v1?key=AIzaSyDummySecretValue1234567890 on postgresql://graphadmin:SuperSecretPass@host:5432/db"
        )
        self.assertNotIn("AIzaSyDummySecretValue1234567890", scrubbed)
        self.assertNotIn("SuperSecretPass", scrubbed)

    def test_doc_discovery_keeps_only_same_publisher_feature_docs(self):
        from lib.doc_discovery import extract_candidate_links

        html = """
        <a href="https://docs.vendor.example/articles/endpoint-dlp-usb-blocking">USB Removable Media Blocking Guide</a>
        <a href="https://docs.vendor.example/login">Sign in to USB DLP</a>
        <a href="https://other.example/articles/endpoint-dlp-usb-blocking">Off-host article</a>
        """
        found = extract_candidate_links(
            "https://docs.vendor.example/overview",
            html,
            {"docs.vendor.example"},
            ["Content-Aware USB & Removable Media Blocking"],
            set(),
            max_per_source=3,
        )
        self.assertEqual(len(found), 1)
        self.assertEqual(found[0]["url"], "https://docs.vendor.example/articles/endpoint-dlp-usb-blocking")


if __name__ == "__main__":
    unittest.main()
