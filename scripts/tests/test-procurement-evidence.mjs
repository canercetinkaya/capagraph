import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const load = createRequire(import.meta.url);
load.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(compiled.outputText, filename);
};

const { getProcurementEvidence, procurementStatus, procurementExportCell, summarizeProcurement } =
  load("../../src/lib/procurement-evidence.ts");
const { getProductFeatureEvidence } = load("../../src/lib/product-feature-evidence.ts");
const { ALL_SUB_FEATURES } = load("../../src/data/subfeatures.ts");
const { COMPETITOR_PRODUCTS } = load("../../src/data/catalog.ts");
const { records } = load("../../config/catalog_editorial_evidence.json");
const prefix = "backup_archiving_ediscovery.immutable_saas_backup.";
const acronis = "acronis-cyber-protect";
const restore = prefix + "granular_item_permission_restore";

test("Acronis legacy Full cannot override the exact Teams restoration caveat", () => {
  assert.equal(getProductFeatureEvidence(acronis, restore).level, "full");
  const e = getProcurementEvidence(acronis, restore);
  assert.equal(e.level, "partial");
  assert.equal(procurementStatus(e, "tr"), "Kısmi / koşullu");
  for (const lang of ["tr", "en"]) {
    const exported = procurementExportCell(e, lang);
    assert.match(exported, /HTML/);
    assert.match(exported, /acronis\.com\/en\/support\/documentation\/CyberProtectionService\/protecting-microsoft-365-teams\.html/);
    assert.ok(exported.includes(e.editorial.vendor.locator));
    assert.ok(exported.includes(e.editorial.reviewedOn));
  }
  assert.equal(summarizeProcurement([e]).full, 0);
});

test("every catalogue review reaches procurement without silently changing its evidence decision", () => {
  for (const row of records) {
    const e = getProcurementEvidence(row.productId, row.featureId);
    assert.equal(e.decision, row.decision);
    assert.equal(e.editorial.vendor.url, row.vendor.url);
    assert.equal(summarizeProcurement([e]).full, row.decision === "documented" ? 1 : 0);
  }
});

test("not reviewed, reviewed but unresolved, and outside scope are distinct and none qualify", () => {
  const unresolved = records.find((rec) => rec.decision === "unverified_after_review");
  assert.ok(unresolved);
  const e = getProcurementEvidence(unresolved.productId, unresolved.featureId);
  assert.equal(e.level, "unverified");
  assert.ok(procurementExportCell(e, "en").includes(unresolved.vendor.url));
  const pending = COMPETITOR_PRODUCTS.flatMap((p) => ALL_SUB_FEATURES.map((f) =>
    getProcurementEvidence(p.id, f.ontologyId))).find((ev) => ev.decision === "not_reviewed");
  assert.ok(pending);
  const outside = getProcurementEvidence(acronis, "endpoint_security.preventive_endpoint_protection.ngav");
  const set = [e, pending, outside];
  assert.equal(new Set(set.map((ev) => procurementStatus(ev, "en"))).size, 3);
  assert.equal(summarizeProcurement(set).full, 0);
  assert.equal(summarizeProcurement(set).reviewed, 1);
  assert.equal(summarizeProcurement(set).score, 0);
});

test("empty and single-candidate shortlists never hand off to unrelated defaults", () => {
  const { getShortlistCandidates, getShortlistVsHref } = load("../../src/lib/procurement-evidence.ts");
  const pending = { comp: { id: "unreviewed" }, full: 0, partial: 0 };
  const first = { comp: { id: "proofpoint-core-email" }, full: 1, partial: 0 };
  const second = { comp: { id: "mimecast-email-sec" }, full: 0, partial: 1 };
  assert.equal(getShortlistVsHref(getShortlistCandidates([pending])), null);
  assert.equal(getShortlistVsHref(getShortlistCandidates([first, pending])), null);
  const url = new URL(getShortlistVsHref(getShortlistCandidates([first, second, pending])), "https://capagraph.com");
  assert.equal(url.pathname, "/vs");
  assert.equal(url.searchParams.get("a"), first.comp.id);
  assert.equal(url.searchParams.get("b"), second.comp.id);
  assert.equal(url.searchParams.has("c"), false);
});
