#!/usr/bin/env python3
"""
Capagraph — Autonomous 4-Stage Multi-Vendor Watcher, Extractor & Critic Pipeline
(scripts/capagraph_agent_pipeline.py)

Stage 1 [Policy & robots.txt Gate]: Validates every URL in catalog.ts against vendor_registry.json & live robots.txt
Stage 2 [Concurrent Hash Watcher & Private Vault]: Parallel SHA-256 diff detection + dated .internal_evidence_vault/ archiving
Stage 3 [Extractor Agent]: Examines changed or due sources within the exact product and atomic-feature scope
Stage 4 [Critic & Copyright Gate]: Checks literal evidence, independently reviews the claim, and quarantines failures
"""

from __future__ import annotations

import concurrent.futures
import hashlib
import html
import http.client
import io
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.robotparser
import urllib.request
from datetime import datetime, timezone
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime
from functools import partial
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from lib.doc_discovery import (  # noqa: E402
    DISCOVERED_FILE_REL, enrich_feature_queries, extract_candidate_links, load_capability_synonyms,
    load_exhausted_discovered_urls, merge_discovered_sources, rank_sitemap_documents, read_publisher_sitemaps,
)
from lib.llm_router import call_structured_llm, flush_router_telemetry  # noqa: E402
from lib.product_evidence import (  # noqa: E402
    EXTRACTION_VERSION, binding_index, curated_document_bindings, is_product_evidence_source, read_products,
    reconcile_evidence, sanitize_snapshot_for_publication,
)
from lib.evidence_precision import matches_document, search_terms
from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired, read_response  # noqa: E402
from lib.source_policy import index_source_policies, policy_for_url  # noqa: E402

POLICY_FILE = ROOT / "config" / "vendor_registry.json"
ONTOLOGY_FILE = ROOT / "db" / "ontology_v1.json"
CATALOG_TS_FILE = ROOT / "src" / "data" / "catalog.ts"
PRIVATE_EVIDENCE_DIR = ROOT / ".internal_evidence_vault"
WATCHLIST_SNAPSHOT_FILE = ROOT / "db" / "official_watchlist_snapshot.json"
VERIFIED_FACTS_FILE = ROOT / "db" / "autonomous_verified_facts.json"
QUARANTINE_FILE = ROOT / "db" / "autonomous_quarantine_log.json"
SOURCE_STATUS_FILE = ROOT / "db" / "autonomous_source_status.json"


class PolicyViolationError(RuntimeError):
    pass


def load_source_policies() -> dict[str, dict[str, Any]]:
    registry = json.loads(POLICY_FILE.read_text(encoding="utf-8"))
    return index_source_policies(registry)


def extract_all_catalog_urls() -> list[str]:
    src = CATALOG_TS_FILE.read_text(encoding="utf-8")
    raw_urls = re.findall(r'https://[^\s"\'`,)]+', src)
    seen: set[str] = set()
    ordered: list[str] = []
    for u in raw_urls:
        if u not in seen:
            seen.add(u)
            ordered.append(u)
    return ordered


def check_live_robots_txt(url: str, user_agent: str = "CapagraphBot/1.0", *,
                          budget: RuntimeBudget | None = None) -> bool:
    from lib.safe_http import check_robots_fail_closed

    return check_robots_fail_closed(url, user_agent=user_agent, timeout=6, budget=budget)


class OfficialSourceRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self, source_policies: dict[str, dict[str, Any]], policy: dict[str, Any],
                 budget: RuntimeBudget | None = None):
        self.source_policies = source_policies
        self.policy = policy
        self.budget = budget

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if policy_for_url(newurl, self.source_policies) != self.policy:
            raise PolicyViolationError("unregistered_redirect")
        if not check_live_robots_txt(newurl, budget=self.budget):
            raise PolicyViolationError("redirect_robots_disallowed")
        if self.budget is not None:
            req.timeout = self.budget.timeout(req.timeout)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def copyright_similarity_guard(fact_summary: str, raw_source_text: str) -> bool:
    if not fact_summary or len(fact_summary) > 500:
        return False
    matcher = SequenceMatcher(None, fact_summary.lower(), raw_source_text[:8000].lower())
    longest = matcher.find_longest_match(
        0, len(fact_summary), 0, min(len(raw_source_text), 8000)
    )
    return longest.size <= 95


