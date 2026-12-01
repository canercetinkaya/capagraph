#!/usr/bin/env python3
"""
Capagraph — Capability Ontology v1 Builder (scripts/build_ontology_v1.py)
Generates the ~300-node canonical capability ontology across 12 enterprise
software domains (Domain -> Subcategory -> Atomic Capability Node).
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ONTOLOGY_SPEC = [
    {
        "domain": "data_security",
        "name": {"tr": "Veri Güvenliği, DLP & Bilgi Koruması", "en": "Data Security, DLP & Information Protection"},
        "groups": [
            {
                "group": "cloud_dlp",
                "name": {"tr": "Bulut İş Yükü DLP", "en": "Cloud Workload DLP"},
                "nodes": [
                    ("email_dlp", "E-Posta İçi Hassas Veri Engelleme", "Inline Email Sensitive Data Blocking", ["MIP_S_CLP1"]),
                    ("sharepoint_onedrive_dlp", "SharePoint & OneDrive Dosya Paylaşım DLP", "SharePoint & OneDrive File Sharing DLP", ["MIP_S_CLP1"]),
                    ("teams_chat_channel_dlp", "Teams Sohbet & Kanal Gerçek Zamanlı DLP", "Real-Time Teams Chat & Channel DLP", ["MICROSOFTENDPOINTDLP"]),
                    ("custom_sit_regex", "Özel Regex & Sözlük Hassas Bilgi Türleri", "Custom Regex & Dictionary SITs", ["MIP_S_CLP1"]),
                    ("exact_data_match_edm", "Tam Veri Eşleşmesi (EDM - Milyonlarca Satır Hash)", "Exact Data Match (EDM Schema Hashing)", ["MIP_S_CLP2"]),
                    ("trainable_classifiers", "Makine Öğrenimi Eğitilebilir Sınıflandırıcılar", "ML Trainable Document Classifiers", ["MIP_S_CLP2"]),
                    ("cloud_ocr_inspection", "Bulut Depolama & E-Posta Görsel İçi OCR Tarama", "Cloud & Email Image OCR Inspection", ["MIP_S_CLP2"]),
                    ("named_entities_builtin", "Hazır Ülke/Regülasyon Kimlik & Finansal Şablonları", "Prebuilt Global PII/Financial Named Entities", ["MIP_S_CLP1"]),
                    ("document_fingerprinting", "Form Şablonu Belge Parmak İzi Eşleştirme", "Structured Form Document Fingerprinting", ["MIP_S_CLP1"]),
                    ("adaptive_policy_scopes", "Kullanıcı Özniteliğine Göre Dinamik Politika Kapsamı", "Attribute-Driven Adaptive Policy Scopes", ["MIP_S_CLP2"]),
                    ("genai_browser_prompt_dlp", "Tarayıcı Üzerinden 3. Parti GenAI (ChatGPT/Claude) Prompt & Yükleme DLP", "Inline Browser GenAI Prompt & Upload DLP", ["MICROSOFTENDPOINTDLP"]),
                ],
            },
            {
                "group": "endpoint_dlp",
                "name": {"tr": "Uç Nokta (Endpoint) DLP", "en": "Endpoint Data Loss Prevention"},
                "nodes": [
                    ("windows_agentless_dlp", "Windows Çekirdek (Ajansız) Endpoint DLP", "OS-Native Agentless Windows Endpoint DLP", ["MICROSOFTENDPOINTDLP"]),
                    ("macos_endpoint_dlp", "macOS Uç Nokta DLP Denetimi", "macOS Endpoint DLP Enforcement", ["MICROSOFTENDPOINTDLP"]),
                    ("linux_endpoint_dlp", "Linux İş İstasyonu Uç Nokta DLP", "Linux Workstation Endpoint DLP", []),
                    ("usb_removable_block", "USB & Çıkarılabilir Medya Dosya İçerik Engelleme", "Content-Aware USB & Removable Media Blocking", ["MICROSOFTENDPOINTDLP"]),
                    ("printer_clipboard_block", "Yazıcı, Pano (Clipboard) ve Ekran Görüntüsü Kısıtlama", "Print, Clipboard & Screen Capture Restriction", ["MICROSOFTENDPOINTDLP"]),
                    ("browser_upload_restriction", "Tarayıcıdan İzinsiz Bulut/Web Yükleme Engelleme", "Browser Unsanctioned Web/Cloud Upload Block", ["MICROSOFTENDPOINTDLP"]),
                    ("network_share_copy_block", "Ağ Paylaşımına (SMB) Hassas Dosya Kopyalama Kısıtı", "Sensitive Copy to Network SMB Share Block", ["MICROSOFTENDPOINTDLP"]),
                    ("unallowed_app_file_access", "Yetkisiz Masaüstü Uygulamasının Dosya Okumasını Önleme", "Restricted App File Access Blocking", ["MICROSOFTENDPOINTDLP"]),
                    ("offline_partial_fingerprint", "Çevrimdışı (Offline) Yapılandırılmamış Kısmi Parmak İzi", "Offline Unstructured Partial File Fingerprinting", []),
                    ("jit_user_justification", "Kullanıcı Gerekçeli Geçici İzin (JIT Override)", "User Business-Justification & JIT Override", ["MICROSOFTENDPOINTDLP"]),
                    ("endpoint_evidence_collection", "İhlal Anında İhlal Edilen Dosya Örneğini Kanıt Arşivine Alma", "Matched File Evidence Collection on Alert", ["MICROSOFTENDPOINTDLP"]),
                    ("dynamic_screen_watermark_capture_block", "Dinamik Ekran Filigranı & Ekran Görüntüsü / Paylaşım Engelleme", "Dynamic Screen Watermarking & Anti-Screen Capture", []),
                ],
            },
            {
                "group": "network_onprem_dlp",
                "name": {"tr": "Ağ & On-Premises Veri Keşfi", "en": "Network & On-Premises DLP"},
                "nodes": [
                    ("onprem_smb_nfs_scanner", "On-Prem SMB/NFS Dosya Sunucusu Keşif & Etiketleme", "On-Prem SMB/NFS File Share Discovery & Labeling", ["MIP_S_CLP2"]),
                    ("onprem_sql_db_scanner", "Yapılandırılmış SQL / Veritabanı Hassas Veri Keşfi", "Structured SQL / Database Sensitive Discovery", []),
                    ("icap_web_proxy_dlp", "ICAP / Web Proxy SSL Trafik İncelemesi", "ICAP / Web Proxy SSL Traffic Inspection", []),
                    ("smtp_mta_gateway_dlp", "Harici SMTP E-Posta Ağ Geçidi DLP Denetimi", "External SMTP MTA Gateway DLP", []),
                    ("network_span_tap_appliance", "Ağ Katmanı (SPAN / TAP) Paket DLP Cihazı", "Network SPAN / TAP Packet Inspection Appliance", []),
                ],
            },
            {
                "group": "information_protection_mpip",
                "name": {"tr": "Duyarlılık Etiketleri & Şifreleme", "en": "Sensitivity Labels & Encryption"},
                "nodes": [
                    ("manual_sensitivity_labels", "Kullanıcı Manuel Duyarlılık Etiketleme", "Manual User Sensitivity Labeling", ["MIP_S_CLP1"]),
                    ("default_mandatory_labeling", "Zorunlu ve Varsayılan Belge/E-Posta Etiketi", "Mandatory & Default Document/Email Labeling", ["MIP_S_CLP1"]),
                    ("client_auto_labeling", "Office Uygulama İçi Gerçek Zamanlı Otomatik Etiketleme", "In-App Real-Time Client Auto-Labeling", ["MIP_S_CLP2"]),
                    ("service_at_rest_auto_labeling", "Sunucu Tarafı (SharePoint/OneDrive) Otomatik Etiketleme", "Service-Side At-Rest Auto-Labeling", ["MIP_S_CLP2"]),
                    ("rms_encryption_watermark", "Kalıcı RMS Şifreleme & Dinamik Filigran", "Persistent Rights Encryption & Dynamic Watermarks", ["RMS_S_ENTERPRISE"]),
                    ("pdf_native_label_encryption", "PDF Dosyalarında Yerel ISO Standartlı Etiket Şifrelemesi", "Native PDF Sensitivity Label Encryption", ["MIP_S_CLP1"]),
                    ("teams_site_container_labels", "Teams Ekibi ve SharePoint Sitesi Düzeyinde Kapsayıcı Etiketi", "Teams & SharePoint Container-Level Labels", ["MIP_S_CLP1"]),
                    ("double_key_byok", "Çift Anahtarlı Şifreleme (DKE) & Müşteri Anahtarı (Customer Key)", "Double Key Encryption (DKE) & Customer Key", ["CUSTOMER_KEY"]),
                    ("non_office_cad_archive_labeling", "Office Dışı (CAD, Arşiv, Kaynak Kod) Dosya Sınıflandırma & Özel Üst Veri Etiketi", "Non-Office, CAD, Archive & Custom Metadata Classification", []),
                ],
            },
            {
                "group": "insider_risk_dspm",
                "name": {"tr": "İç Tehdit (Insider Risk) & DSPM", "en": "Insider Risk & DSPM"},
                "nodes": [
                    ("insider_exfiltration_scoring", "İstifa/Ayrılış Öncesi Veri Sızıntısı Risk Skorlaması", "Departing Employee Exfiltration Risk Scoring", ["INSIDER_RISK"]),
                    ("hr_resignation_connector", "İK Sistemi İstifa Tarihi Otomatik Sinyal Entegrasyonu", "HR Resignation Signal Connector", ["INSIDER_RISK"]),
                    ("pseudonymized_analyst_privacy", "Analist Ekranında Kullanıcı Adı Maskeleme (Anonimleştirme)", "Pseudonymized Privacy-First Case Triage", ["INSIDER_RISK"]),
                    ("adaptive_protection_dlp", "Kullanıcı Riskine Göre Dinamik DLP Sıkılaştırma", "Adaptive Protection Risk-Driven DLP", ["INSIDER_RISK"]),
                    ("communication_compliance", "İletişim Uyumluluğu (Taciz, Çıkar Çatışması, Regülasyon)", "Communication Compliance Policy Monitoring", ["COMMUNICATIONS_COMPLIANCE"]),
                    ("multicloud_dspm_discovery", "Çoklu Bulut (AWS/GCP/Azure/SaaS) Ajansız DSPM", "Agentless Multi-Cloud Data Posture (DSPM)", []),
                    ("data_lineage_shadow_copies", "Veri Soy Ağacı (Lineage), Gölge Kopya & Bayat Veri Temizliği (DSPM)", "Data Lineage, Shadow Copy & Stale Data Remediation", []),
                    ("multicloud_datalake_auto_remediation", "Çoklu Bulut Veri Gölü/DB Otomatik Yetki Daraltma (Snowflake, S3, BigQuery)", "Multi-Cloud Data Lake & DB Automated Access Remediation", []),
                ],
            },
        ],
    },
    {
        "domain": "ai_agents_governance",
        "name": {"tr": "Üretken AI, Copilot & Ajan Yönetişimi", "en": "GenAI, Copilot & Agent Governance"},
        "groups": [
            {
                "group": "enterprise_ai_assistants",
                "name": {"tr": "Kurumsal AI Asistan & Ajanlar", "en": "Enterprise AI Assistants & Agents"},
                "nodes": [
                    ("web_grounded_enterprise_chat", "Kurumsal Veri Korumalı Web Tabanlı AI Sohbet", "Enterprise Data-Protected Web AI Chat", ["M365_COPILOT_CHAT"]),
                    ("graph_grounded_work_assistant", "E-Posta, Toplantı ve Belgeler Üzerinde İçeriksel AI", "Work-Graph Grounded In-App Assistant", ["Microsoft_365_Copilot"]),
                    ("word_ppt_excel_inapp_drafting", "Word, PowerPoint ve Excel İçinde Doğrudan Üretim & Analiz", "Native Word, PowerPoint & Excel AI Generation", ["Microsoft_365_Copilot"]),
                    ("meeting_recap_action_items", "Toplantı Özeti, Konuşmacı Analizi ve Görev Çıkarımı", "AI Meeting Recap & Action Item Extraction", ["Microsoft_365_Copilot"]),
                    ("external_saas_graph_connectors", "Jira, Confluence, ServiceNow Harici Veri İndeksleme", "External SaaS Semantic Graph Connectors", ["Microsoft_365_Copilot"]),
                    ("lowcode_agent_builder", "Özel Bilgi Kaynaklı Kurumsal Ajan Tasarlama (Studio)", "Custom Knowledge Agent Studio / Builder", ["COPILOT_STUDIO"]),
                    ("autonomous_event_agents", "Olay Tetiklemeli Otonom İş Akışı Ajanları", "Event-Driven Autonomous Workflow Agents", ["AGENT_365"]),
                    ("payg_metered_agent_consumption", "Mesaj/Kredi Bazlı Esnek Tüketim (PAYG) Ajan Faturalandırması", "Metered Pay-As-You-Go Agent Consumption", ["COPILOT_STUDIO"]),
                ],
            },
            {
                "group": "ai_security_compliance",
                "name": {"tr": "AI Güvenliği, DLP & Gözlemlenebilirlik", "en": "AI Security, DLP & Observability"},
                "nodes": [
                    ("inline_prompt_dlp_block", "AI Prompt İçi Hassas Veri Gönderimini Engelleme", "Inline AI Prompt Sensitive Data Blocking", ["MICROSOFTENDPOINTDLP"]),
                    ("ai_label_inheritance_block", "Gizli Etiketli Dosyaların AI Tarafından Özetlenmesini Engelleme", "Sensitivity Label Grounding Exclusion & Inheritance", ["MIP_S_CLP2"]),
                    ("oversharing_dspm_ai", "AI Öncesi Aşırı Paylaşılmış (Overshared) Dosya Tespiti", "Pre-AI Oversharing Posture Assessment", ["INSIDER_RISK"]),
                    ("sharepoint_restricted_search", "SharePoint Kısıtlı İçerik Keşfi & Site Erişim Yönetişimi (SAM)", "SharePoint Advanced Management Oversharing Controls", ["SHAREPOINT_ADV_MGMT"]),
                    ("shadow_ai_browser_discovery", "Gölge (Shadow) AI Uygulamalarını Keşfetme & Kısıtlama", "Shadow GenAI App Discovery & Blocking", ["ADALLOM_S_O365"]),
                    ("ai_prompt_audit_ediscovery", "AI Prompt/Yanıt Kayıtlarını Saklama ve eKeşif", "AI Interaction Retention, Audit & eDiscovery", ["MIP_S_CLP2"]),
                    ("prompt_injection_shield", "Dolaylı Prompt Injection & Jailbreak Koruması", "Indirect Prompt Injection & Jailbreak Shield", []),
                    ("ai_hallucination_groundedness", "Yanıt Kaynak Doğruluk (Groundedness) Kontrol Kalkanı", "Output Groundedness & Hallucination Guardrail", []),
                    ("agent_identity_governance", "AI Ajan Kimlikleri En Az Yetki & Yaşam Döngüsü Yönetimi", "AI Agent Identity & Entitlement Governance", ["AGENT_365"]),
                ],
            },
        ],
    },
    {
        "domain": "endpoint_security",
        "name": {"tr": "Uç Nokta Güvenliği (EPP, EDR, XDR)", "en": "Endpoint Security (EPP, EDR, XDR)"},
        "groups": [
            {
                "group": "epp_prevention",
                "name": {"tr": "Önleyici Uç Nokta Koruması (EPP)", "en": "Preventive Endpoint Protection"},
                "nodes": [
                    ("ngav_malware_prevention", "Yeni Nesil Antivirüs (NGAV) & Davranışsal Engelleme", "Next-Gen Antivirus (NGAV) & Behavioral Prevention", ["MDE_LITE", "WINDEFATP"]),
                    ("fileless_memory_exploit_guard", "Dosyasız Saldırı ve Bellek İstismarı Önleme", "Fileless & Memory Exploit Prevention", ["MDE_LITE", "WINDEFATP"]),
                    ("attack_surface_reduction", "Saldırı Yüzeyi Azaltma (ASR) Kuralları", "Attack Surface Reduction (ASR) Rules", ["MDE_LITE"]),
                    ("network_web_content_filtering", "Ajan Üzerinden Zararlı IP/Domain & Web Kategori Engelleme", "Agent-Based Network & Web Content Filtering", ["MDE_LITE"]),
                    ("usb_device_control_allowlist", "Seri Numarası / Üretici Bazlı USB Cihaz Kontrolü", "Granular Hardware-ID USB Device Control", ["MDE_LITE"]),
                    ("tamper_protection_anti_uninstall", "Yerel Yönetici Tarafından Kapatılmayı Önleme (Tamper Protection)", "Anti-Tamper & Sensor Uninstall Protection", ["MDE_LITE"]),
                    ("automated_ransomware_rollback", "Fidye Yazılımı Şifrelemesini Otomatik Geri Alma (Rollback)", "Autonomous OS/VSS Ransomware Rollback", []),
                    ("firmware_bios_kernel_integrity", "Donanım Firmware / BIOS Bütünlüğü & Çekirdek Koruması", "Hardware Firmware/BIOS & Kernel Integrity Protection", ["MDE_LITE", "WINDEFATP"]),
                    ("offline_ondevice_ai_autonomy", "Tam Çevrimdışı (On-Device) Otonom AI Algılama & Yalıtım", "Autonomous On-Device Offline AI Prevention", []),
                ],
            },
            {
                "group": "edr_xdr_hunting",
                "name": {"tr": "Algılama, Yanıt & Tehdit Avcılığı (EDR/XDR)", "en": "Detection, Response & Hunting"},
                "nodes": [
                    ("behavioral_edr_timeline", "Süreç Ağacı & 6 Aylık Davranışsal EDR Zaman Çizelgesi", "Process Tree & Historical EDR Timeline", ["WINDEFATP"]),
                    ("device_network_isolation", "Cihazı Ağdan İzole Etme", "Device Network Isolation", ["MDE_LITE"]),
                    ("interactive_remote_shell", "Etkileşimli Uzaktan Kabuk", "Interactive Remote Shell", ["WINDEFATP"]),
                    ("automated_investigation_air", "Uyarıları Otomatik İnceleme ve Zararlı Artefakt Temizliği", "Automated Endpoint Investigation & Remediation", ["WINDEFATP"]),
                    ("advanced_threat_hunting_query", "Sorgu Tabanlı Proaktif Tehdit Avcılığı (KQL / SPL)", "Query-Based Proactive Threat Hunting", ["WINDEFATP"]),
                    ("workstation_edr", "Windows ve macOS İş İstasyonu EDR", "Windows and macOS Workstation EDR", ["WINDEFATP"]),
                    ("server_edr", "Windows ve Linux Sunucu EDR", "Windows and Linux Server EDR", []),
                    ("mobile_threat_defense", "Android ve iOS Mobil Tehdit Koruması", "Android and iOS Mobile Threat Defense", ["MDE_LITE"]),
                    ("unmanaged_rogue_device_discovery", "Ağdaki Yönetilmeyen / Yabancı Cihazları Pasif Keşfetme", "Unmanaged Rogue Network Device Discovery", ["WINDEFATP"]),
                    ("native_xdr_incident_correlation", "Uç Nokta + Kimlik + E-Posta + Bulut Tekil XDR Korelasyonu", "Unified Endpoint + Identity + Email XDR Queue", ["MTP"]),
                    ("automatic_attack_disruption", "Aktif Fidye/Yanal Hareket Saldırısında Kullanıcıyı ve Cihazı Otomatik Kilitleme", "XDR Automatic In-Progress Attack Disruption", ["MTP"]),
                    ("managed_mdr_overwatch", "7/24 Yönetilen Tehdit Avcılığı (MDR) Servis Seçeneği", "24/7 Managed Detection & Response (MDR)", []),
                    ("siem_native_streaming_connector", "SIEM (Sentinel / Splunk) Ham Telemetri Akış Konnektörü", "Native Raw Telemetry SIEM Connector", ["WINDEFATP"]),
                    ("cloud_workload_container_edr", "Konteyner, Kubernetes & Bulut İş Yükü Çalışma Zamanı Koruması (CWPP)", "Container, Kubernetes & Cloud Workload Protection (CWPP)", []),
                    ("ot_iot_network_sensor", "OT / IoT & Endüstriyel Ağ Varlığı Tehdit Tespiti", "OT / IoT & Industrial Network Asset Threat Detection", []),
                    ("airgapped_onprem_edr_console", "Tamamen On-Premises / Air-Gapped (Bulutsuz) Yönetim Konsolu", "Air-Gapped / Fully On-Premises EDR Management Console", []),
                    ("deception_honeypot_traps", "Dahili Deception / Honeypot (Sahte Kimlik & Dosya Tuzağı)", "Built-In Endpoint & AD Deception / Honeypot Traps", []),
                ],
            },
            {
                "group": "vulnerability_exposure",
                "name": {"tr": "Zafiyet & Maruziyet Yönetimi", "en": "Vulnerability & Exposure Management"},
                "nodes": [
                    ("realtime_cve_inventory", "Gerçek Zamanlı Yazılım Envanteri & CVE Önceliklendirme", "Real-Time Software Inventory & CVE Scoring", ["TVM_PREMIUM"]),
                    ("security_baseline_cis_benchmark", "CIS / Güvenlik Sıkılaştırma Konfigürasyon Denetimi", "CIS & OS Security Configuration Baselines", ["TVM_PREMIUM"]),
                    ("certificate_browser_ext_inventory", "Süresi Dolan Sertifika ve Riskli Tarayıcı Eklentisi Envanteri", "Certificate & Browser Extension Risk Inventory", ["TVM_PREMIUM"]),
                    ("attack_path_chokepoint", "Saldırı Yolu (Attack Path) & Kritik Düğüm Analizi", "Attack Path & Blast-Radius Modeling", ["MTP"]),
                    ("automated_patch_remediation", "Otomatik Zafiyet Yamalama & Sanal Yama (Virtual Patching / IPS)", "Automated Vulnerability Patching & Virtual Patching (IPS)", []),
                ],
            },
        ],
    },
    {
        "domain": "email_collab_security",
        "name": {"tr": "E-Posta & İş Birliği Tehdit Koruması", "en": "Email & Collaboration Threat Protection"},
        "groups": [
            {
                "group": "inbound_phish_malware",
                "name": {"tr": "Gelen Tehdit, BEC & Sandbox Koruması", "en": "Inbound Phishing, BEC & Sandbox"},
                "nodes": [
                    ("baseline_antispam_antimalware", "Temel Anti-Spam, Anti-Malware ve SPF/DKIM Kontrolü", "Baseline Anti-Spam, Malware & Auth Filtering", ["EXCHANGE_S_FOUNDATION"]),
                    ("attachment_sandbox_detonation", "Ekleri Sanal Alanda Patlatma (Sandbox Detonation)", "Attachment Dynamic Sandbox Detonation", ["ATP_ENTERPRISE"]),
                    ("time_of_click_url_protection", "Tıklama Anı URL Analizi & Yeniden Yazma (Safe Links)", "Time-of-Click URL Inspection & Rewriting", ["ATP_ENTERPRISE"]),
                    ("teams_spo_onedrive_safe_files", "Teams, SharePoint ve OneDrive İçi Zararlı Link/Dosya Taraması", "Safe Links & Detonation in Teams/SPO/OneDrive", ["ATP_ENTERPRISE"]),
                    ("bec_behavioral_impersonation", "Yönetici Taklidi & Yazım Stili AI BEC Algılama", "Behavioral AI BEC & Executive Spoof Detection", ["ATP_ENTERPRISE"]),
                    ("qr_code_quishing_detection", "Görsel İçi QR Kod (Quishing) Kimlik Avı Analizi", "Embedded QR Code Phishing Inspection", ["ATP_ENTERPRISE"]),
                    ("zero_hour_auto_purge", "Teslim Edilmiş Zararlı İletileri Geri Çekme (ZAP)", "Post-Delivery Zero-Hour Auto Purge (ZAP)", ["ATP_ENTERPRISE"]),
                    ("api_inline_deployment_modes", "MX Ağ Geçidi (SEG) veya API Tabanlı (ICES) Kurulum Esnekliği", "MX Gateway (SEG) vs Native API Deployment", []),
                    ("vendor_supply_chain_compromise", "Tedarikçi Hesap Ele Geçirme (VEC) & Fatura Dolandırıcılığı Tespiti", "Vendor / Supply-Chain Email Compromise (VEC) Detection", ["ATP_ENTERPRISE"]),
                    ("multichannel_saas_collab_protection", "Çoklu İş Birliği Kanalı Koruması (Slack, Google Workspace, Box, Salesforce)", "Multi-Channel SaaS Collaboration Protection (Slack/GWS/Box)", []),
                    ("internal_ato_lateral_email_defense", "İç Hesap Ele Geçirme (ATO) Yatay E-Posta Tespiti & Anında Oturum Sonlandırma", "Internal Account Takeover (ATO) & Lateral Email Defense", []),
                ],
            },
            {
                "group": "email_secops_training",
                "name": {"tr": "Otomatik Müdahale & Farkındalık", "en": "Automated SecOps & Phishing Training"},
                "nodes": [
                    ("automated_email_remediation", "Otomatik E-Posta İnceleme ve Küme Temizliği (AIR)", "Automated Investigation & Remediation (AIR)", ["THREAT_INTELLIGENCE"]),
                    ("threat_explorer_campaign_view", "Gerçek Zamanlı Saldırı Kampanyası Görünümü & Avcılık", "Campaign Views & Real-Time Threat Explorer", ["THREAT_INTELLIGENCE"]),
                    ("phishing_simulation_training", "Kimlik Avı Simülasyonu ve Mikro Eğitim Kampanyaları", "Phishing Attack Simulation & User Training", ["THREAT_INTELLIGENCE"]),
                    ("user_report_phish_triage", "Kullanıcı 'Oltalama Bildir' Butonu & Otomatik Triyaj", "User Phish-Report Button & Auto-Triage", ["THREAT_INTELLIGENCE"]),
                    ("dmarc_dkim_enforcement", "DMARC / DKIM Raporlama ve Alan Adı Sahteciliği Önleme", "DMARC / DKIM Spoof Reporting & Enforcement", []),
                    ("outbound_misdirected_email_guard", "Yanlış Alıcıya E-Posta Gönderimini Davranışsal Uyarma", "Behavioral Misdirected Email Prevention", []),
                    ("email_continuity_spooling", "Exchange Kesintisinde Acil E-Posta Sürekliliği (Emergency Continuity)", "Email Continuity & Outage Spooling (Emergency Inbox)", []),
                    ("outbound_email_encryption_smime", "Giden E-Posta Şifreleme (S/MIME, Zorunlu TLS & Şifreli Portal)", "Outbound Email Encryption (S/MIME, TLS & Portal)", ["RMS_S_ENTERPRISE"]),
                ],
            },
        ],
    },
    {
        "domain": "identity_zero_trust",
        "name": {"tr": "Kimlik, IGA, PAM & Sıfır Güven Ağ (SSE)", "en": "Identity, IGA, PAM & Zero Trust (SSE)"},
        "groups": [
            {
                "group": "workforce_iam_ca",
                "name": {"tr": "İş Gücü Kimlik & Koşullu Erişim", "en": "Workforce SSO & Conditional Access"},
                "nodes": [
                    ("cloud_sso_oidc_saml", "Sınırsız SAML / OIDC Kurumsal Uygulama Tek Oturum Açma", "Unlimited SAML / OIDC App Single Sign-On", ["AAD_PREMIUM"]),
                    ("phishing_resistant_passkeys", "FIDO2 / Passkey Kimlik Avına Dirençli MFA", "Phishing-Resistant FIDO2 / Passkey MFA", ["AAD_PREMIUM"]),
                    ("self_service_password_writeback", "Hibrit AD Parola Sıfırlama Geri Yazma (SSPR Writeback)", "Self-Service Password Reset AD Writeback", ["AAD_PREMIUM"]),
                    ("device_compliant_conditional_access", "Cihaz Uyumluluğu ve Konum Tabanlı Koşullu Erişim", "Device-State & Context Conditional Access", ["AAD_PREMIUM"]),
                    ("authentication_strength_stepup", "İşlem Hassasiyetine Göre Adım Yükseltmeli (Step-up) MFA", "Granular Auth Context Step-Up MFA", ["AAD_PREMIUM"]),
                    ("risk_based_identity_protection", "Sızdırılmış Parola ve Anormal Oturum Riski Engelleme", "Anomalous Sign-In & Leaked Credential Risk", ["AAD_PREMIUM_P2"]),
                    ("continuous_access_token_binding", "Sürekli Erişim Değerlendirmesi (CAE) & Token Bağlama", "Continuous Access Evaluation & Token Protection", ["AAD_PREMIUM"]),
                    ("onprem_ad_lateral_movement_mdi", "Yerel Active Directory Kerberos/Pass-the-Hash Saldırı Tespiti", "On-Prem AD Identity Threat Detection (ITDR)", ["ATA"]),
                    ("b2c_customer_external_ciam", "Harici Müşteri Kimlik & Erişim Yönetimi (CIAM / B2C)", "External / Customer Identity & Access Management (CIAM)", []),
                    ("vendor_independent_multicloud_idp", "Microsoft'tan Bağımsız Çoklu Bulut Kimlik Düzlemi (Vendor Lock-in Koruması)", "Vendor-Independent Multi-Cloud Identity Plane (IdP)", []),
                ],
            },
            {
                "group": "iga_pam",
                "name": {"tr": "Kimlik Yönetişimi (IGA) & Ayrıcalıklı Erişim", "en": "Identity Governance & Privileged Access"},
                "nodes": [
                    ("jit_privileged_role_pim", "Tam Zamanında (JIT) Onaylı Ayrıcalıklı Rol Yükseltme (PIM)", "Just-in-Time Privileged Role Elevation (PIM)", ["AAD_PREMIUM_P2"]),
                    ("hr_driven_lifecycle_workflows", "İK Sisteminden Otomatik İşe Giriş/Görev Değişimi/Çıkış", "HR-Driven Joiner/Mover/Leaver Workflows", ["ENTRA_ID_GOVERNANCE"]),
                    ("entitlement_access_packages", "Self-Servis Erişim Paketleri ve Görev Ayrılığı (SoD) Kontrolü", "Self-Service Access Packages & SoD Policies", ["ENTRA_ID_GOVERNANCE"]),
                    ("periodic_access_reviews", "Periyodik Yetki Gözden Geçirme ve Misafir Hesap Temizliği", "Automated Access Reviews & Guest Recertification", ["ENTRA_ID_GOVERNANCE"]),
                    ("nonhuman_workload_identity_iam", "Servis Hesapları, API ve İş Yükü Kimliği Risk Koruması", "Workload & Service Principal Identity Protection", ["WORKLOAD_IDENTITY"]),
                    ("decentralized_verified_id", "Yüz Tanıma ve Doğrulanabilir Dijital Kimlik Kartı (Verified ID)", "Verifiable Credentials & Identity Verification", ["VERIFIED_ID"]),
                    ("vaulted_server_session_pam", "Sunucu Parola Kasası (Vault) & SSH/RDP Oturum Kaydı", "Credential Vaulting & Privileged Session Recording", []),
                    ("ephemeral_zsp_multicloud_pam", "AWS / GCP / Kubernetes / Prod DB İçin Sıfır Kalıcı Yetki (ZSP / Ephemeral PAM)", "Zero Standing Privileges (ZSP) Multi-Cloud & DB PAM", []),
                ],
            },
            {
                "group": "sse_ztna",
                "name": {"tr": "Sıfır Güven Ağ Erişimi (ZTNA & SWG)", "en": "Zero Trust Network & Web Access"},
                "nodes": [
                    ("vpnless_private_app_ztna", "VPN'siz Kimlik Merkezli Özel Uygulama Erişimi (ZTNA)", "Identity-Centric Private App Access (ZTNA)", ["ENTRA_PRIVATE_ACCESS"]),
                    ("per_app_mfa_legacy_kerberos", "Eski On-Prem SMB/RDP/SSH Uygulamalarına Modern MFA Ekleme", "Per-App MFA for Legacy Kerberos/RDP/SMB", ["ENTRA_PRIVATE_ACCESS"]),
                    ("secure_web_gateway_swg", "Güvenli İnternet Ağ Geçidi (SWG) & Web Kategori Filtreleme", "Cloud Secure Web Gateway (SWG) & Web Filtering", ["ENTRA_INTERNET_ACCESS"]),
                    ("universal_tenant_restrictions", "Kurumsal Cihazdan Yabancı Kişisel Bulut Kiracısına Girişi Önleme", "Universal Tenant Restrictions", ["ENTRA_INTERNET_ACCESS"]),
                    ("casb_shadow_it_session", "Bulut Uygulama Güvenliği (CASB) & Oturum İçi Kontrol", "CASB Shadow IT Discovery & Inline Session Control", ["ADALLOM_S_STANDALONE"]),
                    ("saas_security_posture_sspm", "Üçüncü Taraf SaaS Güvenlik Yapılandırma Yönetimi (SSPM)", "SaaS Security Posture Management (SSPM)", ["ADALLOM_S_STANDALONE"]),
                    ("remote_browser_isolation_rbi", "Riskli Web & Yönetilmeyen Cihazlar İçin Uzak Tarayıcı İzolasyonu (RBI)", "Remote Browser Isolation (RBI) for Risky Web & BYOD", []),
                    ("converged_sdwan_branch_sase", "SD-WAN / Şube Firewall ile Tekil SASE Ağı (Branch + ZTNA + SWG)", "Single-Vendor Converged SD-WAN & Branch SASE", []),
                ],
            },
        ],
    },
    {
        "domain": "collaboration_meetings",
        "name": {"tr": "İletişim, Toplantı & Ortak Çalışma", "en": "Collaboration, Chat & Meetings"},
        "groups": [
            {
                "group": "messaging_channels",
                "name": {"tr": "Kurumsal Mesajlaşma & Saha İletişimi", "en": "Enterprise Messaging & Frontline"},
                "nodes": [
                    ("persistent_team_channels", "Kalıcı Ekip Kanalları ve Konu Dizileri", "Persistent Channels & Threaded Messaging", ["TEAMS1"]),
                    ("external_b2b_shared_channels", "Şirketler Arası Paylaşılan Kanallar (B2B Federation)", "Cross-Tenant Shared Channels (B2B Connect)", ["TEAMS1"]),
                    ("async_voice_video_clips", "Asenkron Sesli/Görüntülü Kısa Mesaj Klipleri", "Async Audio/Video Huddles & Clips", ["TEAMS1"]),
                    ("frontline_shifts_walkie", "Vardiya Planlama (Shifts) & Bas-Konuş (Walkie Talkie)", "Frontline Shift Scheduling & Walkie Talkie", ["TEAMS1"]),
                    ("enterprise_mailbox_50_100gb", "50 GB / 100 GB Kurumsal E-Posta ve Paylaşımlı Takvim", "50 GB / 100 GB Enterprise Mailbox & Calendar", ["EXCHANGE_S_ENTERPRISE"]),
                ],
            },
            {
                "group": "video_events",
                "name": {"tr": "Video Toplantı, Webinar & Konferans Odaları", "en": "Video Meetings, Webinars & Rooms"},
                "nodes": [
                    ("hd_video_screen_collab", "1.000 Katılımcılı HD Video Toplantı & Ortak Beyaz Tahta", "1,000-Attendee HD Video & Whiteboard", ["TEAMS1"]),
                    ("live_captions_translation", "Canlı Altyazı ve Eşzamanlı Çok Dilli Altyazı Çevirisi", "Live Captions & Real-Time Translated Subtitles", ["TEAMS_PREMIUM"]),
                    ("registration_webinars_townhalls", "Kayıt Sayfalı Webinar ve 10.000+ Kişilik Town Hall", "Registration Webinars & 10k+ Town Halls", ["TEAMS1"]),
                    ("custom_branded_lobby_meetings", "Kurumsal Markalı Toplantı Lobisi ve Arka Plan Şablonları", "Custom Branded Meeting Lobbies & Scenes", ["TEAMS_PREMIUM"]),
                    ("watermarked_encrypted_meetings", "Uçtan Uca Şifreli ve Ekran Filigranlı Gizli Toplantılar", "End-to-End Encrypted & Watermarked Meetings", ["TEAMS_PREMIUM"]),
                    ("pstn_dialin_audio_conf", "Telefonla Arama Katılım Numarası (PSTN Audio Conferencing)", "Global Dial-In PSTN Audio Conferencing", ["MCOMEETADV"]),
                    ("conference_room_pro_mgmt", "Toplantı Odası Donanım Sağlığı ve Çift Ekran Yönetimi", "Smart Conference Room Fleet Management", ["MTR_PRO"]),
                ],
            },
            {
                "group": "content_storage",
                "name": {"tr": "Bulut Dosya Depolama & İntranet", "en": "Cloud File Storage & Intranet"},
                "nodes": [
                    ("realtime_office_coauthoring", "Tarayıcı ve Masaüstünde Eşzamanlı Belge Düzenleme", "Real-Time Document Co-Authoring", ["SHAREPOINTENTERPRISE"]),
                    ("modular_collaborative_workspaces", "Sayfalar Arası Senkronize Bloklu Çalışma Alanı (Loop / Notion)", "Modular Synced Block Workspaces", ["MICROSOFT_LOOP"]),
                    ("per_user_1tb_cloud_drive", "Kullanıcı Başına 1 TB – 5 TB Kişisel Bulut Depolama", "1 TB to 5 TB Per-User Cloud Storage", ["SHAREPOINTENTERPRISE"]),
                    ("enterprise_intranet_portals", "Kurumsal İntranet, Haber ve Bilgi Portalları", "Enterprise Intranet & Knowledge Portals", ["SHAREPOINTENTERPRISE"]),
                    ("enterprise_video_portal_clips", "Kurum İçi Video Kütüphanesi ve Ekran Kaydı Düzenleme", "Internal Video Streaming & Screen Editor", ["CLIPCHAMP"]),
                ],
            },
        ],
    },
    {
        "domain": "voice_contact_center",
        "name": {"tr": "Bulut Santral & İletişim Merkezi", "en": "Cloud Voice & Contact Center"},
        "groups": [
            {
                "group": "cloud_pbx",
                "name": {"tr": "Bulut Santral (Cloud PBX)", "en": "Cloud PBX Telephony"},
                "nodes": [
                    ("pbx_call_control_ivr", "Bulut Santral Çağrı Aktarma, IVR Karşılama & Kuyruklar", "Cloud PBX Call Control, Auto-Attendant & Queues", ["MCOEV"]),
                    ("sbc_direct_routing_operator", "Mevcut Telekom Operatörü Bağlantısı (Direct Routing / Operator Connect)", "BYO-Carrier Direct Routing & Operator Connect", ["MCOEV"]),
                    ("mobile_sim_unified_number", "Mobil GSM Hattı ile Kurumsal Dahili Numarayı Birleştirme", "Mobile Carrier Native Dialer Integration", ["MCOEV"]),
                    ("deskphone_sip_gateway", "Fiziksel SIP Masa Telefonu & DECT Cihaz Desteği", "SIP Deskphone & DECT Handset Gateway", ["MCOEV"]),
                    ("dynamic_e911_location", "Ağ Alt Ağına Göre Dinamik Acil Çağrı Konumu", "Dynamic Emergency Location Routing", ["MCOEV"]),
                ],
            },
            {
                "group": "contact_center_cc",
                "name": {"tr": "Çağrı Merkezi & Uyumluluk Kaydı", "en": "Contact Center & Compliance Recording"},
                "nodes": [
                    ("supervisor_whisper_barge", "Süpervizör Canlı Dinleme, Fısıldama ve Çağrıya Girme", "Supervisor Monitor, Whisper & Barge-In", []),
                    ("omnichannel_acd_routing", "Çok Kanallı (Ses/Chat/WhatsApp) Yetkinlik Bazlı Çağrı Dağıtımı", "Omnichannel Skill-Based Contact Center", []),
                    ("policy_compliance_call_recording", "Yasal Zorunlu Otomatik Görüşme Ses/Ekran Kaydı", "Policy-Based Compliance Call Recording", []),
                    ("crm_screenpop_integration", "Gelen Aramada CRM Müşteri Kartı Otomatik Açma", "CRM Screen-Pop & Call Logging", []),
                ],
            },
        ],
    },
    {
        "domain": "uem_vdi_remote",
        "name": {"tr": "Cihaz Yönetimi (UEM), Uzak Destek & VDI", "en": "UEM, Remote Support & Cloud VDI"},
        "groups": [
            {
                "group": "unified_endpoint_mgmt",
                "name": {"tr": "Çoklu İşletim Sistemi Cihaz Yönetimi", "en": "Cross-OS Endpoint Management"},
                "nodes": [
                    ("zero_touch_autopilot_provisioning", "Kutudan Çıktığı Anda Sıfır Dokunuşla Kurulum (Autopilot/ADE)", "Zero-Touch Out-of-Box Provisioning", ["INTUNE_A"]),
                    ("windows_driver_firmware_autopatch", "Windows Güncelleme, Sürücü ve BIOS Otomatik Halka Dağıtımı", "Automated OS, Driver & Firmware Rings", ["WINDOWSAUTOPATCH"]),
                    ("mam_app_protection_byod", "Kişisel (BYOD) Telefonda Cihaz Kaydı Olmadan Uygulama Koruması (MAM)", "Enrollment-Free BYOD App Protection (MAM)", ["INTUNE_A"]),
                    ("deep_apple_macos_declarative", "Aynı Gün macOS/iOS Sürüm Desteği & İleri Apple Betik Yönetimi", "Same-Day Apple OS & Advanced macOS Management", []),
                    ("linux_desktop_compliance", "Ubuntu / RHEL Linux Masaüstü Uyumluluk ve Betik Yönetimi", "Linux Desktop Enrollment & Compliance", ["INTUNE_A"]),
                    ("thirdparty_app_patch_catalog", "Yüzlerce 3. Parti Masaüstü Uygulamasını Otomatik Yamalama", "Automated 3rd-Party App Patching Catalog", ["INTUNE_SUITE"]),
                    ("endpoint_experience_analytics", "Açılış Hızı, Uygulama Çökmesi ve Pil Sağlığı Analitiği (DEX)", "Digital Employee Experience (DEX) Telemetry", ["INTUNE_SUITE"]),
                ],
            },
            {
                "group": "remote_epm_vdi",
                "name": {"tr": "Uzak Destek, Yetki Yönetimi & Bulut PC", "en": "Remote Help, EPM & Cloud PC"},
                "nodes": [
                    ("rbac_helpdesk_remote_control", "Rol Tabanlı Yardım Masası Uzak Ekran Kontrolü", "RBAC Helpdesk Attended Remote Control", ["INTUNE_SUITE"]),
                    ("unattended_server_ot_remote", "Gözetimsiz Sunucu, Linux, POS ve OT Cihaz Uzak Erişimi", "Unattended Server, Linux, POS & OT Access", []),
                    ("external_unmanaged_customer_support", "Kurum Dışı / Yönetilmeyen Müşteri Cihazına Tek Kullanımlık Destek", "Ad-Hoc External Unmanaged Customer Support", []),
                    ("endpoint_privilege_elevation", "Yerel Yönetici Yetkisini Kaldırıp Uygulama Bazlı Yükseltme (EPM)", "Endpoint Privilege Management (Local Admin Removal)", ["INTUNE_SUITE"]),
                    ("cloud_pki_scep_certificates", "Bulut Tabanlı Wi-Fi/VPN İstemci Sertifika Dağıtımı (Cloud PKI)", "Cloud-Managed PKI Certificate Authority", ["INTUNE_SUITE"]),
                    ("persistent_cloud_pc_vdi", "Tarayıcıdan Erişilen Kalıcı Bulut Bilgisayar (Cloud PC / DaaS)", "Persistent Cloud PC / Virtual Desktop Streaming", ["WIN365_ENT"]),
                    ("multisession_pooled_vdi", "Çoklu Oturumlu Havuzlanmış Sanal Masaüstü ve Uygulama Yayını", "Pooled Multi-Session VDI & App Streaming", []),
                ],
            },
        ],
    },
    {
        "domain": "backup_archiving_ediscovery",
        "name": {"tr": "Yedekleme, Arşiv & Hukuki eKeşif", "en": "SaaS Backup, Archiving & eDiscovery"},
        "groups": [
            {
                "group": "immutable_saas_backup",
                "name": {"tr": "Değiştirilemez (Immutable) SaaS Yedekleme", "en": "Immutable Air-Gapped SaaS Backup"},
                "nodes": [
                    ("airgapped_immutable_copy", "Tenant Dışı İzole ve Değiştirilemez (WORM) Yedek Kopya", "Tenant-Isolated Immutable WORM Backup", []),
                    ("fast_bulk_pitr_restore", "Fidye Yazılımı Sonrası Toplu Noktasal Geri Yükleme (PITR)", "Fast Bulk Point-in-Time Ransomware Restore", ["M365_BACKUP"]),
                    ("granular_item_permission_restore", "Tekil E-Posta, Teams Mesajı ve Klasör İzinleriyle Geri Dönüş", "Granular Item, Teams Chat & Permission Restore", []),
                    ("entra_id_intune_config_backup", "Entra ID Nesneleri, Grup ve Koşullu Erişim Politikası Yedekleme", "Entra ID & Intune Policy Configuration Backup", []),
                    ("byo_storage_azure_aws", "Kendi Depolama Alanını Getir (Azure Blob / AWS S3) Seçeneği", "Bring-Your-Own Cloud Storage Target", []),
                    ("cross_tenant_pst_export", "Kiracılar Arası Geri Yükleme & Harici PST/ZIP Dışa Aktarım Taşınabilirliği", "Cross-Tenant Restore & Exportable PST/ZIP Portability", []),
                    ("cleanroom_malware_scanned_restore", "Yedek Snapshot İçi Zararlı Yazılım Taraması & Clean-Room Kurtarma", "Backup Malware Scanning & Clean-Room Cyber Recovery", []),
                    ("multisaas_unified_backup", "Çoklu SaaS Tek Konsol Yedekleme (M365 + Google Workspace + Salesforce + Jira)", "Multi-SaaS Unified Backup (M365 + GWS + Salesforce + Jira)", []),
                ],
            },
            {
                "group": "archiving_ediscovery_audit",
                "name": {"tr": "Uyumluluk Arşivi, Kayıt & eKeşif", "en": "Compliance Archive, Records & eDiscovery"},
                "nodes": [
                    ("unlimited_autoexpanding_archive", "1.5 TB'a Kadar Otomatik Genişleyen Arşiv Posta Kutusu", "Auto-Expanding 1.5 TB Archive Mailbox", ["EXCHANGEENTERPRISE"]),
                    ("inactive_mailbox_legal_hold", "İşten Ayrılan Çalışan Posta Kutusunu Ücretsiz Hukuki Askıda Tutma", "License-Free Inactive Mailbox Legal Hold", ["EXCHANGEENTERPRISE"]),
                    ("records_disposition_review", "Yasal Saklama Süresi Sonu İmha Onay Akışı (Records Mgmt)", "Regulatory Records Disposition Workflow", ["RECORDS_MANAGEMENT"]),
                    ("ediscovery_standard_hold_export", "Temel Hukuki Arama, Saklama (Hold) ve PST Dışa Aktarım", "Standard Case Hold & Content Search Export", ["EXCHANGEENTERPRISE"]),
                    ("ediscovery_review_threading", "Gelişmiş Hukuki eKeşif (İnceleme Seti, Konu Gruplama, Redaksiyon)", "Advanced eDiscovery Review Set & Redaction", ["EQUIVIO_ANALYTICS"]),
                    ("cloud_attachment_point_in_time", "Paylaşılan Bulut Linkinin Gönderim Anındaki Sürümünü Saklama", "Modern Attachment Version-in-Time Capture", ["EQUIVIO_ANALYTICS"]),
                    ("longterm_audit_log_retention", "1 Yıl – 10 Yıl Birleşik Denetim Kaydı (Audit Premium)", "1-Year to 10-Year Unified Audit Log Retention", ["M365_ADVANCED_AUDITING"]),
                ],
            },
        ],
    },
    {
        "domain": "bi_lowcode_automation",
        "name": {"tr": "İş Zekası (BI), Düşük Kod & RPA", "en": "BI Analytics, Low-Code & RPA"},
        "groups": [
            {
                "group": "enterprise_bi",
                "name": {"tr": "Kurumsal İş Zekası ve Görsel Analitik", "en": "Enterprise Business Intelligence"},
                "nodes": [
                    ("personal_desktop_bi_authoring", "Bireysel Veri Modelleme ve Masaüstü Rapor Tasarımı", "Personal Desktop BI Modeling", ["POWER_BI_STANDARD"]),
                    ("interactive_bi_report_sharing", "Kurum İçi Etkileşimli Rapor Yayınlama ve Görüntüleme", "Interactive BI Dashboard Publishing & Viewing", ["BI_AZURE_P2"]),
                    ("semantic_rls_governance", "Merkezi Semantik Veri Modeli & Satır Bazlı Güvenlik (RLS)", "Centralized Semantic Model & Row-Level Security", ["BI_AZURE_P2"]),
                    ("paginated_operational_reports", "Piksel Hassasiyetli Fatura/Operasyonel Sayfalandırılmış Raporlar", "Pixel-Perfect Paginated Operational Reports", ["PBI_PREMIUM_PER_USER"]),
                    ("lakehouse_unified_data_fabric", "Birleşik Veri Gölü (Lakehouse) ve Gerçek Zamanlı Veri Akışı", "Unified Lakehouse & Real-Time Analytics", []),
                ],
            },
            {
                "group": "lowcode_rpa",
                "name": {"tr": "Düşük Kod Uygulama & Robotik Süreç Otomasyonu", "en": "Low-Code Apps & RPA"},
                "nodes": [
                    ("seeded_m365_workflow_apps", "Standart Bulut Konnektörlü Form ve İş Akışı Otomasyonu", "Seeded Internal Apps & Cloud Flow Automation", ["FLOW_O365_P2"]),
                    ("relational_dataverse_backend", "Rol Tabanlı İlişkisel Kurumsal Veri Katmanı (Dataverse)", "Managed Relational Low-Code Data Store", ["POWERAPPS_PER_USER"]),
                    ("premium_sql_erp_connectors", "SAP, Oracle, Özel REST API & SQL Premium Konnektörler", "Premium ERP/SQL/Custom API Connectors", ["FLOW_PER_USER"]),
                    ("attended_desktop_rpa", "Kullanıcı Ekranında Çalışan Gözetimli Masaüstü RPA", "Attended Desktop UI Automation (RPA)", ["FLOW_PER_USER"]),
                    ("unattended_rpa_bots", "Sanal Makinede Arka Planda Çalışan Gözetimsiz RPA Botları", "Unattended Hosted Desktop RPA Bots", []),
                    ("process_task_mining", "Süreç Madenciliği (Process Mining) ve Darboğaz Keşfi", "Process & Task Mining Analytics", []),
                ],
            },
        ],
    },
    {
        "domain": "esign_docs_work_mgmt",
        "name": {"tr": "E-İmza, Belge & Proje Yönetimi", "en": "eSignature, Document & Work Management"},
        "groups": [
            {
                "group": "esignature_clm",
                "name": {"tr": "Dijital E-İmza & Sözleşme Döngüsü", "en": "eSignature & Contract Lifecycle"},
                "nodes": [
                    ("simple_internal_approval_sign", "Kurum İçi Basit Onay ve Elektronik İmza", "Simple Internal Approval Signing", []),
                    ("qualified_global_esignature", "Küresel Yasal Geçerli (eIDAS / ESIGN) Nitelikli E-İmza Zarfları", "Global Legally Binding eIDAS/ESIGN Envelopes", []),
                    ("identity_verified_kyc_signing", "Kimlik Kartı / SMS OTP Doğrulamalı İmzalama", "ID-Verified & SMS-Authenticated Signing", []),
                    ("contract_redlining_clm", "Sözleşme Şablon Kütüphanesi, Müzakere (Redlining) & Onay", "Contract Lifecycle Authoring & Redlining (CLM)", []),
                    ("pdf_pro_editing_redaction", "Masaüstü Profesyonel PDF Düzenleme ve Kalıcı Karartma", "Desktop Pro PDF Editing & Redaction", []),
                ],
            },
            {
                "group": "project_work_mgmt",
                "name": {"tr": "Görev, Portföy & Görsel İş Yönetimi", "en": "Task, Portfolio & Visual Work"},
                "nodes": [
                    ("kanban_team_task_boards", "Temel Ekip Görev Panoları (Kanban / Liste)", "Team Kanban & Checklist Task Boards", ["PROJECTWORKMANAGEMENT"]),
                    ("agile_sprint_issue_tracking", "Yazılım Ekibi Sprint, Backlog ve Hata (Issue) Takibi", "Agile Sprint, Backlog & Issue Tracking", []),
                    ("gantt_portfolio_resource", "Gantt Bağımlılıkları, Kritik Yol ve Kaynak Kapasite Planlama", "Gantt Dependencies, Critical Path & Resource Mgmt", ["PROJECTPROFESSIONAL"]),
                    ("financial_project_portfolio", "Bütçe, Maliyet ve Kurumsal Proje Portföy Optimizasyonu", "Enterprise Project Portfolio & Budget Mgmt", ["PROJECTONLINE_PLAN_2"]),
                    ("diagramming_architecture_canvas", "Teknik Mimari Diyagram & Süreç Akış Şeması Çizimi", "Technical Architecture & Process Diagramming", ["VISIOCLIENT"]),
                ],
            },
        ],
    },
    {
        "domain": "client_apps_licensing_rules",
        "name": {"tr": "İstemci Hakları & Lisans Kısıt Kuralları", "en": "Client Rights & Licensing Constraint Rules"},
        "groups": [
            {
                "group": "client_runtime_rights",
                "name": {"tr": "Masaüstü, Mobil & Sunucu Kullanım Hakları", "en": "Desktop, Mobile & CAL Rights"},
                "nodes": [
                    ("desktop_install_5_devices", "5 PC/Mac Cihazına Yerel Masaüstü Office Kurulum Hakkı", "Installable Desktop Apps on up to 5 PCs/Macs", ["OFFICESUBSCRIPTION"]),
                    ("shared_computer_activation_vdi", "RDS / Paylaşımlı Sanal Masaüstü Aktivasyonu (SCA)", "Shared Computer Activation (RDS / VDI)", ["OFFICESUBSCRIPTION"]),
                    ("windows_enterprise_os_stepup", "Windows 11 Pro'dan Enterprise'a Yükseltme Lisans Hakkı", "Windows 11 Enterprise E3/E5 OS Step-Up", ["WIN10_PRO_ENT_SUB"]),
                    ("frontline_screen_size_limit", "10.9 İnç Ekran / Paylaşımlı Cihaz Saha Çalışanı Kısıtı", "Frontline Screen Size & Primary Device Qualification", ["SPE_F1"]),
                    ("onprem_server_cal_equivalency", "Yerel Windows / Exchange / SharePoint Sunucu CAL Eşdeğerliği", "On-Premises Server CAL Dual-Access Rights", ["SPE_E3"]),
                ],
            },
            {
                "group": "commercial_constraints",
                "name": {"tr": "Ticari Tavan & Önkoşul Kuralları", "en": "Commercial Caps & Prerequisite Rules"},
                "nodes": [
                    ("smb_300_cumulative_cap", "300 Koltuk Kümülatif Business Ailesi Tavan Kuralı", "300-Seat Cumulative Business Family Org Cap", ["SPB"]),
                    ("base_prerequisite_enforcement", "Eklenti Lisansı İçin Zorunlu Taban Paket Önkoşulu", "Mandatory Base SKU Prerequisite Enforcement", []),
                    ("tenant_wide_entitlement_rule", "Tenant Geneli Özelliklerde Tüm Yararlanan Kullanıcılara Lisans Zorunluluğu", "Tenant-Level Feature Full-Beneficiary Licensing Rule", []),
                    ("mca_nce_cancellation_window", "NCE / MCA Yıllık Taahhüt 7 Günlük İptal/Azaltma Penceresi", "NCE Annual Commit 7-Day Reduction Window", []),
                ],
            },
        ],
    },
]


def build_ontology(output_path: Path) -> None:
    flat_nodes = []
    domains_summary = []

    for d_idx, dom in enumerate(ONTOLOGY_SPEC, start=1):
        domain_slug = dom["domain"]
        domain_node_count = 0
        for grp in dom["groups"]:
            grp_slug = grp["group"]
            for code, tr_name, en_name, ms_plans in grp["nodes"]:
                canonical_id = f"{domain_slug}.{grp_slug}.{code}"
                flat_nodes.append(
                    {
                        "id": canonical_id,
                        "domain": domain_slug,
                        "domainName": dom["name"],
                        "group": grp_slug,
                        "groupName": grp["name"],
                        "name": {"tr": tr_name, "en": en_name},
                        "microsoftServicePlanHints": ms_plans,
                    }
                )
                domain_node_count += 1

        domains_summary.append(
            {
                "order": d_idx,
                "slug": domain_slug,
                "name": dom["name"],
                "groupCount": len(dom["groups"]),
                "capabilityNodeCount": domain_node_count,
            }
        )

    total_tree_entities = (
        len(ONTOLOGY_SPEC)
        + sum(len(d["groups"]) for d in ONTOLOGY_SPEC)
        + len(flat_nodes)
    )

    payload = {
        "platform": "Capagraph",
        "ontologyVersion": "1.0.0",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "stats": {
            "domains": len(ONTOLOGY_SPEC),
            "subcategories": sum(len(d["groups"]) for d in ONTOLOGY_SPEC),
            "atomicCapabilityNodes": len(flat_nodes),
            "totalOntologyGraphNodes": total_tree_entities,
        },
        "domains": domains_summary,
        "nodes": flat_nodes,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[OK] Capagraph Ontology v1 built -> {len(ONTOLOGY_SPEC)} domains, "
        f"{payload['stats']['subcategories']} subcategories, "
        f"{len(flat_nodes)} atomic capability leaves ({total_tree_entities} total graph nodes)."
    )


if __name__ == "__main__":
    target = Path(__file__).resolve().parent.parent / "db" / "ontology_v1.json"
    build_ontology(target)
