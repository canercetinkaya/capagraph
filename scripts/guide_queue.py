from guide_index import GUIDES, HINTS, allowed
from pathlib import Path
"""Read-only cross-vendor administration guide index, scoped by product path."""
import json, os, re
from collections import Counter
from urllib.parse import urlsplit, unquote
from gemini_review import OUT, e, v, r, evaluate, get_router_telemetry
from targeted_retry import retry

def index(pid,cells,policies,budget,blocked,prior):
    spec=GUIDES[pid]
    vendor,host,_,seeds=spec
    base={u for c in cells for u in c["sources"]}
    q=list(dict.fromkeys(u for u in prior["waiting"] if allowed(u,spec,policies)))
    labels=[a for c in cells for a in c["functionalChecks"]+[c["label"]]+HINTS.get(c["capabilityNodeId"].split(".")[-1],[])]
    docs=[]
    seen={d["digest"] for d in prior["documents"] if "digest" in d}
    best={c["capabilityNodeId"]:[] for c in cells}
    for u in q:
        if host in blocked or budget.remaining()<600:
            break
        x,status=e.get(u,dict(vendor=vendor),policies,budget,blocked)
        d=dict(url=u,status=status,existing=u in base)
        docs.append(d)
        if not x:
            continue
        dest=x["resolved_url"]
        if not allowed(dest,spec,policies):
            d["status"]="wrong_product_path"
            continue
        digest=x["sha256"]
        d.update(resolved=dest,digest=digest)
        if digest in seen:
            d["status"]="duplicate"
            continue
        seen.add(digest)
        d["status"]="indexed"
        body=x["cleaned_text"]
        for start,page,tokens,norm in v.chunks(body):
            for c in cells:
                node=c["capabilityNodeId"]
                n=v.score(c,tokens,norm)
                n+=6*sum(" "+h+" " in " "+norm+" " for h in HINTS.get(node.split(".")[-1],[]))
                if n<3:
                    continue
                choices=best[node]
                entry=dict(url=u,start=start,page=page,digest=digest,text=body[start:start+720],score=n)
                nearby=[s for s in choices if s["digest"]==digest and abs(start-s["start"])<720]
                if any(s["score"]>=n for s in nearby):
                    continue
                choices[:]=sorted([s for s in choices if s not in nearby]+[entry],key=lambda a:-a["score"])[:4]
    return dict(documents=docs,waiting=q[len(docs):]),best

def main():
    for key in ("GROQ_API_KEY","OPENROUTER_API_KEY","GEMINI_API_KEY_3","GEMINI_API_KEYS"):
        os.environ.pop(key,None)
    os.environ.update(ENABLE_DEEPSEEK="1",DISABLE_PAID_PROVIDERS="1")
    OUT.mkdir(exist_ok=True,parents=True)
    e.OUT=OUT
    plan=json.loads((v.cr.OUT/"plan.json").read_text())
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    blocked=set()
    inventory={}
    work=[]
    prior=json.loads((Path("artifacts/previous/guide-index.json")).read_text())
    assert sum(len(d["waiting"]) for d in prior.values())==230
    for pid in GUIDES:
        if not prior[pid]["waiting"]:
            continue
        cells=[c for c in plan if c["productId"]==pid and c["status"]!="scope_conflict"]
        inventory[pid],best=index(pid,cells,policies,budget,blocked,prior[pid])
        e.save("guide-index",inventory)
        for c in cells:
            work.append((c,best[c["capabilityNodeId"]]))
        print(pid,len(cells),sum(map(bool,best.values())),flush=True)
    rows=[]
    for c,sections in work:
        row=dict(product=c["productId"],node=c["capabilityNodeId"],label=c["label"],checks=c["functionalChecks"],
            sources=[{k:w for k,w in s.items() if k!="text"} for s in sections],status="no_section")
        if sections:
            payload=dict(product=c["product"],feature=c["question"],checks=row["checks"],sections=sections)
            for model in ("deepseek","gemini"):
                for attempt in range(2):
                    vote=retry(payload,budget) if model=="gemini" and attempt else evaluate(payload,budget,model=="gemini")
                    if vote["decision"] in ("direct","partial","insufficient"):
                        break
                    if not attempt:
                        budget.sleep(8)
                row[model]=vote
            row["status"]=r.verdict(row["deepseek"],row["gemini"])
            e.save("providers",get_router_telemetry())
        rows.append(row)
        e.save("votes",rows)
    e.save("summary",dict(cells=len(rows),access=Counter(x["status"] for d in inventory.values() for x in d["documents"]),
           decisions=Counter(x["status"] for x in rows),published=False))
    if not any(r["sources"] for r in rows):
        raise SystemExit("No matches")

if __name__=="__main__":
    main()
