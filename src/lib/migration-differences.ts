import { COMPETITOR_PRODUCTS, type CompetitorAction, type CompetitorProduct } from "../data/catalog";
import { ALL_SUB_FEATURES } from "../data/subfeatures";
import { BACKUP_PILOT_IDS, DLP_PILOT_IDS, EDR_PILOT_IDS, EMAIL_PILOT_IDS, MIGRATION_CASES, MIGRATION_CHECKLIST } from "../data/migration-checklist";
import { POC_CRITERIA_BY_ONTOLOGY } from "../data/poc-criteria";
import { getProductFeatureEvidence, isProductFeatureInScope } from "./product-feature-evidence";

export function getMigrationReview(product: CompetitorProduct) {
  const cases = (MIGRATION_CASES[product.id] ?? []).slice(0, 5);
  const seen = new Set<string>();
  const documented = ALL_SUB_FEATURES.flatMap((row) => {
    const id = row.ontologyId;
    if (!id || seen.has(id) || row.kind === "rule" || !isProductFeatureInScope(product.id, id)) return [];
    const { level, fact } = getProductFeatureEvidence(product.id, id);
    if (!fact || (level !== "full" && level !== "partial")) return [];
    seen.add(id);
    const poc = POC_CRITERIA_BY_ONTOLOGY[id];
    return [{
      id, title: row.name, level, vendorUrl: fact.officialSourceUrl, reviewedOn: fact.verifiedAt.slice(0, 10),
      detail: { tr: fact.factSummaryTr, en: fact.factSummaryEn }, test: poc?.pocTest,
      acceptance: poc?.acceptanceMetric,
      // A relevant Microsoft document is a starting point, not proof of equivalent scope.
      microsoftReference: row.microsoftDocUrl.startsWith("https://learn.microsoft.com/") ? row.microsoftDocUrl : null,
    }];
  }).sort((a, b) =>
    Number(Boolean(b.test)) - Number(Boolean(a.test)) ||
    Number(b.level === "full") - Number(a.level === "full") ||
    a.id.localeCompare(b.id),
  ).slice(0, Math.max(0, 5 - cases.length));

  return { cases, documented, checklist: MIGRATION_CHECKLIST[product.category] };
}

export function getPublishedMigrationReview(product: CompetitorProduct) {
  const pilotKind = BACKUP_PILOT_IDS.has(product.id) ? "backup"
    : EDR_PILOT_IDS.has(product.id) ? "edr"
    : DLP_PILOT_IDS.has(product.id) ? "dlp"
    : EMAIL_PILOT_IDS.has(product.id) ? "email"
    : null;
  if (!pilotKind) return null;
  const review = getMigrationReview(product);
  // Public migration decisions use paired, editorially reviewed sources only.
  // Ledger candidates remain available for research and in the existing matrix.
  return { ...review, documented: [] as MigrationReview["documented"], pilotKind } as const;
}

export function getSelectedMigrationReviews(selections: Record<string, CompetitorAction>, reviewProductId?: string) {
  return COMPETITOR_PRODUCTS.flatMap((product) => {
    const action = selections[product.id] ?? "none";
    if (action !== "keep" && action !== "migrate" && product.id !== reviewProductId) return [];
    const review = getPublishedMigrationReview(product);
    return review ? [{ product, action, review }] : [];
  });
}

export type MigrationReview = ReturnType<typeof getMigrationReview>;
