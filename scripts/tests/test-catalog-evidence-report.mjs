import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { reviewIssues, scopeRegressionIssues } from "../catalog-evidence-report.mjs";

const product = { vendor: "Example" };
const products = new Map([["example", product]]);
const keys = new Set(["example|feature"]);
const policy = [
  { vendorSlug: "example", allowedHosts: ["docs.example.org"], robotsTxtAllowed: true, tosReviewed: true },
  { vendorSlug: "microsoft", allowedHosts: ["learn.microsoft.com"], robotsTxtAllowed: true, tosReviewed: true },
];
const trEn = { en: "Scope from technical documentation", tr: "Teknik dokümanda belirtilen kapsam" };
const row = {
  productId: "example", featureId: "feature", decision: "partial", reviewedOn: "2026-12-09",
  scope: trEn,
  vendor: { url: "https://docs.example.org/exact", locator: "Overview", note: trEn },
  microsoft: { url: "https://learn.microsoft.com/exact", locator: "Requirements", note: trEn },
};
const inspect = (...records) => reviewIssues({ schemaVersion: 1, records }, products, keys, policy);

test("requires both languages, an actual calendar date and an authorized source for each side", () => {
  assert.deepEqual(inspect(row), []);
  assert.match(inspect({ ...row, scope: { en: "English only" }, reviewedOn: "2026-02-30" }).join(), /date or bilingual/);
  assert.match(inspect({ ...row, vendor: { ...row.vendor, url: "https://learn.microsoft.com/wrong-publisher" } }).join(), /vendor citation/);
  assert.match(inspect({ ...row, microsoft: { ...row.microsoft, url: "http://learn.microsoft.com/not-https" } }).join(), /Microsoft citation/);
  assert.match(inspect({ ...row, microsoft: { status: "unverified", reason: trEn, url: row.microsoft.url } }).join(), /not a purported proof/);
  assert.deepEqual(inspect({ ...row, microsoft: { status: "unverified", reason: trEn } }), []);
});

test("absence, duplicates, out-of-scope data and unsupported without explicit exclusion cannot pass", () => {
  assert.match(inspect({ ...row, decision: "unverified" }).join(), /invalid editorial decision/);
  assert.match(inspect(row, row).join(), /duplicate/);
  assert.match(inspect({ ...row, featureId: "other" }).join(), /outside catalog scope/);
  assert.match(inspect({ ...row, decision: "explicitly_unsupported" }).join(), /explicit exclusion/);
  assert.deepEqual(inspect({ ...row, decision: "explicitly_unsupported", explicitExclusion: true }), []);
});

test("a completed review can preserve an unknown result and link adjacent documentation without treating it as proof", () => {
  const uncertain = { ...row, decision: "unverified_after_review", vendor: { ...row.vendor,
    related: { url: "https://docs.example.org/other-product", locator: "Product scope" } } };
  assert.deepEqual(inspect(uncertain), []);
  assert.match(inspect({ ...uncertain, vendor: { ...uncertain.vendor,
    related: { ...uncertain.vendor.related, url: "https://learn.microsoft.com/not-vendor" }
  } }).join(), /invalid related vendor citation/);
});

test("scope baseline tolerates additions but rejects missing rows and duplicate or empty baselines", () => {
  assert.deepEqual(scopeRegressionIssues({ schemaVersion: 1, keys: ["a"] }, new Set(["a","b"])), []);
  assert.match(scopeRegressionIssues({ schemaVersion: 1, keys: ["a"] }, new Set(["b"])).join(), /disappeared: a/);
  for (const keys of [[], ["a","a"]]) assert.match(scopeRegressionIssues({ schemaVersion: 1, keys }, new Set(["a"])).join(), /invalid/i);
});

test("report is deterministic and unreviewed rows do not inherit legacy negative or positive status", () => {
  const run = () => execFileSync(process.execPath, ["scripts/catalog-evidence-report.mjs", "--check", "--format", "json"], { encoding: "utf8", maxBuffer: 10_000_000 });
  const first = run(), second = run();
  assert.equal(first, second);
  const data = JSON.parse(first);
  assert.equal(data.rows.length, data.totals.rows);
  assert.equal(new Set(data.rows.map(r => `${r.productId}|${r.featureId}`)).size, data.rows.length);
  assert.equal(data.totals.editorial + data.totals.awaitingEditorial, data.rows.length);
  assert.ok(data.rows.some(r => r.legacyMatrixStatus === "none" && r.publicationStatus === "unverified"));
  const reviewedUnknown = data.rows.filter(r => r.publicationStatus === "unverified_after_review");
  assert.equal(reviewedUnknown.length, data.totals.reviewedUnverified);
  assert.ok(reviewedUnknown.every(r => r.reviewedOn && r.vendorCitation && r.reason));
  for (const r of data.rows.filter(r => r.publicationStatus === "unverified")) {
    assert.equal(r.reviewedOn, "");
    assert.equal(r.vendorCitation, "");
    assert.ok(r.reason);
  }
});

