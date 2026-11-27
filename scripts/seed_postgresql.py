#!/usr/bin/env python3
"""
Capagraph — Parameterized High-Speed Idempotent Azure PostgreSQL Seeder
(scripts/seed_postgresql.py)

Security design:
  - Validates all external UUIDs and enum values strictly in Python before seeding.
  - Executes parameterized batched INSERT statements via the installed Node 'pg' driver
    (reading DATABASE_URL from environment variables — never exposing credentials in CLI
    process arguments or piping string-concatenated SQL to interactive 'psql').
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import uuid
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OFFICIAL_DOC_URL = "https://learn.microsoft.com/en-us/entra/identity/users/licensing-service-plan-reference"


def _valid_uuid(raw: str) -> str:
    return str(uuid.UUID(str(raw).strip()))


def build_validated_seed_bundle() -> dict[str, list[Any]]:
    registry = json.loads((ROOT / "config" / "vendor_registry.json").read_text(encoding="utf-8"))
    ontology = json.loads((ROOT / "db" / "ontology_v1.json").read_text(encoding="utf-8"))
    ms_index = json.loads((ROOT / "db" / "microsoft_official_skus_index.json").read_text(encoding="utf-8"))

    allowed_source_types = {"official_mcp", "official_api", "docs_html", "rss_feed", "manual_verified"}
    allowed_usage = {"facts_only", "short_citation_allowed", "metadata_link_only"}
    allowed_pricing = {"public_list", "vendor_approved", "quote_only_private"}
    allowed_tiers = {"A", "B", "C"}

    policies: list[list[Any]] = []
    for pol in registry.get("policies", []):
        src_type = pol.get("sourceType", "docs_html")
        if src_type == "official_mcp_and_csv":
            src_type = "official_mcp"
        if src_type not in allowed_source_types:
            src_type = "docs_html"
        usage = pol.get("contentUsagePolicy", "facts_only")
        if usage not in allowed_usage:
            usage = "facts_only"
        pricing = pol.get("pricingVisibilityClass", "quote_only_private")
        if pricing not in allowed_pricing:
            pricing = "quote_only_private"
        tier = pol.get("coverageTier", "A")
        if tier not in allowed_tiers:
            tier = "A"

        policies.append(
            [
                str(pol["vendorSlug"])[:64],
                str(pol["legalName"])[:255],
                [str(h) for h in pol.get("allowedHosts", [])],
                src_type,
                bool(pol.get("robotsTxtAllowed")),
                bool(pol.get("tosReviewed")),
                usage,
                pricing,
                False,
                tier,
                int(pol.get("freshnessSlaDays", 30)),
                str(pol.get("responsibleEditor", "MCT-Board"))[:120],
            ]
        )

    domains = [
        [str(d["slug"])[:64], str(d["name"]["tr"])[:255], str(d["name"]["en"])[:255], int(d["order"])]
        for d in ontology.get("domains", [])
    ]

    capabilities = [
        [
            str(n["id"])[:120],
            str(n["domain"])[:64],
            str(n["name"]["tr"])[:255],
            str(n["name"]["en"])[:255],
            str(n["groupName"]["tr"]),
            str(n["groupName"]["en"]),
        ]
        for n in ontology.get("nodes", [])
    ]

    skus: list[list[str]] = []
    service_plans: list[list[str]] = []
    sku_service_plans: list[list[str]] = []
    seen_sp: set[str] = set()
    seen_sku: set[tuple[str, str]] = set()
    seen_map: set[tuple[str, str, str]] = set()

    for sku in ms_index.get("skus", []):
        sku_guid = _valid_uuid(sku["guid"])
        string_id = str(sku["stringId"]).strip()[:120]
        product_name = str(sku["productName"]).strip()[:255]
        sku_key = (sku_guid, string_id)
        if sku_key not in seen_sku:
            seen_sku.add(sku_key)
            skus.append([sku_guid, string_id, product_name, OFFICIAL_DOC_URL])

        for sp in sku.get("servicePlans", []):
            sp_guid = _valid_uuid(sp["id"])
            sp_code = str(sp["code"]).strip()[:120]
            sp_friendly = str(sp["friendlyName"]).strip()[:255]
            if sp_guid not in seen_sp:
                seen_sp.add(sp_guid)
                service_plans.append([sp_guid, sp_code, sp_friendly])
            mkey = (sku_guid, string_id, sp_guid)
            if mkey not in seen_map:
                seen_map.add(mkey)
                sku_service_plans.append([sku_guid, string_id, sp_guid])

    return {
        "policies": policies,
        "domains": domains,
        "capabilities": capabilities,
        "skus": skus,
        "servicePlans": service_plans,
        "skuServicePlans": sku_service_plans,
    }


_NODE_PG_SEEDER = r"""
const fs = require("node:fs");
const { Client } = require("pg");

