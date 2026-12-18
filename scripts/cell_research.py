"""Gap-first research. Only writes review artifacts, never the published database."""
import argparse
from lib.functional_queries import facets, queries, review_target
import hashlib
import json
import os
import re
import time
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit, unquote

import capagraph_agent_pipeline as p
import evidence_publish_guard as guard
from lib import product_evidence as pe
from lib.doc_discovery import _tokenize, extract_candidate_links
from lib.evidence_precision import search_terms, matches_document, document_nodes
from lib.llm_router import call_structured_llm, get_router_telemetry

OUT = Path("artifacts/cell-research")
PRIORITY = {"endpoint_security", "data_security", "email_collab_security"}
BLOCK = {"http_429", "http_403", "robots_disallowed", "redirect_robots_disallowed"}
RULE = "A named edition must directly document the function. Require all components for full. " \
       "State OS, license and add-on limits. Never infer absence from silence. Adjacent functions do not count."


def source_kind(url):
    u = urlsplit(url)
    path = unquote(u.path).lower()
    host = u.hostname or ""
    if u.scheme != "https" or not host or u.username or u.password:
        return "invalid"
    if host == "sec.gov" or host.endswith(".sec.gov") or re.search(
            r"/(blog|blogs|press|news|investors|events|webinars|kanban-board|case-studies)(/|$)", path):
        return "lead"
    if re.search(r"licens|entitlement|feature-comparison|plan-comparison", path):
        return "license"
    if re.search(r"^(help|docs|support|learn|documentation|knowledgebase|techdocs)\.", host) or re.search(
            r"admin|/help/|/docs/|/kb/|/api/|manual|guide|reference|configuration", path):
        return "technical"
    if path.endswith(".pdf") or "datasheet" in path:
        return "datasheet"
    return "lead"


def allowed(url, policies):
    pol = p.policy_for_url(url, policies) or {}
    return (source_kind(url) != "invalid" and pol.get("tosReviewed") and pol.get("robotsTxtAllowed")
            and pol.get("contentUsagePolicy") == "facts_only")


def make_plan(products, bindings, policies, scope, baseline):
    snapshot = guard.evaluate_snapshot(baseline, scope)
    names = {x["id"]: x["name"]["en"] for x in json.loads(p.ONTOLOGY_FILE.read_text())["nodes"]}
    syn = p.load_capability_synonyms(p.ROOT)
    extra = json.loads((p.ROOT/"config/cell_search_terms.json").read_text())
    prior = json.loads(p.SOURCE_STATUS_FILE.read_text())["products"]
    docs = defaultdict(list)
    for u, ids in bindings.items():
        if len(ids) == 1 and allowed(u, policies) and not urlsplit(u).hostname.endswith("sec.gov"):
            pid = next(iter(ids))
            if matches_document(pid, u):
                docs[pid].append(u)
    cells = {}
    for pid, nid in sorted(scope - snapshot["resolved"].keys()):
        product = products[pid]
        label = names[nid]
        parts = facets(nid,label)
        name, hint = search_terms(pid, product["name"], {nid: parts[0]}, cycle=0)
        aliases = list(dict.fromkeys((syn.get(nid, {}).get("aliases") or []) + extra.get(nid.split(".")[-1], [])))
        terms = sorted(_tokenize(" ".join([hint, label, *parts, *aliases])))
        def rank(u):
            k = source_kind(u)
            overlap = len(set(terms) & _tokenize(unquote(urlsplit(u).path)))
            return (k == "lead", -overlap, k != "technical", u)
        urls = sorted(docs[pid], key=rank)
        tech = [u for u in urls if source_kind(u) != "lead" and u not in pe.PILOTS]
        status = "queued" if tech else "source_missing"
        if (pid, nid) in snapshot["conflicts"] or nid not in product["inScopeNodes"]:
            status = "scope_conflict"
        elif (pid, nid) in pe.SCOPED_GUIDES:
            status = "rule_review"
        cells[pid, nid] = dict(productId=pid, capabilityNodeId=nid, product=product["name"],
            functionalChecks=parts, question=review_target(nid,label),
            queries=queries(name,parts,hint,aliases),
            aliases=aliases, terms=terms, requiredEvidence=RULE, label=label, status=status,
            priorAccess=prior.get(pid, {}).get("accessStatus"), sources=tech[:5],
            leads=[u for u in urls if source_kind(u) == "lead"][:2], attempts=[])
    return cells


def router(system, user, *, role="extractor", budget=None, **kwargs):
    # This runner is single-threaded during inference. Fail closed on transport fallback.
    excluded = {"deepseek"} if role == "critic" else {"openai", "google", "meta", "qwen", "llama"}
    excluded.update(kwargs.pop("exclude_families", None) or [])
    result, provider = call_structured_llm(system + " " + RULE, user, role=role, budget=budget,
                                          exclude_families=excluded, **kwargs)
    if not provider or not provider.startswith("groq_" if role == "critic" else "deepseek_"):
        return None, "unavailable"
    return result, provider


