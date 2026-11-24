import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

interface DisputeRecord {
  id: string;
  vendorOrSku: string;
  submitterRole: string;
  claimNote: string;
  supportingUrl: string;
  status: string;
  createdAt: string;
}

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
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Source Policy Registry" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supportingUrl = String(body.supportingUrl || "").trim();
    const vendorOrSku = String(body.vendorOrSku || "").trim();
    const claimNote = String(body.claimNote || "").trim();
    const submitterRole = String(body.submitterRole || "enterprise_user");

    if (!supportingUrl.startsWith("https://") || !vendorOrSku || !claimNote) {
      return NextResponse.json(
        { error: "Valid HTTPS official supporting URL, target product, and claim note are required." },
        { status: 400 }
      );
    }

    const created: DisputeRecord = {
      id: `DSP-2026-00${inMemoryDisputes.length + 1}`,
      vendorOrSku,
      submitterRole,
      claimNote: claimNote.slice(0, 500),
      supportingUrl,
      status: "open_triaging",
      createdAt: new Date().toISOString(),
    };
    inMemoryDisputes.unshift(created);

    return NextResponse.json({ ok: true, dispute: created, disputes: inMemoryDisputes });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
