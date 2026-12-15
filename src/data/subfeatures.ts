import { Locale, SupportLevel } from "./catalog";
import { ONTOLOGY_SUB_FEATURES } from "./subfeatures.generated";

export interface SubFeatureItem {
  licenseReview?: { tr: string; en: string; url: string; date: string };
  id: string;
  parentCapabilityId: string;
  name: { tr: string; en: string };
  servicePlanCode?: string;
  microsoftDocUrl: string;
  /** Support across the 7 base plans: m365-f1, m365-f3, o365-e1, m365-bp, m365-e3, m365-e5, m365-e7 */
  basePlanSupport: Record<string, SupportLevel>;
  /** Official add-on SKU IDs that unlock FULL support when stacked onto eligible base plans */
  unlockedByAddons: string[];
  /** Explicit per-competitor overrides or category heuristic */
  competitorNotes?: Record<
    string,
    { level: SupportLevel; noteTr: string; noteEn: string }
  >;
  /** v5 ontology fields (generated from db/ontology_v1.json × official SKU CSV) */
  ontologyId?: string;
  domainName?: { tr: string; en: string };
  subcategory?: { tr: string; en: string };
  /** csv = proven by official Service Plan membership; rule = documented licensing rule;
   *  third_party = not offered by Microsoft; separate_sku = separately sold Microsoft product */
  provenance?: "csv" | "rule" | "third_party" | "separate_sku" | "curated";
  /** planId -> official Service Plan code that proves inclusion */
  matchedServicePlans?: Record<string, string>;
  separateSku?: { tr: string; en: string };
  ruleNote?: { tr: string; en: string };
  /** "rule" rows describe licensing constraints; a filled badge means "rule applies" */
  kind?: "feature" | "rule";
  /** Curated decision item that carries competitor-specific parity logic */
  curatedRef?: string;
}

const DOC_APPS =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/office-applications-service-description/office-applications-service-description";
const DOC_EXO =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/exchange-online-service-description/exchange-online-limits";
const DOC_TEAMS =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/teams-service-description/teams-feature-comparison";
const DOC_VOICE =
  "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/microsoft-teams-add-on-licensing";
const DOC_PBI =
  "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type";
const DOC_BACKUP =
  "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview";
const DOC_INTUNE =
  "https://learn.microsoft.com/en-us/mem/intune/fundamentals/licenses";
const DOC_INTUNE_ADDON =
  "https://learn.microsoft.com/en-us/mem/intune/fundamentals/intune-add-ons";
const DOC_PURVIEW =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description";
const DOC_END_DLP =
  "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about";
const DOC_AI_DLP =
  "https://learn.microsoft.com/en-us/purview/ai-m365-copilot";
const DOC_DEFENDER =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description";
const DOC_ENTRA =
  "https://learn.microsoft.com/en-us/entra/fundamentals/licensing";

