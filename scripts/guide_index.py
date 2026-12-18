"""Read-only cross-vendor administration guide index, scoped by product path."""
import json, os, re
from collections import Counter
from urllib.parse import urlsplit, unquote
from gemini_review import OUT, e, v, r, evaluate, get_router_telemetry
from targeted_retry import retry

GUIDES={
  "sophos-email-security": [
    "sophos",
    "docs.sophos.com",
    "/(?:central|fusion)/.*email",
    [
      "https://docs.sophos.com/fusion/customer/help/en-us/ManageYourProducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/Authentication/index.html",
      "https://docs.sophos.com/central/customer/help/en-us/manageyourproducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/Authentication/MessageAuthentication/index.html",
      "https://docs.sophos.com/central/customer/help/en-Us/ManageYourProducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/Authentication/MessageAuthentication/EmailSenderCheckSequence/index.html",
      "https://docs.sophos.com/central/customer/help/en-Us/ManageYourProducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/Authentication/MessageAuthentication/EmailSenderCheckDetails/index.html",
      "https://docs.sophos.com/fusion/customer/help/en-us/ManageYourProducts/EmailSecurity/EmailDMARCManager/index.html",
      "https://docs.sophos.com/central/customer/help/en-us/ManageYourProducts/EmailSecurity/EmailDMARCManager/EmailDMARCManagerConfigure/index.html",
      "https://docs.sophos.com/central/customer/help/en-us/manageyourproducts/EmailSecurity/EmailDMARCManager/EmailDMARCManagerPortal/index.html",
      "https://docs.sophos.com/central/SelfService/help/en-us/Email/EmergencyInbox/index.html",
      "https://docs.sophos.com/central/customer/help/en-us/manageyourproducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/EmailAntiMalware/index.html",
      "https://docs.sophos.com/fusion/Customer/help/en-us/ManageYourProducts/EmailSecurity/EmailPolicies/EmailSecurityPolicy/EmailAntiMalware/index.html",
      "https://docs.sophos.com/fusion/SelfService/help/en-us/Email/index.html",
      "https://docs.sophos.com/central/customer/help/en-us/ManageYourProducts/EmailSecurity/QuarantinedMessages/ManageQuarantinedMessages/index.html",
      "https://docs.sophos.com/central/customer/help/en-Us/ManageYourProducts/GlobalSettings/ProductsServices/Email/EmailSecurityUserSettings/index.html",
      "https://docs.sophos.com/central/Customer/help/en-us/ManageYourProducts/EmailSecurity/EmailDashboard/index.html"
    ]
  ],
  "safetica-dlp": [
    "safetica",
    "support.safetica.com",
    "/en/knowledge-base/",
    [
      "https://support.safetica.com/en/knowledge-base/shadow-copy",
      "https://support.safetica.com/en/knowledge-base/file-uploads-to-ai-assistants",
      "https://support.safetica.com/en/knowledge-base/data-classification-in-safetica",
      "https://support.safetica.com/en/legacy-products/how-to-set-up-sensitive-content-category",
      "https://support.safetica.com/en/knowledge-base/data-classification",
      "https://support.safetica.com/en/knowledge-base/how-to-create-data-classification",
      "https://support.safetica.com/en/knowledge-base/create-data-policies?hsLang=en",
      "https://support.safetica.com/en/knowledge-base/policies-dynamic-action",
      "https://support.safetica.com/en/legacy-products/how-to-set-up-a-sample-dlp-policy",
      "https://support.safetica.com/en/knowledge-base/safetica-11-features-for-macos",
      "https://support.safetica.com/en/legacy-products/safetica-support-for-erp-systems",
      "https://support.safetica.com/en/knowledge-base/data-discovery",
      "https://support.safetica.com/en/knowledge-base/risk-in-safetica"
    ]
  ],
  "forcepoint-dlp": [
    "forcepoint",
    "help.forcepoint.com",
    "/dlp/10",
    [
      "https://help.forcepoint.com/dlp/10.5.0/dlphelp/D4D53F72-6D36-4D3A-8219-8D8F761E6685.html",
      "https://help.forcepoint.com/dlp/10.5.0/dlphelp/B3E8968C-3243-4141-95F2-C2D600321611.html",
      "https://help.forcepoint.com/dlp/10.5.0/dlphelp/51918381-7A14-4834-9D94-B5DEE78B8D14.html",
      "https://help.forcepoint.com/dlp/10.5.0/dlphelp/7D38B089-3349-48A9-B829-CAC85137BD49.html",
      "https://help.forcepoint.com/dlp/10/dlp_deploy/2E17FECD-57F5-4A95-9D1C-BFDF00EE36D9.html",
      "https://help.forcepoint.com/dlp/10.4.0/dlphelp/help.pdf",
      "https://help.forcepoint.com/dlp/10.4.0/dlphelp/BF4F3FC4-3DE0-4681-A79E-13F490B0F8AA.html",
      "https://help.forcepoint.com/dlp/10.3.0/dlphelp/32794886-8129-4f15-ad46-1a80d77b376e.html"
    ]
  ],
  "fortinet-fortiedr": [
    "fortinet",
    "docs.fortinet.com",
    "/document/fortiedr/",
    [
      "https://docs.fortinet.com/document/fortiedr/7.0.0/administration-guide/257081/uninstalling-fortiedr-collectors",
      "https://docs.fortinet.com/document/fortiedr/7.2.3/administration-guide/840182/component-authentication",
      "https://docs.fortinet.com/document/fortiedr/7.2.3/administration-guide/235598/inventory",
      "https://docs.fortinet.com/document/fortiedr/7.0.0/administration-guide/186029/installing-fortiedr-collectors",
      "https://docs.fortinet.com/document/fortiedr/7.0.0/administration-guide/204791/requesting-and-obtaining-a-collector-installer",
      "https://docs.fortinet.com/document/fortiedr/7.0.0/administration-guide/575440/playbook-policy-actions",
      "https://docs.fortinet.com/document/fortiedr/7.2.3/administration-guide/888903"
    ]
  ],
  "fortinet-fortimail": [
    "fortinet",
    "docs.fortinet.com",
    "/document/fortimail/",
    [
      "https://docs.fortinet.com/document/fortimail/latest/administration-guide/342756/configuring-licensed-features",
      "https://docs.fortinet.com/document/fortimail/7.2.3/administration-guide/347513/configuring-resource-profiles",
      "https://docs.fortinet.com/document/fortimail/7.4.2/cli-reference/355925/mailsetting-email-continuity",
      "https://docs.fortinet.com/document/fortimail/7.4.2/administration-guide/216309/configuring-fortiguard-services",
      "https://docs.fortinet.com/document/fortimail/7.0.4/cli-reference/355925/mailsetting-storage-email-continuity",
      "https://docs.fortinet.com/document/fortimail/latest/administration-guide/907026/managing-the-quarantines",
      "https://docs.fortinet.com/document/fortimail/7.6.0/outlook-spam-submission-plugin-deployment-guide/430393/managing-spam-samples-on-fortimail"
    ]
  ],
  "one-identity-manager": [
    "one-identity",
    "docs.oneidentity.com",
    "/bundle/one-identity-manager_",
    [
      "https://docs.oneidentity.com/bundle/one-identity-manager_attestation-administration_9.2/page/sources/att/attintro.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_att-adminguide_10.1/page/guides/att/attapprovalstages.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_attestation-administration_9.2.2/page/sources/att/attpolicygroupintro.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_it-shop-administration_9.2/page/sources/itshop/itsrequestchangeofmanager.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_it-shop-administration_10.0/page/sources/itshop/itsrequestsfromexistingassignmentsintro.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_attestation-administration_9.2/page/sources/att/attattestorsmanager.htm",
      "https://docs.oneidentity.com/bundle/one-identity-manager_qer-adminguide_10.1/page/guides/emplm/qerpersorganizational.html",
      "https://docs.oneidentity.com/bundle/one-identity-manager_qer-adminguide_10.1/page/guides/emplm/qerpersmasterdata.html",
      "https://docs.oneidentity.com/bundle/one-identity-manager_connecting-to-custom-target-systems_10.0/page/sources/tsb/ctssysentassignitshop.htm"
    ]
  ],
  "kaspersky-next-edr": [
    "kaspersky",
    "support.kaspersky.com",
    "/(?:help/nextpro/|kedr-optimum/)",
    [
      "https://support.kaspersky.com/help/NextPro/1.0/en-US/147133.htm",
      "https://support.kaspersky.com/help/NextPro/1.0/en-US/231796.htm",
      "https://support.kaspersky.com/help/NextPro/1.0/en-us/123486.htm"
    ]
  ],
  "cisco-secure-email": [
    "cisco",
    "www.cisco.com",
    "/c/en/us/td/docs/security/email-threat-defense/",
    [
      "https://www.cisco.com/c/en/us/td/docs/security/email-threat-defense/release-notes/secure-email-threat-defense-release-notes.pdf"
    ]
  ]
}
HINTS={
    "email_continuity_spooling":["emergency inbox","email continuity"],
    "attachment_sandbox_detonation":["intelix","sandboxing","sandbox analysis"],
    "dmarc_dkim_enforcement":["dmarc","dkim"],
    "tamper_protection_anti_uninstall":["uninstallation password","uninstall password","uninstalling fortiedr","tamper protection"],
    "periodic_access_reviews":["attestation","recertification"],
    "data_lineage_shadow_copies":["shadow copy"],
    "network_share_copy_block":["network share","lan control","network drives"],
    "dynamic_screen_watermark_capture_block":["screen capture","print screen"],
    "entitlement_access_packages":["it shop"],
    "unallowed_app_file_access":["application groups","application control"],
    "interactive_remote_shell":["remote shell","remote terminal"],
    "automated_ransomware_rollback":["rollback","roll back"],
    "behavioral_edr_timeline":["incident graph","attack chain","alert details"],
    "hr_driven_lifecycle_workflows":["leaving date","entry date","permanent deactivation"],
    "internal_ato_lateral_email_defense":["account takeover","compromised account"],
}

