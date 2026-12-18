"""Targeted vendor documentation review. No publisher text or production writes."""
import json, re, os
from collections import Counter
from gemini_review import OUT, ROOT, e, v, r, evaluate, get_router_telemetry

URLS=[
  "https://support.withsecure.com/en/support-articles/how-to-uninstall-elements-agent-if-tamper-protection-feature-is-enabled/",
  "https://support.withsecure.com/en/support-articles/how-to-enable-or-disable-tamper-protection-feature-for-elements-endpoint-protection/",
  "https://support.withsecure.com/en/support-articles/how-to-create-an-elements-endpoint-protection-profile-that-blocks-all-internet-sites-except-for-selected-sites/",
  "https://support.withsecure.com/en/support-articles/how-to-allow-a-website-if-elements-web-content-control-has-blocked-it-due-to-restricted-category/",
  "https://support.withsecure.com/userguides/data/pdf/wseep_portal_adminguide_eng.pdf",
  "https://sc1.checkpoint.com/documents/Infinity_Portal/WebAdminGuides/EN/Harmony-Endpoint-Admin-Guide/CP_Check_Point_Endpoint_Security_Admin_Guide.pdf",
  "https://sc1.checkpoint.com/documents/R82/WebAdminGuides/EN/CP_R82_HarmonyEndpointWebManagement_AdminGuide/Endpoint-Security/Web-Management-Guides/Topics/analysis-and-remediation/automated-attack-analysis.html",
  "https://sc1.checkpoint.com/documents/Infinity_Portal/WebAdminGuides/EN/Harmony-Endpoint-Admin-Guide/Endpoint-Security/Admin-Guide/Topics/sending-forensics-data/forensics-data.html",
  "https://sc1.checkpoint.com/documents/HarmonyEndpoint/Endpoint_Security_Clients_for_Windows_UserGuide/Endpoint-Security/EP-Clients-Windows-User-Guide/Topics/windows-arw-bg-for-introduction/anti-ransomware-behavioral-guard-and-forensics.html",
  "https://static.fortra.com/digital-guardian/pdfs/datasheets/fta-dg-network-appliance-ds.pdf",
  "https://static.fortra.com/digital-guardian/pdfs/datasheets/dg-endpoint-dlp-ds.pdf",
  "https://www.fortra.com/resources/datasheets/fortra-policy-engine-brokers-digital-guardian-secure-collaboration-encryption",
  "https://www.darktrace.com/products/email",
  "https://www.darktrace.com/solutions/phishing",
  "https://sc1.checkpoint.com/uc/pdf/datasheets/Harmony_Endpoint-Solution_Brief-2025.pdf",
  "https://sc1.checkpoint.com/uc/pdf/datasheets/Harmony_Endpoint_Data_Sheet.pdf",
  "https://sc1.checkpoint.com/documents/R81.10/SmartEndpoint_OLH/EN/Topics-Common-for-HEP/Push-Operations.htm"
]
TARGETS=[["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.airgapped_onprem_edr_console",[14,15,16],"on.premis"],
["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.interactive_remote_shell",[14,15,16],"remote shell|remote terminal|command line"],
["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.managed_mdr_overwatch",[14,15],"managed detection|mdr"],
["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.server_edr",[14,15,6,7,16],"linux|windows server|server protection"],
["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.siem_native_streaming_connector",[14,15,7],"siem|log export"],
["checkpoint-harmony-endpoint","endpoint_security.edr_xdr_hunting.workstation_edr",[14,15,6,7,16],"macos|mac os|mac os x"],
["darktrace-email","email_collab_security.email_secops_training.dmarc_dkim_enforcement",[12,13],"dmarc|dkim"],
["darktrace-email","email_collab_security.email_secops_training.outbound_email_encryption_smime",[12,13],"outbound encryption|s/mime|secure portal|transport layer security"],
["darktrace-email","email_collab_security.inbound_phish_malware.qr_code_quishing_detection",[12,13],"qr code|quishing"],
["darktrace-email","email_collab_security.inbound_phish_malware.time_of_click_url_protection",[12,13],"time.of.click|rewrite|link rewriting"],
["digital-guardian-dlp","data_security.cloud_dlp.custom_sit_regex",[9,10],"regular expression|dictionary|dictionaries"],
["digital-guardian-dlp","data_security.cloud_dlp.document_fingerprinting",[9,10],"fingerprint"],
["digital-guardian-dlp","data_security.cloud_dlp.exact_data_match_edm",[9,10],"exact data|structured data"],
["digital-guardian-dlp","data_security.endpoint_dlp.dynamic_screen_watermark_capture_block",[10],"screen capture|watermark"],
["digital-guardian-dlp","data_security.endpoint_dlp.endpoint_evidence_collection",[9,10],"evidence|shadow copy|file capture"],
["digital-guardian-dlp","data_security.endpoint_dlp.network_share_copy_block",[10],"network share|network drive"],
["digital-guardian-dlp","data_security.endpoint_dlp.unallowed_app_file_access",[10],"application control|file access|restrict access"],
["digital-guardian-dlp","data_security.information_protection_mpip.pdf_native_label_encryption",[9,10,11],"pdf file|pdf document|encrypt"],
["digital-guardian-dlp","data_security.information_protection_mpip.rms_encryption_watermark",[10,11],"watermark|rights management"],
["withsecure-elements","endpoint_security.edr_xdr_hunting.interactive_remote_shell",[4],"remote shell|remote command|powershell"],
["withsecure-elements","endpoint_security.edr_xdr_hunting.siem_native_streaming_connector",[4],"siem|event streaming"],
["withsecure-elements","endpoint_security.epp_prevention.network_web_content_filtering",[2,3,4],"web content|browsing protection|firewall|network filtering"],
["withsecure-elements","endpoint_security.epp_prevention.tamper_protection_anti_uninstall",[0,1,4],"tamper protection|uninstall|removal password"]]

