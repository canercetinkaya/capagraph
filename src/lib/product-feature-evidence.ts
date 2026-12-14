import editorial from "../../config/catalog_editorial_evidence.json";
import snapshot from "../../db/autonomous_verified_facts.json";
import sourceStatusSnapshot from "../../db/autonomous_source_status.json";
import productScopeConfig from "../../config/product_scope.json";
import type { SupportLevel } from "@/data/catalog";

export type ProductFeatureLevel = SupportLevel | "unverified";
export type UnverifiedReasonKind = "bot_restricted" | "insufficient_evidence";

export interface UnverifiedReasonMeta {
  kind: UnverifiedReasonKind;
  badgeTr: string;
  badgeEn: string;
  detailTr: string;
  detailEn: string;
}

interface ScopeSpec {
  groups?: string[];
  leaves?: string[];
}

const scopeByProduct = new Map<string, { groups: Set<string>; leaves: Set<string> }>();
const rawScopes = (productScopeConfig as { products?: Record<string, ScopeSpec> }).products ?? {};
for (const [pid, spec] of Object.entries(rawScopes)) {
  scopeByProduct.set(pid, {
    groups: new Set(spec.groups ?? []),
    leaves: new Set(spec.leaves ?? []),
  });
}

export function isProductFeatureInScope(
  productId: string,
  ontologyId: string | undefined,
): boolean {
  if (!ontologyId) return false;
  const spec = scopeByProduct.get(productId);
  if (!spec || (spec.groups.size === 0 && spec.leaves.size === 0)) {
    return true;
  }
  const parts = ontologyId.split(".");
  const group = parts.length >= 3 ? parts[1] : "";
  const leaf = parts[parts.length - 1] ?? "";
  return spec.groups.has(group) || spec.leaves.has(leaf);
}

export interface ProductSourceStatus {
  officialUrl: string;
  accessStatus: string;
  documentType: "html" | "pdf";
  lastModified: string;
  pdfModDate: string;
  extractedChars: number;
  reason: string;
  checkedAt: string;
  isPublisherRestricted: boolean;
}

const RESTRICTED_STATUSES = new Set([
  "robots_disallowed",
  "http_403",
  "http_429",
  "js_only",
]);

interface Evidence {
  productId: string;
  capabilityNodeId: string;
  supportLevel: SupportLevel | "related";
  factSummaryTr: string;
  factSummaryEn: string;
  officialSourceUrl: string;
  sourceSha256: string;
  verifiedAt: string;
  verificationMethod: "source-rule" | "extractor-critic";
}

function isEvidence(value: unknown): value is Evidence {
  if (!value || typeof value !== "object") return false;
  const fact = value as Partial<Evidence>;
  return (
    typeof fact.productId === "string" && typeof fact.capabilityNodeId === "string" &&
    typeof fact.factSummaryTr === "string" && typeof fact.factSummaryEn === "string" &&
    typeof fact.officialSourceUrl === "string" && fact.officialSourceUrl.startsWith("https://") &&
    typeof fact.sourceSha256 === "string" && /^[a-f0-9]{64}$/.test(fact.sourceSha256) &&
    typeof fact.verifiedAt === "string" && Number.isFinite(Date.parse(fact.verifiedAt)) &&
    (fact.verificationMethod === "source-rule" || fact.verificationMethod === "extractor-critic") &&
    (fact.supportLevel === "full" || fact.supportLevel === "partial" ||
      fact.supportLevel === "none" || fact.supportLevel === "related")
  );
}

const evidenceByProduct = new Map<string, Map<string, Evidence[]>>();
const published = snapshot as { schemaVersion?: number; facts?: unknown[] };

if (published.schemaVersion === 2 && Array.isArray(published.facts)) {
  for (const fact of published.facts) {
    if (!isEvidence(fact)) continue;
    let product = evidenceByProduct.get(fact.productId);
    if (!product) {
      product = new Map();
      evidenceByProduct.set(fact.productId, product);
    }
    const evidence = product.get(fact.capabilityNodeId) ?? [];
    evidence.push(fact);
    product.set(fact.capabilityNodeId, evidence);
  }
}

