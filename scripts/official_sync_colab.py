#!/usr/bin/env python3
"""
M365-Plans — Official Documentation Change Detection & Extraction Pipeline
Designed to run in Google Colab (AI Pro) or GitHub Actions on a weekly schedule.

Strict Rule: ONLY fetches whitelisted official vendor URLs, computes SHA-256
content hashes, queries Microsoft Learn official search API, and generates
human-reviewable JSON proposals (zero autonomous hallucinated DB writes).
"""

from __future__ import annotations

import hashlib
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

WHITELISTED_DOMAINS = {
    "learn.microsoft.com",
    "www.microsoft.com",
    "gttb.com",
    "www.crowdstrike.com",
    "www.trendmicro.com",
    "www.forcepoint.com",
    "www.proofpoint.com",
    "www.sentinelone.com",
    "www.okta.com",
}

OFFICIAL_WATCHLIST = [
    {
        "vendor": "microsoft",
        "topic": "Microsoft Purview Service Description (DLP, Copilot, FLW, Purview Suite)",
        "url": "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    },
    {
        "vendor": "microsoft",
        "topic": "MicrosoftPurview DLP for Microsoft 365 Copilot Location",
        "url": "https://learn.microsoft.com/en-us/purview/dlp-microsoft365-copilot-location-learn-about",
    },
    {
        "vendor": "microsoft",
        "topic": "Microsoft Defender Service Description",
        "url": "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description",
    },
    {
        "vendor": "microsoft",
        "topic": "Microsoft Entra Licensing",
        "url": "https://learn.microsoft.com/en-us/entra/fundamentals/licensing",
    },
    {
        "vendor": "gtb",
        "topic": "GTB Endpoint Enterprise DLP Official Specification",
        "url": "https://gttb.com/endpoint-enterprise-dlp/",
    },
    {
        "vendor": "crowdstrike",
        "topic": "CrowdStrike Falcon Insight XDR Official Platform",
        "url": "https://www.crowdstrike.com/en-us/platform/endpoint-security/falcon-insight-xdr/",
    },
    {
        "vendor": "trendmicro",
        "topic": "TrendAI Vision One Email and Collaboration Security",
        "url": "https://www.trendmicro.com/en_us/business/products/email-and-collaboration.html",
    },
]


def assert_whitelisted(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.netloc not in WHITELISTED_DOMAINS:
        raise ValueError(f"Blocked non-official or non-HTTPS URL: {url}")


def fetch_clean_text(url: str) -> tuple[str, str]:
    assert_whitelisted(url)
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "M365Plans-OfficialVerifier/1.0 (+https://github.com/canercetinkaya/M365-Plans)"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw_html = resp.read().decode("utf-8", errors="replace")
    # Strip scripts/styles and normalize whitespace so cosmetic asset changes don't trigger false diffs
    cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw_html, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    digest = hashlib.sha256(cleaned.encode("utf-8")).hexdigest()
    return digest, cleaned[:4000]


def query_microsoft_learn_official_api(search_query: str) -> list[dict[str, Any]]:
    encoded = urllib.parse.quote(search_query)
    api_url = f"https://learn.microsoft.com/api/search?search={encoded}&locale=en-us&$top=5"
    assert_whitelisted(api_url)
    req = urllib.request.Request(api_url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    results = []
    for item in payload.get("results", []):
        results.append(
            {
                "title": item.get("title"),
                "url": item.get("url"),
                "description": item.get("description"),
                "lastUpdatedDate": item.get("lastUpdatedDate"),
            }
        )
    return results


def run_snapshot(output_path: Path) -> None:
    previous: dict[str, str] = {}
    if output_path.exists():
        old_data = json.loads(output_path.read_text(encoding="utf-8"))
        for entry in old_data.get("sources", []):
            previous[entry["url"]] = entry.get("sha256", "")

    snapshot_entries = []
    detected_changes = []

    for item in OFFICIAL_WATCHLIST:
        url = item["url"]
        try:
            sha256, excerpt = fetch_clean_text(url)
            changed = url in previous and previous[url] != sha256
            if changed:
                detected_changes.append({"url": url, "topic": item["topic"], "new_sha256": sha256})
            snapshot_entries.append(
                {
                    **item,
                    "sha256": sha256,
                    "changed_since_last_run": changed,
                    "checked_at": datetime.now(timezone.utc).isoformat(),
                    "sample_excerpt": excerpt[:400],
                }
            )
            print(f"[OK] {item['vendor'].upper()} | {item['topic']} | sha256={sha256[:12]}... | changed={changed}")
        except Exception as exc:
            print(f"[WARN] Could not fetch {url}: {exc}")

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "whitelisted_domains": sorted(WHITELISTED_DOMAINS),
        "detected_changes_requiring_mct_review": detected_changes,
        "sources": snapshot_entries,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSnapshot written to {output_path} ({len(detected_changes)} change proposals).")


if __name__ == "__main__":
    target = Path(__file__).resolve().parent.parent / "db" / "official_watchlist_snapshot.json"
    run_snapshot(target)