export const SUB_FEATURES: SubFeatureItem[] = [
  // 1. core-office-desktop-apps
  {
    id: "sf-desktop-5-devices",
    parentCapabilityId: "core-office-desktop-apps",
    name: {
      tr: "5 PC / Mac Cihazına Tam Masaüstü Word, Excel, PowerPoint, Outlook Kurulumu",
      en: "Installable Desktop Word, Excel, PowerPoint, Outlook on up to 5 PCs/Macs",
    },
    servicePlanCode: "OFFICESUBSCRIPTION",
    microsoftDocUrl: DOC_APPS,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
    competitorNotes: {
      "google-workspace-ent": {
        level: "none",
        noteTr: "Google Docs/Sheets tarayıcı tabanlıdır; yerel masaüstü Excel/Word uygulaması içermez.",
        noteEn: "Browser-first Docs/Sheets; no native installable desktop suite.",
      },
    },
  },
  {
    id: "sf-web-mobile-editing",
    ontologyId: "client_apps_licensing_rules.client_runtime_rights.web_mobile_office_editing",
    parentCapabilityId: "core-office-desktop-apps",
    name: {
      tr: "Tarayıcı (Web) ve Mobil Uygulamalarda Belge Oluşturma & Düzenleme",
      en: "Web Browser & Mobile App Document Creation & Editing",
    },
    servicePlanCode: "OFFICE_WEB_APPS",
    microsoftDocUrl: DOC_APPS,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "full",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-shared-computer-vdi",
    parentCapabilityId: "core-office-desktop-apps",
    name: {
      tr: "Paylaşımlı Bilgisayar / RDS / VDI Sanal Masaüstü Aktivasyonu (SCA)",
      en: "Shared Computer Activation (RDS / VDI / Citrix / AVD)",
    },
    servicePlanCode: "SHARED_COMPUTER_ACTIVATION",
    microsoftDocUrl: DOC_APPS,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-windows-ent-stepup",
    parentCapabilityId: "core-office-desktop-apps",
    name: {
      tr: "Windows 11 Enterprise E3/E5 İşletim Sistemi Yükseltme & AVD VDI Hakkı",
      en: "Windows 11 Enterprise OS Step-Up & Azure Virtual Desktop (AVD) Rights",
    },
    servicePlanCode: "WIN10_PRO_ENT_SUB",
    microsoftDocUrl: DOC_APPS,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "partial",
      "o365-e1": "none",
      "m365-bp": "partial",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },

  // 2. core-exchange-mailbox
  {
    id: "sf-mailbox-50gb-100gb",
    parentCapabilityId: "core-exchange-mailbox",
    name: {
      tr: "50 GB (E1/BP) veya 100 GB (E3/E5/E7) Kurumsal Exchange E-Posta Kutusu",
      en: "50 GB (E1/BP) or 100 GB (E3/E5/E7) Dedicated Exchange Mailbox",
    },
    servicePlanCode: "EXCHANGE_S_ENTERPRISE",
    microsoftDocUrl: DOC_EXO,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "partial",
      "o365-e1": "partial",
      "m365-bp": "partial",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-auto-expanding-archive",
    parentCapabilityId: "core-exchange-mailbox",
    name: {
      tr: "1.5 TB'a Kadar Otomatik Genişleyen E-Posta Arşivi (Auto-Expanding Archive)",
      en: "Up to 1.5 TB Auto-Expanding In-Place Email Archive",
    },
    servicePlanCode: "EXCHANGE_ARCHIVE",
    microsoftDocUrl: DOC_EXO,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-onedrive-1tb-5tb",
    parentCapabilityId: "core-exchange-mailbox",
    name: {
      tr: "Kullanıcı Başına 1 TB – 5 TB+ Kişisel OneDrive Bulut Depolama Alanı",
      en: "1 TB to 5 TB+ Per-User OneDrive Cloud File Storage",
    },
    servicePlanCode: "SHAREPOINTENTERPRISE",
    microsoftDocUrl: DOC_EXO,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "partial",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-inactive-mailbox-hold",
    parentCapabilityId: "core-exchange-mailbox",
    name: {
      tr: "İşten Ayrılan Çalışan Posta Kutusunu Ücretsiz Hukuki Askıda Tutma (Litigation Hold)",
      en: "License-Free Inactive Mailbox Legal / Litigation Hold",
    },
    servicePlanCode: "EXCHANGE_S_ENTERPRISE",
    microsoftDocUrl: DOC_EXO,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "partial",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },

  // 3. collab-chat-meetings-webinars
  {
    id: "sf-teams-channels-b2b",
    parentCapabilityId: "collab-chat-meetings-webinars",
    name: {
      tr: "Kalıcı Ekip Kanalları, Şirketler Arası Paylaşılan Kanallar (B2B Connect) & Sohbet",
      en: "Persistent Team Channels, Cross-Tenant B2B Shared Channels & Chat",
    },
    servicePlanCode: "TEAMS1",
    microsoftDocUrl: DOC_TEAMS,
    basePlanSupport: {
      "m365-f1": "full",
      "m365-f3": "full",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-meetings-1000-webinar",
    parentCapabilityId: "collab-chat-meetings-webinars",
    name: {
      tr: "1.000 Kişilik HD Video Toplantı, Kayıt Sayfalı Webinar & 10.000 Kişilik Town Hall",
      en: "1,000-Attendee HD Video, Registration Webinars & 10k Town Halls",
    },
    servicePlanCode: "TEAMS1",
    microsoftDocUrl: DOC_TEAMS,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "partial",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-pstn-audio-conferencing",
    parentCapabilityId: "collab-chat-meetings-webinars",
    name: {
      tr: "Toplantılara Sabit/Cep Telefonuyla Arama Katılım Numarası (PSTN Audio Conferencing)",
      en: "Global Dial-In Phone Number for Meetings (PSTN Audio Conferencing)",
    },
    servicePlanCode: "MCOMEETADV",
    microsoftDocUrl: DOC_TEAMS,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "partial",
      "m365-bp": "partial",
      "m365-e3": "partial",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-loop-whiteboard-intranet",
    parentCapabilityId: "collab-chat-meetings-webinars",
    name: {
      tr: "Microsoft Loop Çalışma Alanları, Whiteboard Beyaz Tahta & SharePoint İntranet",
      en: "Microsoft Loop Workspaces, Whiteboard & SharePoint Intranet Portals",
    },
    servicePlanCode: "MICROSOFT_LOOP",
    microsoftDocUrl: DOC_TEAMS,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "partial",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },

  // 4. voice-cloud-pbx
  {
    id: "sf-pbx-ivr-queues",
    parentCapabilityId: "voice-cloud-pbx",
    name: {
      tr: "Bulut Santral (Cloud PBX), IVR Otomatik Karşılama & Çağrı Kuyrukları",
      en: "Cloud PBX Call Control, Auto-Attendants (IVR) & Call Queues",
    },
    servicePlanCode: "MCOEV",
    microsoftDocUrl: DOC_VOICE,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["teams-phone"],
  },
  {
    id: "sf-direct-routing-operator",
    parentCapabilityId: "voice-cloud-pbx",
    name: {
      tr: "Mevcut Telekom Operatörünü Bağlama (SBC Direct Routing / Operator Connect)",
      en: "BYO Telecom Carrier Trunking (SBC Direct Routing / Operator Connect)",
    },
    servicePlanCode: "MCOEV",
    microsoftDocUrl: DOC_VOICE,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["teams-phone"],
  },
  {
    id: "sf-sip-deskphone-mobile",
    parentCapabilityId: "voice-cloud-pbx",
    name: {
      tr: "Fiziksel SIP Masa Telefonu Ağ Geçidi & Teams Phone Mobile GSM Entegrasyonu",
      en: "Physical SIP Deskphone Gateway & Teams Phone Mobile Integration",
    },
    servicePlanCode: "MCOEV",
    microsoftDocUrl: DOC_VOICE,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["teams-phone"],
  },
  {
    id: "sf-omnichannel-ccaas-barge",
    parentCapabilityId: "voice-cloud-pbx",
    name: {
      tr: "Çok Kanallı Çağrı Merkezi (Omnichannel ACD, Süpervizör Whisper/Barge & WFM)",
      en: "Full Omnichannel Contact Center (Supervisor Barge-In, WFM & Compliance Recording)",
    },
    microsoftDocUrl: DOC_VOICE,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
    competitorNotes: {
      "genesys-cloud-cx": {
        level: "full",
        noteTr: "Genesys bu alanda tam CCaaS çözümüdür; M365 Teams Phone ile entegre korunmalıdır.",
        noteEn: "Genesys provides full omnichannel CCaaS missing from standard Teams Phone.",
      },
    },
  },

  // 5. bi-enterprise-analytics
  {
    id: "sf-pbi-report-sharing",
    parentCapabilityId: "bi-enterprise-analytics",
    name: {
      tr: "Kurumsal Power BI Panoları Yayınlama, Paylaşma & Satır Bazlı Güvenlik (RLS)",
      en: "Enterprise Power BI Dashboard Publishing, Viewing & Row-Level Security (RLS)",
    },
    servicePlanCode: "BI_AZURE_P2",
    microsoftDocUrl: DOC_PBI,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["power-bi-pro"],
  },
  {
    id: "sf-seeded-power-automate",
    parentCapabilityId: "bi-enterprise-analytics",
    name: {
      tr: "Standart M365 Konnektörlü Power Automate İş Akışı & Power Apps Formları",
      en: "Seeded Power Automate Cloud Flows & Internal Power Apps Canvas Forms",
    },
    servicePlanCode: "FLOW_O365_P2",
    microsoftDocUrl: DOC_PBI,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "partial",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-planner-lists-boards",
    parentCapabilityId: "bi-enterprise-analytics",
    name: {
      tr: "Ekip Görev Panoları (Microsoft Planner) & Yapılandırılmış İş Listeleri (Lists)",
      en: "Team Kanban Task Boards (Microsoft Planner) & Microsoft Lists",
    },
    servicePlanCode: "PROJECTWORKMANAGEMENT",
    microsoftDocUrl: DOC_TEAMS,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "full",
      "o365-e1": "full",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-qualified-esignature",
    parentCapabilityId: "bi-enterprise-analytics",
    name: {
      tr: "Küresel Yasal Geçerli (eIDAS / ESIGN) Dış Müşteri Nitelikli E-İmza Zarfları",
      en: "External Legally Binding eIDAS / ESIGN Qualified Digital Signature Envelopes",
    },
    microsoftDocUrl: DOC_PBI,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
    competitorNotes: {
      "docusign-esign": {
        level: "full",
        noteTr: "M365 E3/E5 dış yasal e-imza zarfı içermez; DocuSign Teams/Word entegrasyonuyla tamamlayıcıdır.",
        noteEn: "M365 excludes external eSignature envelopes; DocuSign integrates natively.",
      },
      "adobe-acrobat-sign": {
        level: "full",
        noteTr: "Adobe Acrobat Sign yasal e-imza ve PDF düzenleme boşluğunu doldurur.",
        noteEn: "Adobe Acrobat Sign fills native eSignature & Pro PDF gaps.",
      },
    },
  },

  // 6. backup-immutable-pitr
  {
    id: "sf-airgapped-worm-backup",
    parentCapabilityId: "backup-immutable-pitr",
    name: {
      tr: "Tenant Dışı İzole & Değiştirilemez (Immutable WORM) Yedek Kopyası",
      en: "Tenant-Isolated Air-Gapped Immutable (WORM) Backup Storage",
    },
    microsoftDocUrl: DOC_BACKUP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-fast-ransomware-pitr",
    parentCapabilityId: "backup-immutable-pitr",
    name: {
      tr: "Fidye Yazılımı Sonrası Toplu Noktasal Zaman Geri Dönüşü (Point-in-Time Restore)",
      en: "Fast Bulk Ransomware Point-in-Time Restore (Exchange, SPO, OneDrive)",
    },
    microsoftDocUrl: DOC_BACKUP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-entra-intune-config-backup",
    parentCapabilityId: "backup-immutable-pitr",
    name: {
      tr: "Entra ID Nesneleri, Grup & Intune Koşullu Erişim Politikası Yedekleme",
      en: "Entra ID Objects, Groups & Intune Policy Configuration Backup",
    },
    microsoftDocUrl: DOC_BACKUP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-purview-compliance-retention",
    parentCapabilityId: "backup-immutable-pitr",
    name: {
      tr: "Purview Hukuki Saklama Etiketleri & eKeşif (Retention Hold — Yedekleme Değildir)",
      en: "Purview Compliance Retention Labels & eDiscovery Hold (Not PITR Backup)",
    },
    servicePlanCode: "RECORDS_MANAGEMENT",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "partial",
      "m365-bp": "partial",
      "m365-e3": "partial",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite"],
  },

  // 7. core-intune-mdm
  {
    id: "sf-autopilot-zero-touch",
    parentCapabilityId: "core-intune-mdm",
    name: {
      tr: "Windows Autopilot Sıfır-Dokunuşla Kurulum & BitLocker Anahtar Yönetimi",
      en: "Windows Autopilot Zero-Touch Provisioning & BitLocker Key Escrow",
    },
    servicePlanCode: "INTUNE_A",
    microsoftDocUrl: DOC_INTUNE,
    basePlanSupport: {
      "m365-f1": "full",
      "m365-f3": "full",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-mam-byod-protection",
    parentCapabilityId: "core-intune-mdm",
    name: {
      tr: "Kişisel Telefonda (BYOD) Cihaz Kaydı Olmadan Uygulama Veri Koruması (MAM)",
      en: "Enrollment-Free Mobile Application Management (MAM) for BYOD iOS/Android",
    },
    servicePlanCode: "INTUNE_A",
    microsoftDocUrl: DOC_INTUNE,
    basePlanSupport: {
      "m365-f1": "full",
      "m365-f3": "full",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-windows-autopatch-laps",
    parentCapabilityId: "core-intune-mdm",
    name: {
      tr: "Windows Autopatch Otomatik Güncelleme Halkaları & Windows LAPS Yerel Admin Parolası",
      en: "Windows Autopatch Update Rings & Windows Cloud LAPS",
    },
    servicePlanCode: "WINDOWSAUTOPATCH",
    microsoftDocUrl: DOC_INTUNE,
    basePlanSupport: {
      "m365-f1": "partial",
      "m365-f3": "partial",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },

  // 8. uem-mdm-remote-apple
  {
    id: "sf-intune-remote-help",
    parentCapabilityId: "uem-mdm-remote-apple",
    name: {
      tr: "Yardım Masası Rol Tabanlı Uzak Ekran Kontrolü (Intune Remote Help — E5'te bile ek paket!)",
      en: "RBAC Helpdesk Attended Remote Screen Control (Intune Remote Help Add-on)",
    },
    servicePlanCode: "INTUNE_REMOTE_HELP",
    microsoftDocUrl: DOC_INTUNE_ADDON,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: ["intune-suite"],
  },
  {
    id: "sf-intune-epm-privilege",
    parentCapabilityId: "uem-mdm-remote-apple",
    name: {
      tr: "Yerel Admin Yetkisini Kaldırıp Uygulama Bazlı Onaylı Yükseltme (Endpoint Privilege Mgmt)",
      en: "Endpoint Privilege Management (Least-Privilege Local Admin Elevation)",
    },
    servicePlanCode: "INTUNE_EPM",
    microsoftDocUrl: DOC_INTUNE_ADDON,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: ["intune-suite"],
  },
  {
    id: "sf-enterprise-app-catalog-pki",
    parentCapabilityId: "uem-mdm-remote-apple",
    name: {
      tr: "3. Parti Uygulama Otomatik Yama Kataloğu (Enterprise App Mgmt) & Cloud PKI",
      en: "3rd-Party App Auto-Patching Catalog (Enterprise App Mgmt) & Cloud PKI",
    },
    servicePlanCode: "INTUNE_SUITE",
    microsoftDocUrl: DOC_INTUNE_ADDON,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: ["intune-suite"],
  },
  {
    id: "sf-unattended-server-external-remote",
    parentCapabilityId: "uem-mdm-remote-apple",
    name: {
      tr: "Gözetimsiz Linux/Sunucu/OT Erişimi & Kurum Dışı Müşteri Cihazına Anlık Destek",
      en: "Unattended Server/Linux/OT Access & External Unmanaged Customer Support",
    },
    microsoftDocUrl: DOC_INTUNE_ADDON,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },

  // 9. dlp-teams-endpoint
  {
    id: "sf-exo-spo-onedrive-dlp",
    parentCapabilityId: "dlp-teams-endpoint",
    name: {
      tr: "Exchange E-Posta, SharePoint & OneDrive Dosya Paylaşım Temel DLP",
      en: "Exchange Email, SharePoint & OneDrive Cloud File Sharing DLP",
    },
    servicePlanCode: "MIP_S_CLP1",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-flw"],
  },
  {
    id: "sf-teams-chat-realtime-dlp",
    parentCapabilityId: "dlp-teams-endpoint",
    name: {
      tr: "Microsoft Teams Birebir Sohbet & Kanal İçi Gerçek Zamanlı Mesaj/Dosya DLP",
      en: "Real-Time Microsoft Teams 1:1 Chat & Channel Message DLP",
    },
    servicePlanCode: "MICROSOFTENDPOINTDLP",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-flw"],
  },
  {
    id: "sf-endpoint-usb-print-browser-dlp",
    parentCapabilityId: "dlp-teams-endpoint",
    name: {
      tr: "Windows & macOS Ajansız Endpoint DLP (USB, Yazıcı, Pano ve Tarayıcı Yükleme Engeli)",
      en: "OS-Native Agentless Endpoint DLP (USB, Print, Clipboard & Browser Upload Block)",
    },
    servicePlanCode: "MICROSOFTENDPOINTDLP",
    microsoftDocUrl: DOC_END_DLP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp", "purview-suite-flw"],
  },
  {
    id: "sf-insider-risk-adaptive",
    parentCapabilityId: "dlp-teams-endpoint",
    name: {
      tr: "İç Tehdit Yönetimi (Insider Risk) & Risk Skoruna Göre Dinamik Sıkılaşan DLP (Adaptive Protection)",
      en: "Insider Risk Management & Risk-Driven Adaptive DLP Protection",
    },
    servicePlanCode: "INSIDER_RISK",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp", "purview-suite-flw"],
  },

  // 10. dlp-copilot-mip-dspm
  {
    id: "sf-manual-sensitivity-labels",
    parentCapabilityId: "dlp-copilot-mip-dspm",
    name: {
      tr: "Kullanıcı Manuel Duyarlılık Etiketleme & Kalıcı RMS Belge Şifreleme",
      en: "Manual Sensitivity Labeling & Persistent RMS File Encryption",
    },
    servicePlanCode: "MIP_S_CLP1",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-flw"],
  },
  {
    id: "sf-auto-labeling-client-service",
    parentCapabilityId: "dlp-copilot-mip-dspm",
    name: {
      tr: "İçeriğe Göre Otomatik Duyarlılık Etiketleme (Office İstemci & SharePoint Sunucu Tarafı)",
      en: "Automatic Content-Based Sensitivity Labeling (Client & SharePoint At-Rest)",
    },
    servicePlanCode: "MIP_S_CLP2",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp", "purview-suite-flw"],
  },
  {
    id: "sf-copilot-inline-prompt-dlp",
    parentCapabilityId: "dlp-copilot-mip-dspm",
    name: {
      tr: "M365 Copilot Prompt DLP & 'Çok Gizli' Etiketli Dosyaların Özetlenmesini Engelleme",
      en: "M365 Copilot Inline Prompt DLP & Restricted Label Grounding Exclusion",
    },
    servicePlanCode: "MIP_S_CLP2",
    microsoftDocUrl: DOC_AI_DLP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp", "purview-suite-flw"],
  },
  {
    id: "sf-dspm-for-ai-oversharing",
    parentCapabilityId: "dlp-copilot-mip-dspm",
    name: {
      tr: "DSPM for AI: Aşırı Paylaşılmış (Overshared) SharePoint Verisi & Gölge AI Keşfi",
      en: "DSPM for AI: Oversharing Posture Assessment & Shadow AI Discovery",
    },
    servicePlanCode: "INSIDER_RISK",
    microsoftDocUrl: DOC_AI_DLP,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp"],
  },

  // 11. dlp-onprem-network-ocr
  {
    id: "sf-onprem-smb-scanner-ocr",
    parentCapabilityId: "dlp-onprem-network-ocr",
    name: {
      tr: "Purview On-Premises Dosya Sunucusu (SMB) Tarayıcısı & Görsel İçi OCR Tarama",
      en: "Purview On-Premises SMB File Share Scanner & Image OCR Inspection",
    },
    servicePlanCode: "MIP_S_CLP2",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "partial",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp"],
  },
  {
    id: "sf-exact-data-match-edm",
    parentCapabilityId: "dlp-onprem-network-ocr",
    name: {
      tr: "Tam Veri Eşleşmesi (EDM — Milyonlarca Müşteri Satırını Hash'leyerek Sıfır Yanlış-Pozitif)",
      en: "Exact Data Match (EDM Multi-Million Row Hashed Database Matching)",
    },
    servicePlanCode: "MIP_S_CLP2",
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["purview-suite", "purview-suite-bp"],
  },
  {
    id: "sf-hardware-span-icap-dlp",
    parentCapabilityId: "dlp-onprem-network-ocr",
    name: {
      tr: "Fiziksel Ağ Katmanı (SPAN / TAP / ICAP Proxy) Paket İnceleme Cihazı",
      en: "Legacy Network SPAN / TAP / ICAP Gateway Packet DLP Appliance",
    },
    microsoftDocUrl: DOC_PURVIEW,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },

  // 12. core-entra-sso-mfa
  {
    id: "sf-saml-oidc-sso-ca",
    parentCapabilityId: "core-entra-sso-mfa",
    name: {
      tr: "Sınırsız SAML/OIDC Uygulama SSO & Cihaz/Konum Bazlı Koşullu Erişim (Conditional Access)",
      en: "Unlimited SAML/OIDC App SSO & Device/Location Conditional Access",
    },
    servicePlanCode: "AAD_PREMIUM",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "full",
      "m365-f3": "full",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-sspr-passwordless-fido2",
    parentCapabilityId: "core-entra-sso-mfa",
    name: {
      tr: "Hibrit AD Self-Servis Parola Sıfırlama (SSPR) & FIDO2 Passkey MFA",
      en: "Hybrid AD Self-Service Password Reset (SSPR) & Phishing-Resistant Passkey MFA",
    },
    servicePlanCode: "AAD_PREMIUM",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "full",
      "m365-f3": "full",
      "o365-e1": "partial",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: [],
  },
  {
    id: "sf-entra-p2-risk-pim",
    parentCapabilityId: "core-entra-sso-mfa",
    name: {
      tr: "Sızdırılmış Kimlik Riski Koruması (ID Protection) & Tam Zamanında Yetki Yükseltme (PIM)",
      en: "Risk-Based Sign-In Protection & Just-in-Time Privileged Identity Management (PIM)",
    },
    servicePlanCode: "AAD_PREMIUM_P2",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite", "entra-suite"],
  },

  // 13. sec-edr-xdr
  {
    id: "sf-mde-p1-ngav-asr",
    parentCapabilityId: "sec-edr-xdr",
    name: {
      tr: "Yeni Nesil Antivirüs (NGAV), Saldırı Yüzeyi Azaltma (ASR) & USB Cihaz İzin Listesi",
      en: "Next-Gen Antivirus (NGAV), Attack Surface Reduction (ASR) & USB Device Control",
    },
    servicePlanCode: "MDE_LITE",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "full",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },
  {
    id: "sf-mde-p2-edr-hunting-live",
    parentCapabilityId: "sec-edr-xdr",
    name: {
      tr: "6 Aylık Davranışsal EDR Zaman Çizelgesi, Canlı Kabuk (Live Response) & KQL Tehdit Avcılığı",
      en: "6-Month Behavioral EDR Timeline, Live Response Shell & KQL Threat Hunting",
    },
    servicePlanCode: "WINDEFATP",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "partial",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },
  {
    id: "sf-xdr-mdi-mcas-disruption",
    parentCapabilityId: "sec-edr-xdr",
    name: {
      tr: "Yerel AD Yanal Hareket Tespiti (Defender for Identity) & Otomatik Saldırı Kesme (XDR)",
      en: "On-Prem AD Lateral Movement (Defender for Identity) & XDR Attack Disruption",
    },
    servicePlanCode: "ATA",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },

  // 14. sec-email-phish-sandbox
  {
    id: "sf-mdo-p1-safelinks-sandbox",
    parentCapabilityId: "sec-email-phish-sandbox",
    name: {
      tr: "Ekleri Sanal Alanda Patlatma (Safe Attachments Sandbox) & Tıklama Anı URL Koruması (Safe Links)",
      en: "Attachment Sandbox Detonation (Safe Attachments) & Time-of-Click Safe Links",
    },
    servicePlanCode: "ATP_ENTERPRISE",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "full",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },
  {
    id: "sf-mdo-p2-air-explorer",
    parentCapabilityId: "sec-email-phish-sandbox",
    name: {
      tr: "Otomatik E-Posta Küme İnceleme/Temizleme (AIR) & Threat Explorer Kampanya Avcılığı",
      en: "Automated Email Investigation & Remediation (AIR) & Threat Explorer",
    },
    servicePlanCode: "THREAT_INTELLIGENCE",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },
  {
    id: "sf-attack-simulation-training",
    parentCapabilityId: "sec-email-phish-sandbox",
    name: {
      tr: "Yerleşik Oltalama Simülasyonu & Kullanıcı Farkındalık Eğitimi (Attack Simulation Training)",
      en: "Built-In Phishing Attack Simulation & User Awareness Training",
    },
    servicePlanCode: "THREAT_INTELLIGENCE",
    microsoftDocUrl: DOC_DEFENDER,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "full",
      "m365-e7": "full",
    },
    unlockedByAddons: ["defender-suite"],
  },

  // 15. iam-ztna-sse-governance
  {
    id: "sf-entra-id-governance-jml",
    parentCapabilityId: "iam-ztna-sse-governance",
    name: {
      tr: "İK Sisteminden Otomatik İşe Giriş/Çıkış (Lifecycle Workflows) & Erişim Gözden Geçirme (IGA)",
      en: "HR-Driven Joiner/Mover/Leaver Workflows & Automated Access Reviews (IGA)",
    },
    servicePlanCode: "ENTRA_ID_GOVERNANCE",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "partial",
      "m365-e7": "full",
    },
    unlockedByAddons: ["entra-suite"],
  },
  {
    id: "sf-entra-private-access-ztna",
    parentCapabilityId: "iam-ztna-sse-governance",
    name: {
      tr: "VPN'siz Kimlik Merkezli Özel Uygulama Erişimi (Entra Private Access ZTNA)",
      en: "VPN-less Identity-Centric Private App Access (Entra Private Access ZTNA)",
    },
    servicePlanCode: "ENTRA_PRIVATE_ACCESS",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "full",
    },
    unlockedByAddons: ["entra-suite"],
  },
  {
    id: "sf-entra-internet-access-swg",
    parentCapabilityId: "iam-ztna-sse-governance",
    name: {
      tr: "Güvenli İnternet Ağ Geçidi (SWG), Web Kategori Filtreleme & Evrensel Tenant Kısıtı",
      en: "Cloud Secure Web Gateway (SWG), Web Filtering & Universal Tenant Restrictions",
    },
    servicePlanCode: "ENTRA_INTERNET_ACCESS",
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "full",
    },
    unlockedByAddons: ["entra-suite"],
  },
  {
    id: "sf-vaulted-pam-session-record",
    parentCapabilityId: "iam-ztna-sse-governance",
    name: {
      tr: "Sunucu/Veritabanı Paylaşımlı Parola Kasası (Vault) & SSH/RDP Video Oturum Kaydı (PAM)",
      en: "Server/DB Shared Password Vaulting & SSH/RDP Session Recording (PAM)",
    },
    microsoftDocUrl: DOC_ENTRA,
    basePlanSupport: {
      "m365-f1": "none",
      "m365-f3": "none",
      "o365-e1": "none",
      "m365-bp": "none",
      "m365-e3": "none",
      "m365-e5": "none",
      "m365-e7": "none",
    },
    unlockedByAddons: [],
  },
];

