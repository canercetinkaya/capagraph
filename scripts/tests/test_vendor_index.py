import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import vendor_index as v


class VendorTest(unittest.TestCase):
    def test_page_boundary(self):
        rows=list(v.chunks("[PDF page 1] browser [PDF page 2] isolation"))
        self.assertFalse(any("browser isolation" in row[-1] for row in rows))
        self.assertEqual(rows[-1][1],2)

    def test_vendor_scope(self):
        pol={"docs.example.com":dict(vendorSlug="a",tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        url="https://docs.example.com/guide"
        self.assertTrue(v.permitted(url,{"vendor":"a"},pol))
        self.assertFalse(v.permitted(url,{"vendor":"b"},pol))
        self.assertFalse(v.permitted(url.replace("guide","blog/guide"),{"vendor":"a"},pol))

    def test_matching(self):
        c=dict(aliases=["remote browser isolation"],label="RBI",terms=["browser","isolation"])
        self.assertFalse(v.score(c,{"browser"},"browser"))
        self.assertGreater(v.score(c,{"browser","isolation"},"remote browser isolation"),5)

    @patch.object(v.p,"_fetch_single_official_source")
    def test_outside_registry(self,fetch):
        r=v.scan("p",dict(vendor="v",urls=["https://unknown.example/guide"]),[],{},v.p.RuntimeBudget.from_environment(),True)
        fetch.assert_not_called()
        self.assertEqual(r["counts"],{"policy_review":1})

    def test_review_excludes_non_documents(self):
        docs=[dict(url="a",resolved="https://support.example.com/us",status="indexed"),
              dict(url="b",resolved="https://support.example.com/support-content-notification/news",status="indexed")]
        result=v.review_scope(dict(documents=docs,cells=[dict(matches=[dict(url="a"),dict(url="b")])]))
        self.assertEqual(result["matched"],0)
        self.assertEqual(result["counts"],{"generic_redirect":1,"announcement":1})
