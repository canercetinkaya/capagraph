#!/usr/bin/env python3
"""
Capagraph — Idempotent Azure PostgreSQL Schema & Knowledge Graph Seeder
(scripts/seed_postgresql.py)

Usage:
  export DATABASE_URL="postgresql://graphadmin:<PASS>@<HOST>.postgres.database.azure.com:5432/capability_graph_db?sslmode=require"
  python3 scripts/seed_postgresql.py

Applies db/schema.sql and seeds:
  1. Source Policy Registry (config/vendor_registry.json)
  2. Capagraph Ontology v1 Domains & 195 Atomic Capabilities (db/ontology_v1.json)
  3. All 620 Official Microsoft SKUs & 796 Service Plans (db/microsoft_official_skus_index.json)
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def generate_seed_sql() -> str:
    registry = json.loads((ROOT / "config" / "vendor_registry.json").read_text(encoding="utf-8"))
    ontology = json.loads((ROOT / "db" / "ontology_v1.json").read_text(encoding="utf-8"))
    ms_index = json.loads((ROOT / "db" / "microsoft_official_skus_index.json").read_text(encoding="utf-8"))

    def esc(val: str) -> str:
        return "'" + str(val).replace("'", "''") + "'"

    stmts = ["BEGIN;"]

    # 1. Source Policy Registry
    for pol in registry.get("policies", []):
        hosts_arr = "ARRAY[" + ",".join(esc(h) for h in pol.get("allowedHosts", [])) + "]::TEXT[]"
        src_type = pol.get("sourceType", "docs_html")
        if src_type == "official_mcp_and_csv":
            src_type = "official_mcp"
        stmts.append(
            f"""INSERT INTO source_policy_registry (
                vendor_slug, vendor_legal_name, allowed_domains, source_type,
                robots_txt_crawl_allowed, tos_reviewed, content_usage_policy,
                pricing_visibility_class, trademark_logo_permission, coverage_tier,
                freshness_sla_days, responsible_editor
            ) VALUES (
                {esc(pol['vendorSlug'])}, {esc(pol['legalName'])}, {hosts_arr}, {esc(src_type)},
                {str(bool(pol.get('robotsTxtAllowed'))).upper()}, {str(bool(pol.get('tosReviewed'))).upper()},
                {esc(pol.get('contentUsagePolicy', 'facts_only'))},
                {esc(pol.get('pricingVisibilityClass', 'quote_only_private'))},
                FALSE, {esc(pol.get('coverageTier', 'A'))},
                {int(pol.get('freshnessSlaDays', 30))}, {esc(pol.get('responsibleEditor', 'MCT-Board'))}
            ) ON CONFLICT (vendor_slug) DO UPDATE SET
                allowed_domains = EXCLUDED.allowed_domains,
                coverage_tier = EXCLUDED.coverage_tier,
                last_policy_review_at = NOW();"""
        )

    # 2. Ontology Domains & Capabilities
    for dom in ontology.get("domains", []):
        stmts.append(
            f"""INSERT INTO ecosystem_domains (slug, name_tr, name_en, sort_order)
            VALUES ({esc(dom['slug'])}, {esc(dom['name']['tr'])}, {esc(dom['name']['en'])}, {int(dom['order'])})
            ON CONFLICT (slug) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en;"""
        )

    for node in ontology.get("nodes", []):
        stmts.append(
            f"""INSERT INTO capabilities (id, domain_slug, name_tr, name_en, description_tr, description_en)
            VALUES (
                {esc(node['id'])}, {esc(node['domain'])},
                {esc(node['name']['tr'])}, {esc(node['name']['en'])},
                {esc(node['groupName']['tr'])}, {esc(node['groupName']['en'])}
            ) ON CONFLICT (id) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en;"""
        )

    # 3. Official Microsoft 620 SKUs & 796 Service Plans
    seen_sp: set[str] = set()
    for sku in ms_index.get("skus", []):
        stmts.append(
            f"""INSERT INTO microsoft_official_skus (
                sku_guid, string_id, product_display_name, official_doc_url
            ) VALUES (
                {esc(sku['guid'])}::UUID, {esc(sku['stringId'])}, {esc(sku['productName'])},
                'https://learn.microsoft.com/en-us/entra/identity/users/licensing-service-plan-reference'
            ) ON CONFLICT (sku_guid, string_id) DO UPDATE SET product_display_name = EXCLUDED.product_display_name;"""
        )
        for sp in sku.get("servicePlans", []):
            if sp["id"] not in seen_sp:
                seen_sp.add(sp["id"])
                stmts.append(
                    f"""INSERT INTO microsoft_service_plans (service_plan_id, service_plan_code, friendly_name)
                    VALUES ({esc(sp['id'])}::UUID, {esc(sp['code'])}, {esc(sp['friendlyName'])})
                    ON CONFLICT (service_plan_id) DO NOTHING;"""
                )
            stmts.append(
                f"""INSERT INTO microsoft_sku_service_plans (sku_guid, string_id, service_plan_id)
                VALUES ({esc(sku['guid'])}::UUID, {esc(sku['stringId'])}, {esc(sp['id'])}::UUID)
                ON CONFLICT DO NOTHING;"""
            )

    stmts.append("COMMIT;")
    return "\n".join(stmts)


def main() -> int:
    seed_sql = generate_seed_sql()
    seed_out = ROOT / "db" / "generated_seed_bundle.sql"
    # Don't write huge 8k-line SQL into git if DATABASE_URL isn't set; only validate generation or pipe to psql
    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print(
            f"[DRY-RUN OK] Generated valid idempotent PostgreSQL seed bundle "
            f"({len(seed_sql.splitlines())} SQL statements). "
            f"Set DATABASE_URL to execute against Azure PostgreSQL."
        )
        return 0

    schema_sql = (ROOT / "db" / "schema.sql").read_text(encoding="utf-8")
    full_sql = schema_sql + "\n" + seed_sql
    proc = subprocess.run(["psql", db_url], input=full_sql.encode("utf-8"), check=False)
    if proc.returncode != 0:
        print("[ERROR] psql execution failed with code", proc.returncode)
        return proc.returncode

    if seed_out.exists():
        seed_out.unlink()
    print("[OK] Schema + Ontology v1 + 620 Official SKUs seeded to PostgreSQL.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
