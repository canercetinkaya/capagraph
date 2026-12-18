#!/usr/bin/env python3
"""
Capagraph Multi-Provider Structured LLM Router & Persistent Telemetry Manager
(scripts/lib/llm_router.py)

Supports zero-dependency structured JSON routing, independent cross-family Critic
verification, circuit-breaker cooldowns, persistent daily quota enforcement, and
idempotent telemetry reporting across:
  - Google Gemini Hybrid Pool (3.1 Flash Lite, 2.5 Flash Lite, Gemma 4, 3 Flash) via GEMINI_API_KEY / GEMINI_API_KEY_2
  - Groq Cloud (GPT-OSS 120B / 20B) via GROQ_API_KEY
  - OpenRouter Free Models via OPENROUTER_API_KEY
  - Paid providers (Anthropic, OpenAI, xAI, Azure OpenAI) — strictly blocked when DISABLE_PAID_PROVIDERS=1
  - Deterministic Rule-Based Fallback (offline / air-gapped safe)
"""

from __future__ import annotations

import atexit
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Iterable

from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired, read_response
from lib.safe_http import redact_secrets

_SAFE_MODEL_SLUG_RE = re.compile(r"^[a-zA-Z0-9._-]+$")
_MAX_LLM_RESPONSE_BYTES = 2_000_000
_DEFAULT_TELEMETRY_FILE = Path(__file__).resolve().parents[2] / "db" / "router_daily_telemetry.json"
_SUMMARY_START_MARKER = "<!-- CAPAGRAPH_ROUTER_TELEMETRY_START -->"
_SUMMARY_END_MARKER = "<!-- CAPAGRAPH_ROUTER_TELEMETRY_END -->"

_METRIC_KEYS = (
    "success",
    "http_429",
    "http_503",
    "timeout",
    "other_error",
    "prompt_tokens",
    "completion_tokens",
    "verified_unique_mappings",
)

_GEMINI_KEY_LAST_TS: dict[int, float] = {}
_GEMINI_KEY_CURSOR = 0
_CIRCUIT_OPEN_UNTIL: dict[str, float] = {}
_ROUTER_TELEMETRY: dict[str, dict[str, int]] = {}
_FLUSHED_WATERMARKS: dict[str, dict[str, dict[str, int]]] = {}
_LAST_SLOT_BY_PROVIDER: dict[str, str] = {}
_VERIFIED_CELLS_BY_SLOT: dict[str, set[tuple[str, str]]] = {}


def reset_router_state() -> None:
    """Reset in-memory router state, circuit breakers, and flush watermarks (used by tests)."""
    global _GEMINI_KEY_CURSOR
    _GEMINI_KEY_LAST_TS.clear()
    _GEMINI_KEY_CURSOR = 0
    _CIRCUIT_OPEN_UNTIL.clear()
    _ROUTER_TELEMETRY.clear()
    _FLUSHED_WATERMARKS.clear()
    _LAST_SLOT_BY_PROVIDER.clear()
    _VERIFIED_CELLS_BY_SLOT.clear()


def detect_active_provider() -> str:
    paid_allowed = os.getenv("DISABLE_PAID_PROVIDERS") != "1"
    deepseek_allowed = paid_allowed or os.getenv("ENABLE_DEEPSEEK") == "1"
    if paid_allowed and os.getenv("ANTHROPIC_API_KEY") and os.getenv("ANTHROPIC_PRIMARY") == "1":
        return "anthropic_claude"
    if paid_allowed and os.getenv("OPENAI_API_KEY") and os.getenv("OPENAI_PRIMARY") == "1":
        return "openai"
    if paid_allowed and os.getenv("XAI_API_KEY") and os.getenv("XAI_PRIMARY") == "1":
        return "xai_grok"
    if paid_allowed and os.getenv("AZURE_OPENAI_ENDPOINT") and os.getenv("AZURE_OPENAI_API_KEY"):
        return "azure_openai"
    if deepseek_allowed and os.getenv("DEEPSEEK_API_KEY"):
        return "deepseek_flash"
    if os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY_2"):
        return "google_gemini_hybrid"
    if os.getenv("GROQ_API_KEY"):
        return "groq_gpt_oss"
    if os.getenv("OPENROUTER_API_KEY"):
        return "openrouter_free"
    if paid_allowed and os.getenv("ANTHROPIC_API_KEY"):
        return "anthropic_claude"
    if paid_allowed and os.getenv("OPENAI_API_KEY"):
        return "openai"
    if paid_allowed and os.getenv("XAI_API_KEY"):
        return "xai_grok"
    return "deterministic_extractive_fallback"