const CURATED_SUBCATEGORY = {
  tr: "Lisans Karar Noktaları (Uzman Özeti)",
  en: "Licensing Decision Points (Expert Summary)",
};

const REFERENCED_CURATED_IDS = new Set(
  ONTOLOGY_SUB_FEATURES.map((s) => s.curatedRef).filter(Boolean) as string[]
);

/**
 * v5 full-capacity catalogue: every atomic ontology node (official-CSV-mapped)
 * plus curated decision items that have no 1:1 ontology node. No truncation.
 */
// Plan entitlement and scope of a compound procurement criterion are distinct.
const licenseDocs = {
  endpoint: "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description",
  isolation: "https://learn.microsoft.com/en-us/defender-endpoint/defender-endpoint-plan-1",
  mail: "https://learn.microsoft.com/en-us/office365/servicedescriptions/office-365-advanced-threat-protection-service-description",
  purview: "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
  backup: "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-pricing",
  server: "https://learn.microsoft.com/en-us/defender-endpoint/onboard-windows-server",
  service: "https://learn.microsoft.com/en-us/defender-xdr/defender-experts/defender-experts-mdr-prerequisites",
};

function reviewedPlan(sf: SubFeatureItem): SubFeatureItem {
  const id = sf.ontologyId ?? "";
  const leaf = id.split(".").pop();
  function note(key: keyof typeof licenseDocs, tr: string, en: string, limit = false): SubFeatureItem {
    const basePlanSupport = { ...sf.basePlanSupport };
    if (limit) {
      for (const plan of ["m365-e3", "m365-e5"]) {
        if (basePlanSupport[plan] === "full") basePlanSupport[plan] = "partial";
      }
    }
    return { ...sf, basePlanSupport, unlockedByAddons: limit ? [] : sf.unlockedByAddons,
      licenseReview: { tr, en, url: licenseDocs[key], date: "2026-12-15" } };
  }
  switch (leaf) {
    case "ngav_malware_prevention":
      return note("endpoint", "E3, Endpoint P1 içerir. E5, P2 içerir.", "E3 includes Endpoint P1. E5 includes P2.");
    case "device_network_isolation":
      return note("isolation", "P1 ve P2 cihaz yalıtımı sunar. İşletim sistemini kontrol edin.", "P1 and P2 include isolation. Check the operating system.");
    case "behavioral_edr_timeline":
      return note("endpoint", "EDR için E5, Defender Suite veya Endpoint P2 gerekir. Altı aylık geçmişi ayrıca doğrulayın.", "EDR requires E5, Defender Suite or Endpoint P2. Verify six months of history separately.", true);
    case "server_edr":
      return note("server", "E3 ve E5 kullanıcı lisansları sunucu lisansının yerini tutmaz.", "Server licensing is separate from E3 and E5 user rights.", true);
    case "managed_mdr_overwatch":
      return note("service", "Defender Experts MDR hizmetini ve ön koşullarını ayrıca doğrulayın.", "Verify the separate Defender Experts MDR service and prerequisites.", true);
    case "realtime_cve_inventory":
      return note("endpoint", "P2 temel zafiyet yönetimi içerir. Gerçek zamanlı envanteri varsaymayın.", "P2 includes core vulnerability management. Verify inventory latency separately.", true);
    case "attachment_sandbox_detonation":
    case "time_of_click_url_protection":
    case "qr_code_quishing_detection":
      return note("mail", "Office 365 için Defender P1, 1 Temmuz 2026 itibarıyla E3’e dahil. E5, P2 içerir. Dosya kapsamını ayrıca sınayın.", "E3 includes Defender for Office 365 P1 from July 1, 2026. E5 includes P2. Test file coverage separately.");
    case "bec_behavioral_impersonation":
      return note("mail", "E3 ve E5 kimlik avı koruması içerir. Kişisel yazım tarzı analizi doğrulanmadı.", "E3 and E5 include anti-phishing. Personal writing-style analysis is unconfirmed.", true);
    case "dmarc_dkim_enforcement":
      return note("mail", "Her iki planda da DMARC rapor kapsamını ayrıca doğrulayın.", "Verify DMARC reporting separately for both plans.", true);
    case "automated_email_remediation":
      return note("mail", "Otomatik inceleme için Office 365 için Defender P2 gerekir. E5’e dahildir, E3 tek başına yetmez.", "AIR requires Defender for Office 365 P2, included with E5. E3 alone is insufficient.");
    case "email_dlp":
    case "manual_sensitivity_labels":
      return note("purview", "E3 ve E5 temel kapsamı içerir. Uç nokta hakları ayrıdır.", "E3 and E5 cover the baseline. Endpoint rights are separate.");
    case "exact_data_match_edm":
    case "genai_browser_prompt_dlp":
    case "multicloud_dspm_discovery":
      return note("purview", "Purview paketini, veri kaynağını ve kullandıkça öde koşullarını doğrulayın.", "Verify the Purview entitlement, data source and metering terms.");
  }
  if (id.startsWith("data_security.endpoint_dlp.")) return note("purview",
    "Endpoint DLP için E5 veya uygun Purview lisansını ve platform desteğini doğrulayın.",
    "Verify E5 or applicable Purview licensing for Endpoint DLP and platform support.");
  if (id.startsWith("backup_archiving_ediscovery.immutable_saas_backup.")) return note("backup",
    "Microsoft 365 Backup ayrı tüketim ücretine tabidir. Bu bilgi işlev eşdeğerliğini doğrulamaz.",
    "Microsoft 365 Backup is metered separately. Billing does not establish feature parity.");
  return sf;
}

