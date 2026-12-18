"""One reviewed translation for an independently confirmed Linux-only partial claim."""
from pathlib import Path
from datetime import datetime,timezone
import json,os,re
import promote_review as gate
import cell_research as c

PID="withsecure-elements"
NODE="endpoint_security.epp_prevention.firmware_bios_kernel_integrity"
URL="https://www.withsecure.com/wp-content/uploads/2026/04/WithSecure_Elements_Endpoint_Protection_Solution_Overview.pdf"
DIGEST="54f7880795b2f90e066ded73dea25c331e0adcdfd06ed8ddac880cb438986b6c"
TR="Elements Linux Protection, çekirdekteki yetkisiz değişiklikleri algılar ve önler. Kılavuzun 6.8 ve 6.9 bölümleri BIOS veya firmware bütünlüğünü doğrulamıyor."
EN="Elements Linux Protection detects and prevents unauthorized kernel changes. Sections 6.8 and 6.9 do not establish BIOS or firmware integrity protection."


def verify(rows):
    matches=[x for x in rows if (x["product"],x["node"])==(PID,NODE)]
    if len(matches)!=1:
        raise ValueError("Missing or duplicate record")
    item=matches[0]
    if item["status"]!="manual_review" or item["checks"]!=gate.facets(NODE,""):
        raise ValueError("Review mismatch")
    for key,prefix in (("deepseek","deepseek_"),("groq","groq_")):
        a=item[key]
        if not (a["provider"].startswith(prefix) and a["url"]==URL and a["digest"]==DIGEST
                and a["supportedChecks"]==[2] and a["decision"]=="partial" and a["offset"]==42972):
            raise ValueError("Independent support missing")
    return item


def main():
    row=verify(json.loads(Path("artifacts/review/votes.json").read_text()))
    path=c.p.VERIFIED_FACTS_FILE
    data=json.loads(path.read_text())
    base=data["facts"]
    scope=c.guard.load_scoped_keys()
    if (PID,NODE) not in scope or any((x["productId"],x["capabilityNodeId"])==(PID,NODE) for x in base):
        raise ValueError("Not a vacant scoped cell")
    products=c.pe.read_products(c.p.ROOT)
    policies=c.p.load_source_policies()
    bindings=c.pe.binding_index(products,c.p.ROOT)
    if not c.allowed(URL,policies) or bindings.get(URL)!={PID}:
        raise ValueError("Unbound source")
    target=c.p._fetch_single_official_source(URL,policies,{},c.p.RuntimeBudget.from_environment(),retry_transient=False)
    if (target["access_status"]!="ok" or target["sha256"]!=DIGEST or target["content_usage"]!="facts_only"
        or target["resolved_url"]!=URL):
        raise ValueError("Source changed or unavailable")
    text=target["cleaned_text"]
    if not all(gate.anchored(text,row[k]) for k in ("deepseek","groq")):
        raise ValueError("Quote changed")
    if not all(c.p.copyright_similarity_guard(t,text) for t in (TR,EN)):
        raise ValueError("Paraphrase required")
    record=c.pe.evidence_record(target,PID,NODE,"partial",TR,EN,"extractor-critic")
    _,dropped=c.pe.sanitize_snapshot_for_publication({"facts":[record]},products,bindings,policies)
    result=c.guard.evaluate_publish_guard(base,base+[record],scope)
    Path("publication.json").write_text(json.dumps(dict(guard=result,record=record),indent=2))
    print(result["summary"])
    if dropped or not gate.passes(result,1):
        raise ValueError("Snapshot rejected")
    data.update(facts=base+[record],totalVerifiedFacts=len(base)+1,newlyPromotedInLastRun=1,
                updatedAt=datetime.now(timezone.utc).isoformat(timespec="seconds"))
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
    with open(os.environ["GITHUB_OUTPUT"],"a") as f:
        print("delta=1",file=f)


if __name__=="__main__":
    main()