def _extract_pdf_text(raw: bytes, max_pages: int = 1000, *, budget=None) -> tuple[str, str]:
    """Extract clean text and modification date from an official vendor PDF datasheet."""
    try:
        from pypdf import PdfReader
    except ImportError:
        return "", ""
    try:
        reader = PdfReader(io.BytesIO(raw))
        chunks = []
        chars = 0
        for index in range(min(len(reader.pages), max_pages)):
            if budget:
                budget.timeout(60)
            if chars >= 3_000_000:
                break
            try:
                page_text = reader.pages[index].extract_text() or ""
            except Exception as exc:
                print(f"[pdf] page {index+1} unreadable ({type(exc).__name__})")
                continue
            if page_text.strip():
                page_text = page_text[:min(40000, 3_000_000 - chars)]
                chars += len(page_text)
                chunks.append(f"[PDF page {index+1}] {page_text}")

        text = re.sub(r"\s+", " ", " ".join(chunks)).strip()
        meta = reader.metadata or {}
        raw_mod = str(meta.get("/ModDate") or meta.get("/CreationDate") or "")
        # Normalize PDF date D:YYYYMMDD... -> YYYY-MM-DD
        m = re.search(r"D:(\d{4})(\d{2})(\d{2})", raw_mod)
        mod_iso = f"{m.group(1)}-{m.group(2)}-{m.group(3)}" if m else ""
        return text, mod_iso
    except RuntimeBudgetExpired:
        raise
    except Exception:
        return "", ""


_PDF_FRESH_MAX_DAYS = 365
_PDF_MAX_AGE_YEARS = 2


