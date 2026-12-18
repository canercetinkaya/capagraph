"""Revalidate the pinned review and stage append-only publication on a clean main checkout."""
import hashlib
import json
import os
from datetime import datetime,timezone
from pathlib import Path

import cell_research as c
import vendor_review as review
from lib.functional_queries import facets,review_target


def agreement(row):
    a,b=row["deepseek"],row["groq"]
    if not a["provider"].startswith("deepseek_") or not b["provider"].startswith("groq_"):
        return False
    if row["status"]!="manual_review" or review.verdict(a,b)!="manual_review":
        return False
    if any(v.get("reason") in ("adjacent","missing","generic") for v in (a,b)):
        return False
    checks=a.get("supportedChecks",[])
    if not checks or a["digest"]!=b["digest"] or row["checks"]!=facets(row["node"],row["label"]):
        return False
    if any(type(i)!=int or not 0<=i<len(row["checks"]) for i in checks):
        return False
    if a["decision"]=="direct" and set(checks)!=set(range(len(row["checks"]))):
        return False
    return all(any(s["url"]==vote["url"] and s["digest"]==vote["digest"]
                   and s["start"]<=vote["offset"]<s["start"]+1000 for s in row["sources"])
               for vote in (a,b))


def anchored(text,vote):
    i=vote["offset"]
    return 0<=i<len(text) and any(hashlib.sha256(text[i:i+n].encode()).hexdigest()==vote["quoteHash"]
                                  for n in range(30,min(240,len(text)-i)+1))


def passes(report,count):
    s=report["summary"]
    return report["allowed"] and count>0 and s["netDelta"]==count and not any(
        s[k] for k in ("lostTotal","keptUrlChanged","keptDigestChanged","keptLevelChanged","candidateConflicts"))


def main():
    root=Path("artifacts/review")
    summary=json.loads((root/"summary.json").read_text())
    rows=json.loads((root/"votes.json").read_text())
    if (summary["documents"]!=302 or summary["missing"] or summary["published"]
        or len(rows)!=summary["after"] or len({(x["product"],x["node"]) for x in rows})!=len(rows)):
        raise SystemExit("Incomplete review")
    path=c.p.VERIFIED_FACTS_FILE
    snapshot=json.loads(path.read_text())
    baseline=snapshot["facts"]
    scope=c.guard.load_scoped_keys()
    current=c.guard.evaluate_snapshot(baseline,scope)
    products=c.pe.read_products(c.p.ROOT)
    policies=c.p.load_source_policies()
    bindings=c.pe.binding_index(products,c.p.ROOT)
    budget=c.p.RuntimeBudget.from_environment()
    additions=[]
    report=[]
    cache={}
    for row in rows:
        if not agreement(row):
            continue
        pid,nid=row["product"],row["node"]
        key=pid,nid
        a,b=row["deepseek"],row["groq"]
        url=a["url"]
        log=dict(product=pid,node=nid,url=url,status="scope_or_binding")
        report.append(log)
        if (key not in scope or key in current["resolved"] or key in current["conflicts"]
            or bindings.get(url)!={pid} or not c.allowed(url,policies) or c.source_kind(url)=="lead"):
            continue
        if url not in cache:
            cache[url]=c.p._fetch_single_official_source(url,policies,{},budget,retry_transient=False)
        x=cache[url]
        log["status"]="source_changed_or_unavailable"
        if (x["access_status"]!="ok" or x["content_usage"]!="facts_only" or x["sha256"]!=a["digest"]
            or not c.allowed(x["resolved_url"],policies)
            or not all(anchored(x["cleaned_text"],vote) for vote in (a,b))):
            continue
        context=dict(x)
        context["cleaned_text"]="\n".join(x["cleaned_text"][i:i+1000] for i in sorted({
            s["start"] for s in row["sources"] if s["url"]==url}))
        supported=[row["checks"][i] for i in a["supportedChecks"]]
        target=review_target(nid,row["label"])+" Only describe these documented functions: "+", ".join(supported)
        def call(system,user,**kw):
            return c.router(system+" Reject if the scope, edition or limitations are unclear. "
                            "Both summaries must specify all limitations. Do not include URLs or markup.",
                            user,budget=budget,**kw)
        records,provider,counts,_=c.pe.extract_verified_facts(context,products[pid],{nid:target},call,c.p.copyright_similarity_guard)
        log["status"]="recheck_failed"
        if (not str(provider).startswith("deepseek_") or not str(counts.get("_criticProvider")).startswith("groq_")
            or len(records)!=1 or records[0]["supportLevel"]!={"direct":"full","partial":"partial"}[a["decision"]]):
            continue
        clean,dropped=c.pe.sanitize_snapshot_for_publication({"facts":records},products,bindings,policies)
        if dropped or any(t in records[0][k] for k in ("factSummaryTr","factSummaryEn") for t in ("<",">","http://","https://")):
            continue
        additions.extend(clean["facts"])
        log["status"]="verified"
    result=c.guard.evaluate_publish_guard(baseline,baseline+additions,scope)
    Path("publication.json").write_text(json.dumps(dict(candidates=report,guard=result),indent=2))
    print(result["summary"],flush=True)
    if not result["allowed"] or (additions and not passes(result,len(additions))):
        raise SystemExit("Blocked by publication guard")
    if additions:
        snapshot.update(facts=baseline+additions,totalVerifiedFacts=len(baseline)+len(additions),
                        newlyPromotedInLastRun=len(additions),updatedAt=datetime.now(timezone.utc).isoformat(timespec="seconds"))
        path.write_text(json.dumps(snapshot,indent=2,ensure_ascii=False)+"\n")
    with open(os.environ["GITHUB_OUTPUT"],"a") as f:
        print("delta="+str(len(additions)),file=f)


if __name__=="__main__":
    main()
