import sys
from pathlib import Path
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import gemini_review as g


class GeminiReview(unittest.TestCase):
    @patch.object(g,"call_structured_llm")
    def test_routing(self,call):
        for critic,good,bad,family in [(True,"google_flash","deepseek_flash","deepseek"),(False,"deepseek_flash","google_flash","google")]:
            for provider in (good,bad,"groq_model"):
                call.return_value=({"decision":"insufficient"},provider)
                self.assertEqual(g.evaluate({},None,critic)["decision"],"insufficient" if provider==good else "unavailable")
                self.assertEqual(call.call_args.kwargs["exclude_family"],family)

    def test_selection(self):
        item=dict(status="disagreement",groq=dict(decision="partial"))
        first=dict(status="validation_failed",groq=dict(decision="unavailable"))
        self.assertEqual(g.select([item,dict(status="manual_review"),first,dict(status="insufficient")]),[first,item])
