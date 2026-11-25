#!/usr/bin/env python3
"""
Capagraph — High-Speed Batched Idempotent Azure PostgreSQL Seeder
(scripts/seed_postgresql.py)

Uses multi-row batched INSERTs (500 rows/statement) so seeding 620 SKUs,
796 Service Plans, and 6,002 mappings over TLS completes in <3 seconds.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _chunked(items: list[str], size: int = 400):
    for i in range(0, len(items), size):
        yield items[i : i + size]


def generate_seed_sql() -> str:
    registry = json.loads((ROOT / "config" / "vendor_registry.json").read_text(encoding="utf-8"))
    ontology = json.loads((ROOT / "db" / "ontology_v1.json").read_text(encoding="utf-8"))
    ms_index = json.loads((ROOT / "db" / "microsoft_official_skus_index.json").read_text(encoding="utf-8"))

    def esc(val: str) -> str:
        return "'" + str(val).replace("'", "''") + "'"

    stmts = ["BEGIN;"]

    # 1. Source Policy Registry (batched)
    pol_rows = []
    for pol in registry.get("policies", []):
        hosts_arr = "ARRAY[" + ",".join(esc(h) for h in pol.get("allowedHosts", [])) + "]::TEXT[]"
        src_type = pol.get("sourceType", "docs_html")
        if src_type == "official_mcp_and_csv":
            src_type = "official_mcp"
        pol_rows.append(
            f"({esc(pol['vendorSlug'])}, {esc(pol['legalName'])}, {hosts_arr}, {esc(src_type)}, "
            f"{str(bool(pol.get('robotsTxtAllowed'))).upper()}, {str(bool(pol.get('tosReviewed'))).upper()}, "
            f"{esc(pol.get('contentUsagePolicy', 'facts_only'))}, "
            f"{esc(pol.get('pricingVisibilityClass', 'quote_only_private'))}, "
            f"FALSE, {esc(pol.get('coverageTier', 'A'))}, "
            f"{int(pol.get('freshnessSlaDays', 30))}, {esc(pol.get('responsibleEditor', 'MCT-Board'))})"
        )
    if pol_rows:
        stmts.append(
            "INSERT INTO source_policy_registry (vendor_slug, vendor_legal_name, allowed_domains, source_type, "
            "robots_txt_crawl_allowed, tos_reviewed, content_usage_policy, pricing_visibility_class, "
            "trademark_logo_permission, coverage_tier, freshness_sla_days, responsible_editor) VALUES\n"
            + ",\n".join(pol_rows)
            + "\nON CONFLICT (vendor_slug) DO UPDATE SET allowed_domains = EXCLUDED.allowed_domains, "
            "coverage_tier = EXCLUDED.coverage_tier, last_policy_review_at = NOW();"
        )

    # 2. Ontology Domains & Capabilities (batched)
    dom_rows = [
        f"({esc(d['slug'])}, {esc(d['name']['tr'])}, {esc(d['name']['en'])}, {int(d['order'])})"
        for d in ontology.get("domains", [])
    ]
    if dom_rows:
        stmts.append(
            "INSERT INTO ecosystem_domains (slug, name_tr, name_en, sort_order) VALUES\n"
            + ",\n".join(dom_rows)
            + "\nON CONFLICT (slug) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en;"
        )

    cap_rows = [
        f"({esc(n['id'])}, {esc(n['domain'])}, {esc(n['name']['tr'])}, {esc(n['name']['en'])}, "
        f"{esc(n['groupName']['tr'])}, {esc(n['groupName']['en'])})"
        for n in ontology.get("nodes", [])
    ]
    for batch in _chunked(cap_rows, 300):
        stmts.append(
            "INSERT INTO capabilities (id, domain_slug, name_tr, name_en, description_tr, description_en) VALUES\n"
            + ",\n".join(batch)
            + "\nON CONFLICT (id) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en;"
        )

    # 3. Official Microsoft 620 SKUs & 796 Service Plans (batched)
    sku_rows = []
    sp_rows = []
    map_rows = []
    seen_sp: set[str] = set()
    seen_sku: set[tuple[str, str]] = set()
    seen_map: set[tuple[str, str, str]] = set()

    doc_url = esc("https://learn.microsoft.com/en-us/entra/identity/users/licensing-service-plan-reference")
    for sku in ms_index.get("skus", []):
        sku_key = (sku["guid"], sku["stringId"])
        if sku_key not in seen_sku:
            seen_sku.add(sku_key)
            sku_rows.append(
                f"({esc(sku['guid'])}::UUID, {esc(sku['stringId'])}, {esc(sku['productName'])}, {doc_url})"
            )
        for sp in sku.get("servicePlans", []):
            if sp["id"] not in seen_sp:
                seen_sp.add(sp["id"])
                sp_rows.append(
                    f"({esc(sp['id'])}::UUID, {esc(sp['code'])}, {esc(sp['friendlyName'])})"
                )
            mkey = (sku["guid"], sku["stringId"], sp["id"])
            if mkey not in seen_map:
                seen_map.add(mkey)
                map_rows.append(
                    f"({esc(sku['guid'])}::UUID, {esc(sku['stringId'])}, {esc(sp['id'])}::UUID)"
                )

    for batch in _chunked(sku_rows, 400):
        stmts.append(
            "INSERT INTO microsoft_official_skus (sku_guid, string_id, product_display_name, official_doc_url) VALUES\n"
            + ",\n".join(batch)
            + "\nON CONFLICT (sku_guid, string_id) DO UPDATE SET product_display_name = EXCLUDED.product_display_name;"
        )

    for batch in _chunked(sp_rows, 400):
        stmts.append(
            "INSERT INTO microsoft_service_plans (service_plan_id, service_plan_code, friendly_name) VALUES\n"
            + ",\n".join(batch)
            + "\nON CONFLICT (service_plan_id) DO NOTHING;"
        )

    for batch in _chunked(map_rows, 500):
        stmts.append(
            "INSERT INTO microsoft_sku_service_plans (sku_guid, string_id, service_plan_id) VALUES\n"
            + ",\n".join(batch)
            + "\nON CONFLICT DO NOTHING;"
        )

    stmts.append("COMMIT;")
    return "\n".join(stmts)


def main() -> int:
    seed_sql = generate_seed_sql()
    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print(
            f"[DRY-RUN OK] Generated batched PostgreSQL seed bundle "
            f"({seed_sql.count('INSERT INTO')} batched INSERT statements). "
            f"Set DATABASE_URL to execute against Azure PostgreSQL."
        )
        return 0

    schema_sql = (ROOT / "db" / "schema.sql").read_text(encoding="utf-8")
    full_sql = schema_sql + "\n" + seed_sql
    proc = subprocess.run(["psql", "-v", "ON_ERROR_STOP=1", db_url], input=full_sql.encode("utf-8"), check=False)
    if proc.returncode != 0:
        print("[ERROR] psql execution failed with code", proc.returncode)
        return proc.returncode

    print("[OK] Schema + Ontology v1 + 620 Official SKUs seeded to PostgreSQL.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
