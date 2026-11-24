import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

interface OfficialServicePlan {
  id: string;
  code: string;
  friendlyName: string;
}

interface OfficialSkuRecord {
  productName: string;
  stringId: string;
  guid: string;
  servicePlans: OfficialServicePlan[];
}

interface OfficialCatalogPayload {
  generatedAt: string;
  officialCsvUrl: string;
  officialLearnReferenceUrl: string;
  stats: {
    totalCsvMappings: number;
    totalOfficialSkus: number;
    totalUniqueServicePlans: number;
  };
  skus: OfficialSkuRecord[];
}

let cachedCatalog: OfficialCatalogPayload | null = null;

async function loadCatalog(): Promise<OfficialCatalogPayload> {
  if (cachedCatalog) return cachedCatalog;
  const filePath = path.join(process.cwd(), "db", "microsoft_official_skus_index.json");
  const raw = await fs.readFile(filePath, "utf-8");
  cachedCatalog = JSON.parse(raw) as OfficialCatalogPayload;
  return cachedCatalog;
}

export async function GET(request: NextRequest) {
  try {
    const catalog = await loadCatalog();
    const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const compareA = (request.nextUrl.searchParams.get("skuA") || "").trim();
    const compareB = (request.nextUrl.searchParams.get("skuB") || "").trim();
    const limit = Math.min(40, Math.max(5, Number(request.nextUrl.searchParams.get("limit")) || 20));

    let matched = catalog.skus;
    if (q) {
      matched = catalog.skus.filter(
        (sku) =>
          sku.productName.toLowerCase().includes(q) ||
          sku.stringId.toLowerCase().includes(q) ||
          sku.guid.toLowerCase().includes(q) ||
          sku.servicePlans.some(
            (sp) =>
              sp.friendlyName.toLowerCase().includes(q) ||
              sp.code.toLowerCase().includes(q)
          )
      );
    }

    let diffComparison = null;
    if (compareA && compareB) {
      const first = catalog.skus.find((s) => `${s.guid}:${s.stringId}` === compareA || s.stringId === compareA);
      const second = catalog.skus.find((s) => `${s.guid}:${s.stringId}` === compareB || s.stringId === compareB);
      if (first && second) {
        const setA = new Set(first.servicePlans.map((sp) => sp.id));
        const setB = new Set(second.servicePlans.map((sp) => sp.id));
        diffComparison = {
          skuA: { productName: first.productName, stringId: first.stringId, guid: first.guid },
          skuB: { productName: second.productName, stringId: second.stringId, guid: second.guid },
          sharedPlans: first.servicePlans.filter((sp) => setB.has(sp.id)),
          onlyInA: first.servicePlans.filter((sp) => !setB.has(sp.id)),
          onlyInB: second.servicePlans.filter((sp) => !setA.has(sp.id)),
        };
      }
    }

    return NextResponse.json({
      stats: catalog.stats,
      generatedAt: catalog.generatedAt,
      officialLearnReferenceUrl: catalog.officialLearnReferenceUrl,
      totalMatches: matched.length,
      results: matched.slice(0, limit),
      diffComparison,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load official SKU catalog" },
      { status: 500 }
    );
  }
}
