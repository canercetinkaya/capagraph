import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import resume_evidence as e


class QueueTests(unittest.TestCase):
    def setUp(self):
        self.host="www.example.com"
        self.policy={self.host:dict(vendorSlug="a",tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        self.blocked=set()

    def fetch(self,path):
        return e.get("https://"+self.host+path,dict(vendor="a"),self.policy,e.v.p.RuntimeBudget.from_environment(),self.blocked)

    @patch.object(e.v.p,"_fetch_single_official_source")
    def test_stop(self,f):
        f.return_value=dict(access_status="http_429")
        self.assertEqual(self.fetch("/one")[1],"http_429")
        self.assertFalse(f.call_args.kwargs["retry_transient"])
        self.assertEqual(self.fetch("/two")[1],"paused")
        f.assert_called_once()

    @patch.object(e.v.p,"_fetch_single_official_source")
    def test_non_text(self,f):
        self.assertEqual(self.fetch("/image.PNG?q=a")[1],"image_only")
        f.assert_not_called()

    @patch.object(e.v.p,"_fetch_single_official_source")
    def test_redirect(self,f):
        f.return_value=dict(access_status="ok",vendor="a",content_usage="facts_only",resolved_url="https://other.example.net/guide")
        self.assertEqual(self.fetch("/guide")[1],"policy_hold")
