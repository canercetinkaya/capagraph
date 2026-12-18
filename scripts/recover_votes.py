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
    props=dict(decision=dict(type="string",enum=["direct","partial","insufficient"]),
               reason=dict(type="string",enum=["explicit","edition","integration","adjacent","missing","generic"]),
               section=dict(type="integer"),quote=dict(type="string"),
               supportedChecks=dict(type="array",items=dict(type="integer")))
    schema={"type":"object","additionalProperties":False,"properties":props,"required":list(props)}
    os.environ["CAPAGRAPH_VOTE_SCHEMA"]=json.dumps(dict(type="json_schema",json_schema=dict(name="decision",strict=True,schema=schema)))
    pending=defaultdict(list)
    r.PROMPT+=" For insufficient return empty supportedChecks and quote, section 0. Use short valid JSON. Do not output reasoning."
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
            group,batch=batch[:1],batch[1:]
            budget.sleep(max(0,deadline-time.monotonic()))
            votes=[r.vote("critic",group[0][1],budget)]
            deadline=time.monotonic()+15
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
