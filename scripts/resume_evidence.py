"""Replay the pinned 92 matches and two finite URL queues. Review artifacts only."""
import concurrent.futures as cf
import hashlib
import json
import os
import re
import time
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import vendor_index as v
from lib.functional_queries import review_target, facets
import vendor_review as r

ROOT=Path(os.getenv("INDEX_ROOT","artifacts/previous/vendor-index"))
OUT=Path("artifacts/resumed")
S1="sentinelone-singularity"
HALT={"http_429","http_403","http_503"}
VALID={"direct","partial","insufficient"}


def save(name,value):
    path=OUT/(name+".json")
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2))
    tmp.replace(path)


def inputs():
    jobs=[]
    counts=Counter()
    unique=set()
    for pid,spec in json.loads((v.p.ROOT/"config/vendor_expansion.json").read_text()).items():
        d=json.loads((ROOT/(pid+".json")).read_text())
        if d["product"]!=pid or d["vendor"]!=spec["vendor"]:
            raise ValueError("Product mismatch")
        pending=[]
        for doc in d["documents"]:
            if doc["status"] not in {"deferred","host_paused"}:
                continue
            if (doc["status"]=="host_paused")!=(pid==S1) or doc["url"] in unique:
                raise ValueError("Unexpected queue")
            unique.add(doc["url"])
            pending.append(doc)
            counts[doc["status"]]+=1
        counts["review"]+=sum(bool(c["matches"]) for c in d["cells"])
        jobs.append((spec,d,pending))
    if counts!=dict(deferred=235,host_paused=90,review=92):
        raise ValueError(counts)
    return jobs


def get(u,spec,policies,budget,blocked):
    host=urlsplit(u).netloc
    if not v.permitted(u,spec,policies):
        return None,"policy_hold"
    if re.search(r"\.(png|jpeg|jpg|gif|svg|webp|ico)$",urlsplit(u).path,re.I):
        return None,"image_only"
    if host in blocked:
        return None,"paused"
    if budget.remaining()<30:
        return None,"budget"
    x=v.p._fetch_single_official_source(u,policies,{},budget,retry_transient=False)
    status=x["access_status"]
    if status in HALT:
        blocked.add(host)
    if status!="ok":
        return None,status
    dest=x["resolved_url"]
    if (x["vendor"]!=spec["vendor"] or x["content_usage"]!="facts_only"
            or not v.permitted(dest,spec,policies)):
        return None,"policy_hold"
    if dest!=u and re.fullmatch(r"/(?:[a-z]{2}(?:-[a-z]{2})?/?)?",urlsplit(dest).path,re.I):
        return None,"generic_redirect"
    return x,"ok"


def load_sections(spec,d,policies,budget,blocked):
    docs={a["url"]:a for a in d["documents"] if a["status"]=="indexed"}
    cache={}
    access={}
    batch=[]
    for c in d["cells"]:
        if not c["matches"]:
            continue
        sections=[]
        for m in c["matches"]:
            u=m["url"]
            if u not in docs or docs[u]["digest"]!=m["digest"]:
                raise ValueError("Unbound section")
            if u not in cache:
                x,status=get(u,spec,policies,budget,blocked)
                if x and x["resolved_url"]!=docs[u]["resolved"]:
                    x,status=None,"changed_redirect"
                cache[u]=x
                access[u]=status
            x=cache[u]
            if not x:
                continue
            i=m["offset"]
            changed=x["sha256"]!=m["digest"]
            if changed:
                n,i=max(((v.score(c,t,s),pos) for pos,_,t,s in v.chunks(x["cleaned_text"])),default=(0,0))
                if not n:
                    continue
            start=max(0,i-125)
            sections.append(dict(url=u,start=start,digest=x["sha256"],changed=changed,
                                 text=x["cleaned_text"][start:start+1000]))
        payload=dict(product=c["product"],feature=review_target(c["capabilityNodeId"],c["label"]),
                             checks=facets(c["capabilityNodeId"],c["label"]),sections=sections)
        row=dict(product=d["product"],node=c["capabilityNodeId"],label=c["label"],sections=len(sections),
                 original=len(c["matches"]),reindexed=sum(s["changed"] for s in sections),
                 inputHash=hashlib.sha256(json.dumps(payload,sort_keys=True).encode()).hexdigest())
        batch.append((row,payload))
    save("sources-"+d["product"],access)
    return batch


