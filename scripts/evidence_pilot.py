"""Read-only review queue. Dry run unless --live and a project key is set."""
import argparse
from collections import Counter, defaultdict
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import time

import capagraph_agent_pipeline as pipeline
from lib.product_evidence import extract_verified_facts, _find_verbatim_offset
from lib.evidence_quota import Router, Deferred, KEYS, LIMITS, DECIDE, save
from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired

ROOT = pipeline.ROOT
STATE = pipeline.PRIVATE_EVIDENCE_DIR / "pilot" / "state"
DOMAINS = {"backup_continuity": "backup_archiving_ediscovery", "endpoint_security": "endpoint_security",
           "email_collab_security": "email_collab_security", "purview_data_security": "data_security"}


def inventory():
    report = subprocess.check_output(["node", "scripts/catalog-evidence-report.mjs", "--check", "--format", "json"], cwd=ROOT)
    templates = (ROOT / "src/components/RfpBuilderClient.tsx").read_text()
    templates += (ROOT / "src/data/poc-criteria.ts").read_text().split("export const POC_CRITERIA_BY")[0]
    features = set(re.findall(r'"([a-z_]+\.[a-z_]+\.[a-z_]+)"', templates))
    if not features:
        raise ValueError("No starter criteria")
    return json.loads(report)["rows"], features


def queue(rows, features, bindings, policies, overrides, models=None):
    groups = defaultdict(list)
    skipped = Counter()
    for row in rows:
        if row["publicationStatus"] != "unverified":
            continue
        pid, fid, url = row["productId"], row["featureId"], row["legacyVendorCandidate"]
        if not url or row["legacyMatrixStatus"] == "unverified":
            skipped["research"] += 1
            continue
        policy = pipeline.policy_for_url(url, policies)
        if (bindings.get(url) != {pid} or not policy or policy["contentUsagePolicy"] == "metadata_link_only"
                or not pipeline.is_product_evidence_source(pid, url)):
            skipped["policy"] += 1
            continue
        starter = fid in features and DOMAINS.get(row["category"]) == fid.split(".")[0]
        negative = row["legacyMatrixStatus"] == "none"
        priority = (0 if starter else 2) + int(negative)
        primary = (overrides.get(fid) or overrides.get(pid) or overrides.get(policy["vendorSlug"])
                   or overrides.get(row["category"]) or "")
        policy_models = {}
        for scope in (row["category"], policy["vendorSlug"], pid, fid):
            policy_models.update((models or {}).get(scope, {}))
        if set(policy_models) - {"extract", "critic"} or not set(policy_models.values()) <= LIMITS.keys() - {DECIDE}:
            raise ValueError("Invalid text route")
        groups[priority, pid, url, primary, tuple(sorted(policy_models.items()))].append(row)
    jobs = []
    for (priority, pid, url, primary, routing), items in groups.items():
        for start in range(0, len(items), 8):
            batch = items[start:start+8]
            jobs.append(dict(priority=priority, product=pid, url=url, project=primary, models=dict(routing),
                             criteria={x["featureId"]: x["featureEn"] + " / " + x["featureTr"] for x in batch},
                             references={x["featureId"]: x["microsoftReferenceOnly"] for x in batch}))
    jobs.sort(key=lambda j: (j["priority"], -len(j["criteria"]), j["product"], j["url"]))
    # Deterministic load balancing, with feature/product/vendor overrides taking precedence.
    load = Counter()
    for job in jobs:
        if not job["project"]:
            job["project"] = min(KEYS, key=lambda slot: load[slot])
        load[job["project"]] += len(job["criteria"])
    return jobs, skipped


def signature(job):
    return hashlib.sha256(json.dumps([pipeline.EXTRACTION_VERSION, job], sort_keys=True).encode()).hexdigest()


