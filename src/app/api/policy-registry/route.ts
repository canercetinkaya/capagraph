import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  parseSafeHttpsUrl,
  sanitizeHeaderLine,
} from "@/lib/security";

interface DisputeRecord {
  id: string;
  vendorOrSku: string;
  submitterRole: string;
  claimNote: string;
  supportingUrl: string;
  status: string;
  createdAt: string;
}

const ALLOWED_ROLES = new Set([
  "enterprise_user",
  "mct_mvp_reviewer",
  "isv_vendor",
  "enterprise_architect",
]);
const MAX_IN_MEMORY_DISPUTES = 30;

const inMemoryDisputes: DisputeRecord[] = [
  {
    id: "DSP-2026-001",
    vendorOrSku: "Microsoft 365 Business Premium + Purview Suite (BP)",
    submitterRole: "mct_mvp_reviewer",
    claimNote: "Verified 300-seat cumulative cap applies across all Business family SKUs combined.",
    supportingUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-business-service-description",
    status: "resolved_updated",
    createdAt: "2026-11-20T10:15:00Z",
  },
];

export async function GET() {
  try {
    const policyPath = path.join(process.cwd(), "config", "vendor_registry.json");
    const raw = await fs.readFile(policyPath, "utf-8");
    const registry = JSON.parse(raw);
    return NextResponse.json({
      registry,
      disputes: inMemoryDisputes,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load Source Policy Registry" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request" }, { status: 403 });
  }

  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`policy-registry:ip:${clientIp}`, 5, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const safeSupportingUrl = parseSafeHttpsUrl(String(body.supportingUrl || ""), 400);
    const vendorOrSku = sanitizeHeaderLine(String(body.vendorOrSku || ""), 120);
    const claimNote = String(body.claimNote || "").trim().slice(0, 500);
    const rawRole = sanitizeHeaderLine(String(body.submitterRole || "enterprise_user"), 32);
    const submitterRole = ALLOWED_ROLES.has(rawRole) ? rawRole : "enterprise_user";

    if (!safeSupportingUrl || !vendorOrSku || !claimNote) {
      return NextResponse.json(
        { error: "Valid HTTPS official supporting URL, target product, and claim note are required." },
        { status: 400 }
      );
    }

    const created: DisputeRecord = {
      id: `DSP-2026-${String(Date.now()).slice(-6)}`,
      vendorOrSku,
      submitterRole,
      claimNote,
      supportingUrl: safeSupportingUrl,
      status: "open_triaging",
      createdAt: new Date().toISOString(),
    };
    inMemoryDisputes.unshift(created);
    if (inMemoryDisputes.length > MAX_IN_MEMORY_DISPUTES) {
      inMemoryDisputes.length = MAX_IN_MEMORY_DISPUTES;
    }

    return NextResponse.json({ ok: true, dispute: created, disputes: inMemoryDisputes });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
