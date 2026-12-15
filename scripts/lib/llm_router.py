#!/usr/bin/env python3
"""
Capagraph Multi-Provider Structured LLM Router (scripts/lib/llm_router.py)

Supports zero-dependency structured JSON routing and cross-family Critic verification across:
  - Anthropic Claude Messages API (https://api.anthropic.com/v1/messages) via ANTHROPIC_API_KEY
  - OpenAI Chat Completions API (https://api.openai.com/v1/chat/completions) via OPENAI_API_KEY
  - xAI Grok API (https://api.x.ai/v1/chat/completions) via XAI_API_KEY
  - Azure OpenAI Service via AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_API_KEY
  - Google Gemini API (generativelanguage.googleapis.com) via GEMINI_API_KEY
  - Deterministic Rule-Based Fallback (never crashes when offline or in air-gapped CI)
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired, read_response
from lib.safe_http import redact_secrets

_SAFE_MODEL_SLUG_RE = re.compile(r"^[a-zA-Z0-9._-]+$")
_MAX_LLM_RESPONSE_BYTES = 2_000_000


def detect_active_provider() -> str:
    if os.getenv("ANTHROPIC_API_KEY") and os.getenv("ANTHROPIC_PRIMARY") == "1":
        return "anthropic_claude"
    if os.getenv("OPENAI_API_KEY") and os.getenv("OPENAI_PRIMARY") == "1":
        return "openai"
    if os.getenv("XAI_API_KEY") and os.getenv("XAI_PRIMARY") == "1":
        return "xai_grok"
    if os.getenv("AZURE_OPENAI_ENDPOINT") and os.getenv("AZURE_OPENAI_API_KEY"):
        return "azure_openai"
    if os.getenv("GEMINI_API_KEY"):
        return "google_gemini_hybrid"
    if os.getenv("GROQ_API_KEY"):
        return "groq_gpt_oss"
    if os.getenv("OPENROUTER_API_KEY"):
        return "openrouter_free"
    if os.getenv("ANTHROPIC_API_KEY"):
        return "anthropic_claude"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    if os.getenv("XAI_API_KEY"):
        return "xai_grok"
    return "deterministic_extractive_fallback"


def _log_provider_error(provider: str, exc: Exception, *, include_body: bool = True) -> None:
    if isinstance(exc, urllib.error.HTTPError):
        body_preview = ""
        if include_body:
            try:
                body_preview = exc.read(240).decode("utf-8", errors="replace").replace("\n", " ").strip()
            except Exception:
                pass
        exc.close()
        safe_preview = redact_secrets(body_preview)
        print(f"[llm_router] {provider} HTTP {exc.code}: {safe_preview}", file=sys.stderr)
    else:
        safe_msg = redact_secrets(str(exc))[:180]
        print(f"[llm_router] {provider} {type(exc).__name__}: {safe_msg}", file=sys.stderr)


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


_GEMINI_KEY_LAST_TS: dict[int, float] = {}
_GEMINI_KEY_CURSOR = 0
_CIRCUIT_OPEN_UNTIL: dict[str, float] = {}
_ROUTER_TELEMETRY: dict[str, dict[str, int]] = {}


def _record_telemetry(slot: str, outcome: str, *, prompt_tokens: int = 0, completion_tokens: int = 0) -> None:
    bucket = _ROUTER_TELEMETRY.setdefault(
        slot,
        {"success": 0, "http_429": 0, "http_503": 0, "timeout": 0, "other_error": 0, "prompt_tokens": 0, "completion_tokens": 0},
    )
    bucket[outcome] = bucket.get(outcome, 0) + 1
    if prompt_tokens:
        bucket["prompt_tokens"] += int(prompt_tokens)
    if completion_tokens:
        bucket["completion_tokens"] += int(completion_tokens)


def get_router_telemetry() -> dict[str, dict[str, int]]:
    return {k: dict(v) for k, v in _ROUTER_TELEMETRY.items()}


def provider_family(provider_name: str | None) -> str:
    if not provider_name:
        return "unknown"
    low = provider_name.lower()
    if low.startswith("google_") or low.startswith("gemini") or low.startswith("gemma"):
        return "google"
    if low.startswith("groq_"):
        return "groq"
    if low.startswith("openrouter_"):
        return "openrouter"
    if low.startswith("anthropic"):
        return "anthropic"
    if low.startswith("openai") or low.startswith("azure_openai"):
        return "openai"
    if low.startswith("xai"):
        return "xai"
    return low


def flush_router_telemetry(output_path: str | None = None, step_summary_path: str | None = None) -> dict[str, Any]:
    """Persist daily provider telemetry JSON and optionally append a Markdown table to GITHUB_STEP_SUMMARY."""
    from datetime import datetime, timezone
    from pathlib import Path

    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    snapshot = get_router_telemetry()
    out_file = Path(output_path) if output_path else Path(__file__).resolve().parents[2] / "db" / "router_daily_telemetry.json"
    existing: dict[str, Any] = {}
    if out_file.exists():
        try:
            existing = json.loads(out_file.read_text(encoding="utf-8"))
        except Exception:
            existing = {}
    days = existing.setdefault("days", {})
    day_bucket = days.setdefault(day, {})
    for slot, stats in snapshot.items():
        cur = day_bucket.setdefault(
            slot,
            {"success": 0, "http_429": 0, "http_503": 0, "timeout": 0, "other_error": 0, "prompt_tokens": 0, "completion_tokens": 0},
        )
        for k, v in stats.items():
            cur[k] = cur.get(k, 0) + int(v)
    existing["updatedAt"] = datetime.now(timezone.utc).isoformat()
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    summary_target = step_summary_path or os.getenv("GITHUB_STEP_SUMMARY", "").strip()
    if summary_target and snapshot:
        lines = [
            "### Capagraph Hybrid LLM Router Telemetry",
            "| Slot | Success | 429 | 503 | Timeout | Other | Prompt Tokens | Completion Tokens |",
            "|---|---:|---:|---:|---:|---:|---:|---:|",
        ]
        for slot, st in sorted(snapshot.items()):
            lines.append(
                f"| `{slot}` | {st['success']} | {st['http_429']} | {st['http_503']} | "
                f"{st['timeout']} | {st['other_error']} | {st['prompt_tokens']} | {st['completion_tokens']} |"
            )
        try:
            with open(summary_target, "a", encoding="utf-8") as sf:
                sf.write("\n".join(lines) + "\n\n")
        except Exception:
            pass
    return existing


def _is_circuit_open(slot: str) -> bool:
    until = _CIRCUIT_OPEN_UNTIL.get(slot, 0.0)
    return until > time.monotonic()


def _trip_circuit(slot: str, cooldown_sec: float) -> None:
    _CIRCUIT_OPEN_UNTIL[slot] = time.monotonic() + cooldown_sec


def _collect_gemini_keys() -> list[str]:
    keys: list[str] = []
    for env_name in ("GEMINI_API_KEY", "GEMINI_API_KEY_2", "GEMINI_API_KEY_3"):
        val = os.getenv(env_name, "").strip()
        if val and val not in keys:
            keys.append(val)
    extra = os.getenv("GEMINI_API_KEYS", "")
    for item in extra.split(","):
        val = item.strip()
        if val and val not in keys:
            keys.append(val)
    return keys


def _is_valid_https_endpoint(raw_url: str) -> bool:
    parsed = urllib.parse.urlparse(raw_url)
    return parsed.scheme == "https" and bool(parsed.hostname) and not parsed.username and not parsed.password


def call_structured_llm(system_prompt: str, user_prompt: str, timeout_sec: int = 45, *,
                        budget: RuntimeBudget | None = None,
                        role: str = "extractor",
                        exclude_family: str | None = None) -> tuple[dict[str, Any] | None, str]:
    """
    Calls the active structured LLM with temperature=0.0 and strict JSON output.
    - role="extractor": Hybrid Gemini (3.1 Flash Lite / 2.5 Flash Lite / Gemma 4 / 3 Flash) -> Groq -> OpenRouter
    - role="critic": Independent cross-family preference: Groq (GPT-OSS) -> OpenRouter -> Hybrid Gemini
    - exclude_family: enforces cross-family independence (e.g., exclude_family="google" when Gemini extracted).
    - DISABLE_PAID_PROVIDERS=1 blocks ALL paid providers (Anthropic, OpenAI, xAI, Azure OpenAI, including PRIMARY overrides).
    Returns (parsed_json_dict_or_None, provider_used).
    """
    global _GEMINI_KEY_CURSOR
    sleep = budget.sleep if budget is not None else time.sleep

    def read_json(req):
        timeout = budget.timeout(timeout_sec) if budget is not None else timeout_sec
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(read_response(resp, _MAX_LLM_RESPONSE_BYTES, budget).decode("utf-8"))

    def _try_anthropic_claude() -> tuple[dict[str, Any] | None, str] | None:
        anthropic_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
        if not anthropic_key:
            return None
        raw_model = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5").strip() or "claude-sonnet-4-5"
        anthropic_model = raw_model if _SAFE_MODEL_SLUG_RE.match(raw_model) else "claude-sonnet-4-5"
        payload = {
            "model": anthropic_model,
            "max_tokens": 2048,
            "temperature": 0.0,
            "system": f"{system_prompt}\n\nReturn STRICT valid JSON object only without markdown prose.",
            "messages": [{"role": "user", "content": user_prompt}],
        }
        try:
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": anthropic_key,
                    "anthropic-version": "2023-06-01",
                    "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                },
                method="POST",
            )
            body = read_json(req)
            blocks = body.get("content") or []
            text_parts = [b.get("text", "") for b in blocks if isinstance(b, dict) and b.get("type") == "text"]
            content = "\n".join(text_parts) if text_parts else str(blocks[0].get("text", "") if blocks else "")
            parsed = _extract_json_object(content)
            if parsed is not None:
                return parsed, f"anthropic_{anthropic_model.replace('-', '_')}"
        except RuntimeBudgetExpired:
            raise
        except Exception as exc:
            _log_provider_error(f"anthropic_claude({anthropic_model})", exc, include_body=budget is None)
        return None

    def _try_openai_direct() -> tuple[dict[str, Any] | None, str] | None:
        openai_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not openai_key:
            return None
        raw_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        openai_model = raw_model if _SAFE_MODEL_SLUG_RE.match(raw_model) else "gpt-4o-mini"
        payload = {
            "model": openai_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.0,
            "response_format": {"type": "json_object"},
        }
        try:
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {openai_key}",
                    "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                },
                method="POST",
            )
            body = read_json(req)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                return parsed, f"openai_{openai_model.replace('-', '_')}"
        except RuntimeBudgetExpired:
            raise
        except Exception as exc:
            _log_provider_error(f"openai({openai_model})", exc, include_body=budget is None)
        return None

    def _try_xai_grok() -> tuple[dict[str, Any] | None, str] | None:
        xai_key = os.getenv("XAI_API_KEY", "").strip()
        if not xai_key:
            return None
        raw_xai_model = os.getenv("XAI_MODEL", "grok-4-latest").strip() or "grok-4-latest"
        xai_model = raw_xai_model if _SAFE_MODEL_SLUG_RE.match(raw_xai_model) else "grok-4-latest"
        payload = {
            "model": xai_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.0,
            "response_format": {"type": "json_object"},
        }
        try:
            req = urllib.request.Request(
                "https://api.x.ai/v1/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {xai_key}",
                    "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                },
                method="POST",
            )
            body = read_json(req)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                return parsed, f"xai_{xai_model.replace('-', '_')}"
        except RuntimeBudgetExpired:
            raise
        except Exception as exc:
            _log_provider_error(f"xai_grok({xai_model})", exc, include_body=budget is None)
        return None

    paid_allowed = os.getenv("DISABLE_PAID_PROVIDERS") != "1"
    if paid_allowed and os.getenv("ANTHROPIC_PRIMARY") == "1" and exclude_family != "anthropic":
        ant_res = _try_anthropic_claude()
        if ant_res is not None:
            return ant_res

    if paid_allowed and os.getenv("OPENAI_PRIMARY") == "1" and exclude_family != "openai":
        oai_res = _try_openai_direct()
        if oai_res is not None:
            return oai_res

    if paid_allowed and os.getenv("XAI_PRIMARY") == "1" and exclude_family != "xai":
        xai_res = _try_xai_grok()
        if xai_res is not None:
            return xai_res

    # 1. Azure OpenAI / Microsoft Foundry (when explicitly configured and paid providers allowed)
    az_endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "").strip().rstrip("/")
    az_key = os.getenv("AZURE_OPENAI_API_KEY", "").strip()
    az_deploy = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o-mini").strip()
    if (
        paid_allowed
        and exclude_family != "openai"
        and az_endpoint
        and az_key
        and _is_valid_https_endpoint(az_endpoint)
        and _SAFE_MODEL_SLUG_RE.match(az_deploy)
    ):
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
            body = read_json(req)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                return parsed, "azure_openai"
        except RuntimeBudgetExpired:
            raise
        except Exception as exc:
            _log_provider_error("azure_openai", exc, include_body=budget is None)

    def _try_groq() -> tuple[dict[str, Any] | None, str] | None:
        groq_key = os.getenv("GROQ_API_KEY", "").strip()
        if not groq_key:
            return None
        groq_models = [
            m.strip()
            for m in os.getenv("GROQ_MODEL", "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",")
            if m.strip()
        ]
        for model_name in groq_models:
            slot = f"groq:{model_name}"
            if _is_circuit_open(slot):
                continue
            payload = {
                "model": model_name,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.0,
                "response_format": {"type": "json_object"},
            }
            try:
                req = urllib.request.Request(
                    "https://api.groq.com/openai/v1/chat/completions",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {groq_key}",
                    },
                    method="POST",
                )
                body = read_json(req)
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    _record_telemetry(slot, "success")
                    return parsed, f"groq_{model_name.replace('/', '_').replace('-', '_')}"
            except urllib.error.HTTPError as exc:
                _log_provider_error(f"groq({model_name})", exc, include_body=budget is None)
                if exc.code == 429:
                    _record_telemetry(slot, "http_429")
                    _trip_circuit(slot, 180.0)
                elif exc.code == 503:
                    _record_telemetry(slot, "http_503")
                    _trip_circuit(slot, 60.0)
                else:
                    _record_telemetry(slot, "other_error")
            except RuntimeBudgetExpired:
                raise
            except Exception as exc:
                _record_telemetry(slot, "other_error")
                _log_provider_error(f"groq({model_name})", exc, include_body=budget is None)
        return None

    def _try_openrouter() -> tuple[dict[str, Any] | None, str] | None:
        or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        if not or_key:
            return None
        or_model = os.getenv("OPENROUTER_MODEL", "openrouter/free").strip() or "openrouter/free"
        slot = f"openrouter:{or_model}"
        if _is_circuit_open(slot):
            return None
        payload = {
            "model": or_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.0,
        }
        try:
            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {or_key}",
                    "HTTP-Referer": "https://capagraph.com",
                    "X-Title": "Capagraph Autonomous Evidence Pipeline",
                },
                method="POST",
            )
            body = read_json(req)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                _record_telemetry(slot, "success")
                return parsed, f"openrouter_{or_model.replace('/', '_').replace(':', '_').replace('-', '_')}"
        except urllib.error.HTTPError as exc:
            _log_provider_error(f"openrouter({or_model})", exc, include_body=budget is None)
            if exc.code == 429:
                _record_telemetry(slot, "http_429")
                _trip_circuit(slot, 180.0)
            elif exc.code == 503:
                _record_telemetry(slot, "http_503")
                _trip_circuit(slot, 60.0)
            else:
                _record_telemetry(slot, "other_error")
        except RuntimeBudgetExpired:
            raise
        except Exception as exc:
            _record_telemetry(slot, "other_error")
            _log_provider_error(f"openrouter({or_model})", exc, include_body=budget is None)
        return None

    def _try_gemini() -> tuple[dict[str, Any] | None, str] | None:
        global _GEMINI_KEY_CURSOR
        gemini_keys = _collect_gemini_keys()
        if not gemini_keys:
            return None
        min_interval = float(os.getenv("GEMINI_MIN_INTERVAL_SEC", "4.3"))
        gemini_models = [
            m.strip()
            for m in os.getenv(
                "GEMINI_MODEL",
                "gemini-3.1-flash-lite-preview,gemini-2.5-flash-lite,gemma-4-31b-it,gemma-4-26b-a4b-it,gemini-3-flash-preview,gemini-flash-latest",
            ).split(",")
            if m.strip() and _SAFE_MODEL_SLUG_RE.match(m.strip())
        ]
        key_order = [
            (_GEMINI_KEY_CURSOR + offset) % len(gemini_keys)
            for offset in range(len(gemini_keys))
        ]
        _GEMINI_KEY_CURSOR = (_GEMINI_KEY_CURSOR + 1) % len(gemini_keys)

        for gemini_model in gemini_models:
            is_gemma = gemini_model.lower().startswith("gemma-")
            if is_gemma:
                payload = {
                    "contents": [{"role": "user", "parts": [{"text": f"{system_prompt}\n\n{user_prompt}\n\nRespond strictly with valid JSON."}]}],
                    "generationConfig": {"temperature": 0.0},
                }
            else:
                payload = {
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                    "generationConfig": {
                        "temperature": 0.0,
                        "responseMimeType": "application/json",
                    },
                }
            encoded = json.dumps(payload).encode("utf-8")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent"
            for key_idx in key_order:
                slot = f"gemini:{gemini_model}:k{key_idx + 1}"
                if _is_circuit_open(slot):
                    continue
                gemini_key = gemini_keys[key_idx]
                last_ts = _GEMINI_KEY_LAST_TS.get(key_idx, 0.0)
                elapsed = time.monotonic() - last_ts
                if last_ts > 0 and elapsed < min_interval:
                    wait = min_interval - elapsed
                    if budget is not None and budget.remaining() <= wait:
                        continue
                    sleep(wait)
                _GEMINI_KEY_LAST_TS[key_idx] = time.monotonic()
                try:
                    req = urllib.request.Request(
                        url,
                        data=encoded,
                        headers={
                            "Content-Type": "application/json",
                            "x-goog-api-key": gemini_key,
                        },
                        method="POST",
                    )
                    body = read_json(req)
                    content = body["candidates"][0]["content"]["parts"][0]["text"]
                    parsed = _extract_json_object(content)
                    if parsed is not None:
                        _record_telemetry(slot, "success")
                        return parsed, f"google_{gemini_model.replace('-', '_')}"
                except urllib.error.HTTPError as exc:
                    _log_provider_error(f"google_gemini({gemini_model},k{key_idx + 1})", exc,
                                        include_body=budget is None)
                    if exc.code == 429:
                        _record_telemetry(slot, "http_429")
                        _trip_circuit(slot, 180.0)
                    elif exc.code == 503:
                        _record_telemetry(slot, "http_503")
                        _trip_circuit(slot, 60.0)
                    else:
                        _record_telemetry(slot, "other_error")
                except RuntimeBudgetExpired:
                    raise
                except Exception as exc:
                    _record_telemetry(slot, "other_error")
                    _log_provider_error(f"google_gemini({gemini_model},k{key_idx + 1})", exc,
                                        include_body=budget is None)
        return None

    # Role-based routing: Critic prefers independent cross-family providers (Groq -> OpenRouter -> Gemini)
    free_chain = (
        (("groq", _try_groq), ("openrouter", _try_openrouter), ("google", _try_gemini))
        if role == "critic"
        else (("google", _try_gemini), ("groq", _try_groq), ("openrouter", _try_openrouter))
    )
    for fam, fn in free_chain:
        if exclude_family and fam == exclude_family:
            continue
        res = fn()
        if res is not None:
            return res

    # Paid providers can be explicitly disabled in zero-cost autonomous workflows via DISABLE_PAID_PROVIDERS=1
    if paid_allowed:
        if os.getenv("ANTHROPIC_PRIMARY") != "1" and exclude_family != "anthropic":
            ant_res = _try_anthropic_claude()
            if ant_res is not None:
                return ant_res
        if os.getenv("OPENAI_PRIMARY") != "1" and exclude_family != "openai":
            oai_res = _try_openai_direct()
            if oai_res is not None:
                return oai_res
        if os.getenv("XAI_PRIMARY") != "1" and exclude_family != "xai":
            xai_res = _try_xai_grok()
            if xai_res is not None:
                return xai_res

    if budget is not None:
        budget.timeout(float("inf"))
    return None, "deterministic_extractive_fallback"
