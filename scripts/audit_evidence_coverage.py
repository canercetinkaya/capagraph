"""Report /trust coverage and evidence gap signals from a repository snapshot."""
import argparse
import json
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
RESTRICTED = {"http_403", "http_429", "js_only", "robots_disallowed", "redirect_robots_disallowed", "robots_blocked"}
# Microsoft-native search configuration, reviewed against both vendors' DLP scope.
SCOPE_FINDINGS = {
    (product, "ai_agents_governance.ai_security_compliance.sharepoint_restricted_search")
    for product in ("forcepoint-dlp", "netskope-one-sse")
}
COUNTS = ("A", "B", "C", "D", "E", "U")
MATRIX = r"""
const fs = require('fs'), path = require('path'), ts = require('typescript');
const Module = require('module'), resolve = Module._resolveFilename;
Module._resolveFilename = function(id, ...args) {
  return resolve.call(this, id.startsWith('@/') ? path.resolve('src', id.slice(2)) : id, ...args);
};
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(
  fs.readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS, esModuleInterop:true}}
).outputText, filename);
const {COMPETITOR_PRODUCTS} = require('./src/data/catalog.ts');
const {ALL_SUB_FEATURES} = require('./src/data/subfeatures.ts');
const {getProductFeatureEvidence, isProductFeatureInScope} = require('./src/lib/product-feature-evidence.ts');
const rows = COMPETITOR_PRODUCTS.map(product => {
  const rows = ALL_SUB_FEATURES.map(feature => ({
    node: feature.ontologyId,
    scoped: isProductFeatureInScope(product.id, feature.ontologyId),
    level: getProductFeatureEvidence(product.id, feature.ontologyId).level,
  })).filter(row => row.scoped || row.level !== 'unverified');
  return {id:product.id, officialUrl:product.officialUrl, rows};
});
process.stdout.write(JSON.stringify(rows));
"""


def load(name):
    return json.loads((ROOT / "db" / name).read_text(encoding="utf-8"))


def technical_url(url):
    parsed = urlsplit(url)
    host = parsed.hostname or ""
    return any(part in {"doc", "docs", "help", "helpcenter", "support"} for part in host.split(".")) or any(
        part in {"docs", "help", "support", "knowledgebase", "administration-guide"}
        for part in parsed.path.lower().split("/")
    )


def rejected_ontology_ids(item):
    single = item.get("ontologyId") or item.get("capabilityNodeId")
    return {node for node in (single, *item.get("ontologyIds", [])) if isinstance(node, str)}


def audit():
    matrix = json.loads(subprocess.check_output(["node", "-e", MATRIX], cwd=ROOT, encoding="utf-8"))
    snapshot = load("autonomous_verified_facts.json")
    statuses = load("autonomous_source_status.json")["products"]
    docs = defaultdict(list)
    for source in load("autonomous_discovered_sources.json")["sources"]:
        docs[source["productId"]].append(source["url"])
    technical_facts = defaultdict(set)
    for fact in snapshot["facts"]:
        if technical_url(fact["officialSourceUrl"]):
            technical_facts[fact["productId"]].add(fact["officialSourceUrl"])
    items = load("autonomous_quarantine_log.json")["items"]
    quarantine = defaultdict(list)
    for item in items:
        quarantine[item.get("productSlug") or item["productId"]].append(item)

    products = []
    for product in matrix:
        pid = product["id"]
        source_status = statuses.get(pid, {})
        status = source_status.get("accessStatus", "unknown")
        blocked = sorted({
            entry["accessStatus"] for entry in source_status.get("blockedSources", [])
            if entry.get("accessStatus") in RESTRICTED
        } | ({status} if status in RESTRICTED else set()))
        alternative = not technical_url(product["officialUrl"]) and (
            any(technical_url(url) for url in docs[pid]) or bool(technical_facts[pid])
        )
        rejected_nodes = set().union(*(rejected_ontology_ids(item) for item in quarantine[pid]))
        counts = Counter()
        for row in product["rows"]:
            if row["level"] != "unverified":
                counts["verified"] += 1
                continue
            if (pid, row["node"]) in SCOPE_FINDINGS:
                counts["A"] += 1
            elif row["node"] in rejected_nodes:
                counts["D"] += 1
            elif blocked:
                counts["B"] += 1
            elif alternative:
                counts["C"] += 1
            elif not docs[pid]:
                counts["E"] += 1
            else:
                counts["U"] += 1
        products.append({
            "product": pid, "scope": len(product["rows"]), "verified": counts["verified"],
            **{reason: counts[reason] for reason in COUNTS}, "discovered": len(docs[pid]),
            "status": status, "blocked_codes": ", ".join(blocked),
            "quarantine_without_node": sum(not rejected_ontology_ids(x) for x in quarantine[pid]),
        })

    totals = {name: sum(row[name] for row in products) for name in ("scope", "verified", *COUNTS)}
    assert totals["scope"] == totals["verified"] + sum(totals[key] for key in COUNTS)
    return {
        "snapshot": snapshot["updatedAt"], "totals": totals,
        "zero_discovery_products": [row["product"] for row in products if not row["discovered"]],
        "quarantine_reasons": dict(Counter(item["reason"] for item in items)),
        "quarantine_stages": {key: sum(item.get(key, 0) for item in items) for key in (
            "preCriticRejected", "criticReviewed", "criticRejected",
        )},
        "products": sorted(products, key=lambda product: product["product"]),
    }


def markdown(report):
    cols = ("product", "scope", "verified", *COUNTS, "discovered", "status", "blocked_codes", "quarantine_without_node")
    row = lambda values: "| " + " | ".join(str(value) for value in values) + " |"
    lines = [
        f"Snapshot: {report['snapshot']}",
        "",
        "A = reviewed scope mismatch. D = node-specific quarantine. B = a restricted product source, including when another source is readable.",
        "C = technical source candidate on record. E = zero discoveries in the ledger.",
        "U = insufficient evidence to assign a supported cause. B/C/E are product-level signals.",
        "Precedence for overlapping signals is A, D, B, C, E, U.",
        "",
        row(cols), row("---" for _ in cols),
    ]
    lines.extend(row(product[col] for col in cols) for product in report["products"])
    lines.extend(["", f"Totals: {report['totals']}", f"Zero discoveries: {report['zero_discovery_products']}",
                  f"Quarantine reasons: {report['quarantine_reasons']}",
                  f"Quarantine stages: {report['quarantine_stages']}"])
    return '\n'.join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--format", choices=("json", "markdown"), default="markdown")
    args = parser.parse_args()
    report = audit()
    print(json.dumps(report, ensure_ascii=False, indent=2) if args.format == "json" else markdown(report))
