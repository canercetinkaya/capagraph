"""Compare old and functional retrieval over exactly the same publisher texts."""
import concurrent.futures as cf
from collections import Counter
import json
from pathlib import Path
import time

import resume_evidence as e
import vendor_index as v
import vendor_review as r

OUT=Path("artifacts/functional-review")


def read(path):
    return json.loads(path.read_text())


def inventory(root):
    groups={}
    plan=read(v.cr.OUT/"plan.json")
    for folder,config in (("first","vendor_index"),("second/vendor-index","vendor_expansion")):
        for pid,spec in read(v.p.ROOT/"config"/(config+".json")).items():
            index=read(root/folder/(pid+".json"))
            assert index["product"]==pid and index["vendor"]==spec["vendor"]
            docs=[x for x in index["documents"] if x["status"]=="indexed"]
            tail=root/"third"/("queue-"+pid+".json")
            if tail.exists():
                for x in read(tail):
                    assert x["product"]==pid
                    if x["status"]=="indexed":
                        docs.append(x)
            if docs:
                assert spec["vendor"] not in r.POLICY_HOLD
                old={c["capabilityNodeId"]:c for c in index["cells"]}
                cells=[c for c in plan if c["productId"]==pid]
                assert set(old)=={c["capabilityNodeId"] for c in cells}
                groups[pid]=(spec,docs,cells,old)
    all_docs=[d for _,docs,_,_ in groups.values() for d in docs]
    assert len(all_docs)==len({d["url"] for d in all_docs})==len({d["digest"] for d in all_docs})==302
    return groups


def scan(pid,group,policies,budget):
    spec,docs,cells,old=group
    blocked=set()
    ledger=[]
    best={node:[] for node in old}
    for d in docs:
        u=d["url"]
        x,status=e.get(u,spec,policies,budget,blocked)
        row=dict(product=pid,url=u,status=status,baseline=d["digest"],before=[],after=[])
        ledger.append(row)
        if not x:
            continue
        if x["resolved_url"]!=d["resolved"]:
            row["status"]="redirect_changed"
            continue
        row.update(digest=x["sha256"],changed=x["sha256"]!=d["digest"],checked=x["checked_at"])
        chunks=list(v.chunks(x["cleaned_text"]))
        for c in cells:
            node=c["capabilityNodeId"]
            if not v.cr.document_nodes(pid,x["resolved_url"],{node:True}):
                continue
            if any(v.score(old[node],t,s) for _,_,t,s in chunks):
                row["before"].append(node)
            n,i,page=max(((v.score(c,t,s),i,page) for i,page,t,s in chunks),default=(0,0,None))
            if not n:
                continue
            row["after"].append(node)
            start=max(0,i-125)
            section=dict(url=u,digest=x["sha256"],start=start,page=page,text=x["cleaned_text"][start:start+1000])
            best[node].append((n,section))
            best[node].sort(key=lambda pair:(-pair[0],pair[1]["url"]))
            del best[node][3:]
    e.save("documents-"+pid,ledger)
    print(pid,len(ledger),Counter(x["status"] for x in ledger),flush=True)
    return ledger,[(c,[s for _,s in best[c["capabilityNodeId"]]]) for c in cells if best[c["capabilityNodeId"]]]


def main():
    groups=inventory(Path("artifacts/archive"))
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    OUT.mkdir(parents=True,exist_ok=True)
    e.OUT=OUT
    docs=[]
    rows=[]
    deadline=0
    with cf.ThreadPoolExecutor(max_workers=8) as pool:
        results=[pool.submit(scan,pid,data,policies,budget) for pid,data in groups.items()]
        for future in cf.as_completed(results):
            ledger,batch=future.result()
            docs.extend(ledger)
            for c,sections in batch:
                node=c["capabilityNodeId"]
                payload=dict(product=c["product"],feature=c["question"],checks=c["functionalChecks"],sections=sections)
                a=r.vote("extractor",payload,budget)
                budget.sleep(max(0,deadline-time.monotonic()))
                b=r.vote("critic",payload,budget)
                deadline=time.monotonic()+10
                row=dict(product=c["productId"],node=node,label=c["label"],checks=payload["checks"],
                         sources=[{k:x for k,x in s.items() if k!="text"} for s in sections],
                         deepseek=a,groq=b,status=r.verdict(a,b))
                rows.append(row)
                e.save("votes",rows)
                e.save("providers",r.get_router_telemetry())
                print("Review",len(rows),row["status"],flush=True)
    def keys(field):
        return {(d["product"],n) for d in docs for n in d[field]}
    before,after=keys("before"),keys("after")
    assert after=={(x["product"],x["node"]) for x in rows}
    missing=sum(any(x[k]["decision"]=="unavailable" for k in ("deepseek","groq")) for x in rows)
    summary=dict(documents=len(docs),access=Counter(x["status"] for x in docs),products=len(groups),
                 changed=sum(d.get("changed",False) for d in docs),before=len(before),after=len(after),
                 gained=len(after-before),lost=len(before-after),missing=missing,published=False,
                 decisions=Counter(x["status"] for x in rows))
    e.save("summary",summary)
    print(summary)
    if missing or not rows:
        raise SystemExit("Model coverage incomplete")


if __name__=="__main__":
    main()
