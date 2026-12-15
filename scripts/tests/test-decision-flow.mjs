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


const { getProductFeatureEvidence, getAutomatedCandidate } = load("../../src/lib/product-feature-evidence.ts");
const { records } = load("../../config/catalog_editorial_evidence.json");
const { encodeScenario, decodeScenario } = load("../../src/lib/public-scenario.ts");
const { rfpLink, matchScore, hasSupportDecision, pocCandidates } = load("../../src/lib/decision-flow.ts");
const { COMPETITOR_PRODUCTS } = load("../../src/data/catalog.ts");

test("shared scenarios whitelist fields and ignore legacy offers at both boundaries", () => {
  const input = { m: "ea_enterprise", p: [{ id: "secret", name: { tr: "secret" }, seats: 250,
    needsDesktopOffice: true, currentSkuHint: "secret", price: 123.45 }],
    c: { "veeam-m365": "keep", secret: "keep" }, r: ["core-intune-mdm", "secret"],
    pr: { secret: 123.45 } };
  const encoded = encodeScenario(input);
  assert.equal(encoded, encodeScenario({ ...input, pr: { secret: 999 } }));
  assert.doesNotMatch(Buffer.from(encoded, "base64url").toString(), /secret|123\.45|"pr":/);
  const scenario = decodeScenario(encoded);
  assert.deepEqual(scenario, decodeScenario(btoa(JSON.stringify(input))));
  assert.equal(scenario.p[0].seats, 250);
  assert.equal(scenario.p[0].needsDesktopOffice, true);
  assert.deepEqual(scenario.r, ["core-intune-mdm"]);
  assert.deepEqual(scenario.c, { "veeam-m365": "keep" });
  assert.throws(() => decodeScenario("invalid"));
});

test("each scoped editorial verdict controls support, including unknown and exclusions", () => {
  const levels = { documented: "full", partial: "partial", explicitly_unsupported: "none",
    unverified_after_review: "unverified" };
  for (const row of records) {
    const evidence = getProductFeatureEvidence(row.productId, row.featureId);
    assert.equal(evidence.level, levels[row.decision], row.productId + "/" + row.featureId);
    assert.equal(evidence.fact?.officialSourceUrl, row.vendor.url);
  }
  assert.equal(getProductFeatureEvidence("not-a-product", "unknown").level, "unverified");
});

test("BYO storage is never credited on the strength of automatic extraction alone", () => {
  const id = "backup_archiving_ediscovery.immutable_saas_backup.byo_storage_azure_aws";
  const result = getProductFeatureEvidence("veeam-m365", id);
  const candidate = getAutomatedCandidate("veeam-m365", id);
  assert.equal(result.level, "unverified");
  if (candidate.level === "full") {
    assert.equal(result.conflict, true);
    assert.notEqual(result.fact.officialSourceUrl, result.candidateUrl);
  }
  assert.equal(matchScore(4, 1, 5), 90);
  assert.equal(matchScore(0, 4, 5), 40);
  assert.equal(matchScore(0, 0, 0), 0);
});

test("shortlists retain products and resolve only applicable templates", () => {
  const route = (...ids) => new URL(rfpLink(ids.map(id => COMPETITOR_PRODUCTS.find(p => p.id === id))), "https://example.org").searchParams;
  const backup = route("veeam-m365", "rubrik-m365-backup", "avepoint-cloud-backup");
  assert.equal(backup.get("template"), "rfp-backup");
  assert.equal(backup.get("products"), "veeam-m365,rubrik-m365-backup,avepoint-cloud-backup");
  assert.equal(route("crowdstrike-falcon", "sentinelone-singularity").get("template"), "rfp-edr");
  assert.equal(route("netskope-one-sse", "forcepoint-dlp").get("template"), "rfp-endpoint-dlp-poc");
  assert.equal(route("veeam-m365", "forcepoint-dlp").get("template"), "custom");
});