def allowed(url,spec,policies):
    vendor,host,path,_=spec
    u=urlsplit(url)
    return (u.scheme=="https" and u.netloc==host and not u.fragment and
            re.match(path,unquote(u.path),re.I) and ".." not in unquote(u.path) and
            v.kind(url)!="lead" and v.permitted(url,dict(vendor=vendor),policies))

def index(pid,cells,policies,budget,blocked):
    spec=GUIDES[pid]
    vendor,host,_,seeds=spec
    base={u for c in cells for u in c["sources"]}
    q=list(dict.fromkeys(u for u in seeds+sorted(base) if allowed(u,spec,policies)))
    labels=[a for c in cells for a in c["functionalChecks"]+[c["label"]]+HINTS.get(c["capabilityNodeId"].split(".")[-1],[])]
    docs=[]
    seen=set()
    best={c["capabilityNodeId"]:[] for c in cells}
    for u in q:
        if len(docs)>=20 or host in blocked or budget.remaining()<300:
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
        if x.get("raw_html"):
            for link in v.extract_candidate_links(dest,x["raw_html"],{host},labels,set(q),max_per_source=12):
                url=link["url"]
                if url not in q and allowed(url,spec,policies):
                    q.append(url)
        d["status"]="indexed"
        body=x["cleaned_text"]
        for start,page,tokens,norm in v.chunks(body):
            for c in cells:
                node=c["capabilityNodeId"]
                n=v.score(c,tokens,norm)
                n+=6*sum(" "+h+" " in " "+norm+" " for h in HINTS.get(node.split(".")[-1],[]))
                if not n:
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
    for pid in GUIDES:
        cells=[c for c in plan if c["productId"]==pid and c["status"]!="scope_conflict"]
        inventory[pid],best=index(pid,cells,policies,budget,blocked)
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
