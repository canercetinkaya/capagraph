import editorialData from "../../config/catalog_editorial_evidence.json";
import type { LocalizedText } from "../data/catalog";
import { ALL_SUB_FEATURES } from "../data/subfeatures";
import { isProductFeatureInScope } from "./product-feature-evidence";

type Citation = { url: string; locator: string; note: LocalizedText; status?: never };
type UnknownMicrosoft = { status: "unverified"; reason: LocalizedText; url?: never; locator?: never };

export type CatalogEditorialRecord = {
  productId: string;
  featureId: string;
  decision: "documented" | "partial" | "explicitly_unsupported" | "unverified_after_review";
  reviewedOn: string;
  scope: LocalizedText;
  explicitExclusion?: true;
  vendor: Citation & { related?: { url: string; locator: string } };
  microsoft: Citation | UnknownMicrosoft;
};

// The pull-request gate validates the entire checked-in file against this contract.
const records = editorialData.records as CatalogEditorialRecord[];
const editorialByKey = new Map(records.map((entry) => [
  catalogEvidenceKey(entry.productId, entry.featureId), entry,
]));

export function catalogEvidenceKey(productId: string, featureId: string) {
  return `${productId}|${featureId}`;
}

export function getScopedCatalogFeatures(productId: string) {
  return ALL_SUB_FEATURES.filter((feature) => isProductFeatureInScope(productId, feature.ontologyId));
}

export function getCatalogEditorialEvidence(productId: string, featureId: string | undefined) {
  if (!featureId || !isProductFeatureInScope(productId, featureId)) return null;
  return editorialByKey.get(catalogEvidenceKey(productId, featureId)) ?? null;
}
