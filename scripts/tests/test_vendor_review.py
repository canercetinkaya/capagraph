import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import vendor_browser as b
import vendor_review as r


class ReviewTests(unittest.TestCase):
    def test_isolation(self):
        u="https://www.example.com/help"
        p={"www.example.com":dict(vendorSlug="test",tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        def ok(url,method="GET",resource="script"):
            return b.eligible(url,u,method,resource,{"vendor":"test"},p)
        self.assertTrue(ok(u+"/app.js"))
        self.assertFalse(ok(u,"POST"))
        self.assertFalse(ok(u+"/login"))
        self.assertFalse(ok("https://other.example.com/app.js"))
        self.assertFalse(ok(u+"/page","GET","document"))
        self.assertFalse(ok(u,"GET","websocket"))
        p["www.example.com"]["vendorSlug"]="broadcom-symantec"
        self.assertFalse(b.eligible(u,u,"GET","document",dict(vendor="broadcom-symantec"),p))

    def test_independent(self):
        x=dict(url="a",decision="partial")
        self.assertEqual(r.verdict(x,x),"manual_review")
        self.assertEqual(r.verdict(x,dict(x,url="b")),"disagreement")
        self.assertEqual(r.verdict(x,dict(decision="invalid_quote")),"validation_failed")

    @patch.object(r,"router")
    def test_anchor(self,router):
        q="An exact claim of sufficient length from the guide."
        router.return_value=({"decision":"direct","quote":q,"section":0},"deepseek_flash")
        s=dict(url="u",start=19,digest="d",text="other")
        self.assertEqual(r.vote("extractor",dict(sections=[s]),None)["decision"],"invalid_quote")
        s["text"]="ab"+q
        result=r.vote("extractor",dict(sections=[s]),None)
        self.assertEqual(result["offset"],21)
        self.assertNotIn(q,str(result))
