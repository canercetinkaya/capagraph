import { getCatalogEditorialEvidence, type CatalogEditorialRecord } from "./catalog-editorial-evidence";
import { isProductFeatureInScope } from "./product-feature-evidence";

type Locale = "tr" | "en";
type Decision = CatalogEditorialRecord["decision"] | "not_reviewed" | "out_of_scope";

const labels: Record<Decision, Record<Locale, string>> = {
  documented: { tr: "Belgelenmiş", en: "Documented" },
  partial: { tr: "Kısmi / koşullu", en: "Partial / conditional" },
  explicitly_unsupported: { tr: "Açıkça desteklenmiyor", en: "Explicitly unsupported" },
  unverified_after_review: { tr: "İncelendi, doğrulanamadı", en: "Reviewed, unverified" },
  not_reviewed: { tr: "Henüz incelenmedi", en: "Not yet reviewed" },
  out_of_scope: { tr: "Katalog kapsamı dışında", en: "Outside catalogue scope" },
};

const levels = {
  documented: "full",
  partial: "partial",
  explicitly_unsupported: "none",
  unverified_after_review: "unverified",
  not_reviewed: "unverified",
  out_of_scope: "unverified",
} as const;

export function getProcurementEvidence(productId: string, featureId: string | undefined) {
  const editorial = getCatalogEditorialEvidence(productId, featureId);
  // A broad automated match must not overrule a scoped review or qualify an unreviewed requirement.
  const decision: Decision = editorial?.decision ??
    (isProductFeatureInScope(productId, featureId) ? "not_reviewed" : "out_of_scope");
  return { decision, level: levels[decision], editorial };
}

export type ProcurementEvidence = ReturnType<typeof getProcurementEvidence>;

export function procurementStatus(ev: ProcurementEvidence, locale: Locale) {
  return labels[ev.decision][locale];
}

export function procurementDescription(ev: ProcurementEvidence, locale: Locale) {
  if (!ev.editorial) return "";
  const { vendor, scope, reviewedOn } = ev.editorial;
  return [vendor.note[locale], scope[locale], vendor.locator,
    `${locale === "tr" ? "İnceleme" : "Reviewed"}: ${reviewedOn}`].join(" · ");
}

export function procurementExportCell(ev: ProcurementEvidence, locale: Locale) {
  return [procurementStatus(ev, locale), procurementDescription(ev, locale), ev.editorial?.vendor.url]
    .filter(Boolean).join(" · ");
}

export function summarizeProcurement(entries: ProcurementEvidence[]) {
  let full = 0, partial = 0, missing = 0, unverified = 0, reviewed = 0;
  for (const ev of entries) {
    if (ev.editorial) reviewed++;
    if (ev.level === "full") full++;
    else if (ev.level === "partial") partial++;
    else if (ev.level === "none") missing++;
    else unverified++;
  }
  const total = entries.length;
  const score = total ? Math.round((full + partial * 0.5) / total * 100) : 0;
  return { full, partial, missing, unverified, reviewed, total, score };
}

type RankedCandidate = { comp: { id: string }; full: number; partial: number };

// The input is already ranked. Only positive documented evidence can nominate a candidate.
export function getShortlistCandidates<T extends RankedCandidate>(vendors: T[]) {
  return vendors.filter((vendor) => vendor.full + vendor.partial > 0);
}

export function getShortlistVsHref<T extends RankedCandidate>(candidates: T[]) {
  if (candidates.length < 2) return null;
  const [first, second, third] = candidates;
  const params = new URLSearchParams({ a: first.comp.id, b: second.comp.id, m365: "m365-e5" });
  if (third) params.set("c", third.comp.id);
  return `/vs?${params}`;
}
