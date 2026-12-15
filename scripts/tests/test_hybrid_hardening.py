#!/usr/bin/env python3
"""Integration tests for Capagraph Hybrid Evidence Pipeline Final Hardening (P0-1..P0-4, P1-5)."""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib import llm_router
from lib import product_evidence as pe


class HybridHardeningTests(unittest.TestCase):
    def setUp(self):
        llm_router._CIRCUIT_OPEN_UNTIL.clear()
        llm_router._ROUTER_TELEMETRY.clear()

    def test_p0_3_disable_paid_providers_blocks_primary_and_azure(self):
        env = {
            "DISABLE_PAID_PROVIDERS": "1",
            "OPENAI_PRIMARY": "1",
            "OPENAI_API_KEY": "sk-test",
            "ANTHROPIC_PRIMARY": "1",
            "ANTHROPIC_API_KEY": "sk-ant-test",
            "XAI_PRIMARY": "1",
            "XAI_API_KEY": "xai-test",
            "AZURE_OPENAI_ENDPOINT": "https://example.openai.azure.com",
            "AZURE_OPENAI_API_KEY": "az-test",
            "GEMINI_API_KEY": "",
            "GEMINI_API_KEY_2": "",
            "GROQ_API_KEY": "",
            "OPENROUTER_API_KEY": "",
        }
        with mock.patch.dict(os.environ, env, clear=False):
            with mock.patch("urllib.request.urlopen") as m_open:
                parsed, provider = llm_router.call_structured_llm("sys", "usr")
        self.assertIsNone(parsed)
        self.assertEqual(provider, "deterministic_extractive_fallback")
        m_open.assert_not_called()

    def test_p0_4_exclude_family_enforces_independent_critic(self):
        # Only Gemini key configured -> if exclude_family="google", Critic must NOT self-approve!
        env = {
            "DISABLE_PAID_PROVIDERS": "1",
            "GEMINI_API_KEY": "gem-test",
            "GEMINI_API_KEY_2": "",
            "GROQ_API_KEY": "",
            "OPENROUTER_API_KEY": "",
        }
        with mock.patch.dict(os.environ, env, clear=False):
            with mock.patch("urllib.request.urlopen") as m_open:
                parsed, provider = llm_router.call_structured_llm(
                    "critic sys", "critic usr", role="critic", exclude_family="google"
                )
        self.assertIsNone(parsed)
        self.assertEqual(provider, "deterministic_extractive_fallback")
        m_open.assert_not_called()

    def test_p0_1_passage_tuple_ranking_preserves_offsets_and_documentPassages(self):
        # Build a source with >10 passages so select_relevant_paragraphs triggers
        blocks = [f"Paragraph {i}: generic enterprise platform overview text for filler number {i}." for i in range(12)]
        blocks[7] = "Endpoint DLP blocks unauthorized USB removable media copying of sensitive files."
        source = "\n\n".join(blocks)
        target = {
            "url": "https://docs.example.com/dlp",
            "cleaned_text": source,
            "vendor": "example",
            "sha256": "a" * 64,
            "checked_at": "2026-12-15T12:00:00Z",
        }
        product = {"id": "example-dlp", "name": "Example DLP"}
        nodes = {"data_security.endpoint_dlp.usb_block": "USB Device Control"}

        seen_payloads = []
        seen_roles = []

        def fake_call(sys_prompt, usr_prompt, **kwargs):
            seen_roles.append((kwargs.get("role", "extractor"), kwargs.get("exclude_family")))
            if kwargs.get("role") == "critic":
                return {"approved": [0]}, "groq_openai_gpt_oss_120b"
            seen_payloads.append(json.loads(usr_prompt))
            return {
                "facts": [{
                    "nodeId": "data_security.endpoint_dlp.usb_block",
                    "level": "full",
                    "quote": "Endpoint DLP blocks unauthorized USB removable media copying of sensitive files.",
                    "noteTr": "Example DLP, yetkisiz USB çıkarılabilir medya dosya kopyalamasını engeller.",
                    "noteEn": "Example DLP blocks unauthorized USB removable media copying of sensitive files.",
                }]
            }, "google_gemini_3.1_flash_lite_preview"

        records, provider, counts, _ = pe.extract_verified_facts(
            target, product, nodes, fake_call, lambda _n, _s: True
        )
        self.assertEqual(len(seen_payloads), 1)
        self.assertIn("documentPassages", seen_payloads[0])
        self.assertNotIn("passages", seen_payloads[0])
        self.assertEqual(len(records), 1)
        self.assertEqual(seen_roles[1], ("critic", "google"))

    def test_p1_5_flush_router_telemetry_writes_json_and_summary(self):
        llm_router._record_telemetry("gemini:3.1-flash-lite:k1", "success", prompt_tokens=120, completion_tokens=45)
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "telemetry.json"
            summary_path = Path(tmp) / "summary.md"
            data = llm_router.flush_router_telemetry(str(json_path), str(summary_path))
            self.assertTrue(json_path.exists())
            self.assertTrue(summary_path.exists())
            self.assertIn("gemini:3.1-flash-lite:k1", summary_path.read_text(encoding="utf-8"))
            self.assertIn("days", data)


if __name__ == "__main__":
    unittest.main()
