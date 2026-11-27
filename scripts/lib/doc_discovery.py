"""Autonomous Official Documentation Discovery Agent (scripts/lib/doc_discovery.py).

Discovers feature-specific official documentation URLs for products that still have
unverified atomic sub-features by inspecting same-publisher links inside already-fetched
official pages (strictly restricted to vendor_registry.json allowedHosts and HTTPS).
"""
from __future__ import annotations

import json
import re
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DISCOVERED_FILE_REL = Path("db") / "autonomous_discovered_sources.json"

STOPWORDS = {
    "the", "and", "for", "with", "from", "into", "over", "under", "that", "this",
    "your", "our", "all", "per", "via", "non", "pre", "post", "more", "about",
    "learn", "read", "view", "get", "see", "how", "use", "using", "support",
    "help", "docs", "documentation", "article", "articles", "guide", "overview",
    "microsoft", "office", "365", "enterprise", "cloud", "service", "services",
    "management", "security", "protection", "control", "controls", "data",
    "system", "platform", "solution", "solutions", "features", "feature",
}

SKIP_PATH_FRAGMENTS = (
    "/login", "/signin", "/sign-in", "/signup", "/sign-up", "/register",
    "/cart", "/checkout", "/contact", "/careers", "/jobs", "/press",
    "/newsroom", "/investors", "/legal", "/privacy", "/terms", "/cookie",
    "/status", "/community", "/forum", "/thread/", "/events", "/webinars/",
    "/blog/", "/podcast", "/video", "/demo", "/trial", "/download", "/tags/", "/tag/",
    ".zip", ".png", ".jpg", ".jpeg", ".svg", ".gif", ".mp4", ".exe", ".dmg",
)

DOC_BONUS_FRAGMENTS = (
    "/docs/", "/doc/", "/help/", "/article", "/articles/", "/kb/",
    "/knowledge", "/guide", "/manual", "/support/", "/admin/", "/security/",
    "/features", "/capabilities", "/editions", "/compare", "/plans",
)

HREF_RE = re.compile(r'<a\b[^>]*\bhref=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', re.I | re.S)
TAG_RE = re.compile(r"<[^>]+>")


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]{3,}", text.lower())
    return {w for w in words if w not in STOPWORDS and not w.isdigit()}


def extract_candidate_links(
    base_url: str,
    raw_html: str,
    allowed_hosts: set[str],
    unverified_feature_names: list[str],
    existing_urls: set[str],
    max_per_source: int = 3,
) -> list[dict[str, Any]]:
    """Extract top-scoring same-publisher doc URLs matching unverified atomic features."""
    if not raw_html or not unverified_feature_names:
        return []

    feature_tokens: set[str] = set()
    for name in unverified_feature_names:
        feature_tokens.update(_tokenize(name))
    if not feature_tokens:
        return []

    scored: dict[str, tuple[int, str]] = {}
    for href, anchor_html in HREF_RE.findall(raw_html):
        href = href.strip()
        if not href or href.startswith(("mailto:", "javascript:", "tel:")) or any(c in href for c in ("\r", "\n", "\t")):
            continue
        resolved = urllib.parse.urljoin(base_url, href)
        parsed = urllib.parse.urlparse(resolved)
        if parsed.scheme != "https" or parsed.netloc not in allowed_hosts:
            continue
        safe_path = urllib.parse.quote(parsed.path, safe="/:@!$&'()*+,;=-._~%")
        # Strip fragment and noisy tracking query params while preserving meaningful ?hl=en
        clean_query = ""
        if parsed.query:
            qs = urllib.parse.parse_qsl(parsed.query, keep_blank_values=False)
            kept = [(k, v) for k, v in qs if k.lower() in {"hl", "id", "article", "articleid", "doc"}]
            clean_query = urllib.parse.urlencode(kept)
        clean_url = urllib.parse.urlunparse((parsed.scheme, parsed.netloc, safe_path, "", clean_query, ""))
        if clean_url in existing_urls or clean_url == base_url:
            continue

        path_lower = parsed.path.lower()
        if len(path_lower) < 4 or path_lower in {"/", "/en", "/en-us", "/us/en"}:
            continue
        if any(bad in path_lower for bad in SKIP_PATH_FRAGMENTS):
            continue

        anchor_text = re.sub(r"\s+", " ", TAG_RE.sub(" ", anchor_html)).strip()
        url_tokens = _tokenize(parsed.path.replace("-", " ").replace("_", " ").replace("/", " "))
        anchor_tokens = _tokenize(anchor_text)
        overlap = (url_tokens | anchor_tokens) & feature_tokens
        if len(overlap) < 2:
            continue

        score = len(overlap) * 3 + len(url_tokens & feature_tokens) * 2
        if path_lower.endswith(".pdf") or any(good in path_lower for good in DOC_BONUS_FRAGMENTS):
            score += 4
        if len(anchor_text) >= 12:
            score += 1

        prev = scored.get(clean_url)
        if prev is None or score > prev[0]:
            scored[clean_url] = (score, anchor_text[:120])

    ranked = sorted(scored.items(), key=lambda kv: (-kv[1][0], kv[0]))[:max_per_source]
    return [
        {"url": url, "score": score, "anchor": anchor}
        for url, (score, anchor) in ranked
    ]


