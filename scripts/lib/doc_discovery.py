"""Autonomous Official Documentation Discovery Agent (scripts/lib/doc_discovery.py).

Discovers feature-specific official documentation URLs for products that still have
unverified atomic sub-features by inspecting same-publisher links inside already-fetched
official pages (strictly restricted to vendor_registry.json allowedHosts and HTTPS).
"""
from __future__ import annotations

import html
import json
import re
import urllib.parse
import urllib.robotparser
import urllib.error
import xml.etree.ElementTree as ET

from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired
from lib.safe_http import SafeHttpViolationError, safe_urlopen_bytes
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DISCOVERED_FILE_REL = Path("db") / "autonomous_discovered_sources.json"
SYNONYMS_FILE_REL = Path("config") / "capability_synonyms.json"
WATCHER_AGENT = "CapagraphBot/1.0"
SITEMAP_CHILD_HINTS = (
    "sitemap-pages", "sitemap-doc", "sitemap-resources", "sitemap-help", "sitemap-product",
    "page-sitemap", "docs-sitemap", "doc", "guide", "kb", "article", "support", "manual",
)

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
    "/blog/", "/blogs/", "/customer-stories/", "/customers/", "/case-studies/", "/case-study/",
    "/fr/", "/de/", "/es/", "/pt/", "/br/", "/jp/", "/ja/", "/ko/",
    "/podcast", "/video", "/demo", "/trial", "/download", "/tags/", "/tag/",
    ".zip", ".png", ".jpg", ".jpeg", ".svg", ".gif", ".mp4", ".exe", ".dmg",
)

DOC_BONUS_FRAGMENTS = (
    "/docs/", "/doc/", "/help/", "/article", "/articles/", "/kb/",
    "/knowledge", "/guide", "/manual", "/support/", "/admin/", "/security/",
    "/features", "/capabilities", "/editions", "/compare", "/plans",
)

HREF_RE = re.compile(r'<a\b[^>]*\bhref=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', re.I | re.S)
TAG_RE = re.compile(r"<[^>]+>")


def load_capability_synonyms(root: Path) -> dict[str, dict[str, Any]]:
    """Load vendor-neutral functional definitions and cross-vendor terminology aliases."""
    path = root / SYNONYMS_FILE_REL
    if not path.exists():
        return {}
    try:
        raw = json.loads(path.read_text(encoding="utf-8")).get("capabilities", {})
    except Exception:
        return {}
    return {
        nid: {
            "concept": str(spec.get("concept", "")).strip(),
            "aliases": [str(a).strip() for a in spec.get("aliases", []) if str(a).strip()],
        }
        for nid, spec in raw.items()
        if isinstance(spec, dict)
    }


def enrich_feature_queries(nodes: dict[str, str], synonyms: dict[str, dict[str, Any]] | None = None) -> list[str]:
    """Combine ontology labels with vendor-native aliases for lexical discovery and passage ranking."""
    synonyms = synonyms or {}
    queries: list[str] = []
    for nid, name in nodes.items():
        spec = synonyms.get(nid)
        if spec:
            alias_str = " ".join(spec.get("aliases", ()))
            queries.append(f"{name} {alias_str} {spec.get('concept', '')}".strip())
        else:
            queries.append(name)
    return queries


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
        href = html.unescape(href).strip()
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
            kept = [(k, v) for k, v in qs if k.lower() in {"hl", "id", "article", "articleid", "doc", "topic", "contentid"}]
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
        is_doc_path = path_lower.endswith(".pdf") or any(good in path_lower for good in DOC_BONUS_FRAGMENTS)
        if len(overlap) < 2 and not (is_doc_path and len(overlap) >= 1 and len(url_tokens & feature_tokens) >= 1):
            continue

        score = len(overlap) * 3 + len(url_tokens & feature_tokens) * 2
        if is_doc_path:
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


def _sitemap_locations(raw: bytes) -> tuple[str, list[str]]:
    # Publisher inputs are untrusted. DTDs and external entities are unnecessary for sitemaps.
    if re.search(rb"<!\s*(?:DOCTYPE|ENTITY)", raw, flags=re.I):
        return "", []
    try:
        root = ET.fromstring(raw.decode("utf-8-sig"))
    except (ET.ParseError, UnicodeError):
        return "", []
    kind = root.tag.rsplit("}", 1)[-1]
    child = {"sitemapindex": "sitemap", "urlset": "url"}.get(kind)
    if not child:
        return "", []
    return kind, [entry.text.strip() for entry in root.findall(f"./{{*}}{child}/{{*}}loc") if entry.text]