test("EDR and email starter criteria have scoped reviews and reproducible scores", () => {
  const builder = fs.readFileSync(new URL("../../src/components/RfpBuilderClient.tsx", import.meta.url), "utf8");
  for (const [product, template, score, pending] of [
    ["crowdstrike-falcon", "rfp-edr", 75, 0],
    ["sentinelone-singularity", "rfp-edr", 75, 0],
    ["proofpoint-core-email", "rfp-email", 67, 0],
    ["mimecast-email-sec", "rfp-email", 67, 0],
    ["elastic-security-xdr", "rfp-edr", 42, 3],
    ["fortinet-fortimail", "rfp-email", 67, 0],
    ["sophos-email-security", "rfp-email", 75, 0],
  ]) {
    const block = builder.split('id: "' + template + '"')[1].split("]")[0];
    const ids = [...block.matchAll(/"([a-z_]+\.[a-z_]+\.[a-z_]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, 6);
    const levels = ids.map(id => {
      const e = getProductFeatureEvidence(product, id);
      assert.ok(e.review?.vendor.note.tr && e.review.microsoft.note.en, id);
      assert.doesNotMatch(e.fact.officialSourceUrl, /search-search/);
      return e.level;
    });
    const count = level => levels.filter(x => x === level).length;
    assert.equal(count("unverified"), pending);
    assert.equal(count("none"), 0);
    assert.equal(matchScore(count("full"), count("partial"), levels.length), score);
  }
});

test("pending evidence cannot earn a rank or fill an automatic PoC slot", () => {
  const pending = { comp: "unknown", total: 6, unverified: 6 };
  const reviewed = { comp: "reviewed", total: 6, unverified: 0 };
  for (let unverified = 1; unverified <= 6; unverified++) {
    assert.equal(hasSupportDecision({ total: 6, unverified }), false);
    assert.deepEqual(pocCandidates([{ ...reviewed, unverified }], null), []);
  }
  assert.equal(hasSupportDecision(pending), false);
  assert.equal(hasSupportDecision(reviewed), true);
  assert.deepEqual(pocCandidates([pending], null), []);
  assert.deepEqual(pocCandidates([reviewed, pending], null), ["reviewed"]);
  assert.deepEqual(pocCandidates([reviewed, pending], ["unknown"]), ["unknown"]);
  assert.deepEqual(pocCandidates([reviewed], []), []);
});

test("starter templates retain plan scope, licensing dates and Microsoft references", () => {
  const { ALL_SUB_FEATURES } = load("../../src/data/subfeatures.ts");
  const { ENDPOINT_DLP_POC_ONTOLOGY_IDS } = load("../../src/data/poc-criteria.ts");
  const builder = fs.readFileSync(new URL("../../src/components/RfpBuilderClient.tsx", import.meta.url), "utf8");
  const ids = [...builder.matchAll(/"([a-z_]+\.[a-z_]+\.[a-z_]+)"/g)].map(m => m[1]);
  for (const id of [...ids, ...ENDPOINT_DLP_POC_ONTOLOGY_IDS]) {
    const row = ALL_SUB_FEATURES.find(sf => sf.ontologyId === id);
    assert.match(row.licenseReview.url, /^https:\/\/learn\.microsoft\.com\//);
    assert.ok(row.licenseReview.tr && row.licenseReview.en && row.licenseReview.date);
  }
  const plans = key => ALL_SUB_FEATURES.find(sf => sf.ontologyId?.endsWith("." + key)).basePlanSupport;
  assert.equal(plans("attachment_sandbox_detonation")["m365-e3"], "full");
  assert.equal(plans("automated_email_remediation")["m365-e3"], "none");
  assert.equal(plans("automated_email_remediation")["m365-e5"], "full");
  assert.equal(plans("behavioral_edr_timeline")["m365-e5"], "partial");
  assert.equal(plans("bec_behavioral_impersonation")["m365-e3"], "partial");
});

test("ties share a rank and incomplete results cannot displace complete ones", () => {
  const { competitionRank } = load("../../src/lib/decision-flow.ts");
  const rows = [75, 75, 67, 83].map((score, i) => ({ score, total: 6, unverified: i === 3 ? 1 : 0 }));
  assert.deepEqual(rows.map(row => competitionRank(rows, row)), [1, 1, 3, null]);
});