// An extracted candidate can identify a document to inspect, but must not
// overrule an editorial decision or count as a successful proof of concept.
const reviews = new Map(editorial.records.map(row => [row.productId + "|" + row.featureId, row]));

export function getProductFeatureEvidence(productId: string, ontologyId: string | undefined) {
  const inScope = isProductFeatureInScope(productId, ontologyId);
  const review = inScope ? reviews.get(productId + "|" + ontologyId) : undefined;
  const records = inScope && ontologyId ? evidenceByProduct.get(productId)?.get(ontologyId) ?? [] : [];
  const level: ProductFeatureLevel =
    review?.decision === "documented" ? "full" :
    review?.decision === "partial" ? "partial" :
    review?.decision === "explicitly_unsupported" ? "none" : "unverified";
  const exact = records.filter(row => row.supportLevel !== "related");
  const conflicting = exact.find(row => row.supportLevel !== level);
  const conflict = review ? Boolean(conflicting) : new Set(exact.map(row => row.supportLevel)).size > 1;
  const candidateUrl = (conflicting ?? records[0])?.officialSourceUrl;
  const fact = review ? {
    supportLevel: level,
    officialSourceUrl: review.vendor.url,
    verifiedAt: review.reviewedOn,
    factSummaryTr: review.scope.tr + " · " + review.vendor.note.tr,
    factSummaryEn: review.scope.en + " · " + review.vendor.note.en,
  } : null;
  return { level, fact, conflict, candidateUrl, review };
}

export function getProductEvidenceNodes(productId: string): ReadonlySet<string> {
  const entries = evidenceByProduct.get(productId);
  return new Set(entries?.keys());
}

const rawSourceStatus = (sourceStatusSnapshot as {
  products?: Record<string, Omit<ProductSourceStatus, "isPublisherRestricted">>;
}).products ?? {};

export function getProductSourceStatus(productId: string): ProductSourceStatus | null {
  const entry = rawSourceStatus[productId];
  if (!entry) return null;
  return {
    ...entry,
    documentType: entry.documentType === "pdf" ? "pdf" : "html",
    isPublisherRestricted: RESTRICTED_STATUSES.has(entry.accessStatus),
  };
}

export function getUnverifiedReason(productId: string): UnverifiedReasonMeta {
  const status = getProductSourceStatus(productId);
  if (status?.isPublisherRestricted) {
    return {
      kind: "bot_restricted",
      badgeTr: "Bot Erişimi Kısıtlı",
      badgeEn: "Bot Access Restricted",
      detailTr:
        "Üretici bu kaynakta otomatik erişimi kısıtlıyor. Resmî üretici sayfasını doğrudan inceleyebilirsiniz.",
      detailEn:
        "The publisher restricts automated access to this source. You can inspect the official vendor page directly.",
    };
  }
  return {
    kind: "insufficient_evidence",
    badgeTr: "Doğrulanamadı",
    badgeEn: "Unverified",
    detailTr: "İncelenen resmî kaynaklar bu özellik için çelişkisiz bir destek kararı vermeye yetmedi.",
    detailEn: "The official sources reviewed did not establish a consistent support decision for this feature.",
  };
}

// Raw extraction is reserved for audit comparisons, never used as a purchasing verdict.
export function getAutomatedCandidate(
  productId: string,
  ontologyId: string | undefined,
): { level: ProductFeatureLevel; fact: Evidence | null } {
  const records = ontologyId ? evidenceByProduct.get(productId)?.get(ontologyId) ?? [] : [];
  const exact = records.filter((record) => record.supportLevel !== "related");
  if (new Set(exact.map((record) => record.supportLevel)).size > 1) {
    return { level: "unverified", fact: null };
  }
  const sorted = [...(exact.length ? exact : records)].sort(
    (left, right) => Date.parse(right.verifiedAt) - Date.parse(left.verifiedAt) ||
      left.officialSourceUrl.localeCompare(right.officialSourceUrl),
  );
  const fact = sorted[0] ?? null;
  return {
    level: fact && fact.supportLevel !== "related" ? fact.supportLevel : "unverified",
    fact,
  };
}
