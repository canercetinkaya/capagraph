import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  parseSafeHttpsUrl,
  sanitizeHeaderLine,
} from "@/lib/security";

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

const MAX_STAGED_SUBMISSIONS = 30;
const stagedMemoryQueue: DisputeSubmissionRecord[] = [];

async function readVerifiedSeedQueue(): Promise<DisputeSubmissionRecord[]> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), "db", "disputes_submissions_queue.json"),
      "utf-8"
    );
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return (parsed as (DisputeSubmissionRecord | null)[]).filter(
        (record): record is DisputeSubmissionRecord => record?.status === "verified_accepted"
      );
    }
  } catch {
    // Fall back to static verified seed records
  }
  return SEED_AUDIT_QUEUE;
}

export async function GET() {
  const submissions = (await readVerifiedSeedQueue()).slice(0, 50).map((record) => ({
    id: record.id,
    submitterRole: record.submitterRole,
    targetCapabilityTitle: record.targetCapabilityTitle,
    targetProductOrSku: record.targetProductOrSku,
    proposedSupportStatus: record.proposedSupportStatus,
    evidenceUrl: record.evidenceUrl,
    claimSummary: record.claimSummary,
    status: record.status,
    editorialGuarantee: record.editorialGuarantee,
    submittedAt: record.submittedAt,
  }));
  return NextResponse.json(
    {
      governancePolicy: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
      totalAuditRecords: submissions.length,
      submissions,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`disputes:ip:${clientIp}`, 5, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const submitterRole =
      body?.submitterRole === "isv_vendor" || body?.submitterRole === "mct_mvp_reviewer"
        ? body.submitterRole
        : "enterprise_architect";
    const targetCapabilityTitle = sanitizeHeaderLine(
      String(body?.targetCapabilityTitle || ""),
      140
    );
    const targetProductOrSku = sanitizeHeaderLine(
      String(body?.targetProductOrSku || ""),
      140
    );
    const proposedSupportStatus =
      body?.proposedSupportStatus === "full" ||
      body?.proposedSupportStatus === "partial" ||
      body?.proposedSupportStatus === "none"
        ? body.proposedSupportStatus
        : "full";
    const safeEvidenceUrl = parseSafeHttpsUrl(String(body?.evidenceUrl || ""), 500);
    const claimSummary = String(body?.claimSummary || "").trim().slice(0, 500);

    if (!targetCapabilityTitle || !targetProductOrSku || !claimSummary) {
      return NextResponse.json(
        { error: "Capability title, product/SKU, and structured factual summary are required." },
        { status: 400 }
      );
    }

    if (!safeEvidenceUrl) {
      return NextResponse.json(
        { error: "Evidence URL must be a valid public HTTPS documentation link." },
        { status: 400 }
      );
    }

    const record: DisputeSubmissionRecord = {
      id: `aud-${Date.now()}`,
      submitterRole,
      targetCapabilityTitle,
      targetProductOrSku,
      proposedSupportStatus,
      evidenceUrl: safeEvidenceUrl,
      claimSummary,
      status: "pending_editorial_review",
      editorialGuarantee: "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING",
      submittedAt: new Date().toISOString(),
    };

    if (isPostgresConfigured()) {
      try {
        await queryGraphDb(
          `INSERT INTO fact_disputes_and_submissions
            (product_id, submitter_role, claim_note, supporting_official_url, status)
           VALUES ($1, $2, $3, $4, 'pending_review')`,
          [
            targetProductOrSku,
            submitterRole,
            `[${targetCapabilityTitle} -> ${proposedSupportStatus}] ${claimSummary}`,
            record.evidenceUrl,
          ]
        );
      } catch {
        // Fallback gracefully to bounded staging memory when table is not yet migrated
      }
    }

    stagedMemoryQueue.unshift(record);
    if (stagedMemoryQueue.length > MAX_STAGED_SUBMISSIONS) {
      stagedMemoryQueue.length = MAX_STAGED_SUBMISSIONS;
    }

    const verifiedItems = await readVerifiedSeedQueue();
    return NextResponse.json({
      accepted: true,
      submission: record,
      totalAuditRecords: stagedMemoryQueue.length + verifiedItems.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid evidence submission payload." },
      { status: 400 }
    );
  }
}
