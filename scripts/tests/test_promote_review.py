import hashlib
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import promote_review as p


class PromotionTest(unittest.TestCase):
    def test_guard(self):
        s=dict(netDelta=1,lostTotal=0,keptUrlChanged=0,keptDigestChanged=0,keptLevelChanged=0,candidateConflicts=0)
        self.assertTrue(p.passes(dict(allowed=True,summary=s),1))
        self.assertFalse(p.passes(dict(allowed=True,summary=dict(s,netDelta=0)),0))
        self.assertFalse(p.passes(dict(allowed=True,summary=dict(s,lostTotal=1)),1))
        self.assertFalse(p.passes(dict(allowed=False,summary=s),1))

    def test_binding(self):
        text="sample text with enough characters for supporting evidence"
        a=dict(provider="deepseek_flash",digest="abc",url="https://example.com",decision="partial",
               supportedChecks=[0],offset=0,quoteHash=hashlib.sha256(text.encode()).hexdigest())
        row=dict(deepseek=a,groq=dict(a,provider="groq_test"),node="test",label="a",checks=["a"],
                 status="manual_review",sources=[dict(start=0,url=a["url"],digest="abc")])
        self.assertTrue(p.agreement(row))
        self.assertTrue(p.anchored(text,a))
        self.assertFalse(p.anchored("changed "+text,a))
        self.assertFalse(p.agreement(dict(row,groq=a)))
        self.assertFalse(p.agreement(dict(row,groq=dict(row["groq"],digest="other"))))
