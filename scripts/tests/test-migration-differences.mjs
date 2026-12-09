import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const load = createRequire(import.meta.url);

// Compile TypeScript in memory for these data tests without a Next.js server.
load.extensions[".ts"] = (module, filename) => {
  const src = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(compiled.outputText, filename);
};

const { COMPETITOR_PRODUCTS, CATEGORY_LABELS } = load("../../src/data/catalog.ts");
const { DLP_PILOT_CHECKS, EDR_PILOT_CHECKS, EMAIL_PILOT_CHECKS, MIGRATION_CASES, MIGRATION_CHECKLIST } = load("../../src/data/migration-checklist.ts");
const { getMigrationReview, getSelectedMigrationReviews, getPublishedMigrationReview } = load("../../src/lib/migration-differences.ts");
const { getProductFeatureEvidence, isProductFeatureInScope } = load("../../src/lib/product-feature-evidence.ts");
const { policies } = load("../../config/vendor_registry.json");

test("every catalog product has a localized review and capped, traceable evidence", () => {
  assert.deepEqual(Object.keys(MIGRATION_CHECKLIST).sort(), Object.keys(CATEGORY_LABELS).sort());
  let reviewed = 0, candidateOnly = 0, noEvidence = 0;
  for (const product of COMPETITOR_PRODUCTS) {
    const { cases, documented, checklist } = getMigrationReview(product);
    assert.ok(checklist.length >= 2 && checklist.every((row) => row.en && row.tr), product.id);
    assert.ok(cases.length + documented.length <= 5, product.id);
    assert.equal(new Set(documented.map((row) => row.id)).size, documented.length);
    for (const row of documented) {
      const evidence = getProductFeatureEvidence(product.id, row.id);
      assert.ok(isProductFeatureInScope(product.id, row.id));
      assert.ok(["full", "partial"].includes(row.level));
      assert.equal(evidence.fact.officialSourceUrl, row.vendorUrl);
      assert.equal(evidence.level, row.level);
    }
    if (cases.length) reviewed++;
    else if (documented.length) candidateOnly++;
    else noEvidence++;
  }
  assert.equal(reviewed + candidateOnly + noEvidence, COMPETITOR_PRODUCTS.length);
  console.log({ products: COMPETITOR_PRODUCTS.length, categories: Object.keys(CATEGORY_LABELS).length,
    reviewed, candidateOnly, noEvidence });
});

test("curated comparisons have scoped exact products and registered, distinct official sources", () => {
  const allowedSource = (slug, url) => {
    const policy = policies.find((p) => p.vendorSlug === slug && p.robotsTxtAllowed && p.tosReviewed);
    return policy?.allowedHosts.includes(url.hostname) || policy?.allowedUrls?.includes(url.href);
  };
  for (const [id, cases] of Object.entries(MIGRATION_CASES)) {
    const product = COMPETITOR_PRODUCTS.find((p) => p.id === id);
    assert.ok(product, id);
    assert.ok(cases.length > 0 && cases.length <= 5);
    assert.equal(new Set(cases.map((row) => row.id)).size, cases.length);
    for (const row of cases) {
      const vendor = new URL(row.vendorUrl), microsoft = new URL(row.microsoftUrl);
      assert.equal(vendor.protocol, "https:");
      assert.equal(microsoft.protocol, "https:");
      assert.ok(allowedSource(product.vendor.toLowerCase(), vendor), vendor.href);
      assert.ok(allowedSource("microsoft", microsoft), microsoft.href);
      assert.notEqual(vendor.hostname, microsoft.hostname);
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(row.reviewedOn) && Number.isFinite(Date.parse(row.reviewedOn)));
      for (const field of [row.title, row.vendorDetail, row.microsoftDetail, row.test]) assert.ok(field.tr && field.en);
    }
  }
  const backup = MIGRATION_CASES["veeam-m365"][0];
  assert.equal(backup.microsoftFit, "documented-gap");
  assert.match(backup.vendorDetail.en, /HTML attachment.*not as native/i);
});

test("only selected products reach the Decision Brief, with no invented selection or evidence", () => {
  assert.deepEqual(getSelectedMigrationReviews({}), []);
  const selected = getSelectedMigrationReviews({
    "veeam-m365": "migrate", "rubrik-m365-backup": "keep", "crowdstrike-falcon": "migrate",
    "proofpoint-core-email": "none", "mimecast-email-sec": "keep", unknown: "migrate",
  });
  assert.deepEqual(Object.fromEntries(selected.map(({ product, action }) => [product.id, action])),
    { "veeam-m365": "migrate", "rubrik-m365-backup": "keep", "crowdstrike-falcon": "migrate", "mimecast-email-sec": "keep" });
  const blank = getMigrationReview({ ...COMPETITOR_PRODUCTS[0], id: "__unreviewed__" });
  assert.deepEqual(blank.cases, []);
  assert.deepEqual(blank.documented, []);
  assert.ok(blank.checklist.length > 0);
});