def read_publisher_sitemaps(host: str, budget: RuntimeBudget | None = None) -> list[tuple[str, str]]:
    """Read a bounded set of publisher-declared public sitemaps from a single registered host."""
    robots_url = f"https://{host}/robots.txt"
    headers = {"User-Agent": f"{WATCHER_AGENT} (+https://capagraph.com/bot-policy)"}

    def read(url: str, limit: int) -> bytes:
        try:
            return safe_urlopen_bytes(
                url, allowed_hosts={host}, headers=headers, timeout=5, max_bytes=limit, budget=budget,
            )
        except RuntimeBudgetExpired:
            return b""
        except (SafeHttpViolationError, urllib.error.URLError, OSError, ValueError):
            return b""

    raw_robots = read(robots_url, 512_000)
    if not raw_robots:
        return []
    lines = raw_robots.decode("utf-8", errors="replace").splitlines()
    robots = urllib.robotparser.RobotFileParser()
    robots.parse(lines)

    def permitted(url: str) -> bool:
        try:
            parsed = urllib.parse.urlparse(url)
            return parsed.scheme == "https" and parsed.netloc == host and robots.can_fetch(WATCHER_AGENT, url)
        except ValueError:
            return False

    roots = re.findall(r"(?im)^sitemap:\s*(\S+)", "\n".join(lines))
    queue = list(dict.fromkeys(url for url in roots if permitted(url)))[:1]
    visited = set()
    documents = []
    while queue and len(visited) < 6:
        url = queue.pop(0)
        if url in visited:
            continue
        visited.add(url)
        kind, locations = _sitemap_locations(read(url, 1_000_000))
        if kind == "sitemapindex":
            permitted_children = [child for child in locations if permitted(child)]
            hinted = [
                child for child in permitted_children
                if any(hint in urllib.parse.urlparse(child).path.lower() for hint in SITEMAP_CHILD_HINTS)
            ]
            queue.extend(hinted or permitted_children[:2])
        elif kind == "urlset":
            documents.extend((loc, url) for loc in locations if permitted(loc))
    return documents


def rank_sitemap_documents(
    locations: list[tuple[str, str]], product_name: str, feature_names: list[str],
    existing_urls: set[str], limit: int = 3,
) -> list[dict[str, Any]]:
    product_terms = _tokenize(product_name)
    if not product_terms:
        return []
    required_product_matches = min(2, len(product_terms))
    feature_terms = [_tokenize(name) for name in feature_names]
    candidates = {}
    for url, sitemap_url in locations:
        if url in existing_urls:
            continue
        parsed_url = urllib.parse.urlparse(url)
        path = urllib.parse.unquote(parsed_url.path).lower()
        if any(fragment in path for fragment in SKIP_PATH_FRAGMENTS):
            continue
        kind = path.endswith(".pdf") or any(word in path for word in (*DOC_BONUS_FRAGMENTS, "/datasheets/"))
        if not kind:
            continue
        url_terms = _tokenize(path)
        host_terms = _tokenize(parsed_url.netloc.replace(".", " ")) if len(product_terms) == 1 else set()
        product_matches = len((url_terms | host_terms) & product_terms)
        feature_matches = max((len(url_terms & terms) for terms in feature_terms), default=0)
        if product_matches < required_product_matches or feature_matches < 1:
            continue
        candidates[url] = {"url": url, "score": 2 * product_matches + feature_matches, "anchor": "",
                           "discoveredFrom": sitemap_url}
    return sorted(candidates.values(), key=lambda item: (-item["score"], item["url"]))[:limit]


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


def load_exhausted_discovered_urls(root: Path, extraction_version: int) -> set[str]:
    """Return previously evaluated 0-yield or blocked URLs for the current extraction version."""
    path = root / DISCOVERED_FILE_REL
    if not path.exists():
        return set()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return set()
    if data.get("exhaustedExtractionVersion") != extraction_version:
        return set()
    return {u for u in data.get("exhaustedUrls", []) if isinstance(u, str) and u.startswith("https://")}


def merge_discovered_sources(
    root: Path,
    new_entries: list[dict[str, Any]],
    valid_product_ids: set[str],
    max_per_product: int = 4,
    current_evidence_sources: set[tuple[str, str]] | None = None,
    exhausted_urls: set[str] | None = None,
    extraction_version: int | None = None,
) -> dict[str, Any]:
    """Persist deduplicated, single-product-bound discovered official doc URLs."""
    path = root / DISCOVERED_FILE_REL
    raw_doc: dict[str, Any] = {}
    existing: list[dict[str, Any]] = []
    if path.exists():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                raw_doc = loaded
                existing = loaded.get("sources", [])
        except Exception:
            raw_doc = {}
            existing = []

    current_evidence_sources = current_evidence_sources or set()
    proved_urls = {url for _, url in current_evidence_sources}
    if extraction_version is not None:
        prior_exhausted = (
            set(raw_doc.get("exhaustedUrls", []))
            if raw_doc.get("exhaustedExtractionVersion") == extraction_version
            else set()
        )
        all_exhausted = (prior_exhausted | set(exhausted_urls or set())) - proved_urls
    else:
        all_exhausted = set(exhausted_urls or set()) - proved_urls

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
                **({"origin": entry["origin"]} if entry.get("origin") in {"verified_seed", "previous_catalog"} else {}),
            }

    # Strictly keep single-product URLs and cap per product so queue stays focused & high-signal
    per_product: dict[str, list[dict[str, Any]]] = {}
    for url, entry in by_url.items():
        if url in all_exhausted or len(url_products.get(url, set())) != 1:
            continue
        per_product.setdefault(entry["productId"], []).append(entry)

    final_sources: list[dict[str, Any]] = []
    for pid in sorted(per_product):
        # Keep proved sources ahead of discovery heuristics when the Watcher confirms the same content.
        ranked = sorted(per_product[pid], key=lambda e: (
            (pid, e["url"]) not in current_evidence_sources, -e["score"], e["url"],
        ))
        final_sources.extend(ranked[:max_per_product])

    payload = {
        "schemaVersion": 1,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "totalDiscoveredSources": len(final_sources),
        "productsCovered": len({e["productId"] for e in final_sources}),
        **(
            {
                "exhaustedExtractionVersion": extraction_version or 0,
                "exhaustedUrls": sorted(all_exhausted)[-2500:],
            }
            if extraction_version is not None or all_exhausted
            else {}
        ),
        "sources": final_sources,
    }
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload
