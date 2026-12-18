import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import cell_research as cr


class CellResearchTests(unittest.TestCase):
    def test_leads(self):
        for url in ("https://www.sec.gov/Archives/guide.pdf","https://example.com/blog/admin-guide",
                    "https://example.com/enterprise"):
            self.assertEqual(cr.source_kind(url),"lead")
        self.assertEqual(cr.source_kind("https://docs.example.com/admin"),"technical")
        self.assertEqual(cr.source_kind("https://example.com/licensing.pdf"),"license")
        self.assertEqual(cr.source_kind("http://example.com/guide"),"invalid")

    def test_metadata_only(self):
        policy = dict(tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="metadata_link_only")
        self.assertFalse(cr.allowed("https://docs.example.com/admin",{"docs.example.com":policy}))

    def test_missing_critic(self):
        self.assertEqual(cr.reason({"candidateOntologyIds":["x"]},None,"x"),"critic_unavailable")
        self.assertEqual(cr.reason({},None,"x"),"extractor_unavailable")

    def test_critic_rejection(self):
        self.assertEqual(cr.reason({"criticRejected":1,"rejectedOntologyIds":["x"]},"deepseek_flash","x"),"critic_rejected")
        self.assertEqual(cr.reason({},"deepseek_flash","x"),"no_direct_evidence")

    @patch.object(cr,"call_structured_llm",return_value=({"approved":[0]},"deepseek_flash"))
    def test_same_model_cannot_approve(self,call):
        self.assertIsNone(cr.router("s","u",role="critic")[0])

    def test_history_and_block(self):
        url="https://docs.example.com/guide"
        product="example"
        node="test.group.feature"
        cells={(product,node):dict(status="queued",productId=product,capabilityNodeId=node,
            sources=[url],leads=[],terms=["device","control"],attempts=[],label="Device Control")}
        pol={"docs.example.com":dict(tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        with patch.object(cr,"discover"),patch.object(cr.p,"_fetch_single_official_source") as fetch, patch.object(cr.pe,"extract_verified_facts") as llm:
            fetch.return_value=dict(access_status="ok",content_usage="facts_only",sha256="a",cleaned_text="device control")
            cr.run(cells,{}, {url:{product}},pol,1,cr.p.RuntimeBudget.from_environment(),[f"{product}|{node}|a|v1"])
            self.assertEqual(cells[product,node]["status"],"already_checked")
            cells[product,node].update(status="queued",attempts=[])
            fetch.return_value=dict(access_status="robots_disallowed")
            cr.run(cells,{}, {url:{product}},pol,1,cr.p.RuntimeBudget.from_environment(),[])
            self.assertEqual(cells[product,node]["status"],"source_blocked")
            llm.assert_not_called()
