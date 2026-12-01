#!/usr/bin/env python3
"""
Capagraph v5 — Full-capacity atomic capability generator.

Reads:
  db/ontology_v1.json                  (12 domains · 30 subcategories · 195 atomic nodes)
  db/microsoft_official_skus_index.json (620 official SKUs · 796 Service Plans, Microsoft CSV)

Writes:
  src/data/subfeatures.generated.ts

Support levels are derived from REAL Service Plan membership of each official
base/add-on SKU in Microsoft's "Product names and service plan identifiers for
licensing" CSV. Where the CSV is silent (licensing rules, 3rd-party-only
capabilities, separately sold Microsoft SKUs), explicit and documented rules are
applied and labelled with a provenance tag so the UI can show *why* a value is
what it is. Run: python3 scripts/generate_ontology_subfeatures.py
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ONTOLOGY = ROOT / "db" / "ontology_v1.json"
SKU_INDEX = ROOT / "db" / "microsoft_official_skus_index.json"
OUT = ROOT / "src" / "data" / "subfeatures.generated.ts"

BASE_PLANS = {
    "m365-f1": "M365_F1_COMM",
    "m365-f3": "SPE_F1",  # Microsoft CSV: SPE_F1 == "Microsoft 365 F3"
    "o365-e1": "STANDARDPACK",
    "m365-bp": "SPB",
    "m365-e3": "SPE_E3",
    "m365-e5": "SPE_E5",
    "m365-e7": "MICROSOFT_365_E7",
}

ADDONS = {
    "purview-suite": "INFORMATION_PROTECTION_COMPLIANCE",
    "defender-suite": "IDENTITY_THREAT_PROTECTION",
    "entra-suite": "Microsoft_Entra_Suite_Step_Up_for_Microsoft_Entra_ID_P2",
    "intune-suite": "Microsoft_Intune_Suite",
    "teams-phone": "MCOEV",
    "power-bi-pro": "POWER_BI_PRO",
    "m365-copilot": "Microsoft_365_Copilot",
}
# Purview Suite is sold in three eligibility variants (E3 / Frontline / Business Premium)
ADDON_EXPANSION = {"purview-suite": ["purview-suite", "purview-suite-flw", "purview-suite-bp"]}

# Equivalent CSV Service Plan codes per ontology hint -> (code, level)
ALIASES: dict[str, list[tuple[str, str]]] = {
    "MDE_LITE": [("MDE_LITE", "full"), ("WINDEFATP", "full"), ("MDE_SMB", "full")],
    "WINDEFATP": [("WINDEFATP", "full"), ("MDE_SMB", "partial")],
    "AAD_PREMIUM": [("AAD_PREMIUM", "full"), ("AAD_PREMIUM_P2", "full")],
    "ADALLOM_S_STANDALONE": [
        ("ADALLOM_S_STANDALONE", "full"),
        ("ADALLOM_S_O365", "partial"),
        ("ADALLOM_S_DISCOVERY", "partial"),
    ],
    "ADALLOM_S_O365": [("ADALLOM_S_STANDALONE", "full"), ("ADALLOM_S_O365", "full"), ("ADALLOM_S_DISCOVERY", "partial")],
    "ENTRA_PRIVATE_ACCESS": [("Entra_Premium_Private_Access", "full")],
    "ENTRA_INTERNET_ACCESS": [("Entra_Premium_Internet_Access", "full")],
    "ENTRA_ID_GOVERNANCE": [("Entra_Identity_Governance", "full")],
    "VERIFIED_ID": [("Verifiable_Credentials_Service_Request", "full")],
    "COMMUNICATIONS_COMPLIANCE": [("COMMUNICATIONS_COMPLIANCE", "full"), ("MICROSOFT_COMMUNICATION_COMPLIANCE", "full")],
    "COPILOT_STUDIO": [("COPILOT_STUDIO_IN_COPILOT_FOR_M365", "partial"), ("POWER_VIRTUAL_AGENTS_O365_P3", "partial")],
    "EXCHANGEENTERPRISE": [("EXCHANGE_S_ENTERPRISE", "full"), ("EXCHANGE_S_ARCHIVE_ADDON", "full")],
    "EXCHANGE_S_FOUNDATION": [
        ("EXCHANGE_S_FOUNDATION", "full"),
        ("EXCHANGE_S_STANDARD", "full"),
        ("EXCHANGE_S_ENTERPRISE", "full"),
        ("EXCHANGE_S_DESKLESS", "full"),
    ],
    "EXCHANGE_S_ENTERPRISE": [
        ("EXCHANGE_S_ENTERPRISE", "full"),
        ("EXCHANGE_S_STANDARD", "full"),
        ("EXCHANGE_S_DESKLESS", "partial"),
    ],
    "FLOW_O365_P2": [
        ("FLOW_O365_P1", "full"),
        ("FLOW_O365_P2", "full"),
        ("FLOW_O365_P3", "full"),
        ("FLOW_O365_S1", "full"),
    ],
    "INTUNE_A": [("INTUNE_A", "full"), ("INTUNE_SMBIZ", "full")],
    "M365_COPILOT_CHAT": [("Bing_Chat_Enterprise", "full"), ("M365_COPILOT_BUSINESS_CHAT", "full")],
    "Microsoft_365_Copilot": [("M365_COPILOT_APPS", "full"), ("M365_COPILOT_BUSINESS_CHAT", "full")],
    "OFFICESUBSCRIPTION": [("OFFICESUBSCRIPTION", "full"), ("OFFICE_BUSINESS", "full")],
    "SHAREPOINTENTERPRISE": [
        ("SHAREPOINTENTERPRISE", "full"),
        ("SHAREPOINTSTANDARD", "full"),
        ("SHAREPOINTDESKLESS", "partial"),
    ],
    "WINDOWSAUTOPATCH": [("Windows_Autopatch", "full"), ("WINDOWSUPDATEFORBUSINESS_DEPLOYMENTSERVICE", "partial")],
    "WIN10_PRO_ENT_SUB": [("WIN10_PRO_ENT_SUB", "full"), ("WIN10_ENT_LOC_F1", "partial"), ("WINBIZ", "partial")],
    "TVM_PREMIUM": [("WINDEFATP", "partial")],
    "MIP_S_CLP2": [("MIP_S_CLP2", "full")],
    "CLIPCHAMP": [("CLIPCHAMP", "full")],
}
# Group-specific alias extensions (semantics differ per group)
GROUP_ALIASES: dict[str, dict[str, list[tuple[str, str]]]] = {
    # DLP for Exchange/SharePoint/OneDrive ships in Business Premium as BPOS_S_DlpAddOn
    "cloud_dlp": {"MIP_S_CLP1": [("MIP_S_CLP1", "full"), ("BPOS_S_DlpAddOn", "full")]},
    # Manual labels / RMS ship with Azure Information Protection P1 (RMS_S_PREMIUM)
    "information_protection_mpip": {"MIP_S_CLP1": [("MIP_S_CLP1", "full"), ("RMS_S_PREMIUM", "full")]},
    "archiving_ediscovery_audit": {
        "EXCHANGEENTERPRISE": [
            ("EXCHANGE_S_ENTERPRISE", "full"),
            ("EXCHANGE_S_ARCHIVE_ADDON", "full"),
            ("PURVIEW_DISCOVERY", "full"),
        ]
    },
    "client_runtime_rights": {
        "OFFICESUBSCRIPTION": [
            ("OFFICESUBSCRIPTION", "full"),
            ("OFFICE_BUSINESS", "full"),
            ("OFFICE_SHARED_COMPUTER_ACTIVATION", "full"),
        ]
    },
}

INTUNE_SUITE_CODES = {
    "thirdparty_app_patch_catalog": "Intune_AdvancedEA",
    "endpoint_experience_analytics": "Intune_AdvancedEA",
    "rbac_helpdesk_remote_control": "REMOTE_HELP",
    "endpoint_privilege_elevation": "Intune-EPM",
    "cloud_pki_scep_certificates": None,  # Cloud PKI is part of Intune Suite but absent from the CSV
}

ALL7 = list(BASE_PLANS)
NONE7 = {p: "none" for p in ALL7}


def lv(**kw: str) -> dict[str, str]:
    d = dict(NONE7)
    for k, v in kw.items():
        d[{"f1": "m365-f1", "f3": "m365-f3", "e1": "o365-e1", "bp": "m365-bp", "e3": "m365-e3", "e5": "m365-e5", "e7": "m365-e7"}[k]] = v
    return d


def sep(tr: str, en: str) -> dict[str, str]:
    return {"tr": tr, "en": en}


# Explicit rules where the official CSV is silent. provenance: rule | third_party | separate_sku
OVERRIDES: dict[str, dict] = {
    # --- AI ---
    "web_grounded_enterprise_chat": {"support": {p: "full" for p in ALL7}, "provenance": "rule",
        "note": sep("Microsoft 365 Copilot Chat, Entra hesabı olan tüm ticari kullanıcılara ücretsiz sunulur.",
                    "Microsoft 365 Copilot Chat is available at no extra cost to all commercial Entra users.")},
    "payg_metered_agent_consumption": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Copilot Studio PAYG / Kredi Paketi (Azure faturalı)", "Copilot Studio PAYG / credit packs (Azure-billed)")},
    "prompt_injection_shield": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Azure AI Content Safety / Defender for Cloud AI", "Azure AI Content Safety / Defender for Cloud AI")},
    "ai_hallucination_groundedness": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Azure AI Foundry Groundedness Detection", "Azure AI Foundry groundedness detection")},
    "sharepoint_restricted_search": {"support": lv(e3="partial", e5="partial", bp="partial", e7="full"), "addons": ["m365-copilot"], "provenance": "rule",
        "note": sep("SharePoint Advanced Management, Microsoft 365 Copilot lisansıyla birlikte etkinleşir; Restricted SharePoint Search tüm planlarda yapılandırılabilir.",
                    "SharePoint Advanced Management is unlocked with Microsoft 365 Copilot; Restricted SharePoint Search is configurable on all plans.")},
    # --- Endpoint ---
    "device_network_isolation": {"provenance": "rule",
        "note": sep("Manuel ağ izolasyonu Defender for Business ve Defender for Endpoint Plan 1/2’de kullanılabilir. İşletim sistemi ve sürüm koşulları eyleme göre değişir.",
                    "Manual network isolation is available in Defender for Business and Defender for Endpoint Plans 1 and 2. Operating system and version requirements vary by action.")},
    "interactive_remote_shell": {"provenance": "rule",
        "note": sep("Defender for Business, Live Response sunar. Sunucu Live Response ve imzasız betik çalıştırma ayarları bu pakette bulunmaz. Tam kapsam için Defender for Endpoint Plan 2 gerekir.",
                    "Defender for Business provides Live Response. Server Live Response and unsigned script execution settings are unavailable in this plan. Defender for Endpoint Plan 2 provides the full scope.")},
    "workstation_edr": {"provenance": "rule",
        "note": sep("Defender for Business temel EDR özellikleri sunar. Defender for Endpoint Plan 2, kapsamı platforma göre değişen ek EDR özellikleri sunar.",
                    "Defender for Business provides core EDR. Defender for Endpoint Plan 2 adds EDR capabilities that vary by operating system.")},
    "server_edr": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Defender for Servers / Defender for Endpoint sunucu lisansı / Defender for Business servers",
                        "Defender for Servers / Defender for Endpoint server license / Defender for Business servers"),
        "note": sep("Windows ve Linux sunucular için Microsoft 365 kullanıcı lisansına ek olarak ayrı sunucu lisansı gerekir.",
                    "License Windows and Linux servers separately from Microsoft 365 user subscriptions.")},
    "mobile_threat_defense": {"provenance": "rule",
        "note": sep("Android ve iOS mobil tehdit koruması, Defender for Endpoint Plan 1/2 ve Defender for Business kapsamındadır. Platforma özgü özellik ve kayıt koşulları geçerlidir.",
                    "Android and iOS mobile threat defense is available with Defender for Endpoint Plans 1 and 2 and Defender for Business. Platform-specific capabilities and enrollment requirements apply.")},
    "automated_ransomware_rollback": {"support": dict(NONE7), "provenance": "third_party"},
    "managed_mdr_overwatch": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Defender Experts for XDR (ayrı hizmet)", "Microsoft Defender Experts for XDR (separate service)")},
    "cloud_workload_container_edr": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Defender for Containers / Defender for Cloud (Azure PAYG)", "Microsoft Defender for Containers / Defender for Cloud (Azure PAYG)")},
    "ot_iot_network_sensor": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Defender for IoT (ayrı OT/IoT sensör lisansı)", "Microsoft Defender for IoT (separate OT/IoT sensor license)")},
    "automated_patch_remediation": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Defender Vulnerability Management zafiyet tespiti ve önceliklendirme yapar; otomatik yamalama/sanal yamalama (IPS) için Intune veya 3. parti gerekir.",
                    "Defender Vulnerability Management detects and prioritizes CVEs; automated or virtual patching requires Intune or a 3rd-party tool.")},
    "realtime_cve_inventory": {"support": lv(bp="partial", e5="partial", e7="partial"), "provenance": "separate_sku", "addons": ["defender-suite"],
        "separate": sep("Defender Vulnerability Management Add-on (premium kapsam)", "Defender Vulnerability Management add-on (premium scope)")},
    "security_baseline_cis_benchmark": {"support": lv(e5="partial", e7="partial"), "provenance": "separate_sku",
        "separate": sep("Defender Vulnerability Management Add-on", "Defender Vulnerability Management add-on")},
    "certificate_browser_ext_inventory": {"support": lv(e5="partial", e7="partial"), "provenance": "separate_sku",
        "separate": sep("Defender Vulnerability Management Add-on", "Defender Vulnerability Management add-on")},
    # --- Email ---
    "api_inline_deployment_modes": {"support": dict(NONE7), "provenance": "third_party"},
    "dmarc_dkim_enforcement": {"support": {**{p: "partial" for p in ALL7}}, "provenance": "rule",
        "note": sep("Exchange Online DKIM imzalama ve DMARC politikası uygular; barındırılan DMARC raporlama/analiz servisi içermez.",
                    "Exchange Online signs DKIM and honours DMARC; no hosted DMARC reporting/analytics service.")},
    "outbound_misdirected_email_guard": {"support": dict(NONE7), "provenance": "third_party"},
    "email_continuity_spooling": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Microsoft 365 bağımsız acil durum e-posta süreklilik kuyruğu (outage spooling) sunmaz; 3. parti SEG/continuity gerekir.",
                    "Microsoft 365 does not include an independent emergency email continuity spooler; requires a 3rd-party SEG/continuity service.")},
    # --- Identity ---
    "nonhuman_workload_identity_iam": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Entra Workload ID Premium", "Microsoft Entra Workload ID Premium")},
    "b2c_customer_external_ciam": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Entra External ID (ayrı MAU faturalandırması)", "Microsoft Entra External ID (separate MAU billing)")},
    "remote_browser_isolation_rbi": {"support": dict(NONE7), "provenance": "third_party"},
    "vaulted_server_session_pam": {"support": dict(NONE7), "provenance": "third_party"},
    "decentralized_verified_id": {"addons": ["entra-suite"]},
    # --- Collaboration ---
    "live_captions_translation": {"support": {p: "partial" for p in ALL7}, "provenance": "separate_sku",
        "separate": sep("Teams Premium (canlı çeviri altyazı)", "Teams Premium (live translated captions)"),
        "note": sep("Canlı altyazı tüm Teams planlarında; çevirili altyazı Teams Premium gerektirir.",
                    "Live captions on all Teams plans; translated captions require Teams Premium.")},
    "custom_branded_lobby_meetings": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Teams Premium", "Teams Premium")},
    "watermarked_encrypted_meetings": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Teams Premium", "Teams Premium")},
    "conference_room_pro_mgmt": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Teams Rooms Pro (oda/cihaz lisansı)", "Teams Rooms Pro (per-room device licence)")},
    "pstn_dialin_audio_conf": {"support": lv(e1="partial", bp="partial", e3="partial", e5="full", e7="full"), "provenance": "rule",
        "note": sep("E5/E7 tam Audio Conferencing içerir; E1/BP/E3 için ücretsiz 'yalnızca dial-in' sürümü sunulur.",
                    "E5/E7 include full Audio Conferencing; E1/BP/E3 get the free dial-in-only edition.")},
    "modular_collaborative_workspaces": {"support": lv(f1="partial", f3="partial", e1="full", bp="full", e3="full", e5="full", e7="full"), "provenance": "rule",
        "note": sep("Loop bileşenleri tüm Teams/Outlook planlarında; tam Loop çalışma alanları ticari Enterprise/Business planlarında.",
                    "Loop components in all Teams/Outlook plans; full Loop workspaces on commercial Enterprise/Business plans.")},
    # Entra ID P2 includes baseline access reviews / entitlement mgmt; full IGA needs Entra ID Governance
    "hr_driven_lifecycle_workflows": {"support": lv(e5="partial", e7="full"), "addons": ["entra-suite"], "provenance": "rule"},
    "entitlement_access_packages": {"support": lv(e5="partial", e7="full"), "addons": ["entra-suite"], "provenance": "rule"},
    "periodic_access_reviews": {"support": lv(e5="partial", e7="full"), "addons": ["entra-suite"], "provenance": "rule"},
    "phishing_resistant_passkeys": {"support": lv(f1="full", f3="full", e1="partial", bp="full", e3="full", e5="full", e7="full"), "provenance": "rule",
        "note": sep("Passkey/FIDO2 kaydı Entra ID Free'de de yapılabilir; Koşullu Erişim kimlik doğrulama gücü P1 gerektirir.",
                    "Passkey/FIDO2 registration works on Entra ID Free; Conditional Access authentication strength needs P1.")},
    # Teams chat DLP ships with Business Premium's DLP (BPOS_S_DlpAddOn) and E5-class compliance
    "teams_chat_channel_dlp": {"support": lv(bp="full", e5="full", e7="full"), "addons": ["purview-suite"], "provenance": "rule"},
    # AIP scanner for manual-label discovery ships with Azure Information Protection P1
    "onprem_smb_nfs_scanner": {"support": lv(bp="partial", e3="partial", e5="full", e7="full"), "addons": ["purview-suite"], "provenance": "rule",
        "note": sep("AIP P1 ile tarayıcı keşif/manuel etiket; otomatik etiketleme ile tam tarama E5/Purview Suite.",
                    "AIP P1 gives scanner discovery/manual labels; automatic labelling scan needs E5/Purview Suite.")},
    # --- Voice / Contact Center ---
    "supervisor_whisper_barge": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Dynamics 365 Contact Center veya sertifikalı Teams CCaaS", "Dynamics 365 Contact Center or certified Teams CCaaS")},
    "omnichannel_acd_routing": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Dynamics 365 Contact Center veya sertifikalı Teams CCaaS", "Dynamics 365 Contact Center or certified Teams CCaaS")},
    "policy_compliance_call_recording": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Teams politika tabanlı kayıt API'si sertifikalı 3. parti kayıt çözümü gerektirir.",
                    "Teams policy-based recording requires a certified third-party recorder.")},
    "crm_screenpop_integration": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Dynamics 365 Contact Center / CCaaS entegrasyonu", "Dynamics 365 Contact Center / CCaaS integration")},
    # --- UEM / VDI ---
    "deep_apple_macos_declarative": {"support": lv(f1="partial", f3="partial", bp="partial", e3="partial", e5="partial", e7="partial"), "provenance": "rule",
        "note": sep("Intune macOS/iOS DDM yönetimini destekler; Jamf düzeyinde derin Apple iş akışları kısmidir.",
                    "Intune supports Apple DDM; Jamf-depth Apple workflows are partial.")},
    "unattended_server_ot_remote": {"support": dict(NONE7), "provenance": "third_party"},
    "external_unmanaged_customer_support": {"support": dict(NONE7), "provenance": "third_party"},
    "persistent_cloud_pc_vdi": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Windows 365 Enterprise", "Windows 365 Enterprise")},
    "multisession_pooled_vdi": {"support": lv(f3="partial", bp="partial", e3="partial", e5="partial", e7="partial"), "provenance": "rule",
        "separate": sep("Azure Virtual Desktop işlem/depolama (Azure faturalı)", "Azure Virtual Desktop compute/storage (Azure-billed)"),
        "note": sep("AVD kullanıcı erişim hakkı pakete dahildir; Azure altyapı maliyeti ayrıca ödenir.",
                    "AVD user access rights are included; Azure infrastructure is billed separately.")},
    # --- Backup ---
    "airgapped_immutable_copy": {"support": dict(NONE7), "provenance": "third_party"},
    "fast_bulk_pitr_restore": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft 365 Backup (PAYG, GB başına)", "Microsoft 365 Backup (PAYG, per GB)")},
    "granular_item_permission_restore": {"support": dict(NONE7), "provenance": "third_party"},
    "entra_id_intune_config_backup": {"support": dict(NONE7), "provenance": "third_party"},
    "byo_storage_azure_aws": {"support": dict(NONE7), "provenance": "third_party"},
    "cross_tenant_pst_export": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Microsoft 365 Backup yalnızca kiracı içi geri yükleme yapar; PST/ZIP dışa aktarım ve kiracılar arası taşıma 3. parti gerektirir.",
                    "Microsoft 365 Backup restores in-place within the tenant only; PST/ZIP export and cross-tenant restore require a 3rd-party solution.")},
    # --- BI / Low-code ---
    "personal_desktop_bi_authoring": {"support": {p: "full" for p in ALL7}, "provenance": "rule",
        "note": sep("Power BI Desktop ve Fabric (Free) kişisel rapor yazımı ücretsizdir; paylaşım Pro gerektirir.",
                    "Power BI Desktop / Fabric (Free) personal authoring is free; sharing requires Pro.")},
    "paginated_operational_reports": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Power BI Premium Per User / Fabric kapasitesi", "Power BI Premium Per User / Fabric capacity")},
    "lakehouse_unified_data_fabric": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Microsoft Fabric kapasitesi (F SKU)", "Microsoft Fabric capacity (F SKU)")},
    "relational_dataverse_backend": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Power Apps Premium", "Power Apps Premium")},
    "premium_sql_erp_connectors": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Power Automate Premium / Power Apps Premium", "Power Automate Premium / Power Apps Premium")},
    "attended_desktop_rpa": {"support": {p: "partial" for p in ALL7}, "provenance": "separate_sku",
        "separate": sep("Power Automate Premium (tam RPA)", "Power Automate Premium (full RPA)"),
        "note": sep("Power Automate for desktop Windows'ta ücretsizdir; bulut tetiklemeli RPA Premium gerektirir.",
                    "Power Automate for desktop is free on Windows; cloud-triggered RPA needs Premium.")},
    "unattended_rpa_bots": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Power Automate Process (bot başına)", "Power Automate Process (per bot)")},
    "process_task_mining": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Power Automate Process Mining", "Power Automate Process Mining")},
    # --- eSign / Work mgmt ---
    "simple_internal_approval_sign": {"support": {p: "partial" for p in ALL7}, "provenance": "rule",
        "note": sep("Teams Onaylar (Approvals) uygulaması tüm planlarda; SharePoint eSignature PAYG faturalanır.",
                    "Teams Approvals on all plans; SharePoint eSignature is PAYG-billed.")},
    "qualified_global_esignature": {"support": dict(NONE7), "provenance": "third_party"},
    "identity_verified_kyc_signing": {"support": dict(NONE7), "provenance": "third_party"},
    "contract_redlining_clm": {"support": dict(NONE7), "provenance": "third_party"},
    "pdf_pro_editing_redaction": {"support": dict(NONE7), "provenance": "third_party"},
    "agile_sprint_issue_tracking": {"support": dict(NONE7), "provenance": "third_party"},
    "gantt_portfolio_resource": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Planner Plan 3 / Project Plan 3", "Planner Plan 3 / Project Plan 3")},
    "financial_project_portfolio": {"support": dict(NONE7), "provenance": "separate_sku", "separate": sep("Planner Plan 5 / Project Plan 5", "Planner Plan 5 / Project Plan 5")},
    "diagramming_architecture_canvas": {"support": lv(f3="partial", e1="partial", bp="partial", e3="partial", e5="partial", e7="partial"), "provenance": "separate_sku",
        "separate": sep("Visio Plan 2 (masaüstü)", "Visio Plan 2 (desktop)"),
        "note": sep("Visio web temel düzenleme M365 ticari planlarına dahildir; masaüstü Visio ayrı lisanstır.",
                    "Visio in Microsoft 365 (web, basic) is included; desktop Visio is licensed separately.")},
    # --- Data security gaps ---
    "linux_endpoint_dlp": {"support": dict(NONE7), "provenance": "third_party"},
    "offline_partial_fingerprint": {"support": dict(NONE7), "provenance": "third_party"},
    "onprem_sql_db_scanner": {"support": dict(NONE7), "provenance": "third_party"},
    "icap_web_proxy_dlp": {"support": dict(NONE7), "provenance": "third_party"},
    "non_office_cad_archive_labeling": {"support": dict(NONE7), "provenance": "third_party"},
    "dynamic_screen_watermark_capture_block": {"support": dict(NONE7), "provenance": "third_party"},
    "multicloud_datalake_auto_remediation": {"support": dict(NONE7), "provenance": "third_party"},
    "offline_ondevice_ai_autonomy": {"support": dict(NONE7), "provenance": "third_party"},
    "airgapped_onprem_edr_console": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Microsoft Defender for Endpoint tamamen bulut tabanlıdır; tamamen on-premises / air-gapped yönetim konsolu sunmaz.",
                    "Microsoft Defender for Endpoint is cloud-managed only; does not offer a fully air-gapped on-premises management console.")},
    "deception_honeypot_traps": {"support": dict(NONE7), "provenance": "third_party"},
    "multichannel_saas_collab_protection": {"support": dict(NONE7), "provenance": "third_party"},
    "internal_ato_lateral_email_defense": {"support": lv(e5="partial", e7="partial"), "addons": ["defender-suite"], "provenance": "rule",
        "note": sep("Defender for Office 365 + Entra ID Protection temel hesap ele geçirme tespiti sunar; 3. parti ICES çözümleri derin davranışsal iç e-posta grafiği uygular.",
                    "Defender for Office 365 + Entra ID Protection offer baseline ATO detection; 3rd-party ICES tools add deep behavioral internal email graphs.")},
    "vendor_independent_multicloud_idp": {"support": dict(NONE7), "provenance": "third_party",
        "note": sep("Microsoft'tan bağımsız çoklu bulut kimlik düzlemi (tek üretici bağımlılığını önleme) için 3. parti IdP gerekir.",
                    "A Microsoft-independent multi-cloud identity plane (avoiding single-vendor lock-in) requires a 3rd-party IdP.")},
    "ephemeral_zsp_multicloud_pam": {"support": dict(NONE7), "provenance": "third_party"},
    "converged_sdwan_branch_sase": {"support": dict(NONE7), "provenance": "third_party"},
    "cleanroom_malware_scanned_restore": {"support": dict(NONE7), "provenance": "third_party"},
    "multisaas_unified_backup": {"support": dict(NONE7), "provenance": "third_party"},
    "data_lineage_shadow_copies": {"support": dict(NONE7), "provenance": "separate_sku",
        "separate": sep("Microsoft Purview DSPM / 3. Parti DSPM", "Microsoft Purview DSPM / 3rd-party DSPM")},
    "smtp_mta_gateway_dlp": {"support": dict(NONE7), "provenance": "third_party"},
    "network_span_tap_appliance": {"support": dict(NONE7), "provenance": "third_party"},
    "multicloud_dspm_discovery": {"support": lv(e5="partial", e7="partial"), "addons": ["purview-suite"], "provenance": "rule",
        "note": sep("Purview DSPM Microsoft 365 ve seçili bulut kaynaklarını kapsar; tam çoklu bulut DSPM kısmidir.",
                    "Purview DSPM covers Microsoft 365 and selected cloud sources; full multicloud DSPM is partial.")},
    # --- Licensing rules (kind=rule: badge means 'rule applies') ---
    "frontline_screen_size_limit": {"kind": "rule", "support": lv(f1="full", f3="full"), "provenance": "rule",
        "note": sep("F1/F3 kullanıcıları masaüstü Office yükleyemez; 10.9 inç üstü ekranlarda yalnızca web uygulamaları.",
                    "F1/F3 users cannot install desktop Office; on screens over 10.9 in only web apps.")},
    "onprem_server_cal_equivalency": {"support": lv(e3="full", e5="full", e7="full"), "provenance": "rule",
        "note": sep("M365 E3/E5 Enterprise CAL Suite eşdeğeri sunucu erişim hakkı içerir.",
                    "M365 E3/E5 include Enterprise CAL Suite-equivalent server access rights.")},
    "smb_300_cumulative_cap": {"kind": "rule", "support": lv(bp="full"), "provenance": "rule",
        "note": sep("Business planları kiracı başına toplam 300 kullanıcıyla sınırlıdır; üzeri Enterprise planı gerektirir.",
                    "Business plans are capped at 300 users per tenant in total; above that requires Enterprise.")},
    "base_prerequisite_enforcement": {"kind": "rule", "support": {p: "full" for p in ALL7}, "provenance": "rule",
        "note": sep("Her eklenti yalnızca uygun ana paket üzerine eklenebilir (örn. Purview Suite → E3).",
                    "Each add-on can only be stacked on an eligible base plan (e.g. Purview Suite → E3).")},
    "tenant_wide_entitlement_rule": {"kind": "rule", "support": {p: "full" for p in ALL7}, "provenance": "rule",
        "note": sep("Kiracı düzeyi güvenlik/uyumluluk hizmetinden faydalanan her kullanıcı lisanslanmalıdır.",
                    "Every user benefiting from a tenant-level security/compliance service must be licensed.")},
    "mca_nce_cancellation_window": {"kind": "rule", "support": {p: "full" for p in ALL7}, "provenance": "rule",
        "note": sep("New Commerce (NCE) aboneliklerinde iptal/azaltma yalnızca ilk 7 gün (168 saat) içinde yapılabilir.",
                    "New Commerce (NCE) subscriptions can be cancelled/reduced only within the first 7 days (168 hours).")},
}

CURATED_REF = {
    "email_dlp": "sf-exo-spo-onedrive-dlp", "sharepoint_onedrive_dlp": "sf-exo-spo-onedrive-dlp",
    "teams_chat_channel_dlp": "sf-teams-chat-realtime-dlp", "exact_data_match_edm": "sf-exact-data-match-edm",
    "windows_agentless_dlp": "sf-endpoint-usb-print-browser-dlp", "macos_endpoint_dlp": "sf-endpoint-usb-print-browser-dlp",
    "usb_removable_block": "sf-endpoint-usb-print-browser-dlp", "printer_clipboard_block": "sf-endpoint-usb-print-browser-dlp",
    "browser_upload_restriction": "sf-endpoint-usb-print-browser-dlp",
    "onprem_smb_nfs_scanner": "sf-onprem-smb-scanner-ocr", "cloud_ocr_inspection": "sf-onprem-smb-scanner-ocr",
    "network_span_tap_appliance": "sf-hardware-span-icap-dlp", "icap_web_proxy_dlp": "sf-hardware-span-icap-dlp",
    "manual_sensitivity_labels": "sf-manual-sensitivity-labels",
    "client_auto_labeling": "sf-auto-labeling-client-service", "service_at_rest_auto_labeling": "sf-auto-labeling-client-service",
    "insider_exfiltration_scoring": "sf-insider-risk-adaptive", "adaptive_protection_dlp": "sf-insider-risk-adaptive",
    "inline_prompt_dlp_block": "sf-copilot-inline-prompt-dlp", "oversharing_dspm_ai": "sf-dspm-for-ai-oversharing",
    "ngav_malware_prevention": "sf-mde-p1-ngav-asr", "attack_surface_reduction": "sf-mde-p1-ngav-asr",
    "behavioral_edr_timeline": "sf-mde-p2-edr-hunting-live",
    "advanced_threat_hunting_query": "sf-mde-p2-edr-hunting-live",
    "native_xdr_incident_correlation": "sf-xdr-mdi-mcas-disruption", "automatic_attack_disruption": "sf-xdr-mdi-mcas-disruption",
    "attachment_sandbox_detonation": "sf-mdo-p1-safelinks-sandbox", "time_of_click_url_protection": "sf-mdo-p1-safelinks-sandbox",
    "automated_email_remediation": "sf-mdo-p2-air-explorer", "threat_explorer_campaign_view": "sf-mdo-p2-air-explorer",
    "phishing_simulation_training": "sf-attack-simulation-training",
    "cloud_sso_oidc_saml": "sf-saml-oidc-sso-ca", "device_compliant_conditional_access": "sf-saml-oidc-sso-ca",
    "phishing_resistant_passkeys": "sf-sspr-passwordless-fido2", "self_service_password_writeback": "sf-sspr-passwordless-fido2",
    "risk_based_identity_protection": "sf-entra-p2-risk-pim", "jit_privileged_role_pim": "sf-entra-p2-risk-pim",
    "hr_driven_lifecycle_workflows": "sf-entra-id-governance-jml", "entitlement_access_packages": "sf-entra-id-governance-jml",
    "periodic_access_reviews": "sf-entra-id-governance-jml",
    "vpnless_private_app_ztna": "sf-entra-private-access-ztna", "per_app_mfa_legacy_kerberos": "sf-entra-private-access-ztna",
    "secure_web_gateway_swg": "sf-entra-internet-access-swg", "universal_tenant_restrictions": "sf-entra-internet-access-swg",
    "vaulted_server_session_pam": "sf-vaulted-pam-session-record",
    "persistent_team_channels": "sf-teams-channels-b2b", "external_b2b_shared_channels": "sf-teams-channels-b2b",
    "enterprise_mailbox_50_100gb": "sf-mailbox-50gb-100gb",
    "hd_video_screen_collab": "sf-meetings-1000-webinar", "registration_webinars_townhalls": "sf-meetings-1000-webinar",
    "pstn_dialin_audio_conf": "sf-pstn-audio-conferencing",
    "modular_collaborative_workspaces": "sf-loop-whiteboard-intranet", "enterprise_intranet_portals": "sf-loop-whiteboard-intranet",
    "per_user_1tb_cloud_drive": "sf-onedrive-1tb-5tb",
    "pbx_call_control_ivr": "sf-pbx-ivr-queues", "sbc_direct_routing_operator": "sf-direct-routing-operator",
    "deskphone_sip_gateway": "sf-sip-deskphone-mobile", "mobile_sim_unified_number": "sf-sip-deskphone-mobile",
    "supervisor_whisper_barge": "sf-omnichannel-ccaas-barge", "omnichannel_acd_routing": "sf-omnichannel-ccaas-barge",
    "zero_touch_autopilot_provisioning": "sf-autopilot-zero-touch", "mam_app_protection_byod": "sf-mam-byod-protection",
    "windows_driver_firmware_autopatch": "sf-windows-autopatch-laps", "rbac_helpdesk_remote_control": "sf-intune-remote-help",
    "endpoint_privilege_elevation": "sf-intune-epm-privilege",
    "thirdparty_app_patch_catalog": "sf-enterprise-app-catalog-pki", "cloud_pki_scep_certificates": "sf-enterprise-app-catalog-pki",
    "unattended_server_ot_remote": "sf-unattended-server-external-remote",
    "external_unmanaged_customer_support": "sf-unattended-server-external-remote",
    "airgapped_immutable_copy": "sf-airgapped-worm-backup", "fast_bulk_pitr_restore": "sf-fast-ransomware-pitr",
    "entra_id_intune_config_backup": "sf-entra-intune-config-backup", "records_disposition_review": "sf-purview-compliance-retention",
    "unlimited_autoexpanding_archive": "sf-auto-expanding-archive", "inactive_mailbox_legal_hold": "sf-inactive-mailbox-hold",
    "interactive_bi_report_sharing": "sf-pbi-report-sharing", "seeded_m365_workflow_apps": "sf-seeded-power-automate",
    "kanban_team_task_boards": "sf-planner-lists-boards", "qualified_global_esignature": "sf-qualified-esignature",
    "desktop_install_5_devices": "sf-desktop-5-devices", "shared_computer_activation_vdi": "sf-shared-computer-vdi",
    "windows_enterprise_os_stepup": "sf-windows-ent-stepup",
}

PARENT_BY_GROUP = {
    "cloud_dlp": "dlp-teams-endpoint", "endpoint_dlp": "dlp-teams-endpoint",
    "network_onprem_dlp": "dlp-onprem-network-ocr",
    "information_protection_mpip": "dlp-copilot-mip-dspm", "insider_risk_dspm": "dlp-copilot-mip-dspm",
    "enterprise_ai_assistants": "dlp-copilot-mip-dspm", "ai_security_compliance": "dlp-copilot-mip-dspm",
    "epp_prevention": "sec-edr-xdr", "edr_xdr_hunting": "sec-edr-xdr", "vulnerability_exposure": "sec-edr-xdr",
    "inbound_phish_malware": "sec-email-phish-sandbox", "email_secops_training": "sec-email-phish-sandbox",
    "workforce_iam_ca": "core-entra-sso-mfa", "iga_pam": "iam-ztna-sse-governance", "sse_ztna": "iam-ztna-sse-governance",
    "messaging_channels": "collab-chat-meetings-webinars", "video_events": "collab-chat-meetings-webinars",
    "content_storage": "collab-chat-meetings-webinars",
    "cloud_pbx": "voice-cloud-pbx", "contact_center_cc": "voice-cloud-pbx",
    "unified_endpoint_mgmt": "core-intune-mdm", "remote_epm_vdi": "uem-mdm-remote-apple",
    "immutable_saas_backup": "backup-immutable-pitr", "archiving_ediscovery_audit": "core-exchange-mailbox",
    "enterprise_bi": "bi-enterprise-analytics", "lowcode_rpa": "bi-enterprise-analytics",
    "esignature_clm": "bi-enterprise-analytics", "project_work_mgmt": "bi-enterprise-analytics",
    "client_runtime_rights": "core-office-desktop-apps", "commercial_constraints": "core-office-desktop-apps",
}
PARENT_BY_LEAF = {
    "enterprise_mailbox_50_100gb": "core-exchange-mailbox",
    "per_user_1tb_cloud_drive": "core-exchange-mailbox",
    "deep_apple_macos_declarative": "uem-mdm-remote-apple",
}

L = "https://learn.microsoft.com/en-us/"
DOC_BY_LEAF = {
    "records_disposition_review": L + "purview/disposition",
    "device_network_isolation": L + "defender-endpoint/respond-machine-alerts#isolate-devices-from-the-network",
    "interactive_remote_shell": L + "defender-endpoint/live-response",
    "workstation_edr": L + "defender-endpoint/microsoft-defender-endpoint",
    "server_edr": L + "defender-endpoint/onboard-windows-server",
    "mobile_threat_defense": L + "defender-endpoint/mtd",
}
DOC_BY_GROUP = {
    "cloud_dlp": L + "purview/dlp-learn-about-dlp",
    "endpoint_dlp": L + "purview/endpoint-dlp-learn-about",
    "network_onprem_dlp": L + "purview/deploy-scanner",
    "information_protection_mpip": L + "purview/sensitivity-labels",
    "insider_risk_dspm": L + "purview/insider-risk-management",
    "enterprise_ai_assistants": L + "copilot/microsoft-365/microsoft-365-copilot-licensing",
    "ai_security_compliance": L + "purview/ai-microsoft-purview",
    "epp_prevention": L + "defender-endpoint/microsoft-defender-endpoint",
    "edr_xdr_hunting": L + "defender-endpoint/overview-endpoint-detection-response",
    "vulnerability_exposure": L + "defender-vulnerability-management/defender-vulnerability-management",
    "inbound_phish_malware": L + "defender-office-365/mdo-about",
    "email_secops_training": L + "defender-office-365/attack-simulation-training-get-started",
    "workforce_iam_ca": L + "entra/fundamentals/licensing",
    "iga_pam": L + "entra/id-governance/licensing-fundamentals",
    "sse_ztna": L + "entra/global-secure-access/overview-what-is-global-secure-access",
    "messaging_channels": L + "office365/servicedescriptions/teams-service-description/teams-feature-comparison",
    "video_events": L + "office365/servicedescriptions/teams-service-description/teams-feature-comparison",
    "content_storage": L + "office365/servicedescriptions/sharepoint-online-service-description/sharepoint-online-service-description",
    "cloud_pbx": L + "microsoftteams/teams-add-on-licensing/microsoft-teams-add-on-licensing",
    "contact_center_cc": L + "microsoftteams/teams-contact-center",
    "unified_endpoint_mgmt": L + "mem/intune/fundamentals/licenses",
    "remote_epm_vdi": L + "mem/intune/fundamentals/intune-add-ons",
    "immutable_saas_backup": L + "microsoft-365/backup/backup-overview",
    "archiving_ediscovery_audit": L + "purview/ediscovery",
    "enterprise_bi": L + "power-bi/fundamentals/service-features-license-type",
    "lowcode_rpa": L + "power-platform/admin/pricing-billing-skus",
    "esignature_clm": L + "sharepoint/esignature-overview",
    "project_work_mgmt": L + "office365/servicedescriptions/project-online-service-description/project-online-service-description",
    "client_runtime_rights": L + "office365/servicedescriptions/office-applications-service-description/office-applications-service-description",
    "commercial_constraints": L + "partner-center/customers/new-commerce-license-based",
}


def main() -> None:
    onto = json.loads(ONTOLOGY.read_text(encoding="utf-8"))
    idx = json.loads(SKU_INDEX.read_text(encoding="utf-8"))
    by_sid = {s["stringId"]: s for s in idx["skus"]}
    plan_codes = {pid: {sp["code"] for sp in by_sid[sid]["servicePlans"]} for pid, sid in BASE_PLANS.items()}
    addon_codes = {aid: {sp["code"] for sp in by_sid[sid]["servicePlans"]} for aid, sid in ADDONS.items()}

    rank = {"none": 0, "partial": 1, "full": 2}
    items = []
    stats = {"csv": 0, "rule": 0, "third_party": 0, "separate_sku": 0}

    for n in onto["nodes"]:
        leaf = n["id"].split(".")[-1]
        group = n["group"]
        hints = n["microsoftServicePlanHints"]
        ov = OVERRIDES.get(leaf, {})
        support = dict(NONE7)
        matched: dict[str, str] = {}
        addons: list[str] = []

        for h in hints:
            alias = GROUP_ALIASES.get(group, {}).get(h) or ALIASES.get(h) or [(h, "full")]
            for pid in ALL7:
                for code, level in alias:
                    if code in plan_codes[pid] and rank[level] > rank[support[pid]]:
                        support[pid] = level
                        matched[pid] = code
            for aid, codes in addon_codes.items():
                if any(code in codes and level == "full" for code, level in alias):
                    for a in ADDON_EXPANSION.get(aid, [aid]):
                        if a not in addons:
                            addons.append(a)

        if group == "remote_epm_vdi" and leaf in INTUNE_SUITE_CODES:
            if "intune-suite" not in addons:
                addons.append("intune-suite")
        if group == "unified_endpoint_mgmt" and leaf in INTUNE_SUITE_CODES and "intune-suite" not in addons:
            addons.append("intune-suite")

        provenance = "csv" if matched else ("third_party" if not hints else "separate_sku")
        if "support" in ov:
            support = dict(ov["support"])
            matched = {}
        if "addons" in ov:
            for a in ov["addons"]:
                for x in ADDON_EXPANSION.get(a, [a]):
                    if x not in addons:
                        addons.append(x)
        provenance = ov.get("provenance", provenance)
        stats[provenance] = stats.get(provenance, 0) + 1

        primary_code = None
        for h in hints:
            if h not in ("SPB", "SPE_E3", "SPE_F1"):
                primary_code = h
                break

        item = {
            "id": "ont-" + n["id"].replace(".", "-").replace("_", "-"),
            "ontologyId": n["id"],
            "parentCapabilityId": PARENT_BY_LEAF.get(leaf, PARENT_BY_GROUP[group]),
            "domainName": n["domainName"],
            "subcategory": n["groupName"],
            "name": n["name"],
            "microsoftDocUrl": DOC_BY_LEAF.get(leaf, DOC_BY_GROUP[group]),
            "basePlanSupport": support,
            "unlockedByAddons": addons,
            "provenance": provenance,
        }
        if primary_code:
            item["servicePlanCode"] = primary_code
        if matched:
            item["matchedServicePlans"] = matched
        if ov.get("kind"):
            item["kind"] = ov["kind"]
        if ov.get("separate"):
            item["separateSku"] = ov["separate"]
        if ov.get("note"):
            item["ruleNote"] = ov["note"]
        if leaf in CURATED_REF:
            item["curatedRef"] = CURATED_REF[leaf]
        items.append(item)

    header = (
        "// AUTO-GENERATED by scripts/generate_ontology_subfeatures.py — do not edit by hand.\n"
        f"// Source: db/ontology_v1.json ({len(items)} atomic nodes) × db/microsoft_official_skus_index.json "
        f"({idx['stats']['totalOfficialSkus']} official SKUs · {idx['stats']['totalUniqueServicePlans']} Service Plans).\n"
        f"// Provenance mix: {json.dumps(stats)}\n"
        'import type { SubFeatureItem } from "./subfeatures";\n\n'
    )
    meta = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "skuIndexGeneratedAt": idx.get("generatedAt"),
        "officialCsvUrl": idx.get("officialCsvUrl"),
        "atomicNodes": len(items),
        "provenance": stats,
    }
    body = (
        f"export const ONTOLOGY_SUBFEATURE_META = {json.dumps(meta, ensure_ascii=False, indent=2)} as const;\n\n"
        f"export const ONTOLOGY_SUB_FEATURES: SubFeatureItem[] = {json.dumps(items, ensure_ascii=False, indent=1)};\n"
    )
    OUT.write_text(header + body, encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} · {len(items)} atomic capabilities · provenance {stats}")


if __name__ == "__main__":
    main()
