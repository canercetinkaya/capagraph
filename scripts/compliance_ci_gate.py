#!/usr/bin/env python3
"""
Compliance-as-Code CI Gate (scripts/compliance_ci_gate.py)
Automatically blocks release/deployment if ANY of the following invariants fail:
1. Missing or incomplete Source Policy Registry record (tosReviewed, contentUsagePolicy, pricingVisibilityClass).
2. Capability or SKU fact lacking an explicit HTTPS official source URL.
3. Unapproved host domain not listed in Source Policy Registry allowedHosts.
4. Copyright Guard: Public fact summaries exceeding 600 chars (prevents verbatim doc copying).
5. Trademark / Neutrality Guard: Banned biased endorsement phrases in catalog strings.
"""

from __future__ import annotations

import json
import re
import sys
import urllib.parse
from pathlib import Path

from lib.product_evidence import validate_public_snapshot

ROOT = Path(__file__).resolve().parent.parent
POLICY_PATH = ROOT / "config" / "vendor_registry.json"
CATALOG_PATH = ROOT / "src" / "data" / "catalog.ts"

BANNED_ENDORSEMENT_TERMS = [
    "resmi microsoft ortağı",
    "official microsoft tool",
    "guaranteed 100% legal",
    "sponsored rank",
]


def main() -> int:
    errors: list[str] = []

    if not POLICY_PATH.exists():
        print("[FAIL] Missing Source Policy Registry:", POLICY_PATH)
        return 1

    registry = json.loads(POLICY_PATH.read_text(encoding="utf-8"))
    if registry.get("editorialRule") != "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING":
        errors.append("Editorial independence rule tampered or missing in vendor_registry.json.")

    allowed_domains: set[str] = set()
    policies = registry.get("policies", [])
    if not policies:
        errors.append("Source Policy Registry contains zero vendor policies.")

    for pol in policies:
        slug = pol.get("vendorSlug", "<unknown>")
        if not pol.get("tosReviewed"):
            errors.append(f"Policy '{slug}' has tosReviewed=false.")
        if pol.get("contentUsagePolicy") not in {"facts_only", "short_citation_allowed", "metadata_link_only"}:
            errors.append(f"Policy '{slug}' has invalid contentUsagePolicy.")
        if pol.get("pricingVisibilityClass") not in {"public_list", "vendor_approved", "quote_only_private"}:
            errors.append(f"Policy '{slug}' has invalid pricingVisibilityClass.")
        for host in pol.get("allowedHosts", []):
            allowed_domains.add(host)

    # Also allow Microsoft TechCommunity for official Microsoft Business Premium add-on announcements
    allowed_domains.add("techcommunity.microsoft.com")

    catalog_src = CATALOG_PATH.read_text(encoding="utf-8")

    # 1. Verify every URL in catalog.ts is HTTPS and belongs to an approved vendor domain
    urls = re.findall(r'https?://[^\s"\'`]+', catalog_src)
    if not urls:
        errors.append("Zero official citation URLs found in catalog.ts.")

    for u in urls:
        parsed = urllib.parse.urlparse(u)
        if parsed.scheme != "https":
            errors.append(f"Non-HTTPS URL detected: {u}")
        if parsed.netloc not in allowed_domains:
            errors.append(f"Unregistered source domain '{parsed.netloc}' in URL: {u} (Add to Source Policy Registry first!)")

    # 2. Copyright Guard: Ensure no single string literal in catalog.ts copies long prose (> 550 chars)
    long_strings = re.findall(r'"([^"\n]{550,})"', catalog_src)
    if long_strings:
        errors.append(f"Copyright Guard triggered: {len(long_strings)} text block(s) exceed 550-char fact-synthesis limit.")

    # 3. Neutrality & Trademark Guard
    lowered = catalog_src.lower()
    for term in BANNED_ENDORSEMENT_TERMS:
        if term in lowered:
            errors.append(f"Neutrality Guard triggered: banned phrase '{term}' found in catalog.")

    errors.extend(validate_public_snapshot(ROOT, registry))

    onboarded_path = ROOT / "db" / "autonomous_onboarded_vendors.json"
    if onboarded_path.exists():
        onboarded_data = json.loads(onboarded_path.read_text(encoding="utf-8"))
        for item in onboarded_data.get("verifiedDossiers", []):
            ou = item.get("officialUrl", "")
            parsed_ou = urllib.parse.urlparse(ou)
            if parsed_ou.scheme != "https" or parsed_ou.netloc not in allowed_domains:
                errors.append(
                    f"autonomous_onboarded_vendors.json contains non-HTTPS or unregistered URL: {ou}"
                )
            for lang in ("tr", "en"):
                txt = (item.get("factSummary") or {}).get(lang, "")
                if len(txt) > 550:
                    errors.append(
                        f"autonomous_onboarded_vendors.json summary ({item.get('id')}:{lang}) exceeds 550 chars."
                    )

    if errors:
        print("❌ COMPLIANCE-AS-CODE GATE FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"✅ COMPLIANCE-AS-CODE GATE PASSED: "
        f"{len(policies)} vendor policies verified, {len(urls)} official HTTPS citations validated, "
        f"0 copyright/neutrality violations."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
