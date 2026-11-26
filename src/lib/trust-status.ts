import ledger from "../../db/autonomous_sync_ledger.json";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";

/** Deterministic, render-safe formatting (no `new Date()` during render). */
export function formatIsoDateTr(iso: string | undefined | null): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

export function formatIsoTimeUtc(iso: string | undefined | null): string {
  if (!iso || iso.length < 16) return "";
  return `${iso.slice(11, 16)} UTC`;
}

export function formatNumberTr(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export const TRUST_STATUS = {
  lastVerifiedAt: ledger.completedAt as string,
  lastVerifiedDateTr: formatIsoDateTr(ledger.completedAt),
  lastVerifiedTimeUtc: formatIsoTimeUtc(ledger.completedAt),
  schedule: ledger.scheduleCron as string,
  officialSkus: ledger.microsoftCatalog.totalOfficialSkus as number,
  servicePlans: ledger.microsoftCatalog.totalUniqueServicePlans as number,
  csvMappings: ledger.microsoftCatalog.totalCsvMappings as number,
  roadmapTracked: ledger.microsoftRoadmapTracked as number,
  atomicCapabilities: ALL_SUB_FEATURES.length,
  competitors: COMPETITOR_PRODUCTS.length,
  allGatesPassed: (ledger.steps as { status: string }[]).every((s) => s.status === "passed"),
  steps: (ledger.steps as { step: string; status: string; durationSec: number }[]).map((s) => ({
    step: s.step,
    status: s.status,
    durationSec: s.durationSec,
  })),
};