def infer_transport_provider(slot_or_provider: str | None) -> str:
    """Return the API gateway / hosting provider independently of the underlying model family."""
    if not slot_or_provider:
        return "unknown"
    low = slot_or_provider.lower()
    if low.startswith(("deepseek:", "deepseek_")):
        return "deepseek"
    if low.startswith(("gemini:", "google_")):
        return "google_gemini"
    if low.startswith(("groq:", "groq_")):
        return "groq"
    if low.startswith(("openrouter:", "openrouter_")):
        return "openrouter"
    if low.startswith("cloudflare:"):
        return "cloudflare_workers_ai"
    if low.startswith("tavily:"):
        return "tavily"
    if low.startswith("azure_openai"):
        return "azure_openai"
    if low.startswith("anthropic"):
        return "anthropic"
    if low.startswith("openai"):
        return "openai"
    if low.startswith("xai"):
        return "xai"
    if low.startswith(("local:", "deterministic")):
        return "local_deterministic"
    return "unknown"


def infer_model_family(model_or_provider: str | None) -> str:
    """Return the true underlying foundation model family regardless of which API gateway served it."""
    if not model_or_provider:
        return "unknown"
    low = model_or_provider.lower()
    # Strip leading transport gateway prefixes so e.g. 'groq:openai/gpt-oss-120b' or
    # 'openrouter_google_gemma_3_27b_it_free' resolves to the true model creator ('openai' / 'google').
    for prefix in ("groq:", "groq_", "openrouter:", "openrouter_", "cloudflare:", "azure_openai:"):
        if low.startswith(prefix):
            low = low[len(prefix):]
            break
    if any(tok in low for tok in ("gemini", "gemma", "google/", "google_", "learnlm", "palm")):
        return "google"
    if any(tok in low for tok in ("openai/", "openai_", "gpt-", "gpt_", "gpt4", "gpt3", "chatgpt", "azure_openai")) or re.search(r"(?:^|[/_-])o[134](?:[/_-]|$)", low):
        return "openai"
    if any(tok in low for tok in ("anthropic", "claude")):
        return "anthropic"
    if any(tok in low for tok in ("meta/", "meta_", "meta-llama", "meta_llama", "llama")):
        return "meta"
    if any(tok in low for tok in ("mistral", "mixtral", "ministral", "codestral")):
        return "mistral"
    if "qwen" in low:
        return "qwen"
    if "deepseek" in low:
        return "deepseek"
    if any(tok in low for tok in ("x-ai", "xai", "grok")):
        return "xai"
    if "bge-" in low or "baai" in low:
        return "baai"
    if "nemotron" in low or "nvidia" in low:
        return "nvidia"
    if any(tok in low for tok in ("microsoft/", "phi-", "phi_", "mai-")):
        return "microsoft"
    if any(tok in low for tok in ("liquid/", "liquid_", "lfm-", "lfm_")):
        return "liquid"
    if any(tok in low for tok in ("recursive/", "recursive_", "flint-", "flint_")):
        return "recursive"
    if any(tok in low for tok in ("cohere/", "cohere_", "command-")):
        return "cohere"
    if any(tok in low for tok in ("allenai/", "allenai_", "olmo")):
        return "allenai"
    if low.startswith("tavily"):
        return "search"
    if low in ("openrouter/free", "free"):
        return "router_dynamic"
    if "/" in low:
        creator = re.sub(r"[^a-z0-9]+", "", low.split("/", 1)[0])
        if creator and creator not in ("openrouter", "free", "unknown"):
            return creator
    return "unknown"


# Backwards-compatible alias
provider_family = infer_model_family


def _is_timeout_error(exc: BaseException) -> bool:
    if isinstance(exc, (TimeoutError, socket.timeout, RuntimeBudgetExpired)):
        return True
    if isinstance(exc, urllib.error.URLError):
        reason = getattr(exc, "reason", None)
        if isinstance(reason, (TimeoutError, socket.timeout)):
            return True
        if reason and "timed out" in str(reason).lower():
            return True
    msg = str(exc).lower()
    return "timed out" in msg or "timeout" in msg


def _extract_usage_tokens(body: Any) -> tuple[int, int]:
    """Read real prompt and completion token counts from Gemini usageMetadata or OpenAI/Groq/OpenRouter usage."""
    if not isinstance(body, dict):
        return 0, 0
    meta = body.get("usageMetadata")
    if isinstance(meta, dict):
        prompt = int(meta.get("promptTokenCount") or 0)
        candidates = int(meta.get("candidatesTokenCount") or 0)
        thoughts = int(meta.get("thoughtsTokenCount") or 0)
        return max(0, prompt), max(0, candidates + thoughts)
    usage = body.get("usage")
    if isinstance(usage, dict):
        prompt = int(usage.get("prompt_tokens") or usage.get("input_tokens") or 0)
        completion = int(usage.get("completion_tokens") or usage.get("output_tokens") or 0)
        return max(0, prompt), max(0, completion)
    return 0, 0


