import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";

const require = createRequire(import.meta.url);
const load = createRequire(import.meta.url);
const Module = require("node:module");
const resolve = Module._resolveFilename;
const root = fileURLToPath(new URL("..", import.meta.url));

Module._resolveFilename = function resolveSource(id, ...args) {
  return resolve.call(this, id.startsWith("@/") ? path.resolve(root, "src", id.slice(2)) : id, ...args);
};
load.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(
  fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } },
).outputText, file);

const { COMPETITOR_PRODUCTS } = load("../src/data/catalog.ts");
const { ALL_SUB_FEATURES } = load("../src/data/subfeatures.ts");
const { catalogEvidenceKey, getScopedCatalogFeatures, getCatalogEditorialEvidence } = load("../src/lib/catalog-editorial-evidence.ts");
const { getProductFeatureEvidence, getProductSourceStatus } = load("../src/lib/product-feature-evidence.ts");
const { getAllComparisonSlugs, getComparisonScope } = load("../src/lib/seo-comparisons.ts");
const reviews = load("../config/catalog_editorial_evidence.json");
const scope = load("../config/product_scope.json").products;
const registry = load("../config/vendor_registry.json").policies;
const facts = load("../db/autonomous_verified_facts.json");
const baselinePath = path.join(root, "config/catalog_scope_baseline.json");
const order = (lhs, rhs) => lhs < rhs ? -1 : lhs > rhs ? 1 : 0;

export function reviewIssues(data, productsById, featureKeys, policies) {
  const errors = [];
  const seen = new Set(), validDecisions = new Set(["documented", "partial", "explicitly_unsupported", "unverified_after_review"]);
  const isText = (x) => typeof x === "string" && x.trim().length > 0;
  const bilingual = (x) => x && isText(x.tr) && isText(x.en);
  const date = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().startsWith(x);
  const catalogPublisherAliases = new Map([["paloaltonetworks", "paloalto"], ["trendmicrotrendai", "trendmicro"]]);
  const canonicalPublisher = (value) => {
    const normalized = String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return catalogPublisherAliases.get(normalized) ?? normalized;
  };
  function allowedSource(raw, slug) {
    try {
      const u = new URL(raw);
      if (u.protocol !== "https:" || u.username || u.password || u.port) return false;
      const canonical = new URL(u); canonical.hash = "";
      // Editorial citations only: AvePoint's first-party guides, not a crawler or registry grant.
      const avePointDocs = canonicalPublisher(slug) === "avepoint" && u.hostname === "learn.avepoint.com" && !u.search &&
        /^\/(m365|iaas-paas)\/[a-z0-9/-]+\.html$/.test(u.pathname);
      // Editorial citations only; no host-level crawler or registry access is granted.
      const netwrixEndpointDocs = canonicalPublisher(slug) === "netwrix" && u.hostname === "docs.netwrix.com" && !u.search &&
        /^\/docs\/(?:kb\/)?endpointprotector\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/.test(u.pathname);
      return policies.some(p => canonicalPublisher(p.vendorSlug) === canonicalPublisher(slug) && p.robotsTxtAllowed && p.tosReviewed &&
        (avePointDocs || netwrixEndpointDocs || p.allowedHosts?.includes(u.hostname) || p.allowedUrls?.includes(u.href) || p.allowedUrls?.includes(canonical.href)));
    } catch { return false; }
  }
  if (data.schemaVersion !== 1 || !Array.isArray(data.records)) return ["Invalid editorial file schema"];
  for (const entry of data.records) {
    if (!entry || typeof entry !== "object") { errors.push("Invalid editorial row"); continue; }
    const key = catalogEvidenceKey(entry.productId, entry.featureId);
    const product = productsById.get(entry.productId);
    if (!product || !featureKeys.has(key)) errors.push(`${key}: outside catalog scope`);
    if (seen.has(key)) errors.push(`${key}: duplicate decision`);
    seen.add(key);
    if (!validDecisions.has(entry.decision)) errors.push(`${key}: invalid editorial decision`);
    if (entry.decision === "explicitly_unsupported" && entry.explicitExclusion !== true)
      errors.push(`${key}: a negative requires explicit exclusion`);
    if (!date(entry.reviewedOn) || !bilingual(entry.scope)) errors.push(`${key}: review date or bilingual scope missing`);
    if (!isText(entry.vendor?.locator) || !bilingual(entry.vendor?.note) ||
        !allowedSource(entry.vendor?.url, product?.vendor?.toLowerCase())) errors.push(`${key}: invalid or incomplete vendor citation`);
    if (entry.vendor?.related && (!isText(entry.vendor.related.locator) ||
        !allowedSource(entry.vendor.related.url, product?.vendor?.toLowerCase()))) errors.push(`${key}: invalid related vendor citation`);
    if (entry.microsoft?.status === "unverified") {
      if (!bilingual(entry.microsoft.reason) || entry.microsoft.url) errors.push(`${key}: unverified Microsoft mapping needs a reason, not a purported proof URL`);
    } else if (!isText(entry.microsoft?.locator) || !bilingual(entry.microsoft?.note) ||
        !allowedSource(entry.microsoft?.url, "microsoft")) errors.push(`${key}: invalid or incomplete Microsoft citation`);
  }
  return errors;
}