def main():
    for key in ("GROQ_API_KEY","OPENROUTER_API_KEY","GEMINI_API_KEY_3","GEMINI_API_KEYS"):
        os.environ.pop(key,None)
    os.environ.update(ENABLE_DEEPSEEK="1",DISABLE_PAID_PROVIDERS="1")
    OUT.mkdir(exist_ok=True,parents=True)
    e.OUT=OUT
    previous=json.loads((ROOT/"votes.json").read_text())
    used={(x["product"],x["node"],s["digest"],s["start"]) for x in previous for s in x["sources"]}
    plan={(c["productId"],c["capabilityNodeId"]):c for c in json.loads((v.cr.OUT/"plan.json").read_text())}
    specs={}
    for f in ("vendor_index","vendor_expansion"):
        specs.update(json.loads((v.p.ROOT/"config"/(f+".json")).read_text()))
    policies=v.p.load_source_policies()
    budget=v.p.RuntimeBudget.from_environment()
    blocked=set()
    docs={}
    access={}
    results=[]
    for pid,node,ids,pattern in TARGETS:
        if (pid,node) not in plan:
            continue
        c=plan[pid,node]
        options=[]
        for i in ids:
            url=URLS[i]
            if (pid,i) not in docs:
                x,status=e.get(url,specs[pid],policies,budget,blocked)
                access[url]=status
                docs[pid,i]=x
                e.save("access",access)
            x=docs[pid,i]
            if not x:
                continue
            for start,page,tokens,norm in v.chunks(x["cleaned_text"]):
                hits=set(re.findall(pattern,norm))
                if not hits or any((pid,node,x["sha256"])==k[:3] and abs(k[3]-start)<600 for k in used):
                    continue
                score=5*len(hits)+len(set(tokens).intersection(c["terms"]))
                options.append((score,dict(url=url,start=start,page=page,digest=x["sha256"],text=x["cleaned_text"][start:start+720])))
        sections=[]
        for _,s in sorted(options,key=lambda x:-x[0]):
            if not any(a["digest"]==s["digest"] and abs(a["start"]-s["start"])<720 for a in sections):
                sections.append(s)
            if len(sections)==4:
                break
        row=dict(product=pid,node=node,label=c["label"],checks=c["functionalChecks"],sources=[{k:w for k,w in s.items() if k!="text"} for s in sections],status="no_new_section")
        if sections:
            payload=dict(product=c["product"],feature=c["question"],checks=row["checks"],sections=sections)
            for model in ("deepseek","gemini"):
                for attempt in range(3):
                    vote=evaluate(payload,budget,model=="gemini")
                    if vote["decision"] in ("direct","partial","insufficient"):
                        break
                    if attempt<2:
                        budget.sleep(8)
                row[model]=vote
            row["status"]=r.verdict(row["deepseek"],row["gemini"])
        results.append(row)
        e.save("votes",results)
        e.save("providers",get_router_telemetry())
        print(pid,node,row["status"],flush=True)
    e.save("summary",dict(targets=len(results),access=Counter(access.values()),decisions=Counter(x["status"] for x in results),published=False))
    if not any(x["sources"] for x in results):
        raise SystemExit("No matching sources")

if __name__=="__main__":
    main()