def _empty_metrics() -> dict[str, int]:
    return {k: 0 for k in _METRIC_KEYS}


def _record_telemetry(
    slot: str,
    outcome: str,
    *,
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
) -> None:
    bucket = _ROUTER_TELEMETRY.setdefault(slot, _empty_metrics())
    if outcome in bucket:
        bucket[outcome] = bucket.get(outcome, 0) + 1
    else:
        bucket["other_error"] = bucket.get("other_error", 0) + 1
    if prompt_tokens > 0:
        bucket["prompt_tokens"] += int(prompt_tokens)
    if completion_tokens > 0:
        bucket["completion_tokens"] += int(completion_tokens)


def record_verified_mapping(provider_or_slot: str | None, product_id: str, capability_node_id: str) -> None:
    """Record a unique (productId, capabilityNodeId) verified mapping for the given provider/slot."""
    if not provider_or_slot or not product_id or not capability_node_id:
        return
    slot = _LAST_SLOT_BY_PROVIDER.get(provider_or_slot, provider_or_slot)
    seen = _VERIFIED_CELLS_BY_SLOT.setdefault(slot, set())
    cell = (product_id, capability_node_id)
    if cell not in seen:
        seen.add(cell)
        bucket = _ROUTER_TELEMETRY.setdefault(slot, _empty_metrics())
        bucket["verified_unique_mappings"] = len(seen)


def get_router_telemetry() -> dict[str, dict[str, int]]:
    return {k: {m: int(v.get(m, 0)) for m in _METRIC_KEYS} for k, v in _ROUTER_TELEMETRY.items()}


def _active_telemetry_file(output_path: str | None = None) -> Path | None:
    if output_path:
        return Path(output_path)
    env_path = os.getenv("CAPAGRAPH_TELEMETRY_PATH", "").strip()
    if env_path:
        return Path(env_path)
    if "unittest" in sys.modules and os.getenv("CAPAGRAPH_ENABLE_PERSISTENT_QUOTA") != "1":
        return None
    return _DEFAULT_TELEMETRY_FILE


def _slot_daily_limits(slot: str) -> tuple[int | None, int | None]:
    """Return (max_requests_per_day, max_tokens_per_day) for free-tier quota governance."""
    low = slot.lower()
    if low.startswith("gemini:"):
        model_part = low.split(":", 2)[1] if ":" in low else low
        if "gemma-4" in model_part or "gemma-3" in model_part:
            return int(os.getenv("CAPAGRAPH_QUOTA_GEMMA_RPD", "14400")), None
        if "flash-lite" in model_part:
            return int(os.getenv("CAPAGRAPH_QUOTA_GEMINI_LITE_RPD", "500")), None
        if "embedding" in model_part:
            return int(os.getenv("CAPAGRAPH_QUOTA_GEMINI_EMBED_RPD", "1000")), None
        if "flash" in model_part:
            return int(os.getenv("CAPAGRAPH_QUOTA_GEMINI_FLASH_RPD", "20")), None
        return int(os.getenv("CAPAGRAPH_QUOTA_GEMINI_DEFAULT_RPD", "500")), None
    if low.startswith("groq:"):
        return (
            int(os.getenv("CAPAGRAPH_QUOTA_GROQ_RPD", "100")),
            int(os.getenv("CAPAGRAPH_QUOTA_GROQ_TPD", "200000")),
        )
    if low.startswith("openrouter:"):
        return int(os.getenv("CAPAGRAPH_QUOTA_OPENROUTER_RPD", "50")), None
    if low.startswith("tavily:"):
        return int(os.getenv("CAPAGRAPH_QUOTA_TAVILY_RPD", "35")), None
    if low.startswith("cloudflare:"):
        return int(os.getenv("CAPAGRAPH_QUOTA_CLOUDFLARE_RPD", "2500")), None
    return None, None


def _load_persisted_day_slot_totals(telemetry_file: Path | None, day: str) -> dict[str, dict[str, int]]:
    if telemetry_file is None or not telemetry_file.exists():
        return {}
    try:
        raw = json.loads(telemetry_file.read_text(encoding="utf-8"))
        day_data = raw.get("days", {}).get(day, {})
        if not isinstance(day_data, dict):
            return {}
        out: dict[str, dict[str, int]] = {}
        for slot, stats in day_data.items():
            if isinstance(stats, dict):
                out[slot] = {m: int(stats.get(m, 0)) for m in _METRIC_KEYS}
        return out
    except Exception:
        return {}


