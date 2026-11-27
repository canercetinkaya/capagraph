#!/usr/bin/env python3
"""
Capagraph Best Price-Performance Multi-Provider LLM Router (scripts/lib/llm_router.py)

Provider Priority (Zero-Cost / Highest ROI First):
  1. GitHub Models API (models.inference.ai.azure.com -> gpt-4o-mini) using built-in
     GITHUB_TOKEN in GitHub Actions ($0 extra cost, zero manual key management).
  2. Google Gemini API (generativelanguage.googleapis.com -> gemini-2.5-flash) via
     GEMINI_API_KEY (ultra-fast, massive context, AI Pro friendly).
  3. Azure OpenAI Service via AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_API_KEY (MCT credit).
  4. Deterministic Rule-Based Fallback (never crashes when offline or in air-gapped CI).
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.error
import urllib.request
from typing import Any


def detect_active_provider() -> str:
    if os.getenv("AZURE_OPENAI_ENDPOINT") and os.getenv("AZURE_OPENAI_API_KEY"):
        return "azure_openai"
    if os.getenv("GEMINI_API_KEY"):
        return "google_gemini_flash"
    if os.getenv("GITHUB_MODELS_TOKEN") or os.getenv("GITHUB_TOKEN"):
        return "github_models_gpt4o_mini"
    return "deterministic_extractive_fallback"


def _log_provider_error(provider: str, exc: Exception) -> None:
    if isinstance(exc, urllib.error.HTTPError):
        body_preview = ""
        try:
            body_preview = exc.read(240).decode("utf-8", errors="replace").replace("\n", " ").strip()
        except Exception:
            pass
        print(f"[llm_router] {provider} HTTP {exc.code}: {body_preview}", file=sys.stderr)
    else:
        print(f"[llm_router] {provider} {type(exc).__name__}: {str(exc)[:180]}", file=sys.stderr)


def _extract_json_object(raw_text: str) -> dict[str, Any] | None:
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        obj = json.loads(cleaned)
        return obj if isinstance(obj, dict) else None
    except Exception:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            try:
                obj = json.loads(match.group(0))
                return obj if isinstance(obj, dict) else None
            except Exception:
                return None
    return None


def call_structured_llm(system_prompt: str, user_prompt: str, timeout_sec: int = 45) -> tuple[dict[str, Any] | None, str]:
    """
    Calls the highest-ROI available LLM with temperature=0.0 and strict JSON output.
    Returns (parsed_json_dict_or_None, provider_used).
    """
    # 1. Azure OpenAI (when explicitly configured on MCT / Production)
    az_endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "").rstrip("/")
    az_key = os.getenv("AZURE_OPENAI_API_KEY", "")
    az_deploy = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o-mini")
    if az_endpoint and az_key:
        url = f"{az_endpoint}/openai/deployments/{az_deploy}/chat/completions?api-version=2024-08-01-preview"
        payload = {
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.0,
            "response_format": {"type": "json_object"},
        }
        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "api-key": az_key},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                return parsed, "azure_openai"
        except Exception as exc:
            _log_provider_error("azure_openai", exc)

    # 2. Google Gemini Flash (gemini-3.8-flash -> gemini-flash-latest -> gemini-2.5-flash)
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    if gemini_key:
        gemini_models = [
            m.strip()
            for m in os.getenv("GEMINI_MODEL", "gemini-3.8-flash,gemini-flash-latest,gemini-2.5-flash").split(",")
            if m.strip()
        ]
        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.0,
                "responseMimeType": "application/json",
            },
        }
        for gemini_model in gemini_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent?key={gemini_key}"
            try:
                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                content = body["candidates"][0]["content"]["parts"][0]["text"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    return parsed, f"google_{gemini_model.replace('-', '_')}"
            except Exception as exc:
                _log_provider_error(f"google_gemini({gemini_model})", exc)
                continue

    # 3. GitHub Models API (openai/gpt-4o-mini — $0 native inside GitHub Actions via GITHUB_TOKEN!)
    gh_token = os.getenv("GITHUB_MODELS_TOKEN") or os.getenv("GITHUB_TOKEN", "")
    if gh_token:
        for gh_url, gh_model in [
            ("https://models.github.ai/inference/chat/completions", "openai/gpt-4o-mini"),
            ("https://models.inference.ai.azure.com/chat/completions", "gpt-4o-mini"),
        ]:
            payload = {
                "model": gh_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.0,
                "response_format": {"type": "json_object"},
            }
            try:
                req = urllib.request.Request(
                    gh_url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {gh_token}",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    return parsed, "github_models_gpt4o_mini"
            except Exception as exc:
                _log_provider_error(f"github_models({gh_model})", exc)
                continue

    return None, "deterministic_extractive_fallback"