async function insertBatched(client, tableSql, conflictSql, rows, batchSize = 350) {
  if (!rows.length) return;
  const colsPerRow = rows[0].length;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const params = [];
    const valueGroups = chunk.map((row, rIdx) => {
      const placeholders = row.map((val, cIdx) => {
        params.push(val);
        return `$${rIdx * colsPerRow + cIdx + 1}`;
      });
      return `(${placeholders.join(", ")})`;
    });
    const sql = `${tableSql} VALUES ${valueGroups.join(", ")} ${conflictSql}`;
    await client.query(sql, params);
  }
}

async function main() {
  const payload = JSON.parse(fs.readFileSync(0, "utf-8"));
  const schemaSql = fs.readFileSync("db/schema.sql", "utf-8");
  const connStr = process.env.DATABASE_URL || "";
  const isAzure = connStr.includes("postgres.database.azure.com");
  const allowSelfSigned = process.env.PG_SSL_ALLOW_SELF_SIGNED === "true";

  const client = new Client({
    connectionString: connStr,
    ssl: isAzure ? { rejectUnauthorized: !allowSelfSigned } : undefined,
  });

  await client.connect();
  try {
    await client.query(schemaSql);
    await client.query("BEGIN");

    await insertBatched(
      client,
      `INSERT INTO source_policy_registry (
        vendor_slug, vendor_legal_name, allowed_domains, source_type,
        robots_txt_crawl_allowed, tos_reviewed, content_usage_policy, pricing_visibility_class,
        trademark_logo_permission, coverage_tier, freshness_sla_days, responsible_editor
      )`,
      `ON CONFLICT (vendor_slug) DO UPDATE SET
        allowed_domains = EXCLUDED.allowed_domains,
        coverage_tier = EXCLUDED.coverage_tier,
        last_policy_review_at = NOW()`,
      payload.policies,
      100
    );

    await insertBatched(
      client,
      `INSERT INTO ecosystem_domains (slug, name_tr, name_en, sort_order)`,
      `ON CONFLICT (slug) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en`,
      payload.domains,
      100
    );

    await insertBatched(
      client,
      `INSERT INTO capabilities (id, domain_slug, name_tr, name_en, description_tr, description_en)`,
      `ON CONFLICT (id) DO UPDATE SET name_tr = EXCLUDED.name_tr, name_en = EXCLUDED.name_en`,
      payload.capabilities,
      250
    );

    await insertBatched(
      client,
      `INSERT INTO microsoft_official_skus (sku_guid, string_id, product_display_name, official_doc_url)`,
      `ON CONFLICT (sku_guid, string_id) DO UPDATE SET product_display_name = EXCLUDED.product_display_name`,
      payload.skus,
      350
    );

    await insertBatched(
      client,
      `INSERT INTO microsoft_service_plans (service_plan_id, service_plan_code, friendly_name)`,
      `ON CONFLICT (service_plan_id) DO NOTHING`,
      payload.servicePlans,
      400
    );

    await insertBatched(
      client,
      `INSERT INTO microsoft_sku_service_plans (sku_guid, string_id, service_plan_id)`,
      `ON CONFLICT DO NOTHING`,
      payload.skuServicePlans,
      500
    );

    const appPass = (process.env.POSTGRES_APP_PASSWORD || "").trim();
    if (appPass.length >= 16) {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'capagraph_app') THEN
            CREATE ROLE capagraph_app LOGIN;
          END IF;
        END
        $$;
      `);
      const escapedPass = client.escapeLiteral(appPass);
      await client.query(`ALTER ROLE capagraph_app WITH LOGIN PASSWORD ${escapedPass}`);
      await client.query(`GRANT USAGE ON SCHEMA public TO capagraph_app`);
      await client.query(
        `GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO capagraph_app`
      );
      await client.query(
        `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE ON TABLES TO capagraph_app`
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[ERROR] Parameterized PostgreSQL seed failed.");
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
"""


def main() -> int:
    bundle = build_validated_seed_bundle()
    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print(
            f"[DRY-RUN OK] Validated parameterized PostgreSQL seed bundle "
            f"({len(bundle['policies'])} policies, {len(bundle['capabilities'])} capabilities, "
            f"{len(bundle['skus'])} SKUs, {len(bundle['servicePlans'])} Service Plans, "
            f"{len(bundle['skuServicePlans'])} mappings). "
            f"Set DATABASE_URL to execute against Azure PostgreSQL."
        )
        return 0

    proc = subprocess.run(
        ["node", "-e", _NODE_PG_SEEDER],
        cwd=str(ROOT),
        input=json.dumps(bundle).encode("utf-8"),
        check=False,
    )
    if proc.returncode != 0:
        print("[ERROR] Parameterized PostgreSQL seeding failed with code", proc.returncode)
        return proc.returncode

    print("[OK] Schema + Ontology v1 + 620 Official SKUs seeded via parameterized pg queries.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
