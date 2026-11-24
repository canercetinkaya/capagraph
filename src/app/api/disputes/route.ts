import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getPostgresPool } from "@/lib/db";

export interface DisputeSubmissionRecord {
  id: string;
  submitterRole: "isv_vendor" | "mct_mvp_reviewer" | "enterprise_architect";
  targetCapabilityTitle: string;
  targetProductOrSku: string;
  proposedSupportStatus: "full" | "partial" | "none";
  evidenceUrl: string;
  claimSummary: string;
  status: "pending_editorial_review" | "verified_accepted";
  editorialGuarantee: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING";
  submittedAt: string;
}

const SEED_AUDIT_QUEUE: DisputeSubmissionRecord[] = [
  {
    id: "aud-2026-001",
    submitterRole: "mct_mvp_reviewer",
    targetCapabilityTitle: "Microsoft Purview Endpoint DLP & Browser Controls",
    targetProductOrSku: "Microsoft Purview Suite FLW (M365_F5_COMP)",
    proposedSupportStatus: "full",
    evidenceUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    claimSummary:
      "Verified May 2026 Purview Suite FLW entitlement table: Endpoint DLP policies apply on eligible shared/frontline Windows devices when paired with F1/F3.",
    status: "verified_accepted",
    editorialGuarantee: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
    submittedAt: "2026-11-18T10:15:00Z",
  },
  {
    id: "aud-2026-002",
    submitterRole: "isv_vendor",
    targetCapabilityTitle: "Immutable Air-Gapped M365 SaaS Backup & Point-in-Time Restore",
    targetProductOrSku: "Veeam Data Cloud for Microsoft 365",
    proposedSupportStatus: "full",
    evidenceUrl:
      "https://www.veeam.com/products/saas/backup-microsoft-office-365.html",
    claimSummary:
      "Confirmed immutable Express storage tier integration alongside Microsoft 365 Backup Storage APIs for rapid bulk Exchange/SharePoint recovery.",
    status: "verified_accepted",
    editorialGuarantee: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
    submittedAt: "2026-11-20T14:40:00Z",
  },
];

async function readLocalQueue(): Promise<DisputeSubmissionRecord[]> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), "db", "disputes_submissions_queue.json"),
      "utf-8"
    );
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return SEED_AUDIT_QUEUE;
}

async function writeLocalQueue(items: DisputeSubmissionRecord[]) {
  await fs.writeFile(
    path.join(process.cwd(), "db", "disputes_submissions_queue.json"),
    JSON.stringify(items, null, 2),
    "utf-8"
  );
}

export async function GET() {
  const items = await readLocalQueue();
  return NextResponse.json({
    governancePolicy: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
    totalAuditRecords: items.length,
    submissions: items,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const submitterRole =
      body?.submitterRole === "isv_vendor" || body?.submitterRole === "mct_mvp_reviewer"
        ? body.submitterRole
        : "enterprise_architect";
    const targetCapabilityTitle = String(body?.targetCapabilityTitle || "").trim().slice(0, 140);
    const targetProductOrSku = String(body?.targetProductOrSku || "").trim().slice(0, 140);
    const proposedSupportStatus =
      body?.proposedSupportStatus === "full" ||
      body?.proposedSupportStatus === "partial" ||
      body?.proposedSupportStatus === "none"
        ? body.proposedSupportStatus
        : "full";
    const evidenceUrl = String(body?.evidenceUrl || "").trim();
    const claimSummary = String(body?.claimSummary || "").trim().slice(0, 500);

    if (!targetCapabilityTitle || !targetProductOrSku || !claimSummary) {
      return NextResponse.json(
        { error: "Capability title, product/SKU, and structured factual summary are required." },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(evidenceUrl);
    } catch {
      return NextResponse.json(
        { error: "Evidence URL must be a valid public HTTPS documentation link." },
        { status: 400 }
      );
    }

    if (parsedUrl.protocol !== "https:") {
      return NextResponse.json(
        { error: "Only official HTTPS documentation URLs are accepted as evidence." },
        { status: 400 }
      );
    }

    const record: DisputeSubmissionRecord = {
      id: `aud-${Date.now()}`,
      submitterRole,
      targetCapabilityTitle,
      targetProductOrSku,
      proposedSupportStatus,
      evidenceUrl: parsedUrl.toString(),
      claimSummary,
      status: "pending_editorial_review",
      editorialGuarantee: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
      submittedAt: new Date().toISOString(),
    };

    const pool = getPostgresPool();
    if (pool) {
      try {
        await pool.query(
          `INSERT INTO fact_disputes_and_submissions
            (submitter_type, proposed_claim_summary, official_evidence_url, review_status)
           VALUES ($1, $2, $3, 'pending_review')`,
          [
            submitterRole,
            `[${targetProductOrSku} :: ${targetCapabilityTitle} -> ${proposedSupportStatus}] ${claimSummary}`,
            record.evidenceUrl,
          ]
        );
      } catch {
        // Fallback gracefully to local JSON queue when table is not yet migrated
      }
    }

    const current = await readLocalQueue();
    const updated = [record, ...current].slice(0, 50);
    await writeLocalQueue(updated);

    return NextResponse.json({
      accepted: true,
      submission: record,
      totalAuditRecords: updated.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid evidence submission payload." },
      { status: 400 }
    );
  }
}
