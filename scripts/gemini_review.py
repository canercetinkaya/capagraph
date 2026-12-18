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
    result,provider=call_structured_llm(r.PROMPT+" Use an exact 40 to 120 character quote. Section and check indices start at 0. For insufficient use section 0, an empty quote and empty supportedChecks. "+v.cr.RULE,json.dumps(payload,ensure_ascii=False),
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
    archive=json.loads((ROOT/"votes.json").read_text())
    remaining=os.getenv("REVIEW_BATCH")=="remaining"
    rows=[x for x in archive if x["status"]=="insufficient"] if remaining else select(archive)
    assert len(rows)==len({(x["product"],x["node"]) for x in rows})==(92 if remaining else 27)
    specs={}
    for f in ("vendor_index","vendor_expansion"):
        specs.update(json.loads((v.p.ROOT/"config"/(f+".json")).read_text()))
    cells={(c["productId"],c["capabilityNodeId"]):c for c in json.loads((v.cr.OUT/"plan.json").read_text())}
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    cache={}
    blocked=set()
    results=[]
    previous=Path("artifacts/first/votes.json")
    saved={(x["product"],x["node"]):x for x in json.loads(previous.read_text())} if previous.exists() else {}
    good={"direct","partial","insufficient"}
    OUT.mkdir(parents=True,exist_ok=True)
    e.OUT=OUT
    for old in rows:
        pid,node=old["product"],old["node"]
        c=cells[pid,node]
        assert c["functionalChecks"]==old["checks"] and c["label"]==old["label"]
        prior=saved.get((pid,node),{})
        if prior and any(prior[k]!=old[k] for k in ("sources","checks","label")):
            raise ValueError("Changed evidence")
        a=prior.get("deepseek",{})
        b=prior.get("gemini",{})
        reuse_a=a.get("provider","").startswith("deepseek_") and a.get("decision") in good
        reuse_b=b.get("provider","").startswith("google_") and b.get("decision") in good
        if reuse_a and reuse_b:
            results.append(prior)
            continue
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
            for attempt in range(3):
                if not reuse_a:
                    a=evaluate(payload,budget,False)
                    reuse_a=a["decision"] in good
                if not reuse_b:
                    if attempt==0 and prior and len(sections)>1:
                        individual=[evaluate(dict(payload,sections=[s]),budget,True) for s in sections]
                        row["sectionReviews"]=individual
                        if all(x["decision"]=="insufficient" for x in individual):
                            b=dict(provider=individual[0]["provider"],decision="insufficient",reason="missing")
                        else:
                            b=evaluate(payload,budget,True)
                    else:
                        b=evaluate(payload,budget,True)
                    reuse_b=b["decision"] in good
                if reuse_a and reuse_b:
                    break
                if attempt<2:
                    budget.sleep(9)
                    payload=dict(payload,formatHint="Include a zero-based integer section and exact verbatim quote for positive claims. Respond in JSON only.")
            row.update(deepseek=a,gemini=b,status=r.verdict(a,b))
        results.append(row)
        e.save("votes",results)
        e.save("providers",get_router_telemetry())
        print(len(results),row["status"],row.get("gemini",{}).get("provider"),flush=True)
    e.save("votes",results)
    missing=sum(any(x.get(k,{}).get("decision","unavailable")=="unavailable" for k in ("deepseek","gemini")) for x in results)
    e.save("summary",dict(cells=len(results),urls=len({s["url"] for x in results for s in x["sources"]}),refetched=len(cache),missing=missing,decisions=Counter(x["status"] for x in results),published=False))
    if missing:
        raise SystemExit("Incomplete independent review")


if __name__=="__main__":
    main()
