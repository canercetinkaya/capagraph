import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import {
  OfficialSkuCatalogEntry,
  SAMPLE_GRAPH_TENANTS,
  auditGraphTenantPayload,
  parseGraphOrCsvTenantInput,
} from "@/lib/graph-tenant-audit";
import { CompetitorAction } from "@/data/catalog";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security";

async function loadOfficialCatalog(): Promise<OfficialSkuCatalogEntry[]> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), "db", "microsoft_official_skus_index.json"),
      "utf-8"
    );
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.skus) ? parsed.skus : [];
  } catch {
    return [];
  }
}

export async function GET() {
  return NextResponse.json({
    engine: "Capagraph Read-Only Graph SubscribedSkus Audit Engine v1.0",
    privacyGuarantee:
      "Zero tenant write access required. Accepts redacted Microsoft Graph GET /v1.0/subscribedSkus JSON or M365 Admin Center CSV exports containing only SKU counts—no user PII or UPNs.",
    powerShellSnippet:
      'Connect-MgGraph -Scopes "Organization.Read.All"; Invoke-MgGraphRequest -Method GET "https://graph.microsoft.com/v1.0/subscribedSkus" | ConvertTo-Json -Depth 6',
    sampleTenants: SAMPLE_GRAPH_TENANTS,
  });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`tenant-audit:ip:${clientIp}`, 20, 5 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many tenant audit requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }
  if (isPayloadTooLarge(request, 262_144)) {
    return NextResponse.json(
      { error: "SubscribedSkus payload exceeds maximum size (256 KB)." },
      { status: 413 }
    );
  }

  try {
    const body = await request.json();
    const rawPayload = body?.payload ?? body?.rawPayload;
    if (!rawPayload) {
      return NextResponse.json(
        { error: "Missing Graph subscribedSkus JSON or CSV payload." },
        { status: 400 }
      );
    }
    if (typeof rawPayload === "string" && rawPayload.length > 262_144) {
      return NextResponse.json(
        { error: "SubscribedSkus payload exceeds maximum size (256 KB)." },
        { status: 413 }
      );
    }

    const normalizedSkus = parseGraphOrCsvTenantInput(rawPayload);
    if (normalizedSkus.length > 500) {
      return NextResponse.json({ error: "Limit input to 500 SKU rows." }, { status: 413 });
    }
    if (normalizedSkus.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid subscribedSkus or CSV license rows found. Provide Graph { value: [...] } JSON or 'SkuPartNumber,Enabled,Consumed' CSV.",
        },
        { status: 400 }
      );
    }

    const officialCatalog = await loadOfficialCatalog();
    const report = auditGraphTenantPayload({
      normalizedSkus,
      officialCatalog,
      competitorSelections: (body?.competitorSelections || {}) as Record<
        string,
        CompetitorAction
      >,
    });

    return NextResponse.json({
      auditedAt: new Date().toISOString(),
      officialSkusCatalogSize: officialCatalog.length,
      report,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse or audit subscribedSkus payload." },
      { status: 400 }
    );
  }
}