def locator(text, quote):
    """Store a source location, not a copy of the publisher's passage."""
    offset = pe._find_verbatim_offset(text, [(0,text)], quote)
    if offset is None:
        return None
    pages = re.findall(r"\[PDF page (\d+)\]",text[:offset])
    return {"characterOffset":offset,"pdfPage":int(pages[-1]) if pages else None,
            "quoteSha256":hashlib.sha256(quote.encode()).hexdigest()}


def reason(counts, provider, nid):
    if counts.get("documentMismatch"):
        return "scope_conflict"
    if not provider:
        return "critic_unavailable" if counts.get("candidateOntologyIds") else "extractor_unavailable"
    if nid in counts.get("rejectedOntologyIds", []):
        return "critic_rejected" if counts.get("criticRejected") else "quote_or_rule_rejected"
    return "no_direct_evidence"


def discover(cells, products, bindings, policies, budget):
    """Sitemap matches are unbound leads. Never promote them by URL similarity."""
    from lib.doc_discovery import read_publisher_sitemaps, rank_sitemap_documents
    hosts = defaultdict(set)
    for pid, product in products.items():
        for url in product["sources"]:
            pol = p.policy_for_url(url, policies) or {}
            for h in pol.get("allowedHosts", []):
                if allowed(f"https://{h}/", policies) and not h.endswith("sec.gov"):
                    hosts[pid].add(h)
    requested = sorted({h for (pid,_),c in cells.items() if not c["sources"] for h in hosts[pid]})
    window = p.RuntimeBudget(time.monotonic()+min(90, budget.remaining()/5))
    def scan(h):
        return h, read_publisher_sitemaps(h, budget=window)
    maps = dict(p._collect_until_deadline(requested, scan, window))
    known = set(bindings)
    for (pid,nid),c in cells.items():
        if c["sources"]:
            continue
        name, hint = search_terms(pid,c["product"],{nid:c["label"]})
        docs = [item for h in sorted(hosts[pid]) for item in maps.get(h, [])]
        c["sitemapLeads"] = [d["url"] for d in rank_sitemap_documents(
            docs,name,[*c["functionalChecks"],hint,c["label"],*c["aliases"]],known,limit=5)
            if allowed(d["url"],policies) and matches_document(pid,d["url"]) and source_kind(d["url"])!="lead"]