def _evaluate_pdf_freshness(
    pdf_mod_date: str,
    last_modified: str,
    url: str,
    now: datetime | None = None,
) -> tuple[str, str]:
    """Classify official PDF freshness:
    - Hard cutoff: strictly older than (current_year - 2) -> ('expired', effective_date)
    - Fresh: <= 12 months (365 days) -> ('fresh', effective_date)
    - Aging: > 12 months but >= (current_year - 2) -> ('aging', effective_date)
    - Undated: no metadata/header/URL year -> ('undated', '')
    """
    ref_now = now or datetime.now(timezone.utc)
    min_allowed_year = ref_now.year - _PDF_MAX_AGE_YEARS
    doc_dt: datetime | None = None
    effective_iso = ""

    if pdf_mod_date:
        try:
            doc_dt = datetime.strptime(pdf_mod_date[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
            effective_iso = pdf_mod_date[:10]
        except ValueError:
            doc_dt = None

    if doc_dt is None and last_modified:
        try:
            parsed_lm = parsedate_to_datetime(last_modified)
            if parsed_lm.tzinfo is None:
                parsed_lm = parsed_lm.replace(tzinfo=timezone.utc)
            doc_dt = parsed_lm
            effective_iso = parsed_lm.strftime("%Y-%m-%d")
        except Exception:
            doc_dt = None

    if doc_dt is None:
        m = re.search(r"(?:^|[/\-_])(20\d{2})(?:[/\-_]|$)", urllib.parse.urlparse(url).path)
        if m:
            yr = int(m.group(1))
            if 2000 <= yr <= ref_now.year + 1:
                doc_dt = datetime(yr, 1, 1, tzinfo=timezone.utc)
                effective_iso = f"{yr}-01-01"

    if doc_dt is None:
        return "undated", ""
    if doc_dt.year < min_allowed_year:
        return "expired", effective_iso
    age_days = (ref_now - doc_dt).days
    if doc_dt.date() > ref_now.date():
        return "future_dated", effective_iso
    if age_days > _PDF_FRESH_MAX_DAYS:
        return "aging", effective_iso
    return "fresh", effective_iso


def _classify_http_reason(exc: Exception) -> str:
    if isinstance(exc, urllib.error.HTTPError):
        if exc.code == 403:
            return "http_403"
        if exc.code == 429:
            return "http_429"
        if exc.code in (404, 410):
            return "source_removed"
        return f"http_{exc.code}"
    return "fetch_error"


_HOST_RATE_LOCK = threading.Lock()
_HOST_LAST_REQUEST_TS: dict[str, float] = {}
_POLITE_HOST_MIN_INTERVAL_SEC = 1.0
_MAX_RETRY_AFTER_SEC = 15.0


def _wait_polite_host_slot(host: str, budget: RuntimeBudget) -> None:
    """Enforce polite per-host spacing so parallel workers avoid burst 429 limits."""
    with _HOST_RATE_LOCK:
        now = time.monotonic()
        prev = _HOST_LAST_REQUEST_TS.get(host, 0.0)
        wait = _POLITE_HOST_MIN_INTERVAL_SEC - (now - prev)
        if wait > 0:
            if budget.remaining() <= wait:
                raise RuntimeBudgetExpired()
            _HOST_LAST_REQUEST_TS[host] = prev + _POLITE_HOST_MIN_INTERVAL_SEC
        else:
            _HOST_LAST_REQUEST_TS[host] = now
    if wait > 0:
        budget.sleep(wait)


def _parse_retry_after_seconds(header_val: str | None) -> float:
    """Parse RFC 9110 Retry-After header (seconds or HTTP-date), capped safely."""
    if not header_val:
        return 3.0
    raw = header_val.strip()
    if raw.isdigit():
        return min(float(int(raw)), _MAX_RETRY_AFTER_SEC)
    try:
        dt = parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = (dt - datetime.now(timezone.utc)).total_seconds()
        return max(1.0, min(delta, _MAX_RETRY_AFTER_SEC))
    except Exception:
        return 3.0


def _fetch_single_official_source(
    url: str, source_policies: dict[str, dict[str, Any]], prev_hashes: dict[str, str], budget: RuntimeBudget,
    *, known_pdfs: frozenset[str] = frozenset(), retry_transient: bool = True,
) -> dict[str, Any]:
    parsed = urllib.parse.urlparse(url)
    pol = policy_for_url(url, source_policies)
    if pol is None:
        return {"url": url, "ok": False, "access_status": "unregistered_host", "reason": "unregistered_host"}
    if not check_live_robots_txt(url, budget=budget):
        return {"url": url, "ok": False, "access_status": "robots_disallowed", "reason": "robots_disallowed"}

    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "CapagraphBot/1.0 (+https://capagraph.com/bot-policy)"},
        )
        opener = urllib.request.build_opener(OfficialSourceRedirect(source_policies, pol, budget))
        resp_data = None
        for attempt in range(2):
            _wait_polite_host_slot(parsed.netloc, budget)
            try:
                with opener.open(req, timeout=budget.timeout(15)) as resp:
                    resolved_url = resp.geturl() if hasattr(resp, "geturl") else url
                    ctype = resp.headers.get_content_type()
                    last_modified = resp.headers.get("Last-Modified", "")
                    is_pdf = ctype == "application/pdf" or parsed.path.lower().endswith(".pdf")
                    is_pdf = is_pdf or (isinstance(resolved_url, str) and urllib.parse.urlsplit(resolved_url).path.lower().endswith(".pdf"))
                    if not is_pdf and ctype not in {"text/html", "application/xhtml+xml", "text/plain", "application/octet-stream"}:
                        return {"url": url, "ok": False, "access_status": "unsupported_document_type", "reason": "unsupported_document_type"}
                    max_bytes = 48_000_000 if is_pdf else 3_000_000
                    raw = read_response(resp, max_bytes + 1, budget)
                    if len(raw) > max_bytes:
                        return {"url": url, "ok": False, "access_status": "document_too_large", "reason": "document_too_large"}
                    if raw[:2] == b"\x1f\x8b":
                        import gzip
                        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
                            raw = stream.read(max_bytes + 1)
                        if len(raw) > max_bytes:
                            return {"url": url, "ok": False, "access_status": "document_too_large", "reason": "document_too_large"}
                    is_pdf = is_pdf or raw.startswith(b"%PDF-")
                    if ctype == "application/octet-stream" and not is_pdf:
                        return {"url": url, "ok": False, "access_status": "unsupported_document_type", "reason": "unsupported_document_type"}
                    resp_data = (ctype, last_modified, is_pdf, raw)
                    break
            except urllib.error.HTTPError as http_exc:
                if retry_transient and http_exc.code in (429, 503) and attempt == 0:
                    delay = _parse_retry_after_seconds(http_exc.headers.get("Retry-After") if http_exc.headers else None)
                    http_exc.close()
                    budget.sleep(delay)
                    continue
                raise
        assert resp_data is not None
        ctype, last_modified, is_pdf, raw = resp_data

        raw_html = ""
        pdf_mod_date = ""
        pdf_freshness = ""
        if is_pdf:
            cleaned, pdf_mod_date = _extract_pdf_text(raw, budget=budget)
            if not cleaned:
                return {"url": url, "ok": False, "access_status": "pdf_extract_empty", "reason": "pdf_extract_empty"}
            pdf_freshness, effective_iso = _evaluate_pdf_freshness(pdf_mod_date, last_modified, url)
            if effective_iso and not pdf_mod_date:
                pdf_mod_date = effective_iso
            if pdf_freshness != "fresh":
                status = f"stale_pdf_{pdf_freshness}"
                return {
                    "url": url,
                    "ok": False,
                    "access_status": status,
                    "reason": status,
                    "document_type": "pdf",
                    "pdf_mod_date": pdf_mod_date,
                    "pdf_freshness": pdf_freshness,
                }
        else:
            raw_html = raw.decode("utf-8", errors="replace")
            cleaned = re.sub(
                r"<(script|style)[^>]*>.*?</\1>", " ", raw_html, flags=re.DOTALL | re.I
            )
            cleaned = re.sub(r"<[^>]+>", " ", cleaned)
            cleaned = re.sub(r"\s+", " ", html.unescape(cleaned)).strip()

        sha256 = hashlib.sha256(cleaned.encode("utf-8")).hexdigest()
        access_status = "js_only" if (not is_pdf and len(cleaned) < 200) else "ok"

        changed = (url in prev_hashes) and (prev_hashes[url] != sha256)
        is_new = url not in prev_hashes

        # Archive dated snapshot privately whenever new or changed
        archive_rel = ""
        if (changed or is_new) and pol["contentUsagePolicy"] != "metadata_link_only":
            stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
            vault_dir = PRIVATE_EVIDENCE_DIR / pol["vendorSlug"]
            vault_dir.mkdir(parents=True, exist_ok=True)
            snap_path = vault_dir / f"{stamp}_{sha256[:12]}.txt"
            snap_path.write_text(f"URL: {url}\nSHA256: {sha256}\n\n{cleaned}", encoding="utf-8")
            archive_rel = str(snap_path.relative_to(ROOT))

        return {
            "url": url,
            "resolved_url": resolved_url,
            "ok": True,
            "access_status": access_status,
            "document_type": "pdf" if is_pdf else "html",
            "last_modified": last_modified,
            "pdf_mod_date": pdf_mod_date,
            "pdf_freshness": pdf_freshness,
            "vendor": pol["vendorSlug"],
            "content_usage": pol["contentUsagePolicy"],
            "topic": f"{pol['legalName']} ({parsed.path[:55] or '/'})",
            "sha256": sha256,
            "changed": changed,
            "is_new": is_new,
            "cleaned_text": cleaned,
            "raw_html": raw_html,
            "archive_rel": archive_rel,
            "checked_at": datetime.now(timezone.utc).isoformat(),
        }
    except PolicyViolationError as exc:
        return {"url": url, "ok": False, "access_status": str(exc), "reason": str(exc)}
    except (OSError, ValueError, http.client.HTTPException) as exc:
        if not budget.remaining():
            raise RuntimeBudgetExpired() from exc
        status_code = _classify_http_reason(exc)
        if status_code == "source_removed":
            return {"url": url, "ok": False, "access_status": "source_removed", "reason": "source_removed"}
        # An unavailable response can retain the last hash, never a fresh verification timestamp.
        if url in prev_hashes and url not in known_pdfs and not parsed.path.lower().endswith(".pdf"):
            return {
                "url": url,
                "ok": True,
                "access_status": status_code,
                "document_type": "pdf" if parsed.path.lower().endswith(".pdf") else "html",
                "last_modified": "",
                "pdf_mod_date": "",
                "vendor": pol["vendorSlug"],
                "content_usage": pol["contentUsagePolicy"],
                "topic": f"{pol['legalName']} (Cached Hash — {type(exc).__name__})",
                "sha256": prev_hashes[url],
                "changed": False,
                "is_new": False,
                "cleaned_text": "",
                "archive_rel": "",
                "checked_at": datetime.now(timezone.utc).isoformat(),
            }
        return {"url": url, "ok": False, "access_status": status_code, "reason": str(exc)[:120]}


