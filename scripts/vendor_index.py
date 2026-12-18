"""Build a reproducible, review-only vendor index. Never emit publisher text or facts."""
import argparse
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit, unquote
import cell_research as cr
from lib.doc_discovery import read_publisher_sitemaps, extract_candidate_links, _tokenize

p = cr.p
OUT = Path("artifacts/vendor-index")
SKIP = re.compile(r"/(blogs?|case-studies|news|press|events|webinars?|careers|partners|glossary|customer-story|login|downloads?)(/|$)",re.I)
GENERIC = set("email endpoint windows macos users user device devices files file policy access application threat detection response advanced edr ai network alerts sensitive risk attacks".split())


def permitted(url, spec, policies):
    u = urlsplit(url)
    return (u.netloc in policies and policies[u.netloc].get("vendorSlug")==spec["vendor"]
            and not SKIP.search(unquote(u.path)) and cr.allowed(url,policies))


def kind(url):
    path=unquote(urlsplit(url).path.lower())
    if re.search(r"case.study|webinar|press.release|white.paper|blog/",path):
        return "lead"
    if re.search(r"solution.brief|product.brief|data.sheet",path):
        return "brief"
    return cr.source_kind(url)


def review_scope(result):
    """Apply the same scope rules to live results and archived discovery metadata."""
    valid=set()
    for d in result["documents"]:
        if d["status"] not in ("indexed","duplicate"):
            continue
        dest=d["resolved"]
        path=urlsplit(dest).path.lower()
        if dest!=d["url"] and re.fullmatch(r"/(?:[a-z]{2}(?:-[a-z]{2})?/?)?",path):
            d["status"]="generic_redirect"
        elif "support-content-notification" in path or "release-announcements" in path:
            d["status"]="announcement"
        elif d["status"]=="indexed":
            valid.add(d["url"])
    for c in result["cells"]:
        c["matches"]=[m for m in c["matches"] if m["url"] in valid]
    result["counts"]=dict(Counter(d["status"] for d in result["documents"]))
    result["matched"]=sum(bool(c["matches"]) for c in result["cells"])
    return result


def chunks(text):
    # Offsets refer to the normalized digest, not to raw HTML.
    markers=list(re.finditer(r"\[PDF page (\d+)\]",text))
    starts=[(0,None)]+[(m.end(),int(m[1])) for m in markers]
    for (offset,page),end in zip(starts,[m.start() for m in markers]+[len(text)]):
        for i in range(offset,end,480):
            s=text[i:min(i+720,end)]
            yield i,page,_tokenize(s),re.sub(r"[^a-z0-9]+"," ",s.lower()).strip()


def score(cell, tokens, normalized):
    hits=(set(cell["terms"])-GENERIC)&tokens
    phrases=[re.sub(r"[^a-z0-9]+"," ",t.lower()).strip() for t in cell["aliases"]+cell.get("functionalChecks",[])+[cell["label"]]]
    exact=any(len(t)>=6 and len(t.split())>=2 and " "+t+" " in " "+normalized+" " for t in phrases)
    if len(hits)<2 and not exact:
        return 0
    return len(hits)+5*exact