def run(cells, products, bindings, policies, limit, budget, history):
    discover(cells, products, bindings, policies, budget)
    by_product = defaultdict(list)
    for key, c in cells.items():
        if c["status"] in ("queued", "source_missing"):
            by_product[key[0]].append(c)
    queue = []
    seen = set()
    for i in range(7):
        for pid in sorted(by_product, key=lambda k: (not any(c["capabilityNodeId"].split(".")[0] in PRIORITY
                                                      for c in by_product[k]), -len(by_product[k]), k)):
            for c in by_product[pid]:
                choices = c["sources"] + c["leads"]
                if i < len(choices) and choices[i] not in seen:
                    seen.add(choices[i])
                    queue.append((pid, choices[i]))
    blocked = set()
    calls = 0
    reviewed = set(history)
    results = []
    fetched = {}
    new_links = defaultdict(set)

    def fetch(item):
        pid, u = item
        host = urlsplit(u).hostname
        if host in blocked:
            return pid, u, {"access_status": "host_deferred"}
        x = p._fetch_single_official_source(u, policies, {}, budget)
        if x.get("access_status") in BLOCK:
            blocked.add(host)
        return pid, u, x

    for start in range(0, len(queue), 16):
        if calls >= limit or budget.remaining() < 20:
            break
        batch = list(p._collect_until_deadline(queue[start:start+16], fetch, budget))
        for pid, u, x in sorted(batch):
            status = x.get("access_status")
            fetched[u] = status
            active = [c for c in by_product[pid] if c["status"] != "candidate"]
            if status != "ok" or x.get("content_usage") != "facts_only":
                continue
            dest = x.get("resolved_url") or u
            if not allowed(dest, policies) or not matches_document(pid, dest) or bindings.get(dest, {pid}) != {pid}:
                fetched[u] = "redirect_scope_review"
                continue
            if x.get("raw_html"):
                links = extract_candidate_links(dest, x["raw_html"], {urlsplit(dest).hostname},
                    [c["queries"][0] for c in active], set(bindings), max_per_source=6)
                for link in links:
                    v = link["url"]
                    if allowed(v, policies) and matches_document(pid, v) and source_kind(v) != "lead":
                        new_links[pid].add(v)
            if "lead" in (source_kind(u), source_kind(dest)):
                fetched[u] = "discovery_only"
                continue
            text = x["cleaned_text"]
            tokens = _tokenize(text)
            matching = []
            for c in active:
                nid = c["capabilityNodeId"]
                if u not in c["sources"] or not document_nodes(pid, dest, {nid: True}) or not document_nodes(pid, u, {nid: True}):
                    continue
                hit = set(c["terms"]) & tokens
                signature = "|".join((pid, nid, x["sha256"], "functional-v2" if c.get("functionalChecks") else "v1"))
                if signature in reviewed or len(hit) < 2:
                    c["attempts"].append(dict(url=u, result="already_checked" if signature in reviewed else "low_relevance"))
                    continue
                matching.append((-len(hit), nid, signature))
            for pos in range(0, len(matching), 4):
                if calls >= limit or budget.remaining() < 15:
                    break
                group = sorted(matching)[pos:pos+4]
                nodes = {n: review_target(n,cells[pid,n]["label"]) + " (search terms only: " +
                         ", ".join(cells[pid,n].get("aliases",[])[:3]) + ")" for _, n, _ in group}
                refs = {}
                def trace(system, user, **kwargs):
                    result, provider = router(system, user, budget=budget, **kwargs)
                    if kwargs.get("role") == "critic" and isinstance(result,dict) and isinstance(result.get("approved"),list):
                        proposals = json.loads(user)["candidates"]
                        for i in result["approved"]:
                            if type(i) is int and 0 <= i < len(proposals):
                                item = proposals[i]
                                refs[item["nodeId"]] = locator(text,item["quote"])
                    return result,provider
                calls += 1
                try:
                    records, provider, counts, judged = pe.extract_verified_facts(
                        x, products[pid], nodes, trace, p.copyright_similarity_guard)
                except p.RuntimeBudgetExpired:
                    break
                valid, dropped = pe.sanitize_snapshot_for_publication({"facts":records}, products, bindings, policies)
                for _, nid, sig in group:
                    c = cells[pid, nid]
                    found = [r for r in valid["facts"] if r["capabilityNodeId"] == nid and r["supportLevel"] != "related"]
                    outcome = reason(counts, provider, nid)
                    if outcome == "critic_rejected" and nid not in judged:
                        outcome = "quote_or_rule_rejected"
                    if any(r["capabilityNodeId"] == nid for r in dropped):
                        outcome = "snapshot_rejected"
                    if len(found) == 1 and refs.get(nid) and provider and provider.startswith("deepseek_") and str(counts.get("_criticProvider")).startswith("groq_"):
                        c["locator"] = refs.get(nid)
                        c["reviewRequired"] = ["exact product and edition","license and add-ons","all functional components"]
                        results.append(found[0])
                        outcome = c["status"] = "candidate"
                    elif len(found) > 1:
                        outcome = "ambiguous_claim"
                    c["attempts"].append(dict(url=u, result=outcome, digest=x["sha256"], extractor=provider,
                                              critic=counts.get("_criticProvider"), kind=source_kind(u)))
                    if provider and outcome in ("no_direct_evidence","critic_rejected","quote_or_rule_rejected"):
                        reviewed.add(sig)
        print("Research", len(fetched), calls, len(results), flush=True)
    for c in cells.values():
        c["discoveryQueue"] = sorted(new_links[c["productId"]] | set(c.get("sitemapLeads", [])), key=lambda u:
            (-len(set(c["terms"]) & _tokenize(u)),u))[:3]
        c["access"] = {u:fetched[u] for u in c["sources"]+c["leads"] if u in fetched}
        if c["status"] == "queued":
            outcomes = [a["result"] for a in c["attempts"]]
            c["status"] = next((r for r in outcomes if r not in ("low_relevance","already_checked")),
                               outcomes[0] if outcomes else "deferred")
            if not outcomes and all(u in fetched for u in c["sources"]):
                if all(fetched[u] in BLOCK for u in c["sources"]):
                    c["status"] = "source_blocked"
                elif all(fetched[u] != "ok" for u in c["sources"]):
                    c["status"] = "source_unreadable"
        if c["status"] == "source_missing" and c["discoveryQueue"]:
            c["status"] = "binding_review"
    return results, sorted(reviewed), fetched


def save(name, data):
    (OUT/name).write_text(json.dumps(data, indent=2, ensure_ascii=False)+"\n")