def _collect_until_deadline(items, work, budget: RuntimeBudget):
    """Keep at most one task per worker pending, and collect jobs already finished."""
    items = iter(items)

    def run(item):
        budget.timeout(float("inf"))
        return work(item)

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        active = set()
        while budget.remaining():
            while len(active) < 8 and budget.remaining():
                item = next(items, None)
                if item is None:
                    break
                active.add(pool.submit(run, item))
            if not active:
                return
            finished, active = concurrent.futures.wait(
                active, timeout=budget.remaining(), return_when=concurrent.futures.FIRST_COMPLETED,
            )
            for future in finished:
                try:
                    yield future.result()
                except RuntimeBudgetExpired:
                    pass
        for future in concurrent.futures.as_completed(active):
            try:
                yield future.result()
            except RuntimeBudgetExpired:
                pass


BLOCKED_SOURCE_STATUSES = {
    "http_403", "http_429", "robots_disallowed", "redirect_robots_disallowed", "robots_blocked", "js_only",
}


def blocked_sources(sources, results, previous, checked_at):
    """Retain the latest restriction per bound URL until a completed check supersedes it."""
    blocked = {
        entry["url"]: entry for entry in previous
        if entry["url"] in sources and entry.get("accessStatus") in BLOCKED_SOURCE_STATUSES
    }
    for url in sources:
        if url not in results:
            continue
        result = results[url]
        status = result.get("access_status")
        if status in BLOCKED_SOURCE_STATUSES:
            blocked[url] = {"url": url, "accessStatus": status, "checkedAt": result.get("checked_at") or checked_at}
        elif status == "ok" or status == "source_removed":
            blocked.pop(url, None)
    return list(blocked.values())


def run_autonomous_pipeline(max_extractions_per_run: int | None = None) -> dict[str, Any]:
    try:
        return _run_autonomous_pipeline_inner(max_extractions_per_run=max_extractions_per_run)
    finally:
        flush_router_telemetry()