def load_discovered_bindings(root: Path) -> dict[str, set[str]]:
    """Return {url: {product_id}} from db/autonomous_discovered_sources.json."""
    path = root / DISCOVERED_FILE_REL
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}
    out: dict[str, set[str]] = {}
    for item in data.get("sources", []):
        url = item.get("url")
        pid = item.get("productId")
        if isinstance(url, str) and url.startswith("https://") and isinstance(pid, str) and pid:
            out.setdefault(url, set()).add(pid)
    return out


def merge_discovered_sources(
    root: Path,
    new_entries: list[dict[str, Any]],
    valid_product_ids: set[str],
    max_per_product: int = 4,
) -> dict[str, Any]:
    """Persist deduplicated, single-product-bound discovered official doc URLs."""
    path = root / DISCOVERED_FILE_REL
    existing: list[dict[str, Any]] = []
    if path.exists():
        try:
            existing = json.loads(path.read_text(encoding="utf-8")).get("sources", [])
        except Exception:
            existing = []

    by_url: dict[str, dict[str, Any]] = {}
    url_products: dict[str, set[str]] = {}
    for entry in [*existing, *new_entries]:
        url = entry.get("url")
        pid = entry.get("productId")
        if not (isinstance(url, str) and url.startswith("https://") and isinstance(pid, str) and pid in valid_product_ids):
            continue
        url_products.setdefault(url, set()).add(pid)
        if url not in by_url or entry.get("score", 0) > by_url[url].get("score", 0):
            by_url[url] = {
                "productId": pid,
                "url": url,
                "score": int(entry.get("score", 0)),
                "anchor": str(entry.get("anchor", ""))[:120],
                "discoveredFrom": str(entry.get("discoveredFrom", "")),
                "discoveredAt": str(entry.get("discoveredAt") or datetime.now(timezone.utc).isoformat()),
            }

    # Strictly keep single-product URLs and cap per product so queue stays focused & high-signal
    per_product: dict[str, list[dict[str, Any]]] = {}
    for url, entry in by_url.items():
        if len(url_products.get(url, set())) != 1:
            continue
        per_product.setdefault(entry["productId"], []).append(entry)

    final_sources: list[dict[str, Any]] = []
    for pid in sorted(per_product):
        ranked = sorted(per_product[pid], key=lambda e: (-e["score"], e["url"]))[:max_per_product]
        final_sources.extend(ranked)

    payload = {
        "schemaVersion": 1,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "totalDiscoveredSources": len(final_sources),
        "productsCovered": len({e["productId"] for e in final_sources}),
        "sources": final_sources,
    }
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload
