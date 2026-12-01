import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

async function readDbJson(fileName: string) {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "db", fileName), "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET() {
  const [ledger, verifiedFacts, onboardedVendors, quarantineLog] = await Promise.all([
    readDbJson("autonomous_sync_ledger.json"),
    readDbJson("autonomous_verified_facts.json"),
    readDbJson("autonomous_onboarded_vendors.json"),
    readDbJson("autonomous_quarantine_log.json"),
  ]);

  const sanitizedLedger =
    ledger && typeof ledger === "object"
      ? {
          ...ledger,
          steps: Array.isArray(ledger.steps)
            ? ledger.steps.map((st: Record<string, unknown>) => ({
                step: st.step,
                status: st.status,
                durationSec: st.durationSec,
              }))
            : [],
        }
      : null;

  const verifiedFactsSummary =
    verifiedFacts && typeof verifiedFacts === "object"
      ? {
          schemaVersion: verifiedFacts.schemaVersion ?? 2,
          updatedAt: verifiedFacts.updatedAt ?? null,
          activeProvider: verifiedFacts.activeProvider ?? null,
          totalVerifiedFacts:
            typeof verifiedFacts.totalVerifiedFacts === "number"
              ? verifiedFacts.totalVerifiedFacts
              : Array.isArray(verifiedFacts.facts)
              ? verifiedFacts.facts.length
              : 0,
          newlyPromotedInLastRun: verifiedFacts.newlyPromotedInLastRun ?? 0,
          verifiedProductsCount: Array.isArray(verifiedFacts.facts)
            ? new Set(
                verifiedFacts.facts
                  .map((f: { productId?: string }) => f?.productId)
                  .filter(Boolean)
              ).size
            : 0,
          checkedUrlsCount:
            verifiedFacts.sourceChecks && typeof verifiedFacts.sourceChecks === "object"
              ? Object.keys(verifiedFacts.sourceChecks).length
              : 0,
        }
      : null;

  return NextResponse.json({
    architecture: "Capagraph Zero-Touch Self-Validating Multi-Agent Pipeline v1.2",
    ledger: sanitizedLedger,
    verifiedFacts: verifiedFactsSummary,
    onboardedVendors,
    quarantineCount: Array.isArray(quarantineLog?.items)
      ? quarantineLog.items.length
      : Array.isArray(quarantineLog)
      ? quarantineLog.length
      : 0,
  });
}