def _run_autonomous_pipeline_inner(max_extractions_per_run: int | None = None) -> dict[str, Any]:
    budget = RuntimeBudget.from_environment()
    started = time.monotonic()
    # Reserve at least half the window for extraction and independent criticism.
    network_window = budget.remaining()
    watcher_budget = RuntimeBudget(started + network_window / 3)
    discovery_budget = RuntimeBudget(started + network_window / 2)
    if max_extractions_per_run is None:
        max_extractions_per_run = max(0, int(os.getenv("CAPAGRAPH_MAX_EXTRACTIONS", "300")))
    ontology = json.loads(ONTOLOGY_FILE.read_text(encoding="utf-8"))
    synonyms = load_capability_synonyms(ROOT)
    products = read_products(ROOT)
    bindings = binding_index(products, ROOT)
    curated_urls = dict.fromkeys(url for pid, url in curated_document_bindings(ROOT) if pid in products)
    discovered_file = ROOT / DISCOVERED_FILE_REL
    if discovered_file.exists():
        for entry in json.loads(discovered_file.read_text(encoding="utf-8")).get("sources", []):
            url, pid = entry.get("url"), entry.get("productId")
            if entry.get("origin") == "verified_seed" and bindings.get(url) == {pid}:
                curated_urls.setdefault(url)

    node_names = {node["id"]: node["name"]["en"] for node in ontology["nodes"]}
    feature_sets = {
        product_id: {
            node_id: node_names[node_id]
            for node_id in product.get("inScopeNodes", set())
            if node_id in node_names
        }
        for product_id, product in products.items()
    }
    source_policies = load_source_policies()
    vendor_hosts: dict[str, set[str]] = {}
    for host, pol in source_policies.items():
        if "://" not in host and pol.get("contentUsagePolicy") != "metadata_link_only":
            vendor_hosts.setdefault(pol["vendorSlug"], set()).add(host)
    slas = {pol["vendorSlug"]: pol["freshnessSlaDays"] for pol in source_policies.values()}
    regular_urls = list(dict.fromkeys(u for u in [*extract_all_catalog_urls(), *bindings] if u not in curated_urls))
    all_urls = [*curated_urls, *regular_urls]

    prev_hashes: dict[str, str] = {}
    old_watchlist: dict[str, dict] = {}
    watch_cursor = None
    if WATCHLIST_SNAPSHOT_FILE.exists():
        try:
            old_snap = json.loads(WATCHLIST_SNAPSHOT_FILE.read_text(encoding="utf-8"))
            watch_cursor = old_snap.get("watchCursor")
            for s in old_snap.get("sources", []):
                if s.get("url") and s.get("sha256"):
                    prev_hashes[s["url"]] = s["sha256"]
                    old_watchlist[s["url"]] = s
        except Exception:
            pass

    known_pdfs = frozenset(
        url for url, entry in old_watchlist.items() if entry.get("document_type") == "pdf"
    )
    previous = json.loads(VERIFIED_FACTS_FILE.read_text(encoding="utf-8")) if VERIFIED_FACTS_FILE.exists() else {}
    verified_nodes_by_prod: dict[str, set[str]] = {}
    for f in previous.get("facts", []):
        if f.get("supportLevel") in {"full", "partial", "none"}:
            verified_nodes_by_prod.setdefault(f.get("productId", ""), set()).add(f.get("capabilityNodeId", ""))

    # Stage 1 & 2: Concurrent Watcher across all catalog + discovered URLs
    if watch_cursor in regular_urls:
        index = regular_urls.index(watch_cursor)
        regular_urls = regular_urls[index:] + regular_urls[:index]
    watch_order = [*curated_urls, *regular_urls]
    print(f"[watcher] Starting {len(watch_order)} URLs ({len(curated_urls)} curated)")
    fetched_results = list(_collect_until_deadline(
        watch_order, partial(_fetch_single_official_source, source_policies=source_policies,
                             prev_hashes=prev_hashes, budget=watcher_budget, known_pdfs=known_pdfs), watcher_budget,
    ))
    fetched_urls = {r["url"] for r in fetched_results}
    watch_cursor = next((url for url in regular_urls if url not in fetched_urls), None)
    print(f"[watcher] Finished {len(fetched_results)} URLs in {time.monotonic() - started:.1f}s")

    # Stage 2B: Autonomous Official Doc Discovery (1-hop same-publisher feature docs)
    discovery_started = time.monotonic()
    watched_url_set = set(all_urls)
    prior_exhausted = load_exhausted_discovered_urls(ROOT, EXTRACTION_VERSION)
    prior_fact_urls = {
        f.get("officialSourceUrl")
        for f in previous.get("facts", [])
        if f.get("supportLevel") in {"full", "partial", "none"} and isinstance(f.get("officialSourceUrl"), str)
    }
    prior_checks = previous.get("sourceChecks", {})
    blocked_this_run = {
        r["url"] for r in fetched_results
        if r.get("access_status") in {
            "http_403", "http_429", "robots_disallowed", "redirect_robots_disallowed",
            "js_only", "source_removed", "pdf_extract_empty", "unsupported_document_type",
        } or str(r.get("access_status", "")).startswith("stale_pdf_")
    }
    readable_digests = {
        result["url"]: result["sha256"] for result in fetched_results
        if result.get("access_status") == "ok" and result.get("content_usage") != "metadata_link_only"
    }
    exhausted_this_run = (
        prior_exhausted
        | blocked_this_run
        | {
            url for url, chk in prior_checks.items()
            if url not in prior_fact_urls
            and chk.get("extractionVersion") == EXTRACTION_VERSION
            and (url not in fetched_urls or chk.get("checkedHash") == readable_digests.get(url))
        }
    ) - prior_fact_urls
    discovery_exclude_urls = watched_url_set | exhausted_this_run

    discovered_candidates: list[dict[str, Any]] = []
    for res in fetched_results:
        if not discovery_budget.remaining():
            break
        if not res.get("ok") or not res.get("raw_html") or res.get("content_usage") == "metadata_link_only":
            continue
        url = res["url"]
        pids = bindings.get(url, set())
        if len(pids) != 1:
            continue
        pid = next(iter(pids))
        allowed_hosts = vendor_hosts.get(res["vendor"], set())
        if urllib.parse.urlparse(url).netloc not in allowed_hosts:
            continue
        verified_set = verified_nodes_by_prod.get(pid, set())
        unverified_nodes = {
            nid: fname for nid, fname in feature_sets.get(pid, {}).items() if nid not in verified_set
        }
        if not unverified_nodes:
            continue
        unverified_queries = enrich_feature_queries(unverified_nodes, synonyms)
        for item in extract_candidate_links(
            url, res["raw_html"], allowed_hosts, unverified_queries, discovery_exclude_urls, max_per_source=6
        ):
            if not is_product_evidence_source(pid, item["url"]) or not matches_document(pid, item["url"]):
                continue
            discovered_candidates.append({
                "productId": pid,
                "url": item["url"],
                "score": item["score"],
                "anchor": item["anchor"],
                "discoveredFrom": url,
            })

    readable_products = {
        pid for result in fetched_results if result.get("access_status") == "ok"
        and result.get("content_usage") != "metadata_link_only"
        for pid in bindings.get(result["url"], set())
    }
    sitemap_hosts = {}
    for pid, product in products.items():
        fset = feature_sets[pid]
        if not fset:
            continue
        target_min = len(fset)
        if pid in readable_products and len(verified_nodes_by_prod.get(pid, set()) & set(fset)) >= target_min:
            continue
        publisher_hosts = {
            host for url in product["sources"]
            if (policy := policy_for_url(url, source_policies)) is not None
            for host in vendor_hosts.get(policy["vendorSlug"], set())
        }
        if publisher_hosts:
            sitemap_hosts[pid] = publisher_hosts
    if sitemap_hosts and discovery_budget.remaining():
        hosts = sorted(set().union(*sitemap_hosts.values()))
        sitemap_budget = RuntimeBudget(time.monotonic() + discovery_budget.remaining() * 0.55)

        def read_sitemaps(host):
            return host, read_publisher_sitemaps(host, budget=sitemap_budget)

        sitemap_documents = dict(_collect_until_deadline(hosts, read_sitemaps, sitemap_budget))
        for pid, hosts in sorted(sitemap_hosts.items()):
            verified_set = verified_nodes_by_prod.get(pid, set())
            unverified_nodes = {
                nid: fname for nid, fname in feature_sets[pid].items() if nid not in verified_set
            } or feature_sets[pid]
            for item in rank_sitemap_documents(
                [doc for host in sorted(hosts) for doc in sitemap_documents.get(host, [])],
                products[pid]["name"], enrich_feature_queries(unverified_nodes, synonyms), discovery_exclude_urls,
                limit=12,
            ):
                if is_product_evidence_source(pid, item["url"]) and matches_document(pid, item["url"]):
                    discovered_candidates.append({"productId": pid, **item})

    if os.getenv("TAVILY_API_KEY", "").strip() and discovery_budget.remaining():
        from lib.discovery_and_embed import discover_official_urls_via_tavily

        max_tavily = max(0, int(os.getenv("CAPAGRAPH_MAX_TAVILY_QUERIES", "12")))
        candidates_by_pid = {c["productId"] for c in discovered_candidates}
        active_bound_by_pid: dict[str, int] = {}
        for u, pids in bindings.items():
            if len(pids) == 1 and u not in exhausted_this_run:
                pid_only = next(iter(pids))
                active_bound_by_pid[pid_only] = active_bound_by_pid.get(pid_only, 0) + 1

        tavily_targets: list[tuple[int, int, int, str, set[str], dict[str, str]]] = []
        for pid, hosts in sorted(sitemap_hosts.items()):
            verified_set = verified_nodes_by_prod.get(pid, set())
            unverified_nodes = {
                nid: fname for nid, fname in feature_sets[pid].items() if nid not in verified_set
            }
            if not unverified_nodes:
                continue
            has_new = 1 if pid in candidates_by_pid else 0
            active_cnt = active_bound_by_pid.get(pid, 0)
            if active_cnt <= 1 or not has_new:
                tavily_targets.append((active_cnt, has_new, -len(unverified_nodes), pid, hosts, unverified_nodes))
        tavily_targets.sort()

        tavily_added = 0
        tavily_found = 0
        tavily_attempts = 0
        for _, _, _, pid, hosts, unverified_nodes in tavily_targets[:max_tavily]:
            if not discovery_budget.remaining():
                break
            allowed_list = sorted(
                h for h in hosts
                if (pol := policy_for_url(f"https://{h}/", source_policies)) is not None
                and pol.get("tosReviewed")
                and pol.get("robotsTxtAllowed")
                and pol.get("contentUsagePolicy") != "metadata_link_only"
            )
            if not allowed_list:
                continue
            search_name, hint_features = search_terms(
                pid, products[pid]["name"], unverified_nodes, cycle=datetime.now(timezone.utc).date().toordinal()
            )
            tavily_attempts += 1
            found_urls = discover_official_urls_via_tavily(
                search_name,
                allowed_list,
                topic_hint=f"{hint_features} documentation guide",
                max_results=5,
                budget=discovery_budget,
            )
            seed_origin = products[pid]["sources"][0] if products[pid].get("sources") else f"https://{allowed_list[0]}/"
            tavily_found += len(found_urls)
            for cand_url in found_urls:
                if cand_url in discovery_exclude_urls:
                    continue
                pol = policy_for_url(cand_url, source_policies)
                if (
                    pol is None
                    or not pol.get("tosReviewed")
                    or not pol.get("robotsTxtAllowed")
                    or pol.get("contentUsagePolicy") == "metadata_link_only"
                ):
                    continue
                if not is_product_evidence_source(pid, cand_url) or not matches_document(pid, cand_url):
                    continue
                try:
                    robots_ok = check_live_robots_txt(cand_url, budget=discovery_budget)
                except RuntimeBudgetExpired:
                    break
                if not robots_ok:
                    continue
                discovered_candidates.append({
                    "productId": pid,
                    "url": cand_url,
                    "score": 16,
                    "anchor": f"tavily:{hint_features[:80]}",
                    "discoveredFrom": seed_origin,
                })
                discovery_exclude_urls.add(cand_url)
                tavily_added += 1
        if tavily_targets:
            print(
                f"[discovery:tavily] Attempted {tavily_attempts} gap products, returned {tavily_found} URLs "
                f"-> {tavily_added} policy+robots-verified URLs"
            )

    fetched_status_by_url = {r["url"]: str(r.get("access_status") or "") for r in fetched_results}
    current_evidence_sources = {
        (pid, url) for fact in previous.get("facts", [])
        if (pid := fact.get("productId")) is not None and (url := fact.get("officialSourceUrl"))
        and bindings.get(url) == {pid}
        and fetched_status_by_url.get(url, "") != "source_removed"
        and not fetched_status_by_url.get(url, "").startswith("stale_pdf_")
        and fact.get("capabilityNodeId") in feature_sets.get(pid, {})
        and fact.get("supportLevel") in {"full", "partial", "none"}
    }
    discovered_meta = merge_discovered_sources(
        ROOT, discovered_candidates, set(products), max_per_product=28,
        current_evidence_sources=current_evidence_sources,
        exhausted_urls=exhausted_this_run,
        extraction_version=EXTRACTION_VERSION,
    )
    bindings = binding_index(products, ROOT)
    newly_discovered_urls = [u for u in bindings if u not in watched_url_set]
    if newly_discovered_urls:
        all_urls.extend(newly_discovered_urls)
        fetched_results.extend(_collect_until_deadline(
            newly_discovered_urls, partial(_fetch_single_official_source, source_policies=source_policies,
                                           prev_hashes=prev_hashes, budget=discovery_budget, known_pdfs=known_pdfs), discovery_budget,
        ))
    print(f"[discovery] Finished in {time.monotonic() - discovery_started:.1f}s")

    # Sort deterministically by URL order
    url_order = {u: i for i, u in enumerate(all_urls)}
    fetched_results.sort(key=lambda r: url_order.get(r["url"], 9999))

    result_by_url = {r["url"]: r for r in fetched_results}
    deferred_sources = {
        url: policy
        for url in bindings if url not in result_by_url
        and (policy := policy_for_url(url, source_policies)) is not None
    }
    extraction_started = time.monotonic()
    print(f"[extraction] Starting with {budget.remaining():.1f}s remaining")
    snapshot, quarantined_items = reconcile_evidence(
        previous, fetched_results, bindings, products, feature_sets, node_names, slas,
        datetime.now(timezone.utc), max_extractions_per_run,
        partial(call_structured_llm, budget=budget), copyright_similarity_guard,
        budget=budget, curated_urls=curated_urls, deferred_sources=deferred_sources,
    )
    snapshot, dropped_by_guard = sanitize_snapshot_for_publication(
        snapshot, products, bindings, source_policies,
    )
    budget_exhausted = not bool(budget.remaining())
    snapshot["budgetExhausted"] = budget_exhausted
    if dropped_by_guard:
        print(f"[snapshot-guard] Quarantined {len(dropped_by_guard)} anomalous row(s) to preserve valid batch")
        quarantined_items.extend(dropped_by_guard)
    staged_facts = VERIFIED_FACTS_FILE.with_suffix(".tmp")
    staged_facts.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    staged_facts.replace(VERIFIED_FACTS_FILE)
    flush_router_telemetry()
    print(f"[extraction] Saved {snapshot['totalVerifiedFacts']} verified facts in "
          f"{time.monotonic() - extraction_started:.1f}s (budget exhausted: {budget_exhausted})")

    watchlist_sources = []
    for res in fetched_results:
        if not res.get("ok"):
            continue
        watchlist_sources.append(
            {
                "vendor": res["vendor"],
                "topic": res["topic"],
                "url": res["url"],
                "document_type": res["document_type"],
                "sha256": res["sha256"],
                "changed_since_last_run": res["changed"],
                "checked_at": res["checked_at"],
            }
        )

    retained_watchlist = [
        old_watchlist[url] for url in all_urls if url not in result_by_url and url in old_watchlist
    ]
    WATCHLIST_SNAPSHOT_FILE.write_text(
        json.dumps(
            {
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "total_watched_urls": len(all_urls),
                "reachable_verified_urls": len(watchlist_sources),
                "detected_changes_count": sum(1 for r in watchlist_sources if r["changed_since_last_run"]),
                "sources": watchlist_sources + retained_watchlist,
                "watchCursor": watch_cursor,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    previous_status = json.loads(SOURCE_STATUS_FILE.read_text(encoding="utf-8")).get("products", {}) if SOURCE_STATUS_FILE.exists() else {}
    evidence_urls_by_product: dict[str, list[str]] = {}
    for url, product_ids in bindings.items():
        if len(product_ids) == 1:
            pid = next(iter(product_ids))
            evidence_urls_by_product.setdefault(pid, []).append(url)

    product_source_status: dict[str, dict[str, Any]] = {}
    for pid, prod in sorted(products.items()):
        sources = dict.fromkeys([*prod["sources"], *evidence_urls_by_product.get(pid, [])])
        matched = [result_by_url[u] for u in sources if u in result_by_url]
        restricted = blocked_sources(
            sources, result_by_url, previous_status.get(pid, {}).get("blockedSources", []),
            datetime.now(timezone.utc).isoformat(),
        )
        if not matched and previous_status.get(pid, {}).get("officialUrl") in sources:
            product_source_status[pid] = {**previous_status[pid], "blockedSources": restricted}
            continue
        ok_res = next((r for r in matched if r.get("access_status") == "ok"), None)
        res = ok_res or (matched[0] if matched else {})
        primary_url = res.get("url") or next(iter(sources), "")
        product_source_status[pid] = {
            "officialUrl": primary_url,
            "blockedSources": restricted,
            "accessStatus": res.get("access_status", "unknown"),
            "documentType": res.get("document_type", "pdf" if primary_url.lower().endswith(".pdf") else "html"),
            "lastModified": res.get("last_modified", ""),
            "pdfModDate": res.get("pdf_mod_date", ""),
            "extractedChars": len(res.get("cleaned_text", "")),
            "reason": res.get("reason", ""),
            "checkedAt": res.get("checked_at", datetime.now(timezone.utc).isoformat() if matched else ""),
        }
    SOURCE_STATUS_FILE.write_text(
        json.dumps(
            {
                "updatedAt": datetime.now(timezone.utc).isoformat(),
                "totalProducts": len(product_source_status),
                "restrictedCount": sum(
                    1
                    for s in product_source_status.values()
                    if s["accessStatus"] in BLOCKED_SOURCE_STATUSES
                ),
                "products": product_source_status,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )

    QUARANTINE_FILE.write_text(
        json.dumps(
            {
                "updatedAt": datetime.now(timezone.utc).isoformat(),
                "quarantinedCount": len(quarantined_items),
                "items": [
                    {**item, "productSlug": item["productId"],
                     **({"ontologyId": item["capabilityNodeId"]} if item.get("capabilityNodeId") else {})}
                    for item in quarantined_items
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    summary = {
        "totalCatalogUrlsWatched": len(all_urls),
        "discoveredFeatureDocs": discovered_meta["totalDiscoveredSources"],
        "reachableUrlsVerified": len(watchlist_sources),
        "changedDocsDetected": sum(1 for r in watchlist_sources if r["changed_since_last_run"]),
        "totalAutoVerifiedFacts": snapshot["totalVerifiedFacts"],
        "newlyPromotedFacts": snapshot["newlyPromotedInLastRun"],
        "quarantinedClaims": len(quarantined_items),
        "activeLlmProvider": snapshot["activeProvider"],
    }
    print(f"[OK] Capagraph Multi-Agent Watcher+Extractor+Critic completed: {json.dumps(summary)}")
    return summary


if __name__ == "__main__":
    run_autonomous_pipeline()
