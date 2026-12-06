#!/usr/bin/env python3
"""Unit tests for multi-provider structured LLM router (Anthropic, OpenAI, xAI, Gemini, fallback)."""

from __future__ import annotations

import io
import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from lib.llm_router import _extract_json_object, call_structured_llm, detect_active_provider  # noqa: E402


class _FakeHttpResponse:
    def __init__(self, payload: dict):
        self._buf = io.BytesIO(json.dumps(payload).encode("utf-8"))

    def read(self, size: int = -1) -> bytes:
        return self._buf.read(size)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


class TestLlmRouter(unittest.TestCase):
    _CLEAN_ENV = {
        "ANTHROPIC_API_KEY": "",
        "ANTHROPIC_PRIMARY": "",
        "OPENAI_API_KEY": "",
        "OPENAI_PRIMARY": "",
        "XAI_API_KEY": "",
        "XAI_PRIMARY": "",
        "GEMINI_API_KEY": "",
        "GEMINI_API_KEY_2": "",
        "GEMINI_API_KEY_3": "",
        "GEMINI_API_KEYS": "",
        "AZURE_OPENAI_ENDPOINT": "",
        "AZURE_OPENAI_API_KEY": "",
    }

    def test_detect_active_provider_priority_and_fallback(self) -> None:
        with mock.patch.dict(os.environ, self._CLEAN_ENV, clear=False):
            self.assertEqual(detect_active_provider(), "deterministic_extractive_fallback")

        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "ANTHROPIC_API_KEY": "sk-ant-test", "GEMINI_API_KEY": "gem-test", "ANTHROPIC_PRIMARY": "1"},
            clear=False,
        ):
            self.assertEqual(detect_active_provider(), "anthropic_claude")

        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "OPENAI_API_KEY": "sk-proj-test", "GEMINI_API_KEY": "gem-test", "OPENAI_PRIMARY": "1"},
            clear=False,
        ):
            self.assertEqual(detect_active_provider(), "openai")

        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "XAI_API_KEY": "xai-test", "GEMINI_API_KEY": "gem-test", "XAI_PRIMARY": "1"},
            clear=False,
        ):
            self.assertEqual(detect_active_provider(), "xai_grok")

    def test_extract_json_object_handles_fenced_blocks(self) -> None:
        raw = "```json\n{\"status\": \"full\", \"confidence\": 0.96}\n```"
        self.assertEqual(_extract_json_object(raw), {"status": "full", "confidence": 0.96})

    def test_anthropic_messages_api_routing(self) -> None:
        fake_body = {
            "id": "msg_01",
            "content": [{"type": "text", "text": "{\"approved\": true, \"provider\": \"claude\"}"}],
        }
        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "ANTHROPIC_API_KEY": "sk-ant-test", "ANTHROPIC_MODEL": "claude-sonnet-4-5"},
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResponse(fake_body)) as mocked_open:
            parsed, provider = call_structured_llm("sys", "usr")
            self.assertEqual(parsed, {"approved": True, "provider": "claude"})
            self.assertEqual(provider, "anthropic_claude_sonnet_4_5")
            req = mocked_open.call_args[0][0]
            self.assertEqual(req.full_url, "https://api.anthropic.com/v1/messages")

    def test_openai_and_xai_routing(self) -> None:
        oai_body = {"choices": [{"message": {"content": "{\"approved\": true, \"provider\": \"openai\"}"}}]}
        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "OPENAI_API_KEY": "sk-proj-test", "OPENAI_MODEL": "gpt-4o-mini"},
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResponse(oai_body)) as mocked_open:
            parsed, provider = call_structured_llm("sys", "usr")
            self.assertEqual(parsed, {"approved": True, "provider": "openai"})
            self.assertEqual(provider, "openai_gpt_4o_mini")
            self.assertEqual(mocked_open.call_args[0][0].full_url, "https://api.openai.com/v1/chat/completions")

        xai_body = {"choices": [{"message": {"content": "{\"approved\": true, \"provider\": \"xai\"}"}}]}
        with mock.patch.dict(
            os.environ,
            {**self._CLEAN_ENV, "XAI_API_KEY": "xai-test", "XAI_MODEL": "grok-4-latest"},
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResponse(xai_body)) as mocked_open:
            parsed, provider = call_structured_llm("sys", "usr")
            self.assertEqual(parsed, {"approved": True, "provider": "xai"})
            self.assertEqual(provider, "xai_grok_4_latest")
            self.assertEqual(mocked_open.call_args[0][0].full_url, "https://api.x.ai/v1/chat/completions")


if __name__ == "__main__":
    unittest.main()
