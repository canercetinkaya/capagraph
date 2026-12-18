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
            sources=[url],leads=[],terms=["device","usb"],attempts=[],label="Device Control")}
        pol={"docs.example.com":dict(tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        with patch.object(cr,"discover"),patch.object(cr.p,"_fetch_single_official_source") as fetch, patch.object(cr.pe,"extract_verified_facts") as llm:
            fetch.return_value=dict(access_status="ok",content_usage="facts_only",sha256="a",cleaned_text="device control usb")
            cr.run(cells,{}, {url:{product}},pol,1,cr.p.RuntimeBudget.from_environment(),[f"{product}|{node}|a|v1"])
            self.assertEqual(cells[product,node]["status"],"already_checked")
            cells[product,node].update(status="queued",attempts=[])
            fetch.return_value=dict(access_status="robots_disallowed")
            cr.run(cells,{}, {url:{product}},pol,1,cr.p.RuntimeBudget.from_environment(),[])
            self.assertEqual(cells[product,node]["status"],"source_blocked")
            llm.assert_not_called()

    def test_pdf_locator(self):
        quote = "The feature is included in the enterprise plan."
        loc = cr.locator("[PDF page 2] abc [PDF page 9] "+quote,quote)
        self.assertEqual(loc["pdfPage"],9)
        self.assertNotIn(quote,str(loc))
        self.assertIsNone(cr.locator("unrelated",quote))

    def test_full_inventory(self):
        import json
        scope=cr.guard.load_scoped_keys()
        facts=json.loads(cr.p.VERIFIED_FACTS_FILE.read_text())["facts"]
        products=cr.pe.read_products(cr.p.ROOT)
        rows=cr.make_plan(products,cr.pe.binding_index(products,cr.p.ROOT),cr.p.load_source_policies(),scope,facts)
        self.assertEqual(set(rows),scope-set(cr.guard.evaluate_snapshot(facts,scope)["resolved"]))
        for cell in rows.values():
            self.assertTrue(cell["question"] and cell["queries"])
            self.assertTrue(all(cr.source_kind(url) in {"technical","license","datasheet"} for url in cell["sources"]))

    def test_review_trace(self):
        url="https://docs.example.com/guide"
        node="test.group.feature"
        quote="Example Enterprise includes Device Control for removable USB devices."
        cells={("example",node):dict(status="queued",productId="example",capabilityNodeId=node,
            sources=[url],leads=[],terms=["device","usb"],attempts=[],label="Device Control")}
        pol={"docs.example.com":dict(tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        target=dict(access_status="ok",content_usage="facts_only",sha256="a",cleaned_text="[PDF page 4] "+quote,
                    vendor="example",url=url,checked_at="2026-12-18")
        claim=dict(nodeId=node,level="full",quote=quote,noteTr="Kurumsal sürüm USB kullanımını yönetir.",
                   noteEn="Administrators can govern removable media on this plan.")
        with patch.object(cr,"discover"),patch.object(cr.p,"_fetch_single_official_source",return_value=target), \
                patch.object(cr.pe,"sanitize_snapshot_for_publication",side_effect=lambda snapshot,*args:(snapshot,[])), \
                patch.object(cr,"call_structured_llm",side_effect=[({"facts":[claim]},"deepseek_flash"),({"approved":[0]},"groq_openai/gpt-oss-120b")]):
            rows,_,_=cr.run(cells,{"example":{"id":"example","name":"Example Enterprise"}},{url:{"example"}},pol,1,cr.p.RuntimeBudget.from_environment(),[])
            self.assertEqual(len(rows),1)
            self.assertEqual(cells["example",node]["locator"]["pdfPage"],4)

    def test_resume(self):
        import hashlib, json, tempfile
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            (root/"summary.json").write_text(json.dumps(dict(baselineSha256=hashlib.sha256(cr.p.VERIFIED_FACTS_FILE.read_bytes()).hexdigest())))
            old=dict(productId="x",capabilityNodeId="y",aliases=[],label="L",status="no_direct_evidence",
                     attempts=[dict(result="no_direct_evidence",digest="d")])
            (root/"ledger.json").write_text(json.dumps([old]))
            self.assertEqual(cr.resume({("x","y"):old},root),["x|y|d|v1"])
            self.assertFalse(cr.resume({("x","y"):dict(old,aliases=["new"])},root))
            (root/"summary.json").write_text('{"baselineSha256":"changed"}')
            with self.assertRaises(ValueError):
                cr.resume({},root)
