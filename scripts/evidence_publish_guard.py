"""Publish-blocking evidence guard for Capagraph autonomous & editorial syncs.

Reproduces runtime cell selection from src/lib/product-feature-evidence.ts and
blocks publication when:
  1. Any previously verified cell is lost without an explicit justified decision
     (new cells cannot mask unexplained losses).
  2. Any scoped cell has unresolved conflicting support levels.
  3. Any candidate fact uses an unexpected/unapproved source host for its product.
  4. A source access outage/restriction is misclassified as supportLevel='none'
     instead of 'pending_recheck'.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SHA256_RE = re.compile(r"^[a-f0-9]{64}$")
VALID_METHODS = {"source-rule", "extractor-critic"}
VALID_LEVELS = {"full", "partial", "none", "related"}
UNREADABLE_STATUSES = {
    "robots_disallowed",
    "redirect_robots_disallowed",
    "robots_blocked",
    "http_403",
    "http_404",
    "http_429",
    "http_500",
    "http_502",
    "http_503",
    "http_504",
    "timeout",
    "js_only",
    "fetch_error",
    "unreachable",
}


def load_scoped_keys(root: Path = ROOT) -> set[tuple[str, str]]:
    """Compute the exact (productId, ontologyId) scope matrix from repo config."""
    scope_cfg = json.loads(
        (root / "config" / "product_scope.json").read_text(encoding="utf-8")
    )["products"]
    ontology_ids: set[str] = set()
    for rel in ("src/data/subfeatures.ts", "src/data/subfeatures.generated.ts"):
        text = (root / rel).read_text(encoding="utf-8")
        ontology_ids.update(re.findall(r'"?ontologyId"?\s*:\s*"([^"]+)"', text))

    scoped: set[tuple[str, str]] = set()
    for pid, spec in scope_cfg.items():
        groups = set(spec.get("groups") or [])
        leaves = set(spec.get("leaves") or [])
        for oid in ontology_ids:
            if not groups and not leaves:
                scoped.add((pid, oid))
                continue
            parts = oid.split(".")
            group = parts[1] if len(parts) >= 3 else ""
            leaf = parts[-1] if parts else ""
            if group in groups or leaf in leaves:
                scoped.add((pid, oid))
    return scoped


def is_valid_fact(fact: Any) -> bool:
    """Mirror isEvidence() in src/lib/product-feature-evidence.ts."""
    if not isinstance(fact, dict):
        return False
    for field in ("productId", "capabilityNodeId", "factSummaryTr", "factSummaryEn"):
        if not isinstance(fact.get(field), str):
            return False
    url = fact.get("officialSourceUrl")
    if not (isinstance(url, str) and url.startswith("https://")):
        return False
    sha = fact.get("sourceSha256")
    if not (isinstance(sha, str) and SHA256_RE.match(sha)):
        return False
    verified_at = fact.get("verifiedAt")
    if not isinstance(verified_at, str):
        return False
    try:
        datetime.fromisoformat(verified_at.replace("Z", "+00:00"))
    except ValueError:
        return False
    if fact.get("verificationMethod") not in VALID_METHODS:
        return False
    if fact.get("supportLevel") not in VALID_LEVELS:
        return False
    return True


def _parse_ts(ts: str) -> float:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp()


def evaluate_snapshot(
    facts: list[dict[str, Any]],
    scoped_keys: set[tuple[str, str]],
) -> dict[str, Any]:
    """Evaluate verified cells and conflicts using runtime selection rules."""
    valid_facts = [f for f in facts if is_valid_fact(f)]
    by_key: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for fact in valid_facts:
        by_key[(fact["productId"], fact["capabilityNodeId"])].append(fact)

    resolved: dict[tuple[str, str], dict[str, Any]] = {}
    conflicts: dict[tuple[str, str], list[str]] = {}
    for key in scoped_keys:
        records = by_key.get(key, [])
        exact = [r for r in records if r["supportLevel"] != "related"]
        levels = sorted({r["supportLevel"] for r in exact})
        if len(levels) > 1:
            conflicts[key] = levels
            continue
        pool = exact if exact else records
        if not pool:
            continue
        pool_sorted = sorted(
            pool,
            key=lambda r: (-_parse_ts(r["verifiedAt"]), r["officialSourceUrl"]),
        )
        top = pool_sorted[0]
        if top["supportLevel"] != "related":
            resolved[key] = top

    return {
        "rawCount": len(facts),
        "validCount": len(valid_facts),
        "scopedTotal": len(scoped_keys),
        "resolved": resolved,
        "conflicts": conflicts,
        "byKey": by_key,
    }


def _host(url: str) -> str:
    return (urlsplit(url).hostname or "").lower()


def _host_matches(host: str, allowed_hosts: set[str]) -> bool:
    return any(host == a or host.endswith(f".{a}") for a in allowed_hosts)


def evaluate_publish_guard(
    baseline_facts: list[dict[str, Any]],
    candidate_facts: list[dict[str, Any]],
    scoped_keys: set[tuple[str, str]],
    *,
    justified_decisions: dict[tuple[str, str], dict[str, Any]] | None = None,
    allowed_hosts_by_product: dict[str, set[str]] | None = None,
    source_status_by_product: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Compare baseline vs candidate facts and decide whether publish is allowed."""
    justified = justified_decisions or {}
    host_map = allowed_hosts_by_product or {}
    status_map = source_status_by_product or {}

    base = evaluate_snapshot(baseline_facts, scoped_keys)
    cand = evaluate_snapshot(candidate_facts, scoped_keys)

    base_keys = set(base["resolved"].keys())
    cand_keys = set(cand["resolved"].keys())

    lost_keys = base_keys - cand_keys
    gained_keys = cand_keys - base_keys
    kept_keys = base_keys & cand_keys

    lost_conflict = lost_keys & set(cand["conflicts"].keys())
    lost_raw_absent = lost_keys - lost_conflict

    # Separate justified corrections from unexplained losses
    justified_losses: list[dict[str, Any]] = []
    unexplained_losses: list[dict[str, Any]] = []
    for key in sorted(lost_keys):
        dec = justified.get(key)
        if dec and dec.get("reason") and dec.get("officialSourceUrl"):
            justified_losses.append({
                "productId": key[0],
                "capabilityNodeId": key[1],
                "kind": "lost-conflict" if key in lost_conflict else "lost-raw-absent",
                "reason": dec["reason"],
                "officialSourceUrl": dec["officialSourceUrl"],
                "section": dec.get("section", ""),
            })
        else:
            unexplained_losses.append({
                "productId": key[0],
                "capabilityNodeId": key[1],
                "kind": "lost-conflict" if key in lost_conflict else "lost-raw-absent",
            })

    # Same-cell URL/digest/level mutations (NOT counted as new cells)
    kept_url_changed = sorted(
        k for k in kept_keys
        if base["resolved"][k]["officialSourceUrl"] != cand["resolved"][k]["officialSourceUrl"]
    )
    kept_digest_changed = sorted(
        k for k in kept_keys
        if base["resolved"][k]["sourceSha256"] != cand["resolved"][k]["sourceSha256"]
    )
    kept_level_changed = sorted(
        k for k in kept_keys
        if base["resolved"][k]["supportLevel"] != cand["resolved"][k]["supportLevel"]
    )

    # Unexpected source/product mapping check
    unexpected_source_mappings: list[dict[str, Any]] = []
    if host_map:
        for key, fact in sorted(cand["resolved"].items()):
            allowed = host_map.get(key[0])
            if allowed:
                h = _host(fact["officialSourceUrl"])
                if not _host_matches(h, allowed):
                    unexpected_source_mappings.append({
                        "productId": key[0],
                        "capabilityNodeId": key[1],
                        "officialSourceUrl": fact["officialSourceUrl"],
                        "host": h,
                        "allowedHosts": sorted(allowed),
                    })

    # Access outage misclassification check: unreadable source must be pending_recheck, never 'none'
    outage_misclassified_as_none: list[dict[str, Any]] = []
    pending_recheck_products: list[str] = []
    for pid, st in sorted(status_map.items()):
        access = str(st.get("accessStatus", "")).lower()
        if access in UNREADABLE_STATUSES:
            pending_recheck_products.append(pid)
            for key, fact in sorted(cand["resolved"].items()):
                if key[0] != pid:
                    continue
                if fact["supportLevel"] == "none":
                    base_fact = base["resolved"].get(key)
                    if base_fact is None or base_fact["supportLevel"] != "none":
                        outage_misclassified_as_none.append({
                            "productId": key[0],
                            "capabilityNodeId": key[1],
                            "accessStatus": access,
                            "recommendedState": "pending_recheck",
                        })

    block_reasons: list[str] = []
    if unexplained_losses:
        block_reasons.append(f"unexplained_losses:{len(unexplained_losses)}")
    if cand["conflicts"]:
        block_reasons.append(f"unresolved_conflicts:{len(cand['conflicts'])}")
    if unexpected_source_mappings:
        block_reasons.append(f"unexpected_source_mappings:{len(unexpected_source_mappings)}")
    if outage_misclassified_as_none:
        block_reasons.append(f"outage_misclassified_as_none:{len(outage_misclassified_as_none)}")

    return {
        "allowed": len(block_reasons) == 0,
        "blockReasons": block_reasons,
        "summary": {
            "scopedTotal": len(scoped_keys),
            "baselineVerified": len(base_keys),
            "candidateVerified": len(cand_keys),
            "netDelta": len(cand_keys) - len(base_keys),
            "lostTotal": len(lost_keys),
            "lostRawAbsent": len(lost_raw_absent),
            "lostConflict": len(lost_conflict),
            "unexplainedLosses": len(unexplained_losses),
            "justifiedLosses": len(justified_losses),
            "gainedNewCells": len(gained_keys),
            "keptCells": len(kept_keys),
            "keptUrlChanged": len(kept_url_changed),
            "keptDigestChanged": len(kept_digest_changed),
            "keptLevelChanged": len(kept_level_changed),
            "candidateConflicts": len(cand["conflicts"]),
            "unexpectedSourceMappings": len(unexpected_source_mappings),
            "outageMisclassifiedAsNone": len(outage_misclassified_as_none),
            "pendingRecheckProducts": len(pending_recheck_products),
        },
        "justifiedLosses": justified_losses,
        "unexplainedLosses": unexplained_losses,
        "conflicts": [
            {"productId": k[0], "capabilityNodeId": k[1], "levels": v}
            for k, v in sorted(cand["conflicts"].items())
        ],
        "unexpectedSourceMappings": unexpected_source_mappings,
        "outageMisclassifiedAsNone": outage_misclassified_as_none,
        "pendingRecheckProducts": pending_recheck_products,
    }


