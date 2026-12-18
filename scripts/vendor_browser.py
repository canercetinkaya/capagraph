"""Public JS-only pages, isolated browser. Only the policy-aware GET relay has network access."""
import hashlib
import json
import re
import os
import urllib.request
import urllib.error
from pathlib import Path
from urllib.parse import urlsplit
from lib.safe_http import assert_public_https_url,SafeHttpViolationError
from lib.runtime_budget import read_response
from vendor_review import archived,POLICY_HOLD
import vendor_index as v

UA="CapagraphBot/1.0 (+https://capagraph.com/bot-policy)"
OUT=Path("artifacts/vendor-browser")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None


def eligible(u,origin,method,resource,spec,policies):
    return (spec["vendor"] not in POLICY_HOLD and method=="GET"
            and resource in ("document","script","stylesheet","fetch","xhr")
            and (resource!="document" or u==origin)
            and urlsplit(u).netloc==urlsplit(origin).netloc and v.permitted(u,spec,policies)
            and not re.search(r"/(auth|admin|account|login|logout|oauth|sign-in|private)(/|$)",urlsplit(u).path,re.I))


def render(browser,u,spec,policies,budget,cache):
    from playwright.sync_api import Error
    context=browser.new_context(service_workers="block",accept_downloads=False,user_agent=UA)
    opener=urllib.request.build_opener(NoRedirect())
    page=context.new_page()
    state=dict(externalHosts=[],requests=0,blocked=0,bytes=0,status="no_content")
    def relay(route):
        req=route.request
        url=req.url
        try:
            if state["status"] in ("http_429","http_403") or not eligible(url,u,req.method,req.resource_type,spec,policies) or state["requests"]>=45 or state["bytes"]>=12000000:
                host=urlsplit(url).hostname
                if host and host!=urlsplit(u).hostname and host not in state["externalHosts"] and len(state["externalHosts"])<10:
                    state["externalHosts"].append(host)
                state["blocked"]+=1
                return route.abort()
            state["requests"]+=1
            host=urlsplit(u).hostname
            assert_public_https_url(url,{host})
            if url not in cache:
                if not v.p.check_live_robots_txt(url,budget=budget):
                    if url==u:
                        state["status"]="robots_disallowed"
                    return route.abort()
                with opener.open(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=budget.timeout(6)) as resp:
                    body=read_response(resp,4000001,budget)
                    if len(body)>4000000:
                        return route.abort()
                    mime=resp.headers.get("Content-Type","text/plain")
                    if req.resource_type=="script" and len(cache)<80:
                        cache[url]=(mime,body)
            else:
                mime,body=cache[url]
            state["bytes"]+=len(body)
            route.fulfill(status=200,content_type=mime,body=body)
        except urllib.error.HTTPError as exc:
            if exc.code in (403,429):
                state["status"]="http_"+str(exc.code)
            route.abort()
        except (OSError,ValueError,SafeHttpViolationError,v.p.RuntimeBudgetExpired):
            route.abort()
    context.route("**/*",relay)
    text=""
    try:
        page.goto(u,wait_until="domcontentloaded",timeout=35000)
        page.wait_for_timeout(2000)
        if page.url==u and state["status"]=="no_content":
            text=" ".join(page.locator("body").inner_text(timeout=2500).split())
            if len(text)<250 or re.search("access denied|verify you are human|please sign in|just a moment|enable javascript|captcha|page not found",text,re.I):
                text=""
            else:
                state.update(status="rendered",chars=len(text),digest=hashlib.sha256(text.encode()).hexdigest())
    except Error:
        if state["status"]=="no_content":
            state["status"]="render_failed"
    finally:
        context.close()
    return state,text


def main():
    from playwright.sync_api import sync_playwright
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    OUT.mkdir(exist_ok=True,parents=True)
    rows=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chrome",headless=True,proxy={"server":"http://127.0.0.1:1"})
        for spec,d in archived():
            cache={}
            stopped=False
            for doc in d["documents"]:
                if doc["status"]!="js_only":
                    continue
                u=doc["url"]
                row=dict(url=u,product=d["product"],status="policy_hold",matches=[])
                if eligible(u,u,"GET","document",spec,policies):
                    if stopped or budget.remaining()<25:
                        row["status"]="deferred"
                    else:
                        state,text=render(browser,u,spec,policies,budget,cache)
                        row.update(state)
                        stopped=state["status"] in ("http_403","http_429")
                        if text:
                            chunks=list(v.chunks(text))
                            for c in d["cells"]:
                                score,i=max((v.score(c,t,s),i) for i,_,t,s in chunks)
                                if score:
                                    row["matches"].append(dict(node=c["capabilityNodeId"],offset=i,score=score))
                rows.append(row)
                print(d["product"],row["status"],flush=True)
                (OUT/"pages.json").write_text(json.dumps(rows,indent=2))
                if os.getenv("BROWSER_SAMPLE")=="1" and row["status"]!="policy_hold":
                    break
        browser.close()


if __name__=="__main__":
    main()