def get_effective_daily_usage(slot: str, *, telemetry_path: str | None = None) -> tuple[int, int]:
    """Return (requests_used_today, tokens_used_today) combining persisted JSON + unflushed in-memory deltas."""
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    tfile = _active_telemetry_file(telemetry_path)
    persisted = _load_persisted_day_slot_totals(tfile, day).get(slot, {})
    target_key = str(tfile.resolve()) if tfile is not None else ""
    flushed = _FLUSHED_WATERMARKS.get(target_key, {}).get(slot, {})
    in_mem = _ROUTER_TELEMETRY.get(slot, {})

    def _eff(metric: str) -> int:
        mem_val = int(in_mem.get(metric, 0))
        flushed_val = int(flushed.get(metric, 0))
        if mem_val < flushed_val:
            flushed_val = 0
        persisted_prior = max(0, int(persisted.get(metric, 0)) - flushed_val)
        return persisted_prior + mem_val

    requests_used = _eff("success") + _eff("http_429")
    tokens_used = _eff("prompt_tokens") + _eff("completion_tokens")
    return requests_used, tokens_used


def is_daily_quota_exhausted(slot: str, *, telemetry_path: str | None = None) -> bool:
    rpd_limit, tpd_limit = _slot_daily_limits(slot)
    if rpd_limit is None and tpd_limit is None:
        return False
    req_used, tok_used = get_effective_daily_usage(slot, telemetry_path=telemetry_path)
    if rpd_limit is not None and req_used >= rpd_limit:
        return True
    if tpd_limit is not None and tok_used >= tpd_limit:
        return True
    return False


def remaining_daily_requests(slot: str, *, telemetry_path: str | None = None) -> int:
    rpd_limit, _ = _slot_daily_limits(slot)
    if rpd_limit is None:
        return 1_000_000
    req_used, _ = get_effective_daily_usage(slot, telemetry_path=telemetry_path)
    return max(0, rpd_limit - req_used)


def flush_router_telemetry(output_path: str | None = None, step_summary_path: str | None = None) -> dict[str, Any]:
    """
    Idempotently persist daily provider telemetry JSON and update GITHUB_STEP_SUMMARY.
    Repeated calls in the same process only add new deltas since the previous flush,
    preventing duplicate token/request accounting.
    """
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    snapshot = get_router_telemetry()
    out_file = Path(output_path) if output_path else (
        Path(os.environ["CAPAGRAPH_TELEMETRY_PATH"])
        if os.getenv("CAPAGRAPH_TELEMETRY_PATH", "").strip()
        else _DEFAULT_TELEMETRY_FILE
    )
    target_key = str(out_file.resolve())
    watermarks = _FLUSHED_WATERMARKS.setdefault(target_key, {})

    existing: dict[str, Any] = {}
    if out_file.exists():
        try:
            existing = json.loads(out_file.read_text(encoding="utf-8"))
        except Exception:
            existing = {}
    if not isinstance(existing, dict):
        existing = {}

    days = existing.setdefault("days", {})
    day_bucket = days.setdefault(day, {})

    for slot, stats in snapshot.items():
        slot_wm = watermarks.setdefault(slot, _empty_metrics())
        cur = day_bucket.setdefault(
            slot,
            {
                "provider": infer_transport_provider(slot),
                "modelFamily": infer_model_family(slot),
                **_empty_metrics(),
            },
        )
        cur["provider"] = infer_transport_provider(slot)
        cur["modelFamily"] = infer_model_family(slot)
        for k in _METRIC_KEYS:
            current_val = int(stats.get(k, 0))
            prev_flushed = int(slot_wm.get(k, 0))
            if current_val < prev_flushed:
                prev_flushed = 0
            delta = current_val - prev_flushed
            if delta > 0:
                cur[k] = int(cur.get(k, 0)) + delta
            slot_wm[k] = current_val

    existing["schemaVersion"] = 2
    existing["updatedAt"] = datetime.now(timezone.utc).isoformat()
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    summary_target = step_summary_path or os.getenv("GITHUB_STEP_SUMMARY", "").strip()
    render_rows = day_bucket if day_bucket else snapshot
    if summary_target and render_rows:
        lines = [
            _SUMMARY_START_MARKER,
            f"### Capagraph Hybrid Pipeline Provider Telemetry ({day} UTC)",
            "| Slot | Provider | Model Family | Success | 429 | 503 | Timeout | Other | Prompt Tokens | Completion Tokens | Verified Unique Mappings |",
            "|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|",
        ]
        for slot in sorted(render_rows):
            st = render_rows[slot]
            prov = st.get("provider") or infer_transport_provider(slot)
            fam = st.get("modelFamily") or infer_model_family(slot)
            lines.append(
                f"| `{slot}` | `{prov}` | `{fam}` | {int(st.get('success', 0))} | "
                f"{int(st.get('http_429', 0))} | {int(st.get('http_503', 0))} | "
                f"{int(st.get('timeout', 0))} | {int(st.get('other_error', 0))} | "
                f"{int(st.get('prompt_tokens', 0))} | {int(st.get('completion_tokens', 0))} | "
                f"{int(st.get('verified_unique_mappings', 0))} |"
            )
        lines.append(_SUMMARY_END_MARKER)
        block = "\n".join(lines) + "\n"
        summary_path = Path(summary_target)
        try:
            summary_path.parent.mkdir(parents=True, exist_ok=True)
            if summary_path.exists():
                prior_md = summary_path.read_text(encoding="utf-8")
                if _SUMMARY_START_MARKER in prior_md and _SUMMARY_END_MARKER in prior_md:
                    pattern = re.compile(
                        re.escape(_SUMMARY_START_MARKER) + r"[\s\S]*?" + re.escape(_SUMMARY_END_MARKER) + r"\n?"
                    )
                    updated_md = pattern.sub(block, prior_md, count=1)
                    summary_path.write_text(updated_md, encoding="utf-8")
                else:
                    with open(summary_path, "a", encoding="utf-8") as sf:
                        sf.write("\n" + block)
            else:
                summary_path.write_text(block, encoding="utf-8")
        except Exception:
            pass
    return existing


