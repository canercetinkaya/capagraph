#!/usr/bin/env python3
"""
Capagraph Resilient Discovery & Semantic Pre-Filter (scripts/lib/discovery_and_embed.py)

Zero-dependency failover helpers so no single provider outage or quota limit stalls the pipeline:
  1. Official Doc Discovery Fallback:
     Tavily Search API (TAVILY_API_KEY) strictly scoped to vendor_registry allowedHosts
     -> graceful empty fallback if unconfigured or rate-limited.
  2. Semantic Paragraph Selection (reduces LLM token usage by ~35-70%):
     Cloudflare Workers AI (@cf/baai/bge-m3 via CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN)
     -> Google Gemini Embedding (gemini-embedding-001 via GEMINI_API_KEY)
     -> Deterministic lexical overlap ranker (offline-safe, never fails).
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from lib.llm_router import (
    _is_circuit_open,
    _is_timeout_error,
    _record_telemetry,
    _trip_circuit,
    is_daily_quota_exhausted,
)
from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired
from lib.safe_http import redact_secrets

_TOKEN_RE = re.compile(r"[a-z0-9]{2,}")


def _log_err(component: str, exc: Exception) -> None:
    msg = redact_secrets(str(exc))[:180]
    print(f"[discovery_and_embed] {component} {type(exc).__name__}: {msg}", file=sys.stderr)


def _record_service_exc(slot: str, component: str, exc: Exception) -> None:
    _log_err(component, exc)
    if isinstance(exc, urllib.error.HTTPError):
        if exc.code == 429:
            _record_telemetry(slot, "http_429")
            _trip_circuit(slot, 180.0)
        elif exc.code == 503:
            _record_telemetry(slot, "http_503")
            _trip_circuit(slot, 60.0)
        else:
            _record_telemetry(slot, "other_error")
            if exc.code in (400, 401, 403, 404):
                _trip_circuit(slot, 600.0)
    elif _is_timeout_error(exc):
        _record_telemetry(slot, "timeout")
        _trip_circuit(slot, 30.0)
    else:
        _record_telemetry(slot, "other_error")


def _cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na > 0.0 and nb > 0.0 else 0.0


def discover_official_urls_via_tavily(
    product_name: str,
    allowed_hosts: list[str],
    *,
    topic_hint: str = "documentation features security",
    max_results: int = 5,
    timeout_sec: int = 15,
    budget: RuntimeBudget | None = None,
) -> list[str]:
    """
    Query Tavily Search API strictly constrained to `allowed_hosts` (from vendor_registry.json).
    Returns verified HTTPS URLs on allowed_hosts, or [] on any error/quota limit.
    """
    api_key = os.getenv("TAVILY_API_KEY", "").strip()
    clean_hosts = [h.strip().lower() for h in allowed_hosts if h and h.strip()]
    slot = "tavily:search"
    if not api_key or not clean_hosts or _is_circuit_open(slot) or is_daily_quota_exhausted(slot):
        return []

    payload = {
        "api_key": api_key,
        "query": f"{product_name} {topic_hint}".strip()[:380],
        "search_depth": "basic",
        "max_results": max(1, min(max_results, 10)),
        "include_domains": clean_hosts[:10],
    }
    try:
        eff_timeout = budget.timeout(timeout_sec) if budget is not None else timeout_sec
        req = urllib.request.Request(
            "https://api.tavily.com/search",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=eff_timeout) as resp:
            body = json.loads(resp.read(500_000).decode("utf-8"))
        _record_telemetry(slot, "success")
        urls: list[str] = []
        allowed_set = set(clean_hosts) | {h.removeprefix("www.") for h in clean_hosts}
        for item in body.get("results", []):
            url = (item.get("url") or "").strip()
            parsed = urllib.parse.urlsplit(url)
            host = (parsed.hostname or "").lower()
            if parsed.scheme == "https" and (host in allowed_set or host.removeprefix("www.") in allowed_set):
                if url not in urls:
                    urls.append(url)
        return urls
    except RuntimeBudgetExpired:
        _record_telemetry(slot, "timeout")
        return []
    except Exception as exc:
        _record_service_exc(slot, "tavily_search", exc)
        return []


def _embed_via_cloudflare(texts: list[str], timeout_sec: int = 20) -> list[list[float]] | None:
    account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID", "").strip()
    api_token = os.getenv("CLOUDFLARE_API_TOKEN", "").strip()
    if not account_id or not api_token or not texts:
        return None
    model = os.getenv("CLOUDFLARE_EMBED_MODEL", "@cf/baai/bge-m3").strip() or "@cf/baai/bge-m3"
    slot = f"cloudflare:{model}"
    if _is_circuit_open(slot) or is_daily_quota_exhausted(slot):
        return None
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps({"text": texts}).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_token}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            body = json.loads(resp.read(2_000_000).decode("utf-8"))
        vectors = body.get("result", {}).get("data")
        if isinstance(vectors, list) and len(vectors) == len(texts):
            approx_tokens = max(1, sum(len(t) for t in texts) // 4)
            _record_telemetry(slot, "success", prompt_tokens=approx_tokens)
            return vectors
        _record_telemetry(slot, "other_error")
        return None
    except Exception as exc:
        _record_service_exc(slot, "cloudflare_bge_m3", exc)
        return None


def _embed_via_gemini(texts: list[str], timeout_sec: int = 20) -> list[list[float]] | None:
    api_key = (os.getenv("GEMINI_API_KEY", "") or os.getenv("GEMINI_API_KEY_2", "")).strip()
    if not api_key or not texts:
        return None
    model = os.getenv("GEMINI_EMBED_MODEL", "gemini-embedding-001").strip() or "gemini-embedding-001"
    slot = f"gemini:{model}:embed"
    if _is_circuit_open(slot) or is_daily_quota_exhausted(slot):
        return None
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents"
    requests_payload = [
        {"model": f"models/{model}", "content": {"parts": [{"text": t}]}}
        for t in texts
    ]
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps({"requests": requests_payload}).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key,
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            body = json.loads(resp.read(2_000_000).decode("utf-8"))
        embeddings = body.get("embeddings", [])
        vectors = [e.get("values") for e in embeddings if isinstance(e, dict) and isinstance(e.get("values"), list)]
        if len(vectors) == len(texts):
            approx_tokens = max(1, sum(len(t) for t in texts) // 4)
            _record_telemetry(slot, "success", prompt_tokens=approx_tokens)
            return vectors
        _record_telemetry(slot, "other_error")
        return None
    except Exception as exc:
        _record_service_exc(slot, "gemini_embedding", exc)
        return None


def _lexical_score(query: str, paragraph: str) -> float:
    q_tokens = set(_TOKEN_RE.findall(query.lower()))
    if not q_tokens:
        return 0.0
    p_tokens = set(_TOKEN_RE.findall(paragraph.lower()))
    return len(q_tokens & p_tokens) / len(q_tokens)


def select_relevant_paragraphs(
    query: str,
    paragraphs: list[str],
    *,
    top_k: int = 5,
    timeout_sec: int = 20,
) -> tuple[list[str], str]:
    """
    Rank and return the top_k most relevant paragraphs using resilient failover:
      1) Cloudflare Workers AI (@cf/baai/bge-m3)
      2) Google Gemini Embedding (gemini-embedding-001)
      3) Deterministic lexical overlap fallback
    Returns (selected_paragraphs, provider_used).
    """
    clean_paras = [p.strip() for p in paragraphs if p and len(p.strip()) >= 30]
    if not clean_paras:
        return [], "empty"
    if len(clean_paras) <= top_k:
        return clean_paras, "passthrough"

    texts = [query] + clean_paras[:40]
    for provider_name, embed_fn in (
        ("cloudflare_bge_m3", _embed_via_cloudflare),
        ("gemini_embedding", _embed_via_gemini),
    ):
        vectors = embed_fn(texts, timeout_sec=timeout_sec)
        if vectors is not None:
            q_vec = vectors[0]
            scored = [
                (_cosine_similarity(q_vec, vec), para)
                for vec, para in zip(vectors[1:], clean_paras[:40])
            ]
            scored.sort(key=lambda item: item[0], reverse=True)
            return [para for _, para in scored[:top_k]], provider_name

    # Deterministic offline-safe fallback
    _record_telemetry("local:deterministic_lexical_fallback", "success")
    scored = [(_lexical_score(query, para), para) for para in clean_paras]
    scored.sort(key=lambda item: item[0], reverse=True)
    return [para for _, para in scored[:top_k]], "deterministic_lexical_fallback"