def _load_facts_from_ref(ref: str, root: Path = ROOT) -> list[dict[str, Any]]:
    raw = subprocess.check_output(
        ["git", "show", f"{ref}:db/autonomous_verified_facts.json"],
        cwd=root,
        encoding="utf-8",
    )
    return json.loads(raw).get("facts", [])


def _load_facts_from_file(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8")).get("facts", [])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline-ref", default="HEAD", help="Git ref for baseline facts")
    parser.add_argument("--candidate-ref", default=None, help="Git ref for candidate facts (defaults to working tree)")
    parser.add_argument("--baseline-file", type=Path, default=None)
    parser.add_argument("--candidate-file", type=Path, default=None)
    parser.add_argument("--decisions-file", type=Path, default=None)
    parser.add_argument("--format", choices=("json", "text"), default="text")
    parser.add_argument("--json-out", type=Path, default=None)
    args = parser.parse_args(argv)

    scoped_keys = load_scoped_keys(ROOT)
    baseline_facts = (
        _load_facts_from_file(args.baseline_file)
        if args.baseline_file
        else _load_facts_from_ref(args.baseline_ref, ROOT)
    )
    if args.candidate_file:
        candidate_facts = _load_facts_from_file(args.candidate_file)
    elif args.candidate_ref:
        candidate_facts = _load_facts_from_ref(args.candidate_ref, ROOT)
    else:
        candidate_facts = _load_facts_from_file(ROOT / "db" / "autonomous_verified_facts.json")

    justified: dict[tuple[str, str], dict[str, Any]] = {}
    if args.decisions_file:
        raw_dec = json.loads(args.decisions_file.read_text(encoding="utf-8"))
        for item in raw_dec if isinstance(raw_dec, list) else raw_dec.get("decisions", []):
            justified[(item["productId"], item["capabilityNodeId"])] = item

    result = evaluate_publish_guard(
        baseline_facts,
        candidate_facts,
        scoped_keys,
        justified_decisions=justified,
    )

    if args.json_out:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if args.format == "json":
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        s = result["summary"]
        status = "PASS" if result["allowed"] else "BLOCKED"
        print(f"[evidence_publish_guard] {status}")
        print(
            f"  Baseline: {s['baselineVerified']}/{s['scopedTotal']} -> "
            f"Candidate: {s['candidateVerified']}/{s['scopedTotal']} (net {s['netDelta']:+d})"
        )
        print(
            f"  Lost: {s['lostTotal']} (raw-absent={s['lostRawAbsent']}, conflict={s['lostConflict']}, "
            f"unexplained={s['unexplainedLosses']}, justified={s['justifiedLosses']})"
        )
        print(
            f"  Gained new cells: {s['gainedNewCells']} | Kept mutations: "
            f"url={s['keptUrlChanged']}, digest={s['keptDigestChanged']}, level={s['keptLevelChanged']}"
        )
        if result["blockReasons"]:
            print(f"  Block reasons: {', '.join(result['blockReasons'])}")

    return 0 if result["allowed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