def scan(spec,d,pending,policies,budget,blocked):
    rows=[]
    pid=d["product"]
    saved=Path("artifacts/prior")/("queue-"+pid+".json")
    if saved.exists():
        rows=json.loads(saved.read_text())
        if {x["url"] for x in rows}!={x["url"] for x in pending} or len(rows)!=len(pending):
            raise ValueError("Mismatched saved queue")
        if pid!=S1 or os.environ.get("COOLED_SENTINEL")!="1":
            save("queue-"+pid,rows)
            return rows
        budget.sleep(180)
        retry={x["url"] for x in rows if x["status"]=="paused"}
        rows=[x for x in rows if x["url"] not in retry]
        pending=[x for x in pending if x["url"] in retry]

    seen={a["digest"] for a in d["documents"] if a["status"]=="indexed"}
    for doc in pending:
        u=doc["url"]
        if pid==S1 and rows and not blocked and budget.remaining()>35:
            budget.sleep(5)
        x,status=get(u,spec,policies,budget,blocked)
        row=dict(product=pid,url=u,status=status,matches=[])
        if x:
            dest=x["resolved_url"]
            row.update(resolved=dest,digest=x["sha256"],checked=x["checked_at"],kind=v.kind(dest))
            if row["kind"]=="lead" or re.search(r"press-release|case-study|support-content-notification",dest,re.I):
                row["status"]="discovery_only"
            elif x["sha256"] in seen:
                row["status"]="duplicate"
            else:
                seen.add(x["sha256"])
                row["status"]="indexed"
                chunks=list(v.chunks(x["cleaned_text"]))
                for c in d["cells"]:
                    n,i,page=max(((v.score(c,t,s),i,page) for i,page,t,s in chunks),default=(0,0,None))
                    if n:
                        row["matches"].append(dict(node=c["capabilityNodeId"],offset=i,page=page,score=n))
        rows.append(row)
        save("queue-"+pid,rows)
    print(pid,Counter(x["status"] for x in rows),flush=True)
    return rows


def main():
    jobs=inputs()
    OUT.mkdir(exist_ok=True,parents=True)
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    rows=[]
    previous=Path("artifacts/prior/votes.json")
    prior={x["inputHash"]:x for x in json.loads(previous.read_text())} if previous.exists() else {}
    def worker(job):
        spec,d,pending=job
        blocked=set()
        batch=load_sections(spec,d,policies,budget,blocked)
        return batch,pool.submit(scan,spec,d,pending,policies,budget,blocked)
    queues=[]
    next_call=0
    cooling=0
    with cf.ThreadPoolExecutor(max_workers=10) as pool:
        futures=[pool.submit(worker,j) for j in jobs]
        for future in cf.as_completed(futures):
            batch,queue=future.result()
            queues.append(queue)
            for row,payload in batch:
                row["status"]="source_unavailable"
                if payload["sections"]:
                    previous=prior.get(row["inputHash"],{})
                    for name,role in [("deepseek","extractor"),("groq","critic")]:
                        old=previous.get(name,{})
                        if old.get("provider","").startswith(name+"_") and old.get("decision") in VALID:
                            row[name]=old
                            continue
                        if name=="groq":
                            budget.sleep(max(0,next_call-time.monotonic()))
                        result=r.vote(role,payload,budget)
                        if result["decision"]=="unavailable" and budget.remaining()>500 and cooling<1:
                            cooling+=1
                            budget.sleep(185)
                            result=r.vote(role,payload,budget)
                        row[name]=result
                        if name=="groq":
                            next_call=time.monotonic()+max(8,2.65*len(payload["sections"]))
                    row["status"]=r.verdict(row["deepseek"],row["groq"])
                rows.append(row)
                save("votes",rows)
                save("providers",r.get_router_telemetry())
                print("Reviewed",len(rows),row["status"],flush=True)
        urls=[x for q in queues for x in q.result()]
    summary=dict(reviews=Counter(x["status"] for x in rows),links=Counter(x["status"] for x in urls),
                 total=len(urls),published=False)
    save("summary",summary)
    print(summary)
    if len(rows)!=92 or len(urls)!=325 or any(x.get(k,{}).get("decision","unavailable")=="unavailable"
                                             for x in rows for k in ("deepseek","groq")):
        raise SystemExit("Incomplete evidence review")


if __name__=="__main__":
    main()