def resume(cells, previous):
    """Only reuse decisions when the baseline and the evidence task are unchanged."""
    summary = json.loads((previous/"summary.json").read_text())
    if summary["baselineSha256"] != hashlib.sha256(p.VERIFIED_FACTS_FILE.read_bytes()).hexdigest():
        raise ValueError("Prior research refers to a different baseline")
    history = set()
    for old in json.loads((previous/"ledger.json").read_text()):
        key = old["productId"],old["capabilityNodeId"]
        if key not in cells:
            continue
        c = cells[key]
        if old["status"] == "candidate":
            c["status"] = "prior_review_pending"
        if old.get("functionalChecks") != c.get("functionalChecks") or old.get("aliases") != c["aliases"] or old["label"] != c["label"]:
            continue
        for a in old["attempts"]:
            if a["result"] in ("no_direct_evidence","critic_rejected","quote_or_rule_rejected") and a.get("digest"):
                history.add("|".join((*key,a["digest"],"functional-v2" if c.get("functionalChecks") else "v1")))
    return sorted(history)


def research_bindings(products, policies):
    # Temporary discovery inputs. Never change the publication registry.
    bindings = pe.binding_index(products,p.ROOT)
    ses = "https://techdocs.broadcom.com/us/en/symantec-security-software/endpoint-security-and-management/endpoint-security/sescloud/"
    edr = ses+"Endpoint-Detection-and-Response/"
    sources = {
        "broadcom-symantec-endpoint": [edr+path+".html" for path in (
            "about-endpoint-detection-and-response-edr-v134644400-d38e88760",
            "EDR-Actions", "About-Incidents", "default-detection-and-response-policy-details-v134153921-d38e87208"
        )]+[ses+"Using-Adaptive-Protection/adaptive-isolation.html"],
        "kaspersky-next-edr": ["https://support.kaspersky.com/kedr-optimum/3.1/"+n
                               for n in ("220583","216935","221149","220373","220372")],
        "cybereason-edr": ["https://www.cybereason.com/hubfs/dam/collateral/data-sheets/cr-edr-datasheet.pdf"]
    }
    for pid,urls in sources.items():
        if pid not in products:
            continue
        vendors = {(p.policy_for_url(u,policies) or {}).get("vendorSlug") for u in products[pid]["sources"]}
        for url in urls:
            if allowed(url,policies) and p.policy_for_url(url,policies).get("vendorSlug") in vendors:
                bindings.setdefault(url,set()).add(pid)
    return bindings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--limit", type=int, default=500)
    parser.add_argument("--history", type=Path)
    parser.add_argument("--resume", type=Path)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    facts = json.loads(p.VERIFIED_FACTS_FILE.read_text())["facts"]
    scope = guard.load_scoped_keys()
    products = pe.read_products(p.ROOT)
    policies = p.load_source_policies()
    bindings = research_bindings(products,policies)
    cells = make_plan(products,bindings,policies,scope,facts)
    save("plan.json",list(cells.values()))
    rows, history, access = [], json.loads(args.history.read_text()) if args.history else [], {}
    if args.resume:
        history = sorted(set(history) | set(resume(cells,args.resume)))
    if args.live:
        required = {"ENABLE_DEEPSEEK":"1", "DISABLE_PAID_PROVIDERS":"1", "GROQ_MODEL":"openai/gpt-oss-120b,openai/gpt-oss-20b",
                    "DEEPSEEK_MODEL":"deepseek-flash","CAPAGRAPH_ENABLE_SECOND_OPINION":"0"}
        os.environ.update(required)
        for key in ("GEMINI_API_KEY","GEMINI_API_KEY_2","GEMINI_API_KEYS","OPENROUTER_API_KEY","CLOUDFLARE_API_TOKEN","TAVILY_API_KEY"):
            os.environ.pop(key,None)
        if not all(os.getenv(k) for k in ("DEEPSEEK_API_KEY","GROQ_API_KEY")):
            raise SystemExit("Both providers required")
        rows, history, access = run(cells,products,bindings,policies,args.limit,p.RuntimeBudget.from_environment(),history)
    report = guard.evaluate_publish_guard(facts,facts+rows,scope)
    summary = dict(total=len(scope), gaps=len(cells), products=len({k[0] for k in cells}),
                   categories=dict(Counter(n.split(".")[0] for _,n in cells)),
                   status=dict(Counter(c["status"] for c in cells.values())),
                   attempted=sum(any("digest" in a for a in c["attempts"]) for c in cells.values()),
                   access=dict(Counter(access.values())), candidates=len(rows), published=False,
                   baselineSha256=hashlib.sha256(p.VERIFIED_FACTS_FILE.read_bytes()).hexdigest())
    for name,data in [("summary",summary),("history",history),("ledger",list(cells.values())),
                      ("review",rows),("guard",report),("providers",get_router_telemetry())]:
        save(name+".json",data)
    print(json.dumps(summary))
    if not report["allowed"] or report["summary"]["netDelta"] != len(rows):
        raise SystemExit("Review blocked")


if __name__ == "__main__":
    main()