def evaluate(job, source, product, router):
    primary = job["project"]
    event_start = len(router.events)
    callback = router.reviewer(primary, job["priority"] in (1, 3), job.get("models"))
    captured = {}

    def call(system, prompt):
        for item in json.loads(prompt).get("candidates", []):
            key = item["nodeId"], item["level"]
            if key in captured:
                raise Deferred("duplicate-claim")
            captured[key] = item
        answer, model = callback(system, prompt)
        if "candidates" in json.loads(prompt) and isinstance(answer, dict):
            indexes = answer.get("approved")
            if not isinstance(indexes, list) or any(type(i) is not int or i < 0 or i >= len(captured) for i in indexes):
                raise Deferred("invalid-critic")
        return answer, model

    before = len(router.calls)
    facts, provider, counts, _ = extract_verified_facts(source, product, job["criteria"], call, pipeline.copyright_similarity_guard)
    if not provider:
        raise Deferred("no-valid-verdict")
    critic = callback.last_project
    for fact in facts:
        fid, level = fact["capabilityNodeId"], fact["supportLevel"]
        item = captured[fid, level]
        text = source["cleaned_text"]
        fact["locator"] = _find_verbatim_offset(text, [(0, text)], item["quote"])
        fact["microsoftReferenceOnly"] = job["references"][fid]
        fact["status"] = "editorial-review"
        if critic in router.extended and level != "related":
            try:
                fact["screen"] = router.screen(critic, dict(product=product["name"], **item))
            except Deferred as exc:
                fact["screen"] = str(exc)
    return dict(sourceHash=source["sha256"], candidates=facts, checks=counts,
                routing=router.events[event_start:], calls=router.calls[before:], unresolved=sorted(set(job["criteria"]) - {f["capabilityNodeId"] for f in facts}))


@contextmanager
def exclusive():
    import fcntl
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / "lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def run(jobs, products, policies, extended, limit):
    budget = RuntimeBudget.from_environment()
    router = Router(STATE / "quota.json", budget, extended)
    path = STATE / "reviews.json"
    history = json.loads(path.read_text()) if path.exists() else {}
    stats = Counter()
    sources = {}
    ready = [j for j in jobs if history.get(signature(j), {}).get("next", 0) <= time.time()]
    ready.sort(key=lambda j: (j["priority"], history.get(signature(j), {}).get("attempt", 0)))
    for job in ready[:limit]:
        key = signature(job)
        old = history.get(key, {})
        try:
            url = job["url"]
            if url not in sources:
                sources[url] = pipeline._fetch_single_official_source(url, policies, {}, budget)
                sources[url].pop("raw_html", None)
            target = sources[url]
            if not target.get("ok") or target.get("access_status") != "ok" or target.get("content_usage") == "metadata_link_only":
                raise Deferred("source-unavailable")
            if old.get("sourceHash") == target["sha256"] and old.get("profile") == sorted(extended):
                result = old
                stats["unchanged"] += 1
            else:
                result = evaluate(job, target, products[job["product"]], router)
                stats["reviewCandidates"] += len(result["candidates"])
            result.pop("deferred", None)
            history[key] = dict(result, job=job, profile=sorted(extended), attempt=time.time(), next=time.time()+86400)
        except RuntimeBudgetExpired:
            stats["deadline"] += 1
            break
        except Deferred as exc:
            history[key] = dict(old, job=job, deferred=str(exc), attempt=time.time(), next=time.time()+3600)
            stats[str(exc)] += 1
        save(path, history)
        if history[key].get("deferred") in ("http-429", "http-401", "http-403"):
            break
    pending = [history[signature(j)] for j in jobs if signature(j) in history and not history[signature(j)].get("deferred")]
    save(STATE / "editorial.json", {"published": False, "reviews": pending})
    return dict(results=stats, completed=len(pending), calls=Counter(router.calls), routing=Counter(event[2] for event in router.events))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--limit", type=int, default=20)
    args = parser.parse_args()
    extended = set(filter(None, os.getenv("EVIDENCE_EXTENDED_PROJECTS", "1,2").split(",")))
    overrides = json.loads(os.getenv("EVIDENCE_ROUTES", "{}") or "{}")
    if not extended <= KEYS.keys() or not set(overrides.values()) <= KEYS.keys() or not 1 <= args.limit <= 300:
        parser.error("Use project slots 1,2 and a batch limit between 1 and 300")
    products = pipeline.read_products(ROOT)
    policies = pipeline.load_source_policies()
    models = json.loads(os.getenv("EVIDENCE_MODELS", "") or "{}")
    jobs, skipped = queue(*inventory(), pipeline.binding_index(products, ROOT), policies, overrides, models)
    batch = jobs[:args.limit]
    summary = dict(live=args.live, extended=sorted(extended), jobs=len(jobs), skipped=skipped,
                   criteriaByPriority=Counter(j["priority"] for j in jobs for _ in j["criteria"]),
                   pilotCriteria=sum(len(j["criteria"]) for j in batch), products=len({j["product"] for j in batch}),
                   primaryProjects=Counter(j["project"] for j in batch))
    if args.live:
        keys = {os.getenv(name, "").strip() for name in KEYS.values()}
        if not any(keys) or len(keys) == 1:
            parser.error("Provide one project credential or two distinct credentials")
        with exclusive():
            summary.update(run(jobs, products, policies, extended, args.limit))
    else:
        save(STATE.parent / "plan.json", batch)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
