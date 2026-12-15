import io
import json
import sys
import time
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import evidence_pilot as pilot
from lib import evidence_quota as q

TEXT = "Acme Mail filters QR links before delivery in the enterprise package."
JOB = dict(product="acme", project="1", priority=0, criteria={"mail.inbound.qr": "QR protection"},
           url="https://example.org/mail", references={"mail.inbound.qr": "https://learn.microsoft.com/"})
TARGET = dict(ok=True, access_status="ok", cleaned_text=TEXT, sha256="digest", url=JOB["url"],
              vendor="acme", checked_at="2026-12-15")
PRODUCT = {"id": "acme", "name": "Acme Mail"}


def fake(project, model, data, budget):
    if model == q.DECIDE:
        return {"answers": {"support": {"noul": .95, "confidence": .95}}}
    value = {"approved": [0]} if project == "2" else {"facts": [
        dict(nodeId="mail.inbound.qr", level="partial", quote=TEXT,
             noteTr="Acme Mail kurumsal pakette QR bağlantılarını inceler.",
             noteEn="Enterprise edition checks links within QR codes.")]}
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(value)}]}}]}


class TestPilot(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.path = self.root / "quota.json"
        self.budget = pilot.RuntimeBudget(time.monotonic() + 100)

    def test_quota_windows_and_midnight(self):
        state = {}
        now = 1797300000
        self.assertEqual(q.reserve(state, "1", q.SMALL, 8000, now), 0)
        self.assertGreater(q.reserve(state, "1", q.SMALL, 5000, now+5), 50)
        self.assertEqual(q.reserve(state, "2", q.SMALL, 8000, now), 0)
        self.assertGreater(q.reserve(state, "2", q.SMALL, 1, now+1), 0)
        row = state["1/"+q.SMALL]
        row["count"] = 1000
        with self.assertRaisesRegex(q.Deferred, "daily"):
            q.reserve(state, "1", q.SMALL, 1, now+70)
        self.assertEqual(q.reserve(state, "1", q.SMALL, 1, row["reset"]+1), 0)
        self.assertEqual(row["count"], 1)
        with self.assertRaisesRegex(q.Deferred, "oversize"):
            q.reserve(state, "1", q.SMALL, 12001, now)

    def test_fail_closed_and_persistent_cooldown(self):
        def limited(*args):
            raise HTTPError("https://example.org/", 429, "", {"Retry-After":"120"}, io.BytesIO(b"{}"))
        r = q.Router(self.path, self.budget, set(), limited)
        with self.assertRaisesRegex(q.Deferred, "http-429"):
            r.request("1", q.LITE, {})
        self.assertEqual(r.calls, ["1/"+q.LITE])
        with self.assertRaisesRegex(q.Deferred, "http-429"):
            q.Router(self.path, self.budget, set(), fake).request("1", q.SECOND, {})

    def test_roles_and_screen(self):
        r = q.Router(self.path, self.budget, {"1","2"}, fake)
        result = pilot.evaluate(JOB, TARGET, PRODUCT, r)
        self.assertEqual(r.calls, ["1/"+q.LITE, "2/"+q.SECOND, "2/"+q.DECIDE])
        self.assertEqual(result["candidates"][0]["screen"], "consistent")
        self.assertEqual(result["candidates"][0]["status"], "editorial-review")
        self.assertNotIn(TEXT, json.dumps(result))
        self.assertEqual(q.route("critic","2",{"2"},25000), q.SECOND)
        self.assertEqual(q.route("critic","2",set(),500,True), q.FLASH)
        self.assertEqual(q.route("extract","1",{"2"},500), q.LITE)

    def test_scope_priority_and_overrides(self):
        row = dict(productId="acme", featureId="endpoint_security.edr.test", category="endpoint_security",
                   legacyVendorCandidate=JOB["url"], legacyMatrixStatus="full", publicationStatus="unverified",
                   featureEn="test", featureTr="test", microsoftReferenceOnly="ref")
        policies = {"example.org":dict(contentUsagePolicy="facts_only",vendorSlug="acme")}
        with patch.object(pilot.pipeline, "is_product_evidence_source", return_value=True):
            jobs, skipped = pilot.queue([row, dict(row, publicationStatus="partial"), dict(row,productId="unknown")],
                {row["featureId"]}, {JOB["url"]:{"acme"}}, policies, {"acme":"1",row["featureId"]:"2"})
        self.assertEqual((len(jobs),jobs[0]["project"],jobs[0]["priority"],skipped["policy"]), (1,"2",0,1))

    @patch.dict("os.environ", {"GEMINI_API_KEY": "test1", "GEMINI_API_KEY_2": "test2"})
    def test_resume_and_unchanged_source(self):
        with patch.object(pilot, "STATE", self.root), patch.object(pilot.pipeline, "_fetch_single_official_source", return_value=TARGET), patch.object(q.Router, "request", lambda self,p,m,d: fake(p,m,d,None)):
            def run():
                return pilot.run([JOB], {"acme":PRODUCT}, {}, set(), 1)
            self.assertEqual(run()["results"]["reviewCandidates"], 1)
            self.assertFalse(run()["results"])
            path = self.root / "reviews.json"
            rows = json.loads(path.read_text())
            rows[pilot.signature(JOB)]["next"] = 0
            q.save(path, rows)
            self.assertEqual(run()["results"]["unchanged"], 1)

    def test_feature_override_changes_the_model(self):
        row = dict(productId="acme", featureId="mail.inbound.qr", category="mail",
                   legacyVendorCandidate=JOB["url"], legacyMatrixStatus="full", publicationStatus="unverified",
                   featureEn="QR", featureTr="QR", microsoftReferenceOnly="ref")
        with patch.object(pilot.pipeline, "is_product_evidence_source", return_value=True):
            jobs, _ = pilot.queue([row], set(), {JOB["url"]:{"acme"}},
                {"example.org":dict(contentUsagePolicy="facts_only", vendorSlug="acme")}, {},
                {"mail":{"extract":q.SMALL}, "mail.inbound.qr":{"extract":q.SECOND}})
        router = q.Router(self.path, self.budget, {"1","2"}, fake)
        pilot.evaluate(jobs[0], TARGET, PRODUCT, router)
        self.assertEqual(router.calls[0], "1/"+q.SECOND)

    def test_missing_verbatim_evidence_is_not_promoted(self):
        router = q.Router(self.path, self.budget, {"1","2"}, fake)
        result = pilot.evaluate(JOB, dict(TARGET, cleaned_text="Unrelated page"), PRODUCT, router)
        self.assertFalse(result["candidates"])
        self.assertEqual(result["unresolved"], list(JOB["criteria"]))
        self.assertEqual(len(router.calls), 1)

    def test_primary_outage_changes_project_and_critic_tracks_real_extractor(self):
        def send(project, model, data, budget):
            if project == "1" and model in (q.LITE, q.SECOND):
                raise HTTPError("https://example.org", 503, "", {}, io.BytesIO())
            return fake("2" if "candidates" in json.dumps(data) else "1", model, data, budget)
        router = q.Router(self.path, self.budget, {"1","2"}, send)
        call = router.reviewer("1")
        call("extract", "{}")
        self.assertEqual(call.last_project, "2")
        call("critic", '{"candidates":[{}]}')
        self.assertEqual(router.calls, ["1/"+q.LITE, "1/"+q.SECOND, "2/"+q.LITE, "1/"+q.LARGE])

    def test_daily_budget_keeps_project_and_changes_model(self):
        router = q.Router(self.path, self.budget, {"1","2"}, fake)
        router.state["1/"+q.LITE] = dict(count=400, reset=time.time()+3600)
        router.reviewer("1")("extract", "{}")
        self.assertEqual(router.calls, ["1/"+q.SECOND])

    def test_model_limit_and_ambiguous_429_are_distinct(self):
        def send(project, model, data, budget):
            if model == q.LITE:
                payload = {"error":{"details":[{"violations":[{"quotaDimensions":{"model":model}}]}]}}
                raise HTTPError("https://example.org", 429, "", {}, io.BytesIO(json.dumps(payload).encode()))
            return fake(project,model,data,budget)
        router = q.Router(self.path, self.budget, {"1","2"}, send)
        router.reviewer("1")("extract", "{}")
        self.assertEqual(router.calls, ["1/"+q.LITE, "1/"+q.SECOND])
        for status in (429,401,403):
            def refuse(*args):
                raise HTTPError("https://example.org", status, "", {}, io.BytesIO(b"{}"))
            router = q.Router(self.root / str(status), self.budget, {"1","2"}, refuse)
            with self.assertRaisesRegex(q.Deferred, "http-"+str(status)):
                router.reviewer("1")("extract", "{}")
            self.assertEqual(len(router.calls), 1)

    def test_single_project_separates_models_and_decision_backup(self):
        def send(project, model, data, budget):
            if model == q.DECIDE:
                self.assertIsInstance(data["input"], str)
                raise TimeoutError
            if "supported" in str(data):
                return {"candidates":[{"content":{"parts":[{"text":'{"supported":true}'}]}}]}
            return fake("1" if model == q.LITE else "2",model,data,budget)
        router = q.Router(self.path, self.budget, {"1","2"}, send)
        router.available = {"2"}
        call = router.reviewer("1")
        call("extract", "{}")
        call("critic", '{"candidates":[{}]}')
        self.assertEqual(router.calls, ["2/"+q.LITE,"2/"+q.SECOND])
        self.assertEqual(router.screen("2", {"level":"full"}), "text-consistent")

    def test_valid_rejection_never_retried(self):
        def deny(*args):
            return {"candidates":[{"content":{"parts":[{"text":'{"approved":[]}'}]}}]}
        router = q.Router(self.path, self.budget, {"1","2"}, deny)
        result, _ = router.reviewer("1")("critic", '{"candidates":[{}]}')
        self.assertEqual(result, {"approved":[]})
        self.assertEqual(len(router.calls), 1)

    def test_max_three_attempts(self):
        def down(*args):
            raise TimeoutError
        router = q.Router(self.path, self.budget, {"1","2"}, down)
        with self.assertRaises(q.Deferred):
            router.reviewer("1")("extract", "{}")
        self.assertEqual(len(router.calls), 3)
