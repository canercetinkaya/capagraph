import snapshot from "../../db/autonomous_verified_facts.json";
import sourceStatusSnapshot from "../../db/autonomous_source_status.json";
import discoveredSourcesSnapshot from "../../db/autonomous_discovered_sources.json";
import productScopeConfig from "../../config/product_scope.json";
import type { SupportLevel } from "@/data/catalog";

export type ProductFeatureLevel = SupportLevel | "unverified";
export type UnverifiedReasonKind = "bot_restricted" | "gated_docs" | "not_stated_publicly";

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

export function getProductFeatureEvidence(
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

const discoveredCountByProduct = new Map<string, number>();
const rawDiscovered = (discoveredSourcesSnapshot as { sources?: { productId?: string }[] }).sources ?? [];
for (const entry of rawDiscovered) {
  if (typeof entry.productId === "string") {
    discoveredCountByProduct.set(
      entry.productId,
      (discoveredCountByProduct.get(entry.productId) ?? 0) + 1,
    );
  }
}

export function getUnverifiedReason(productId: string): UnverifiedReasonMeta {
  const status = getProductSourceStatus(productId);
  if (status?.isPublisherRestricted) {
    return {
      kind: "bot_restricted",
      badgeTr: "Bot Erişimi Kısıtlı",
      badgeEn: "Bot Access Restricted",
      detailTr:
        "Üretici web sitesi otomatik bot erişimini kısıtladığı için Capagraph robots.txt kuralları gereği canlı tarama yapmadı. Resmi doküman bağlantısından manuel doğrulama önerilir.",
      detailEn:
        "Publisher restricts automated bot access; Capagraph honors robots.txt and access rules without bypassing them. Verify directly on the official vendor page.",
    };
  }
  const publicDocCount = discoveredCountByProduct.get(productId) ?? 0;
  if (publicDocCount <= 1) {
    return {
      kind: "gated_docs",
      badgeTr: "Müşteri Portalı Gerekli",
      badgeEn: "Gated Vendor Docs",
      detailTr:
        "Bu üretici ayrıntılı mimari ve teknik kılavuzları müşteri/iş ortağı portalında (oturum arkasında) tutuyor. Halka açık resmi özet dokümanlarda bu alt özellik doğrulanamadı.",
      detailEn:
        "Detailed technical guides for this vendor require a customer/partner portal login; this atomic capability was not stated in publicly accessible datasheets.",
    };
  }
  return {
    kind: "not_stated_publicly",
    badgeTr: "Resmi Kaynakta Belirtilmedi",
    badgeEn: "Not Stated in Public Docs",
    detailTr:
      "Üreticinin halka açık resmi dokümantasyonunda bu alt özellik için doğrudan 'dahil' veya 'hariç' beyanı bulunamadı. Capagraph sessizlikten varsayım üretmez; satın alma öncesi teknik teyit önerilir.",
    detailEn:
      "No explicit inclusion or exclusion statement was found in the vendor's public official docs. Capagraph never infers from silence; confirm with the vendor before procurement.",
  };
}
