"""Complete unavailable independent judgments, preserving the source digests and all valid votes."""
import json
import time
import os
from collections import Counter,defaultdict
from pathlib import Path
import resume_evidence as e
import vendor_review as r
import vendor_index as v

ROOT=Path("artifacts/review")


def main():
    rows=json.loads((ROOT/"votes.json").read_text())
    summary=json.loads((ROOT/"summary.json").read_text())
    docs=[d for path in ROOT.glob("documents-*.json") for d in json.loads(path.read_text())]
    assert len(docs)==len({d["url"] for d in docs})==302 and all(d["status"]=="ok" for d in docs)
    assert len(rows)==120 and {(x["product"],x["node"]) for x in rows}=={(d["product"],n) for d in docs for n in d["after"]}
    expected={(d["product"],d["url"]):d["digest"] for d in docs}
    specs={}
    for f in ("vendor_index","vendor_expansion"):
        specs.update(json.loads((v.p.ROOT/"config"/(f+".json")).read_text()))
    plan={(c["productId"],c["capabilityNodeId"]):c for c in json.loads((v.cr.OUT/"plan.json").read_text())}
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    pending=defaultdict(list)
    r.PROMPT+=" For decision insufficient simply return the decision and reason. Use short valid JSON. Do not output reasoning."
    for row in rows:
        if row["groq"]["decision"]=="unavailable":
            pending[row["product"]].append(row)
    blocked=set()
    deadline=0
    for pid,items in sorted(pending.items(),key=lambda pair: -sum(x["deepseek"]["decision"]!="insufficient" for x in pair[1])):
        cache={}
        batch=[]
        for row in items:
            cell=plan[pid,row["node"]]
            assert cell["label"]==row["label"] and cell["functionalChecks"]==row["checks"]
            sections=[]
            for s in row["sources"]:
                u=s["url"]
                assert s["digest"]==expected[pid,u]
                if u not in cache:
                    x,status=e.get(u,specs[pid],policies,budget,blocked)
                    cache[u]=x["cleaned_text"] if x and x["sha256"]==s["digest"] else None
                if cache[u]:
                    sections.append(dict(s,text=cache[u][s["start"]:s["start"]+1000]))
            if len(sections)==len(row["sources"]):
                batch.append((row,dict(product=cell["product"],feature=cell["question"],checks=row["checks"],sections=sections)))
        batch.sort(key=lambda x:x[0]["deepseek"]["decision"]=="insufficient")
        while batch:
            if budget.remaining()<100:
                break
            size=1 if batch[0][0]["deepseek"]["decision"]!="insufficient" else 2
            group,batch=batch[:size],batch[size:]
            budget.sleep(max(0,deadline-time.monotonic()))
            if len(group)==1:
                votes=[r.vote("critic",group[0][1],budget)]
            else:
                data=[dict(id=i,product=p["product"],feature=p["feature"],checks=p["checks"],
                           sections=[dict(text=s["text"],url=s["url"]) for s in p["sections"]])
                      for i,(_,p) in enumerate(group)]
                system=r.PROMPT+' Apply this schema independently to each item. Return one JSON object {"results":[...]} with a separate decision object including the integer id for every item. Never combine evidence between items.'
                response,provider=r.router(system,json.dumps(data),role="critic",budget=budget)
                values=response.get("results") if isinstance(response,dict) else None
                mapped={item.get("id"):item for item in (values or []) if isinstance(item,dict) and type(item.get("id")) is int}
                votes=[r.validate_vote(mapped.get(i),provider,p) for i,(_,p) in enumerate(group)]
            deadline=time.monotonic()+10*len(group)
            for (row,payload),vote in zip(group,votes):
                row["groq"]=vote
                row["status"]=r.verdict(row["deepseek"],vote)
            (ROOT/"votes.json").write_text(json.dumps(rows,indent=2))
            (ROOT/"retry-providers.json").write_text(json.dumps(r.get_router_telemetry(),indent=2))
            print(pid,len(group),Counter(vote["decision"] for vote in votes),flush=True)
    missing=sum(not x["groq"]["provider"].startswith("groq_") or x["groq"]["decision"]=="unavailable"
                or not x["deepseek"]["provider"].startswith("deepseek_") for x in rows)
    summary.update(missing=missing,decisions=Counter(x["status"] for x in rows))
    (ROOT/"summary.json").write_text(json.dumps(summary,indent=2))
    print(summary)
    if missing:
        raise SystemExit("Incomplete model coverage")


if __name__=="__main__":
    main()