def _atexit_flush() -> None:
    if _ROUTER_TELEMETRY and "unittest" not in sys.modules:
        try:
            flush_router_telemetry()
        except Exception:
            pass


atexit.register(_atexit_flush)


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


def _normalize_excluded_families(
    exclude_family: str | None,
    exclude_families: Iterable[str] | None,
) -> set[str]:
    out: set[str] = set()
    if exclude_family and exclude_family != "unknown":
        out.add(exclude_family.lower())
    if exclude_families:
        for fam in exclude_families:
            if fam and fam != "unknown":
                out.add(str(fam).lower())
    return out


def call_structured_llm(
    system_prompt: str,
    user_prompt: str,
    timeout_sec: int = 45,
    *,
    budget: RuntimeBudget | None = None,
    role: str = "extractor",
    exclude_family: str | None = None,
    exclude_families: Iterable[str] | None = None,
    preferred_transport: str | None = None,
) -> tuple[dict[str, Any] | None, str]:
    """
    Calls the active structured LLM with temperature=0.0 and strict JSON output.
    - role="extractor": Hybrid Gemini -> Groq -> OpenRouter
    - role="critic": Independent cross-family Critic: Groq -> OpenRouter -> Hybrid Gemini
    - exclude_family / exclude_families: blocks any model whose true underlying model family matches.
    - DISABLE_PAID_PROVIDERS=1 blocks ALL paid providers including PRIMARY overrides and Azure OpenAI.
    Returns (parsed_json_dict_or_None, provider_used).
    """
    global _GEMINI_KEY_CURSOR
    sleep = budget.sleep if budget is not None else time.sleep
    excluded = _normalize_excluded_families(exclude_family, exclude_families)

    def read_json(req):
        timeout = budget.timeout(timeout_sec) if budget is not None else timeout_sec
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(read_response(resp, _MAX_LLM_RESPONSE_BYTES, budget).decode("utf-8"))

    def _handle_exc(slot: str, label: str, exc: Exception) -> None:
        if isinstance(exc, urllib.error.HTTPError):
            _log_provider_error(label, exc, include_body=budget is None)
            if exc.code == 429:
                _record_telemetry(slot, "http_429")
                _trip_circuit(slot, 180.0)
            elif exc.code == 503:
                _record_telemetry(slot, "http_503")
                _trip_circuit(slot, 60.0)
            elif exc.code in (400, 404):
                _record_telemetry(slot, "other_error")
                _trip_circuit(slot, 3600.0)
            elif exc.code in (401, 403):
                _record_telemetry(slot, "other_error")
                _trip_circuit(slot, 600.0)
            else:
                _record_telemetry(slot, "other_error")
        elif _is_timeout_error(exc):
            _record_telemetry(slot, "timeout")
            _trip_circuit(slot, 30.0)
            _log_provider_error(label, exc, include_body=False)
        else:
            _record_telemetry(slot, "other_error")
            _log_provider_error(label, exc, include_body=budget is None)

    def _try_anthropic_claude() -> tuple[dict[str, Any] | None, str] | None:
        anthropic_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
        if not anthropic_key or "anthropic" in excluded:
            return None
        raw_model = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5").strip() or "claude-sonnet-4-5"
        anthropic_model = raw_model if _SAFE_MODEL_SLUG_RE.match(raw_model) else "claude-sonnet-4-5"
        slot = f"anthropic:{anthropic_model}"
        if _is_circuit_open(slot):
            return None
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
            pt, ct = _extract_usage_tokens(body)
            blocks = body.get("content") or []
            text_parts = [b.get("text", "") for b in blocks if isinstance(b, dict) and b.get("type") == "text"]
            content = "\n".join(text_parts) if text_parts else str(blocks[0].get("text", "") if blocks else "")
            parsed = _extract_json_object(content)
            if parsed is not None:
                _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                prov = f"anthropic_{anthropic_model.replace('-', '_')}"
                _LAST_SLOT_BY_PROVIDER[prov] = slot
                return parsed, prov
        except RuntimeBudgetExpired:
            _record_telemetry(slot, "timeout")
            raise
        except Exception as exc:
            _handle_exc(slot, f"anthropic_claude({anthropic_model})", exc)
        return None

    def _try_openai_direct() -> tuple[dict[str, Any] | None, str] | None:
        openai_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not openai_key or "openai" in excluded:
            return None
        raw_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        openai_model = raw_model if _SAFE_MODEL_SLUG_RE.match(raw_model) else "gpt-4o-mini"
        slot = f"openai:{openai_model}"
        if _is_circuit_open(slot):
            return None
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
            pt, ct = _extract_usage_tokens(body)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                prov = f"openai_{openai_model.replace('-', '_')}"
                _LAST_SLOT_BY_PROVIDER[prov] = slot
                return parsed, prov
        except RuntimeBudgetExpired:
            _record_telemetry(slot, "timeout")
            raise
        except Exception as exc:
            _handle_exc(slot, f"openai({openai_model})", exc)
        return None

    def _try_xai_grok() -> tuple[dict[str, Any] | None, str] | None:
        xai_key = os.getenv("XAI_API_KEY", "").strip()
        if not xai_key or "xai" in excluded:
            return None
        raw_xai_model = os.getenv("XAI_MODEL", "grok-4-latest").strip() or "grok-4-latest"
        xai_model = raw_xai_model if _SAFE_MODEL_SLUG_RE.match(raw_xai_model) else "grok-4-latest"
        slot = f"xai:{xai_model}"
        if _is_circuit_open(slot):
            return None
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
            pt, ct = _extract_usage_tokens(body)
            content = body["choices"][0]["message"]["content"]
            parsed = _extract_json_object(content)
            if parsed is not None:
                _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                prov = f"xai_{xai_model.replace('-', '_')}"
                _LAST_SLOT_BY_PROVIDER[prov] = slot
                return parsed, prov
        except RuntimeBudgetExpired:
            _record_telemetry(slot, "timeout")
            raise
        except Exception as exc:
            _handle_exc(slot, f"xai_grok({xai_model})", exc)
        return None

    paid_allowed = os.getenv("DISABLE_PAID_PROVIDERS") != "1"
    if paid_allowed and os.getenv("ANTHROPIC_PRIMARY") == "1":
        ant_res = _try_anthropic_claude()
        if ant_res is not None:
            return ant_res

    if paid_allowed and os.getenv("OPENAI_PRIMARY") == "1":
        oai_res = _try_openai_direct()
        if oai_res is not None:
            return oai_res

    if paid_allowed and os.getenv("XAI_PRIMARY") == "1":
        xai_res = _try_xai_grok()
        if xai_res is not None:
            return xai_res

    # 1. Azure OpenAI / Microsoft Foundry (when explicitly configured and paid providers allowed)
    az_endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "").strip().rstrip("/")
    az_key = os.getenv("AZURE_OPENAI_API_KEY", "").strip()
    az_deploy = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o-mini").strip()
    if (
        paid_allowed
        and "openai" not in excluded
        and az_endpoint
        and az_key
        and _is_valid_https_endpoint(az_endpoint)
        and _SAFE_MODEL_SLUG_RE.match(az_deploy)
    ):
        az_slot = f"azure_openai:{az_deploy}"
        if not _is_circuit_open(az_slot):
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
                pt, ct = _extract_usage_tokens(body)
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    _record_telemetry(az_slot, "success", prompt_tokens=pt, completion_tokens=ct)
                    _LAST_SLOT_BY_PROVIDER["azure_openai"] = az_slot
                    return parsed, "azure_openai"
            except RuntimeBudgetExpired:
                _record_telemetry(az_slot, "timeout")
                raise
            except Exception as exc:
                _handle_exc(az_slot, "azure_openai", exc)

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
            true_fam = infer_model_family(model_name)
            if true_fam in excluded:
                continue
            slot = f"groq:{model_name}"
            if _is_circuit_open(slot) or is_daily_quota_exhausted(slot):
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
            if role=="critic" and os.getenv("CAPAGRAPH_VOTE_SCHEMA"):
                payload["response_format"]=json.loads(os.environ["CAPAGRAPH_VOTE_SCHEMA"])
            try:
                req = urllib.request.Request(
                    "https://api.groq.com/openai/v1/chat/completions",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {groq_key}",
                        "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                    },
                    method="POST",
                )
                body = read_json(req)
                pt, ct = _extract_usage_tokens(body)
                actual_model = str(body.get("model") or model_name)
                if infer_model_family(actual_model) in excluded:
                    _record_telemetry(slot, "other_error", prompt_tokens=pt, completion_tokens=ct)
                    continue
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                    prov = f"groq_{actual_model.replace('/', '_').replace('-', '_').replace(':', '_')}"
                    _LAST_SLOT_BY_PROVIDER[prov] = slot
                    return parsed, prov
            except RuntimeBudgetExpired:
                _record_telemetry(slot, "timeout")
                raise
            except Exception as exc:
                _handle_exc(slot, f"groq({model_name})", exc)
        return None

    def _try_openrouter() -> tuple[dict[str, Any] | None, str] | None:
        or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        if not or_key:
            return None
        default_or_models = "openrouter/free"
        or_models = [
            m.strip()
            for m in os.getenv("OPENROUTER_MODEL", default_or_models).split(",")
            if m.strip()
        ]
        for or_model in or_models:
            req_fam = infer_model_family(or_model)
            if req_fam != "router_dynamic" and req_fam in excluded:
                continue
            slot = f"openrouter:{or_model}"
            if _is_circuit_open(slot) or is_daily_quota_exhausted(slot):
                continue
            # Also enforce aggregate OpenRouter 50 RPD daily free cap across all OpenRouter model slots
            if is_daily_quota_exhausted("openrouter:openrouter/free"):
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
                        "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                    },
                    method="POST",
                )
                body = read_json(req)
                pt, ct = _extract_usage_tokens(body)
                actual_model = str(body.get("model") or or_model)
                actual_slot = f"openrouter:{actual_model}"
                actual_fam = infer_model_family(actual_model)
                if actual_fam in excluded:
                    # OpenRouter dynamically picked a model from the excluded family; record tokens and reject self-family review
                    _record_telemetry(actual_slot, "other_error", prompt_tokens=pt, completion_tokens=ct)
                    continue
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    _record_telemetry(actual_slot, "success", prompt_tokens=pt, completion_tokens=ct)
                    slug = re.sub(r"[^a-zA-Z0-9_]+", "_", actual_model).strip("_")
                    prov = f"openrouter_{slug}"
                    _LAST_SLOT_BY_PROVIDER[prov] = actual_slot
                    return parsed, prov
            except RuntimeBudgetExpired:
                _record_telemetry(slot, "timeout")
                raise
            except Exception as exc:
                _handle_exc(slot, f"openrouter({or_model})", exc)
        return None

    def _try_gemini() -> tuple[dict[str, Any] | None, str] | None:
        global _GEMINI_KEY_CURSOR
        if "google" in excluded:
            return None
        gemini_keys = _collect_gemini_keys()
        if not gemini_keys:
            return None
        min_interval = float(os.getenv("GEMINI_MIN_INTERVAL_SEC", "4.3"))
        gemini_models = [
            m.strip()
            for m in os.getenv(
                "GEMINI_MODEL",
                "gemini-3.1-flash-lite-preview,gemini-3-flash-preview,gemini-flash-latest",
            ).split(",")
            if m.strip() and _SAFE_MODEL_SLUG_RE.match(m.strip())
        ]
        rr_base = _GEMINI_KEY_CURSOR
        _GEMINI_KEY_CURSOR = (_GEMINI_KEY_CURSOR + 1) % len(gemini_keys)

        for gemini_model in gemini_models:
            if infer_model_family(gemini_model) in excluded:
                continue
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
            if not is_gemma and role=="critic" and os.getenv("CAPAGRAPH_GEMINI_REVIEW")=="1":
                props={
                    "decision":{"type":"STRING","enum":["direct","partial","insufficient"]},
                    "reason":{"type":"STRING","enum":["explicit","edition","integration","adjacent","missing","generic"]},
                    "section":{"type":"INTEGER"},
                    "quote":{"type":"STRING"},
                    "supportedChecks":{"type":"ARRAY","items":{"type":"INTEGER"}},
                }
                payload["generationConfig"]["responseSchema"]={"type":"OBJECT","properties":props,"required":list(props)}
            encoded = json.dumps(payload).encode("utf-8")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent"

            # Order project keys by highest remaining daily RPD capacity, breaking ties via round-robin cursor
            ranked_keys: list[tuple[int, int, int]] = []
            for offset in range(len(gemini_keys)):
                k_idx = (rr_base + offset) % len(gemini_keys)
                slot_candidate = f"gemini:{gemini_model}:k{k_idx + 1}"
                if _is_circuit_open(slot_candidate) or is_daily_quota_exhausted(slot_candidate):
                    continue
                rem = remaining_daily_requests(slot_candidate)
                ranked_keys.append((-rem, offset, k_idx))
            ranked_keys.sort()

            for _, _, key_idx in ranked_keys:
                slot = f"gemini:{gemini_model}:k{key_idx + 1}"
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
                    pt, ct = _extract_usage_tokens(body)
                    content = body["candidates"][0]["content"]["parts"][0]["text"]
                    parsed = _extract_json_object(content)
                    if parsed is not None:
                        _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                        prov = f"google_{gemini_model.replace('-', '_')}"
                        _LAST_SLOT_BY_PROVIDER[prov] = slot
                        return parsed, prov
                except RuntimeBudgetExpired:
                    _record_telemetry(slot, "timeout")
                    raise
                except Exception as exc:
                    _handle_exc(slot, f"google_gemini({gemini_model},k{key_idx + 1})", exc)
        return None

    def _try_deepseek() -> tuple[dict[str, Any] | None, str] | None:
        deepseek_allowed = paid_allowed or os.getenv("ENABLE_DEEPSEEK") == "1"
        ds_key = os.getenv("DEEPSEEK_API_KEY", "").strip()
        if not deepseek_allowed or not ds_key or "deepseek" in excluded:
            return None
        ds_models = [
            m.strip()
            for m in os.getenv("DEEPSEEK_MODEL", "deepseek-flash").split(",")
            if m.strip()
        ]
        thinking_type = os.getenv("DEEPSEEK_THINKING_MODE", "disabled").strip().lower()
        if thinking_type not in ("enabled", "disabled"):
            thinking_type = "disabled"
        for ds_model in ds_models:
            slot = f"deepseek:{ds_model}"
            if _is_circuit_open(slot):
                continue
            payload: dict[str, Any] = {
                "model": ds_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.0,
                "response_format": {"type": "json_object"},
                "thinking": {"type": thinking_type},
            }
            try:
                req = urllib.request.Request(
                    "https://api.deepseek.com/chat/completions",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {ds_key}",
                        "User-Agent": "Capagraph/1.0 (+https://capagraph.com)",
                    },
                    method="POST",
                )
                body = read_json(req)
                pt, ct = _extract_usage_tokens(body)
                actual_model = str(body.get("model") or ds_model)
                content = body["choices"][0]["message"]["content"]
                parsed = _extract_json_object(content)
                if parsed is not None:
                    _record_telemetry(slot, "success", prompt_tokens=pt, completion_tokens=ct)
                    slug = re.sub(r"[^a-zA-Z0-9_]+", "_", actual_model).strip("_")
                    prov = f"deepseek_{slug}"
                    _LAST_SLOT_BY_PROVIDER[prov] = slot
                    return parsed, prov
            except RuntimeBudgetExpired:
                _record_telemetry(slot, "timeout")
                raise
            except Exception as exc:
                _handle_exc(slot, f"deepseek({ds_model})", exc)
        return None

    # Role-based & transport-aware chain (DeepSeek V4.1 Flash turbo when ENABLE_DEEPSEEK=1 + DEEPSEEK_API_KEY set)
    deepseek_active = (paid_allowed or os.getenv("ENABLE_DEEPSEEK") == "1") and bool(os.getenv("DEEPSEEK_API_KEY", "").strip())
    if preferred_transport == "openrouter":
        chain = (_try_openrouter, _try_deepseek, _try_groq, _try_gemini) if deepseek_active else (_try_openrouter, _try_groq, _try_gemini)
    elif role == "critic":
        chain = (_try_deepseek, _try_groq, _try_gemini, _try_openrouter) if deepseek_active else (_try_groq, _try_openrouter, _try_gemini)
    else:
        chain = (_try_deepseek, _try_gemini, _try_groq, _try_openrouter) if deepseek_active else (_try_gemini, _try_groq, _try_openrouter)

    for fn in chain:
        res = fn()
        if res is not None:
            return res

    # Paid providers are strictly blocked when DISABLE_PAID_PROVIDERS=1
    if paid_allowed:
        if os.getenv("ANTHROPIC_PRIMARY") != "1":
            ant_res = _try_anthropic_claude()
            if ant_res is not None:
                return ant_res
        if os.getenv("OPENAI_PRIMARY") != "1":
            oai_res = _try_openai_direct()
            if oai_res is not None:
                return oai_res
        if os.getenv("XAI_PRIMARY") != "1":
            xai_res = _try_xai_grok()
            if xai_res is not None:
                return xai_res

    if budget is not None:
        budget.timeout(float("inf"))
    return None, "deterministic_extractive_fallback"
