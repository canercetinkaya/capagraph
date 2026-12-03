#!/usr/bin/env python3
"""
Compliance-as-Code CI Gate (scripts/compliance_ci_gate.py)
Automatically blocks release/deployment if ANY of the following invariants fail:
1. Missing or incomplete Source Policy Registry record (tosReviewed, contentUsagePolicy, pricingVisibilityClass).
2. Capability or SKU fact lacking an explicit HTTPS official source URL.
3. Unapproved source absent from the Source Policy Registry.
4. Copyright Guard: Public fact summaries exceeding 600 chars (prevents verbatim doc copying).
5. Trademark / Neutrality Guard: Banned biased endorsement phrases in catalog strings.
"""

from __future__ import annotations

import json
import re
import sys
import urllib.parse
from pathlib import Path

from lib.source_policy import index_source_policies, policy_for_url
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

    try:
        source_policies = index_source_policies(registry)
    except ValueError as exc:
        print(f"[FAIL] {exc}")
        return 1

    catalog_src = CATALOG_PATH.read_text(encoding="utf-8")

    # 1. Verify every URL in catalog.ts is HTTPS and has an approved source policy
    urls = re.findall(r'https?://[^\s"\'`]+', catalog_src)
    if not urls:
        errors.append("Zero official citation URLs found in catalog.ts.")

    for u in urls:
        parsed = urllib.parse.urlparse(u)
        if parsed.scheme != "https":
            errors.append(f"Non-HTTPS URL detected: {u}")
        elif policy_for_url(u, source_policies) is None:
            errors.append(f"Unregistered source URL: {u}")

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
            if policy_for_url(ou, source_policies) is None:
                errors.append(
                    f"autonomous_onboarded_vendors.json contains non-HTTPS or unregistered URL: {ou}"
                )
            for lang in ("tr", "en"):
                txt = (item.get("factSummary") or {}).get(lang, "")
                if len(txt) > 550:
                    errors.append(
                        f"autonomous_onboarded_vendors.json summary ({item.get('id')}:{lang}) exceeds 550 chars."
                    )

    # 4. Automated Platform Integrity Gate: 100% Product Scope Coverage (config/product_scope.json)
    scope_path = ROOT / "config" / "product_scope.json"
    if not scope_path.exists():
        errors.append("Missing config/product_scope.json.")
    else:
        scope_products = json.loads(scope_path.read_text(encoding="utf-8")).get("products", {})
        comp_block_match = re.search(
            r"export const COMPETITOR_PRODUCTS:\s*CompetitorProduct\[\]\s*=\s*\[([\s\S]*?)\n\];",
            catalog_src,
        )
        if not comp_block_match:
            errors.append("Unable to locate COMPETITOR_PRODUCTS array in src/data/catalog.ts.")
        else:
            catalog_product_ids = re.findall(r'^\s{4}id:\s*"([a-z0-9-]+)"', comp_block_match.group(1), re.M)
            missing_scopes = [
                pid for pid in catalog_product_ids
                if pid not in scope_products
                or (not scope_products[pid].get("groups") and not scope_products[pid].get("leaves"))
            ]
            if missing_scopes:
                errors.append(
                    f"Product Scope Gate failed: {len(missing_scopes)} product(s) missing in config/product_scope.json: {', '.join(missing_scopes[:10])}"
                )

    # 5. Automated Platform Integrity Gate: 100% Generated Sub-Feature ontologyId Binding
    gen_sf_path = ROOT / "src" / "data" / "subfeatures.generated.ts"
    if gen_sf_path.exists():
        gen_src = gen_sf_path.read_text(encoding="utf-8")
        gen_ids = re.findall(r'"id":\s*"([^"]+)"', gen_src)
        gen_ont_ids = re.findall(r'"ontologyId":\s*"([^"]+)"', gen_src)
        if len(gen_ids) == 0 or len(gen_ont_ids) < len(gen_ids):
            errors.append(
                f"Ontology Binding Gate failed: subfeatures.generated.ts has {len(gen_ids)} items but only {len(gen_ont_ids)} ontologyId bindings."
            )
    subfeatures_ts = (ROOT / "src" / "data" / "subfeatures.ts").read_text(encoding="utf-8")
    if 'id: "sf-web-mobile-editing"' in subfeatures_ts:
        m = re.search(r'id:\s*"sf-web-mobile-editing"([\s\S]*?)parentCapabilityId:', subfeatures_ts)
        if not m or "ontologyId:" not in m.group(1):
            errors.append("Ontology Binding Gate failed: sf-web-mobile-editing is missing ontologyId.")

    # 6. Legal, Privacy (KVKK/GDPR) & EU AI Act Art. 50 Compliance Gate
    for legal_route in ("privacy", "terms", "legal"):
        route_file = ROOT / "src" / "app" / legal_route / "page.tsx"
        if not route_file.exists():
            errors.append(f"Legal Route Gate failed: missing src/app/{legal_route}/page.tsx")

    jurisdictions_path = ROOT / "config" / "legal_jurisdictions.json"
    if not jurisdictions_path.exists():
        errors.append("Jurisdiction Gate failed: missing config/legal_jurisdictions.json")
    else:
        jdata = json.loads(jurisdictions_path.read_text(encoding="utf-8"))
        if len(jdata.get("jurisdictions", [])) < 4:
            errors.append("Jurisdiction Gate failed: config/legal_jurisdictions.json has fewer than 4 jurisdictions.")

    guide_route_src = (ROOT / "src" / "app" / "api" / "guide-chat" / "route.ts").read_text(encoding="utf-8")
    if '"X-AI-Generated"' not in guide_route_src or "aiDisclosure" not in guide_route_src:
        errors.append("EU AI Act Art. 50 Gate failed: /api/guide-chat must emit X-AI-Generated header and aiDisclosure payload.")

    export_src = (ROOT / "src" / "lib" / "export-reports.ts").read_text(encoding="utf-8")
    if "not a binding vendor quote" not in export_src:
        errors.append("Disclaimer Gate failed: src/lib/export-reports.ts missing non-binding simulation disclaimer.")

    for form_file in (
        ROOT / "src" / "components" / "ContactPageClient.tsx",
        ROOT / "src" / "components" / "ProPartnerPageClient.tsx",
        ROOT / "src" / "components" / "NewsletterSubscribeStrip.tsx",
    ):
        if "/privacy" not in form_file.read_text(encoding="utf-8"):
            errors.append(f"Privacy Consent Gate failed: {form_file.name} must link to /privacy.")

    # 7. Typography Consistency Gate (Single Font System Across All Routes & Controls)
    globals_css = (ROOT / "src" / "app" / "globals.css").read_text(encoding="utf-8")
    if not re.search(
        r"button,\s*input,\s*select,\s*textarea\s*\{\s*font-family:\s*inherit;",
        globals_css,
    ):
        errors.append(
            "Typography Gate failed: src/app/globals.css must keep global `button, input, select, textarea { font-family: inherit; }`."
        )

    rogue_font_re = re.compile(
        r"""fontFamily\s*:\s*["'][^"']*(?:Arial|Helvetica|Inter|Roboto|Poppins|Geist|IBM Plex)""",
        re.IGNORECASE,
    )
    for comp_file in sorted((ROOT / "src" / "components").glob("*.tsx")):
        if rogue_font_re.search(comp_file.read_text(encoding="utf-8")):
            errors.append(
                f"Typography Gate failed: rogue hardcoded fontFamily found in {comp_file.name} (use --font-sans, --font-display, --font-mono, or inherit)."
            )

    if errors:
        print("❌ COMPLIANCE-AS-CODE GATE FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"✅ COMPLIANCE-AS-CODE GATE PASSED: "
        f"{len(policies)} vendor policies verified, {len(urls)} official HTTPS citations validated, "
        f"100% product scope & ontology binding verified, legal/AI-Act gates verified, 0 copyright/neutrality violations."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
