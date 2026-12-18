"""Temporary two-provider review of unresolved functional matches."""
from collections import Counter
import json
import os
from pathlib import Path

import resume_evidence as e
import vendor_review as r
import vendor_index as v
from lib.llm_router import call_structured_llm, get_router_telemetry

ROOT=Path("artifacts/previous")
OUT=Path("artifacts/gemini-review")


def select(rows):
    return sorted([x for x in rows if x["status"] in {"validation_failed","disagreement"}],
                  key=lambda x:x["groq"]["decision"]!="unavailable")


def evaluate(payload,budget,critic):
    # Exclude the opposite model family before dispatch and check the actual transport.
    result,provider=call_structured_llm(r.PROMPT+" "+v.cr.RULE,json.dumps(payload,ensure_ascii=False),
        role="critic" if critic else "extractor",exclude_family="deepseek" if critic else "google",budget=budget)
    if not str(provider).startswith("google_" if critic else "deepseek_"):
        return dict(provider="unavailable",decision="unavailable")
    return r.validate_vote(result,provider,payload)


def main():
    for key in ("GROQ_API_KEY","OPENROUTER_API_KEY","GEMINI_API_KEY_3","GEMINI_API_KEYS"):
        os.environ.pop(key,None)
    os.environ.update(ENABLE_DEEPSEEK="1",DISABLE_PAID_PROVIDERS="1")
    if not os.getenv("DEEPSEEK_API_KEY") or not (os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY_2")):
        raise SystemExit("DeepSeek and Gemini credentials required")
    rows=select(json.loads((ROOT/"votes.json").read_text()))
    assert len(rows)==len({(x["product"],x["node"]) for x in rows})==27
    specs={}
    for f in ("vendor_index","vendor_expansion"):
        specs.update(json.loads((v.p.ROOT/"config"/(f+".json")).read_text()))
    cells={(c["productId"],c["capabilityNodeId"]):c for c in json.loads((v.cr.OUT/"plan.json").read_text())}
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    cache={}
    blocked=set()
    results=[]
    OUT.mkdir(parents=True,exist_ok=True)
    e.OUT=OUT
    for old in rows:
        pid,node=old["product"],old["node"]
        c=cells[pid,node]
        assert c["functionalChecks"]==old["checks"] and c["label"]==old["label"]
        sections=[]
        for s in old["sources"]:
            u=s["url"]
            if (pid,u) not in cache:
                x,status=e.get(u,specs[pid],policies,budget,blocked)
                cache[pid,u]=x["cleaned_text"] if x and x["sha256"]==s["digest"] else None
            text=cache[pid,u]
            if text:
                sections.append(dict(s,text=text[s["start"]:s["start"]+1000]))
        row={k:old[k] for k in ("product","node","label","checks","sources")}
        row.update(previouslyMissing=old["groq"]["decision"]=="unavailable",status="source_changed_or_unavailable")
        if sections and len(sections)==len(old["sources"]):
            payload=dict(product=c["product"],feature=c["question"],checks=row["checks"],sections=sections)
            a=evaluate(payload,budget,False)
            b=evaluate(payload,budget,True)
            row.update(deepseek=a,gemini=b,status=r.verdict(a,b))
        results.append(row)
        e.save("votes",results)
        e.save("providers",get_router_telemetry())
        print(len(results),row["status"],row.get("gemini",{}).get("provider"),flush=True)
    missing=sum(any(x.get(k,{}).get("decision","unavailable")=="unavailable" for k in ("deepseek","gemini")) for x in results)
    e.save("summary",dict(cells=len(results),urls=len(cache),missing=missing,decisions=Counter(x["status"] for x in results),published=False))
    if missing:
        raise SystemExit("Incomplete independent review")


if __name__=="__main__":
    main()