test("Palo Alto Networks catalog alias still requires its own registered publisher host", () => {
  const map = new Map([["example", { vendor: "Palo Alto Networks" }]]);
  const registered = [...policy, { vendorSlug: "paloalto", allowedHosts: ["cortex-docs.paloaltonetworks.com"], robotsTxtAllowed: true, tosReviewed: true }];
  const check = url => reviewIssues({ schemaVersion: 1, records: [{ ...row, vendor: { ...row.vendor, url } }] }, map, keys, registered);
  assert.deepEqual(check("https://cortex-docs.paloaltonetworks.com/cortex-xdr/example"), []);
  assert.match(check("https://docs.example.org/not-palo").join(), /vendor citation/);
});

test("TrendAI brand alias cannot use a competing publisher’s host", () => {
  const map = new Map([["example", { vendor: "Trend Micro (TrendAI)" }]]);
  const registered = [...policy, { vendorSlug: "trendmicro", allowedHosts: ["docs.trendmicro.com"], robotsTxtAllowed: true, tosReviewed: true }];
  const check = url => reviewIssues({ schemaVersion: 1, records: [{ ...row, vendor: { ...row.vendor, url } }] }, map, keys, registered);
  assert.deepEqual(check("https://docs.trendmicro.com/en-us/example"), []);
  assert.match(check("https://docs.example.org/not-trend").join(), /vendor citation/);
});

test("AvePoint first-party editorial guide namespace does not authorize other publishers or URL paths", () => {
  const registered = [...policy, { vendorSlug: "avepoint", allowedHosts: ["www.avepoint.com"], robotsTxtAllowed: true, tosReviewed: true }];
  const check = (url, vendor = "AvePoint", rules = registered) =>
    reviewIssues({ schemaVersion: 1, records: [{ ...row, vendor: { ...row.vendor, url } }] },
      new Map([["example", { vendor }]]), keys, rules);
  const guide = "https://learn.avepoint.com/m365/about-avepoint-cloud-backup-for-microsoft-365.html";
  assert.deepEqual(check(guide), []);
  assert.match(check(guide, "Example").join(), /vendor citation/);
  assert.match(check(guide, "AvePoint", policy).join(), /vendor citation/);
  for (const url of ["https://learn.avepoint.com/other/page.html", "https://learn.avepoint.com.evil.test/m365/page.html",
    "https://x@learn.avepoint.com/m365/page.html", `${guide}?redirect=elsewhere`, "https://learn.avepoint.com/m365/../other/page.html"]) {
    assert.match(check(url).join(), /vendor citation/);
  }
});

test("Netwrix Endpoint Protector editorial references stay inside first-party product namespaces", () => {
  const registered = [...policy, { vendorSlug: "netwrix", allowedHosts: ["www.netwrix.com"], robotsTxtAllowed: true, tosReviewed: true }];
  const check = (url, vendor = "Netwrix", rules = registered) =>
    reviewIssues({ schemaVersion: 1, records: [{ ...row, vendor: { ...row.vendor, url } }] },
      new Map([["example", { vendor }]]), keys, rules);
  const base = "https://docs.netwrix.com";
  const guide = base + "/docs/endpointprotector/configuration/cap_module/cappolicies";
  assert.deepEqual(check(guide), []);
  assert.deepEqual(check(base + "/docs/kb/endpointprotector/content-aware-protection-and-dpi/content-aware-policy-configuration"), []);
  assert.match(check(guide, "Example").join(), /vendor citation/);
  assert.match(check(guide, "Netwrix", policy).join(), /vendor citation/);
  for (const url of [
    base + "/docs/accessanalyzer/example",
    base + "/docs/kb/endpointprotector-legacy/example",
    base + "/docs/endpointprotector/../other/example",
    base + "/docs/endpointprotector/test%2fexample",
    "https://docs.netwrix.com.evil.test/docs/endpointprotector/test",
    "https://name@docs.netwrix.com/docs/endpointprotector/test",
    guide + "?return=elsewhere",
  ]) assert.match(check(url).join(), /vendor citation/);
});
