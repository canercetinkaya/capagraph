#!/usr/bin/env python3
"""Unit tests for resilient failover in scripts/lib/discovery_and_embed.py."""
import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib import discovery_and_embed as dae


class _FakeResp:
    def __init__(self, payload: dict):
        self._raw = json.dumps(payload).encode("utf-8")

    def read(self, _n: int = -1) -> bytes:
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False


class DiscoveryAndEmbedTests(unittest.TestCase):
    def test_tavily_filters_to_allowed_hosts_only(self):
        fake = {
            "results": [
                {"url": "https://docs.crowdstrike.com/edr/overview"},
                {"url": "https://thirdparty-blog.example/crowdstrike-review"},
                {"url": "http://docs.crowdstrike.com/insecure"},
            ]
        }
        with mock.patch.dict(os.environ, {"TAVILY_API_KEY": "tvly-test"}, clear=False):
            with mock.patch("urllib.request.urlopen", return_value=_FakeResp(fake)):
                urls = dae.discover_official_urls_via_tavily("CrowdStrike Falcon", ["docs.crowdstrike.com"])
        self.assertEqual(urls, ["https://docs.crowdstrike.com/edr/overview"])

    def test_select_paragraphs_failover_cloudflare_to_gemini_to_lexical(self):
        paras = [
            "Marketing boilerplate about company culture and office locations worldwide.",
            "Endpoint DLP blocks unauthorized USB removable media and clipboard copy of sensitive files.",
            "Quarterly financial earnings report and investor relations calendar.",
            "Cloud DLP inspects Microsoft Teams messages and SharePoint documents for PII.",
        ]
        # 1. Cloudflare succeeds
        cf_resp = {"result": {"data": [[1.0, 0.0], [0.0, 1.0], [0.95, 0.05], [0.1, 0.9], [0.8, 0.2]]}}
        with mock.patch.dict(os.environ, {"CLOUDFLARE_ACCOUNT_ID": "acc", "CLOUDFLARE_API_TOKEN": "tok"}, clear=False):
            with mock.patch("urllib.request.urlopen", return_value=_FakeResp(cf_resp)):
                top, provider = dae.select_relevant_paragraphs("Endpoint DLP USB block", paras, top_k=2)
        self.assertEqual(provider, "cloudflare_bge_m3")
        self.assertIn("USB removable media", top[0])

        # 2. Cloudflare fails -> Gemini Embedding takes over
        gem_resp = {"embeddings": [{"values": v} for v in cf_resp["result"]["data"]]}
        with mock.patch.dict(
            os.environ,
            {"CLOUDFLARE_ACCOUNT_ID": "acc", "CLOUDFLARE_API_TOKEN": "tok", "GEMINI_API_KEY": "gkey"},
            clear=False,
        ):
            with mock.patch(
                "urllib.request.urlopen",
                side_effect=[RuntimeError("CF 429"), _FakeResp(gem_resp)],
            ):
                top, provider = dae.select_relevant_paragraphs("Endpoint DLP USB block", paras, top_k=2)
        self.assertEqual(provider, "gemini_embedding")
        self.assertIn("USB removable media", top[0])

        # 3. Both cloud embedders fail -> Deterministic lexical fallback takes over seamlessly
        with mock.patch.dict(
            os.environ,
            {"CLOUDFLARE_ACCOUNT_ID": "", "CLOUDFLARE_API_TOKEN": "", "GEMINI_API_KEY": "", "GEMINI_API_KEY_2": ""},
            clear=False,
        ):
            top, provider = dae.select_relevant_paragraphs("Endpoint DLP USB block", paras, top_k=2)
        self.assertEqual(provider, "deterministic_lexical_fallback")
        self.assertIn("USB removable media", top[0])


if __name__ == "__main__":
    unittest.main()
