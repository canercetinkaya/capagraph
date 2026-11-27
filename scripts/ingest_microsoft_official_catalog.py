#!/usr/bin/env python3
"""
Capagraph — Official Microsoft SKU, Service Plan & Live M365 Roadmap Ingestion Engine
1. Downloads Microsoft's official machine-readable SKU & Service Plan CSV (6,000+ rows)
2. Pulls Microsoft's official Release Communications M365 Roadmap API
3. Validates UUIDs/feature IDs and writes pre-computed JSON indexes under db/.
"""

from __future__ import annotations

import csv
import io
import json
import re
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.safe_http import safe_urlopen_bytes  # noqa: E402

OFFICIAL_MS_CSV_URL = (
    "https://download.microsoft.com/download/e/3/e/"
    "e3e9faf2-f28b-490a-9ada-c6089a1fc5b0/"
    "Product%20names%20and%20service%20plan%20identifiers%20for%20licensing.csv"
)
OFFICIAL_DOC_REFERENCE = (
    "https://learn.microsoft.com/en-us/entra/identity/users/licensing-service-plan-reference"
)
OFFICIAL_ROADMAP_API_URL = "https://www.microsoft.com/releasecommunications/api/v1/m365"
ALLOWED_MS_HOSTS = {"download.microsoft.com", "www.microsoft.com", "learn.microsoft.com"}


def strip_html(html: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html or "")).strip()


def _normalize_uuid(raw: str) -> str | None:
    try:
        return str(uuid.UUID(raw.strip()))
    except Exception:
        return None


def ingest_official_csv(output_path: Path) -> None:
    raw_bytes = safe_urlopen_bytes(
        OFFICIAL_MS_CSV_URL,
        allowed_hosts=ALLOWED_MS_HOSTS,
        headers={"User-Agent": "Capagraph-OfficialCatalogIngestor/2.1"},
        timeout=25,
        max_bytes=15_000_000,
    )

    text = raw_bytes.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))

    skus_by_guid: dict[str, dict] = {}
    unique_service_plans: set[str] = set()
    total_rows = 0

    for row in reader:
        total_rows += 1
        guid = _normalize_uuid(row.get("GUID") or "")
        string_id = (row.get("String_Id") or "").strip()[:120]
        display_name = (row.get("Product_Display_Name") or "").strip()[:255]
        raw_sp_id = (row.get("Service_Plan_Id") or "").strip()
        sp_id = _normalize_uuid(raw_sp_id) if raw_sp_id else None
        sp_name = (row.get("Service_Plan_Name") or "").strip()[:120]
        sp_friendly = (row.get("Service_Plans_Included_Friendly_Names") or "").strip()[:255]

        if not guid or not display_name:
            continue

        key = f"{guid}:{string_id}"
        if key not in skus_by_guid:
            skus_by_guid[key] = {
                "productName": display_name,
                "stringId": string_id,
                "guid": guid,
                "servicePlans": [],
            }

        if sp_id:
            unique_service_plans.add(sp_id)
            existing_ids = {sp["id"] for sp in skus_by_guid[key]["servicePlans"]}
            if sp_id not in existing_ids:
                skus_by_guid[key]["servicePlans"].append(
                    {
                        "id": sp_id,
                        "code": sp_name,
                        "friendlyName": sp_friendly or sp_name,
                    }
                )

    sku_list = sorted(skus_by_guid.values(), key=lambda x: x["productName"].lower())

    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "officialCsvUrl": OFFICIAL_MS_CSV_URL,
        "officialLearnReferenceUrl": OFFICIAL_DOC_REFERENCE,
        "stats": {
            "totalCsvMappings": total_rows,
            "totalOfficialSkus": len(sku_list),
            "totalUniqueServicePlans": len(unique_service_plans),
        },
        "skus": sku_list,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[OK] Ingested {total_rows} official mappings -> "
        f"{len(sku_list)} Microsoft SKUs & {len(unique_service_plans)} unique Service Plans."
    )


def ingest_official_roadmap(output_path: Path, max_items: int = 350) -> None:
    raw_bytes = safe_urlopen_bytes(
        OFFICIAL_ROADMAP_API_URL,
        allowed_hosts=ALLOWED_MS_HOSTS,
        headers={
            "User-Agent": "Capagraph-OfficialCatalogIngestor/2.1",
            "Accept": "application/json",
        },
        timeout=25,
        max_bytes=25_000_000,
    )
    raw_items = json.loads(raw_bytes.decode("utf-8", errors="replace"))

    total_count = len(raw_items)
    raw_items.sort(key=lambda x: x.get("modified") or "", reverse=True)

    compact_items = []
    for item in raw_items[:max_items]:
        raw_fid = item.get("id")
        try:
            fid = int(raw_fid)
        except (TypeError, ValueError):
            continue
        if fid <= 0:
            continue

        products = [
            str(p.get("tagName", ""))[:120]
            for p in (item.get("tagsContainer", {}).get("products") or [])
            if p.get("tagName")
        ]
        compact_items.append(
            {
                "id": fid,
                "title": str(item.get("title") or "")[:280],
                "description": strip_html(item.get("description") or "")[:340],
                "status": str(item.get("status") or "In development")[:64],
                "gaDate": str(
                    item.get("generalAvailabilityDate")
                    or item.get("publicDisclosureAvailabilityDate")
                    or ""
                )[:40],
                "modified": str(item.get("modified") or "")[:10],
                "products": products,
                "officialUrl": f"https://www.microsoft.com/en-us/microsoft-365/roadmap?featureid={fid}",
            }
        )

    snapshot = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalRoadmapFeaturesTracked": total_count,
        "items": compact_items,
    }
    output_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[OK] Ingested {total_count} live M365 Roadmap items (saved top {len(compact_items)} latest updates)."
    )


if __name__ == "__main__":
    db_dir = Path(__file__).resolve().parent.parent / "db"
    ingest_official_csv(db_dir / "microsoft_official_skus_index.json")
    ingest_official_roadmap(db_dir / "microsoft_roadmap_snapshot.json")
