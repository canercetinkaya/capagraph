import type { CompetitorProduct } from "../data/catalog";

export function rfpLink(products: Pick<CompetitorProduct, "id" | "category">[]) {
  const categories = new Set(products.map(p => p.category));
  const templates: Record<string, string> = {
    backup_continuity: "rfp-backup",
    endpoint_security: "rfp-edr",
    email_collab_security: "rfp-email",
    purview_data_security: "rfp-dlp",
  };
  const ids = products.map(p => p.id);
  const endpointKit = ids.length === 2 && ids.includes("netskope-one-sse") && ids.includes("forcepoint-dlp");
  const template = endpointKit ? "rfp-endpoint-dlp-poc"
    : categories.size === 1 ? templates[products[0].category] : undefined;
  const params = new URLSearchParams({ template: template ?? "custom", products: ids.join(",") });
  return "/rfp?" + params;
}

export function matchScore(full: number, partial: number, total: number) {
  return total > 0 ? Math.round(((full + partial * 0.5) / total) * 100) : 0;
}

// Unknowns remain available for manual investigation, but never get a rank.
export function hasSupportDecision(row: { total: number; unverified: number }) {
  return row.total > 0 && row.unverified === 0;
}

export function pocCandidates<T>(
  rows: { comp: T; total: number; unverified: number }[],
  explicit: T[] | null,
) {
  return explicit ?? rows.filter(hasSupportDecision).slice(0, 2).map(row => row.comp);
}

type ScoreRow = { total: number; unverified: number; score: number };

export function competitionRank(rows: ScoreRow[], row: ScoreRow) {
  if (!hasSupportDecision(row)) return null;
  return 1 + rows.filter(other => hasSupportDecision(other) && other.score > row.score).length;
}