export function scopeRegressionIssues(baseline, currentKeys) {
  if (baseline.schemaVersion !== 1 || !Array.isArray(baseline.keys) || !baseline.keys.length ||
    baseline.keys.some(k => typeof k !== "string") || new Set(baseline.keys).size !== baseline.keys.length) {
    return ["Invalid scope baseline"];
  }
  return baseline.keys.filter(k => !currentKeys.has(k)).map(k => `Published scope disappeared: ${k}`);
}

function inventory() {
  const products = new Map(COMPETITOR_PRODUCTS.map(p => [p.id, p]));
  const keys = new Set(), errors = [], categories = {};
  const unique = new Set(ALL_SUB_FEATURES.map(x => x.ontologyId));
  if (products.size !== COMPETITOR_PRODUCTS.length || unique.size !== ALL_SUB_FEATURES.length || unique.has(undefined) || unique.has(""))
    errors.push("Duplicate product/ontology or missing ontology key");
  if (getAllComparisonSlugs().length !== products.size) errors.push("Comparison route count mismatch");
  const totals = { rows: 0, editorial: 0, awaitingEditorial: 0, legacyUnverified: 0, legacyNegative: 0, reviewedUnverified: 0 };
  const rows = [];
  for (const p of [...products.values()].sort((a, b) => order(a.id, b.id))) {
    const scoped = getScopedCatalogFeatures(p.id).sort((a,b) => order(a.ontologyId,b.ontologyId));
    if (!scope[p.id] || !scoped.length) errors.push(`${p.id}: empty or missing configured scope`);
    const comparisonScope = new Set(getComparisonScope(p).subFeatures.map(f => f.ontologyId));
    if (comparisonScope.size !== scoped.length || scoped.some(f => !comparisonScope.has(f.ontologyId))) errors.push(`${p.id}: comparison scope differs from catalog`);
    const c = categories[p.category] ??= { rows: 0, editorial: 0, awaitingEditorial: 0, legacyUnverified: 0, legacyNegative: 0, reviewedUnverified: 0 };
    for (const f of scoped) {
      const key = catalogEvidenceKey(p.id, f.ontologyId);
      if (keys.has(key)) errors.push(`Duplicate product/feature: ${key}`);
      keys.add(key);
      const review = getCatalogEditorialEvidence(p.id, f.ontologyId);
      const ledger = getProductFeatureEvidence(p.id, f.ontologyId);
      const sourceState = getProductSourceStatus(p.id);
      const reason = review?.decision === "unverified_after_review" ? "official_sources_reviewed_no_exact_decision" : review ? "" : ledger.fact?.supportLevel === "related" ? "related_only"
        : ledger.level !== "unverified" ? "legacy_candidate_needs_editorial_review"
        : sourceState?.isPublisherRestricted ? "publisher_restriction_reported" : "no_exact_editorial_evidence";
      rows.push({
        productId: p.id, featureId: f.ontologyId, category: p.category, featureTr: f.name.tr, featureEn: f.name.en,
        publicationStatus: review?.decision ?? "unverified", reason,
        scopeTr: review?.scope.tr ?? "", scopeEn: review?.scope.en ?? "",
        reviewedOn: review?.reviewedOn ?? "", vendorCitation: review?.vendor.url ?? "", relatedVendorReference: review?.vendor.related?.url ?? "",
        microsoftCitation: review?.microsoft.url ?? "", microsoftReferenceOnly: f.microsoftDocUrl,
        legacyMatrixStatus: ledger.level, legacyVendorCandidate: ledger.fact?.officialSourceUrl ?? "",
      });
      for (const bucket of [totals,c]) {
        bucket.rows++; bucket[review ? "editorial" : "awaitingEditorial"]++;
        if (review?.decision === "unverified_after_review") bucket.reviewedUnverified++;
        if (ledger.level === "unverified") bucket.legacyUnverified++;
        if (ledger.level === "none") bucket.legacyNegative++;
      }
    }
  }
  errors.push(...reviewIssues(reviews, products, keys, registry));
  return { errors, keys, report: { snapshot: facts.updatedAt, products: products.size, features: unique.size, totals, categories, rows } };
}

function csv(rows) {
  const columns = Object.keys(rows[0]);
  const quote = (val) => `"${String(val).replace(/^[=+@\-\t\r]/, x => "'" + x).replaceAll('"','""')}"`;
  return [columns.join(","), ...rows.map(r => columns.map(k => quote(r[k])).join(","))].join("\n") + "\n";
}

function main() {
  const { values: { format, check } } = parseArgs({ options: {
    format: { type: "string", default: "summary" }, check: { type: "boolean", default: false },
  } });
  const { errors, keys, report } = inventory();
  if (check) errors.push(...scopeRegressionIssues(JSON.parse(fs.readFileSync(baselinePath, "utf8")), keys));
  if (errors.length) throw new Error(errors.join("\n"));
  if (format === "csv") process.stdout.write(csv(report.rows));
  else if (format === "json") process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  else if (format === "baseline") process.stdout.write(JSON.stringify({ schemaVersion: 1, keys: [...keys].sort(order) }, null, 2) + "\n");
  else if (format === "summary") {
    const { rows, ...summary } = report;
    process.stdout.write(JSON.stringify({ ...summary, reportedRows: rows.length }, null, 2) + "\n");
  } else throw new Error("Unknown report format");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