const { decideBackupPilot } = load("../../src/lib/backup-pilot.ts");

test("exactly nine pilot products publish the correct category and curated evidence", () => {
  const expected = {
    "veeam-m365": "backup", "rubrik-m365-backup": "backup", "acronis-cyber-protect": "backup",
    "crowdstrike-falcon": "edr", "sentinelone-singularity": "edr",
    "netskope-one-sse": "dlp", "forcepoint-dlp": "dlp",
    "proofpoint-core-email": "email", "mimecast-email-sec": "email",
  };
  const visible = COMPETITOR_PRODUCTS.flatMap((product) => {
    const review = getPublishedMigrationReview(product);
    if (!review) return [];
    assert.ok(review.cases.length > 0, product.id);
    assert.equal(review.documented.length, 0, product.id);
    return [[product.id, review.pilotKind]];
  });
  assert.deepEqual(Object.fromEntries(visible), expected);
  const selected = getSelectedMigrationReviews(Object.fromEntries(Object.keys(expected).map((id) => [id, "keep"])));
  assert.deepEqual(Object.fromEntries(selected.map(({ product, review }) => [product.id, review.pilotKind])), expected);
  assert.deepEqual(EDR_PILOT_CHECKS.map(({ id }) => id), ["event-context", "retention-export", "analyst-audit"]);
});

test("different PoC requirements change the decision, without treating unknown as pass", () => {
  const r = (microsoft, incumbent, required = true) => ({ microsoft, incumbent, required });
  const restore = r("fail", "pass");
  const retention = r("pass", "fail");
  assert.equal(decideBackupPilot([]), "pending");
  assert.equal(decideBackupPilot([r("untested", "pass")]), "pending");
  assert.equal(decideBackupPilot([r("fail", "untested")]), "pending");
  assert.equal(decideBackupPilot([restore, r("pass", "fail", false)]), "keep");
  assert.equal(decideBackupPilot([r("fail", "pass", false), retention]), "migrate");
  assert.equal(decideBackupPilot([restore, retention]), "coexist");
  assert.equal(decideBackupPilot([r("fail", "fail")]), "unmet");
});


test("Email Security isolates BEC, click-time and post-delivery decisions", () => {
  assert.deepEqual(EMAIL_PILOT_CHECKS.map(({ id }) => id), ["payloadless-bec", "time-of-click", "post-delivery"]);
  for (const id of ["mimecast-email-sec", "proofpoint-core-email"]) {
    const product = COMPETITOR_PRODUCTS.find((row) => row.id === id);
    const review = getPublishedMigrationReview(product);
    assert.equal(review.pilotKind, "email");
    assert.equal(review.cases.length, 2);
  }
  assert.match(MIGRATION_CASES["mimecast-email-sec"][0].vendorDetail.en, /MX-based deployments/);
  const result = (microsoft, incumbent) => ({ required: true, microsoft, incumbent });
  assert.equal(decideBackupPilot([result("fail", "pass"), result("pass", "pass"), result("untested", "pass")]), "pending");
  assert.equal(decideBackupPilot([result("fail", "pass"), result("pass", "pass"), result("pass", "pass")]), "keep");
  assert.equal(decideBackupPilot([result("pass", "pass"), result("pass", "pass")]), "migrate");
});

test("DLP separates USB, printing and browser results, and does not equate PDF with physical output", () => {
  assert.deepEqual(DLP_PILOT_CHECKS.map((check) => check.id), ["usb-content-control", "physical-printing", "pdf-printing", "browser-upload"]);
  assert.match(DLP_PILOT_CHECKS[2].criterion.en, /untested or only audited/);
  assert.match(MIGRATION_CASES["forcepoint-dlp"][0].vendorDetail.en, /10\.1.*physical.*file or PDF/);
  assert.match(MIGRATION_CASES["netskope-one-sse"][1].vendorDetail.en, /do not apply to Microsoft Print to PDF/);
});


test("opening a product review does not implicitly select scenario migration", () => {
  const [preview] = getSelectedMigrationReviews({}, "crowdstrike-falcon");
  assert.equal(preview.product.id, "crowdstrike-falcon");
  assert.equal(preview.action, "none");
  assert.deepEqual(getSelectedMigrationReviews({}, "unknown"), []);
  assert.equal(getSelectedMigrationReviews({ "crowdstrike-falcon": "keep" }, "crowdstrike-falcon")[0].action, "keep");
});