def scan(pid,spec,cells,policies,budget,live):
    urls=dict.fromkeys(spec["urls"],"seed")
    for c in cells:
        for u in c["sources"]+c["leads"]:
            urls.setdefault(u,"catalog")
    hosts={h for h,pol in policies.items() if pol["vendorSlug"]==spec["vendor"] and permitted("https://"+h+"/",spec,policies)}
    def relevant(u):
        return permitted(u,spec,policies) and re.search(spec["pattern"],unquote(urlsplit(u).path),re.I)
    if live:
        for host in sorted(hosts):
            for u,_ in read_publisher_sitemaps(host,budget=budget):
                if relevant(u):
                    urls.setdefault(u,"sitemap")
    docs=[]
    seen={}
    stopped=set()
    terms=set().union(*(set(c["terms"]) for c in cells))
    def rank(u):
        return (urls[u] not in ("seed","catalog"),kind(u)=="lead",-len(_tokenize(unquote(u))&terms),u)
    queue=sorted(urls,key=rank)
    calls=0
    while queue:
        u=queue.pop(0)
        d=dict(url=u,origin=urls[u],kind=kind(u),status="planned")
        docs.append(d)
        h=urlsplit(u).netloc
        if not permitted(u,spec,policies):
            d["status"]="policy_review"
            continue
        if not live:
            continue
        if h in stopped or calls>=28 or budget.remaining()<12:
            d["status"]="host_paused" if h in stopped else "deferred"
            continue
        calls+=1
        x=p._fetch_single_official_source(u,policies,{},budget)
        d["status"]=x["access_status"]
        if d["status"] in ("http_429","http_403"):
            stopped.add(h)
        if d["status"]!="ok":
            continue
        dest=x.get("resolved_url") or u
        if not permitted(dest,spec,policies) or x.get("content_usage")!="facts_only" or x["vendor"]!=spec["vendor"]:
            d["status"]="policy_review"
            continue
        d.update(resolved=dest,digest=x["sha256"],checked=x["checked_at"],kind=kind(dest))
        if d["digest"] in seen:
            d.update(status="duplicate",duplicateOf=seen[d["digest"]])
            continue
        seen[d["digest"]]=u
        if x.get("raw_html"):
            for link in extract_candidate_links(dest,x["raw_html"],hosts,[term for c in cells for term in c.get("functionalChecks",[c["label"]])],set(urls),max_per_source=10):
                v=link["url"]
                if v not in urls and relevant(v):
                    urls[v]="link"
                    queue.append(v)
            queue.sort(key=rank)
        if d["kind"]=="lead":
            d["status"]="discovery_only"
            continue
        d["status"]="indexed"
        for offset,page,tokens,s in chunks(x["cleaned_text"]):
            for c in cells:
                n=score(c,tokens,s)
                if n and (u not in c["matches"] or n>c["matches"][u]["score"]):
                    c["matches"][u]=dict(score=n,offset=offset,page=page,kind=d["kind"],digest=d["digest"])
    for c in cells:
        c["matches"]=[dict(url=u,**m) for u,m in sorted(c["matches"].items(),key=lambda pair:(-pair[1]["score"],pair[0]))[:5]]
    return dict(product=pid,vendor=spec["vendor"],documents=docs,cells=cells,
                counts=dict(Counter(d["status"] for d in docs)),matched=sum(bool(c["matches"]) for c in cells))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--live",action="store_true")
    parser.add_argument("--expand",action="store_true")
    args=parser.parse_args()
    specs=json.loads((p.ROOT/"config"/("vendor_expansion.json" if args.expand else "vendor_index.json")).read_text())
    plan=json.loads((cr.OUT/"plan.json").read_text())
    policies=p.load_source_policies()
    budget=p.RuntimeBudget.from_environment()
    def task(pid):
        cells=[dict(c,matches={}) for c in plan if c["productId"]==pid]
        if args.expand:
            for c in cells:
                for field in ("sources","leads"):
                    c[field]=[u for u in c[field] if re.search(specs[pid]["pattern"],unquote(urlsplit(u).path),re.I)]
        return review_scope(scan(pid,specs[pid],cells,policies,budget,args.live))
    OUT.mkdir(exist_ok=True,parents=True)
    report={}
    for result in p._collect_until_deadline(specs,task,budget):
        pid=result["product"]
        (OUT/(pid+".json")).write_text(json.dumps(result,indent=2,ensure_ascii=False))
        report[pid]=dict(cells=len(result["cells"]),matched=result["matched"],counts=result["counts"])
        print(pid,report[pid],flush=True)
    (OUT/"summary.json").write_text(json.dumps(report,indent=2))
    if set(report)!=set(specs):
        raise SystemExit("Partial vendor index")


if __name__=="__main__":
    main()
