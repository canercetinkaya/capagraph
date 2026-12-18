"""Positive browser control with no network access."""
import io
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import vendor_browser as b


@unittest.skipUnless(os.environ.get("TEST_RENDER")=="1","Chrome integration test")
class RenderTests(unittest.TestCase):
    def test_dynamic_public_guide(self):
        from playwright.sync_api import sync_playwright
        url="https://docs.example.com/guide"
        policies={"docs.example.com":dict(vendorSlug="test",tosReviewed=True,robotsTxtAllowed=True,contentUsagePolicy="facts_only")}
        def response(req,timeout):
            content={url:b'<body><script src="/guide.js"></script><script src="https://other.example.net/forbidden.js"></script></body>',
                     url+".js":b'document.body.innerText="Managed device configuration with approved policy. ".repeat(12)'}
            body=io.BytesIO(content[req.full_url])
            body.headers={"Content-Type":"text/html" if req.full_url==url else "application/javascript"}
            return body
        with sync_playwright() as pw,patch.object(b,"assert_public_https_url"),patch.object(b.v.p,"check_live_robots_txt",return_value=True),patch.object(b.urllib.request,"build_opener") as op:
            op.return_value.open.side_effect=response
            browser=pw.chromium.launch(channel="chrome",headless=True,proxy={"server":"http://127.0.0.1:1"})
            state,text=b.render(browser,url,dict(vendor="test"),policies,b.v.p.RuntimeBudget.from_environment(),{})
            browser.close()
            self.assertIn("Managed device configuration",text)
            self.assertEqual(state["status"],"rendered")
            self.assertEqual(op.return_value.open.call_count,2)
            self.assertGreaterEqual(state["blocked"],1)