export const ALL_SUB_FEATURES: SubFeatureItem[] = [
  ...ONTOLOGY_SUB_FEATURES.map(reviewedPlan),
  ...SUB_FEATURES.filter((s) => !REFERENCED_CURATED_IDS.has(s.id)).map((s) => ({
    ...s,
    subcategory: CURATED_SUBCATEGORY,
    provenance: "curated" as const,
  })),
];

export function subFeatureSearchText(sf: SubFeatureItem): string {
  return [
    sf.name.tr,
    sf.name.en,
    sf.servicePlanCode ?? "",
    sf.subcategory?.tr ?? "",
    sf.subcategory?.en ?? "",
    sf.domainName?.tr ?? "",
    sf.separateSku?.en ?? "",
    ...Object.values(sf.matchedServicePlans ?? {}),
  ]
    .join(" ")
    .toLocaleLowerCase("tr");
}

export function groupSubFeaturesBySubcategory(
  items: SubFeatureItem[],
  locale: Locale
): { label: string; items: SubFeatureItem[] }[] {
  const order: string[] = [];
  const map = new Map<string, SubFeatureItem[]>();
  for (const it of items) {
    const label = it.subcategory?.[locale] ?? CURATED_SUBCATEGORY[locale];
    if (!map.has(label)) {
      map.set(label, []);
      order.push(label);
    }
    map.get(label)!.push(it);
  }
  return order.map((label) => ({ label, items: map.get(label)! }));
}
