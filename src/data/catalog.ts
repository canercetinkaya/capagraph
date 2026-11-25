export type Locale = "tr" | "en";

export type SupportLevel = "full" | "partial" | "none";

export type AudienceLens = "architect" | "sales_cfo" | "partner_pitch";

export type EcosystemRelationship =
  | "replaces"
  | "hybrid_overlap"
  | "integrates_enhances"
  | "fills_native_gap";

export type CapabilityCategory =
  | "collaboration_meetings"
  | "voice_telephony"
  | "endpoint_uem_remote"
  | "backup_continuity"
  | "workflow_esign_bi"
  | "purview_data_security"
  | "ai_copilot_governance"
  | "endpoint_security"
  | "email_collab_security"
  | "identity_zero_trust";

export interface LocalizedText {
  tr: string;
  en: string;
}

export interface M365Sku {
  id: string;
  officialStringId: string;
  name: string;
  shortName: string;
  family: "frontline" | "business" | "enterprise" | "addon";
  isAddon: boolean;
  eligibleBaseSkus?: string[];
  maxOrgSeats?: number;
  listPriceUsd: number;
  includesDesktopApps: boolean;
  includesMailbox: boolean;
  supportsCopilotAddon: boolean;
  includesCopilot: boolean;
  summary: LocalizedText;
  officialDocUrl: string;
  lastVerified: string;
}

export interface Capability {
  id: string;
  category: CapabilityCategory;
  name: LocalizedText;
  description: LocalizedText;
  isCriticalForCopilot: boolean;
  skuSupport: Record<
    string,
    {
      level: SupportLevel;
      note: LocalizedText;
      citationUrl: string;
    }
  >;
}

export interface CompetitorCapabilityDetail {
  level: SupportLevel;
  architectureNote: LocalizedText;
  citationUrl: string;
}

export interface CompetitorProduct {
  id: string;
  vendor: string;
  productName: string;
  category: CapabilityCategory;
  relationship: EcosystemRelationship;
  indicativePriceUsd: number;
  overlapsM365Suite: string;
  summary: LocalizedText;
  partnerPitchBrief: LocalizedText;
  officialUrl: string;
  lastVerified: string;
  capabilities: Record<string, CompetitorCapabilityDetail>;
}

export interface WorkforcePersona {
  id: string;
  name: LocalizedText;
  seats: number;
  currentSkuHint: string;
  needsDesktopOffice: boolean;
  usesOnPremOffice: boolean;
  mobileOrWebOnly: boolean;
  needsMailbox: boolean;
  needsCopilot: boolean;
  needsAdvancedDlp: boolean;
  needsCloudVoice?: boolean;
  needsPowerBi?: boolean;
}

export type CompetitorAction = "none" | "keep" | "migrate";

export interface ScenarioPreset {
  id: string;
  badge: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
}

export const RELATIONSHIP_LABELS: Record<EcosystemRelationship, LocalizedText> = {
  replaces: {
    tr: "Doğrudan Alternatif / Konsolidasyon Adayı",
    en: "Direct Alternative / Consolidation Candidate",
  },
  hybrid_overlap: {
    tr: "Kısmi Çakışma + Niş Farklılık",
    en: "Hybrid Overlap + Specialized Nuance",
  },
  integrates_enhances: {
    tr: "M365 İle Entegre Olur & Güçlendirir",
    en: "Integrates & Enhances M365",
  },
  fills_native_gap: {
    tr: "M365 Yerel Boşluğunu Doldurur (Tamamlayıcı)",
    en: "Fills Native M365 Gap (Complementary)",
  },
};

export const CATEGORY_LABELS: Record<CapabilityCategory, LocalizedText> = {
  collaboration_meetings: {
    tr: "İletişim, Toplantı & Ortak Çalışma",
    en: "Collaboration, Chat & Meetings",
  },
  voice_telephony: {
    tr: "Bulut Santral & Ses (PSTN / Voice)",
    en: "Cloud Voice & Telephony",
  },
  endpoint_uem_remote: {
    tr: "Cihaz Yönetimi (UEM), Apple & Uzak Destek",
    en: "Endpoint UEM, Apple & Remote Help",
  },
  backup_continuity: {
    tr: "M365 Yedekleme & İş Sürekliliği",
    en: "SaaS Backup & Continuity",
  },
  workflow_esign_bi: {
    tr: "İş Zekası (BI), E-İmza & Otomasyon",
    en: "BI Analytics, eSignature & Workflow",
  },
  purview_data_security: {
    tr: "Veri Güvenliği & Purview DLP",
    en: "Data Security & Purview DLP",
  },
  ai_copilot_governance: {
    tr: "Copilot & Üretken AI Yönetişimi",
    en: "Copilot & GenAI Governance",
  },
  endpoint_security: {
    tr: "Uç Nokta Güvenliği (EDR / XDR)",
    en: "Endpoint Security (EDR / XDR)",
  },
  email_collab_security: {
    tr: "E-Posta & İş Birliği Güvenliği",
    en: "Email & Collaboration Security",
  },
  identity_zero_trust: {
    tr: "Kimlik & Sıfır Güven Ağ (Entra / SSE)",
    en: "Identity & Zero Trust (Entra / SSE)",
  },
};

export const M365_SKUS: M365Sku[] = [
  {
    id: "m365-f1",
    officialStringId: "SPE_F1",
    name: "Microsoft 365 F1",
    shortName: "M365 F1",
    family: "frontline",
    isAddon: false,
    listPriceUsd: 2.25,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "Saha/mobil çalışanlar için salt-okunur Web Office, Teams, Entra ID P1 ve Intune P1 (e-posta kutusu içermez).",
      en: "Frontline plan with read-only Web Office, Teams, Entra ID P1, and Intune P1 (no Exchange mailbox rights).",
    },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/frontline-plans-and-pricing",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-f3",
    officialStringId: "SPE_F3",
    name: "Microsoft 365 F3",
    shortName: "M365 F3",
    family: "frontline",
    isAddon: false,
    listPriceUsd: 8.0,
    includesDesktopApps: false,
    includesMailbox: true,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "Saha çalışanları için Web/Mobil Office düzenleme, 2 GB Exchange posta kutusu, Teams, Entra ID P1 ve Intune P1.",
      en: "Frontline plan with Web/Mobile Office editing, 2 GB Exchange mailbox, Teams, Entra ID P1, and Intune P1.",
    },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/frontline-plans-and-pricing",
    lastVerified: "2026-11-18",
  },
  {
    id: "o365-e1",
    officialStringId: "STANDARDPACK",
    name: "Office 365 E1",
    shortName: "O365 E1",
    family: "enterprise",
    isAddon: false,
    listPriceUsd: 10.0,
    includesDesktopApps: false,
    includesMailbox: true,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "50 GB Exchange, SharePoint, OneDrive, Teams ve Web Office. On-prem Office LTSC ortamlarında yaygındır; Entra P1/Intune içermez.",
      en: "50 GB Exchange, SharePoint, OneDrive, Teams, and Web Office. Common alongside on-prem Office LTSC; excludes Entra P1/Intune.",
    },
    officialDocUrl: "https://www.microsoft.com/en-us/microsoft-365/enterprise/office-365-e1",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-bp",
    officialStringId: "SPB",
    name: "Microsoft 365 Business Premium",
    shortName: "Business Prem",
    family: "business",
    isAddon: false,
    maxOrgSeats: 300,
    listPriceUsd: 22.0,
    includesDesktopApps: true,
    includesMailbox: true,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "300 koltuk sınırına kadar Masaüstü Office, Teams, Intune P1, Entra ID P1, Defender for Business, MDO P1 ve temel Purview.",
      en: "Up to 300-seat org cap: Desktop Office, Teams, Intune P1, Entra ID P1, Defender for Business, MDO P1, and baseline Purview.",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-business-service-description",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-e3",
    officialStringId: "SPE_E3",
    name: "Microsoft 365 E3",
    shortName: "M365 E3",
    family: "enterprise",
    isAddon: false,
    listPriceUsd: 39.0,
    includesDesktopApps: true,
    includesMailbox: true,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "Masaüstü Office, 100 GB Exchange, Teams, SharePoint/OneDrive, Entra ID P1, Intune P1, Defender P1 ve temel bulut DLP.",
      en: "Enterprise Desktop Office, 100 GB Exchange, Teams, SharePoint/OneDrive, Entra ID P1, Intune P1, Defender P1, and core cloud DLP.",
    },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/microsoft-365-plans-and-pricing",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-e5",
    officialStringId: "SPE_E5",
    name: "Microsoft 365 E5",
    shortName: "M365 E5",
    family: "enterprise",
    isAddon: false,
    listPriceUsd: 60.0,
    includesDesktopApps: true,
    includesMailbox: true,
    supportsCopilotAddon: true,
    includesCopilot: false,
    summary: {
      tr: "M365 E3 + Defender Suite + Purview Suite + Teams Phone Standard + Sesli Konferans + Power BI Pro hepsi bir arada kurumsal paket.",
      en: "M365 E3 + Defender Suite + Purview Suite + Teams Phone Standard + Audio Conferencing + Power BI Pro all-in-one suite.",
    },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/microsoft-365-plans-and-pricing",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-e7",
    officialStringId: "SPE_E7",
    name: "Microsoft 365 E7 (Frontier Suite)",
    shortName: "M365 E7",
    family: "enterprise",
    isAddon: false,
    listPriceUsd: 99.0,
    includesDesktopApps: true,
    includesMailbox: true,
    supportsCopilotAddon: false,
    includesCopilot: true,
    summary: {
      tr: "Mayıs 2026 Frontier Suite: M365 E5 + Microsoft 365 Copilot + Agent 365 + Microsoft Entra Suite tek lisansta birleşimi.",
      en: "May 2026 Frontier Suite: Bundles M365 E5 + Microsoft 365 Copilot + Agent 365 + Microsoft Entra Suite.",
    },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/microsoft-365-plans-and-pricing",
    lastVerified: "2026-11-18",
  },
  {
    id: "purview-suite",
    officialStringId: "INFORMATION_PROTECTION_COMPLIANCE",
    name: "Microsoft Purview Suite (Add-on)",
    shortName: "Purview Suite",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-e3"],
    listPriceUsd: 12.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "M365 E3 üzerine Defender almadan Endpoint DLP, Teams/Copilot DLP, Auto-Labeling, Insider Risk ve DSPM for AI açar.",
      en: "Adds Endpoint DLP, Teams/Copilot DLP, Auto-Labeling, Insider Risk, and DSPM for AI onto M365 E3 without Defender Suite.",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    lastVerified: "2026-11-18",
  },
  {
    id: "purview-suite-flw",
    officialStringId: "M365_F5_COMP",
    name: "Microsoft Purview Suite FLW (Frontline Add-on)",
    shortName: "Purview FLW",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-f1", "m365-f3"],
    listPriceUsd: 5.5,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "F1/F3 saha çalışanları için düşük maliyetle tam Purview DLP, Teams DLP, Otomatik Etiketleme ve İç Tehdit Yönetimi yetkisi.",
      en: "Grants full Purview DLP, Teams DLP, Auto-Labeling, and Insider Risk rights to F1/F3 Frontline seats.",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    lastVerified: "2026-11-18",
  },
  {
    id: "purview-suite-bp",
    officialStringId: "PURVIEW_SUITE_BP",
    name: "Microsoft Purview Suite for Business Premium",
    shortName: "Purview (BP)",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-bp"],
    maxOrgSeats: 300,
    listPriceUsd: 10.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Business Premium müşterileri için (maks. 300 koltuk) Endpoint DLP, Insider Risk ve Auto-Labeling yeteneklerini açan eklenti.",
      en: "Unlocks Endpoint DLP, Insider Risk, and Auto-Labeling on Business Premium (up to 300 seats).",
    },
    officialDocUrl:
      "https://techcommunity.microsoft.com/blog/microsoft-security-blog/introducing-new-security-and-compliance-add-ons-for-microsoft-365-business-premi/4449297",
    lastVerified: "2026-11-18",
  },
  {
    id: "defender-suite",
    officialStringId: "IDENTITY_THREAT_PROTECTION",
    name: "Microsoft Defender Suite (Add-on)",
    shortName: "Defender Suite",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-e3"],
    listPriceUsd: 12.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Defender for Endpoint P2, Defender for Office 365 P2, Defender for Identity, Cloud Apps ve Entra ID P2 güvenlik paketi.",
      en: "Includes Defender for Endpoint P2, Defender for Office 365 P2, Defender for Identity, Cloud Apps, and Entra ID P2.",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description",
    lastVerified: "2026-11-18",
  },
  {
    id: "entra-suite",
    officialStringId: "ENTRA_SUITE",
    name: "Microsoft Entra Suite (Add-on)",
    shortName: "Entra Suite",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-e3", "m365-e5"],
    listPriceUsd: 12.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Entra Private Access (ZTNA), Entra Internet Access (SSE/SWG), Entra ID Governance, ID Protection ve Verified ID.",
      en: "Unifies Entra Private Access (ZTNA), Internet Access (SSE/SWG), ID Governance, ID Protection, and Verified ID.",
    },
    officialDocUrl: "https://learn.microsoft.com/en-us/entra/fundamentals/licensing",
    lastVerified: "2026-11-17",
  },
  {
    id: "intune-suite",
    officialStringId: "INTUNE_SUITE",
    name: "Microsoft Intune Suite (Add-on)",
    shortName: "Intune Suite",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-f1", "m365-f3", "m365-bp", "m365-e3", "m365-e5", "m365-e7"],
    listPriceUsd: 10.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Intune P1 üzerine Remote Help (Uzak Destek), Endpoint Privilege Management (EPM), Kurumsal Uygulama Kataloğu ve Cloud PKI ekler.",
      en: "Adds Remote Help, Endpoint Privilege Management (EPM), Enterprise App Management, and Cloud PKI onto Intune P1.",
    },
    officialDocUrl: "https://learn.microsoft.com/en-us/mem/intune/fundamentals/intune-add-ons",
    lastVerified: "2026-11-18",
  },
  {
    id: "teams-phone",
    officialStringId: "MCOEV",
    name: "Microsoft Teams Phone Standard (Add-on)",
    shortName: "Teams Phone",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-f3", "o365-e1", "m365-bp", "m365-e3"],
    listPriceUsd: 10.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Bulut santral (PBX), çağrı aktarma, otomatik karşılama, Direct Routing / Operator Connect yeteneği (M365 E5 ve E7 içinde ücretsiz gelir!).",
      en: "Cloud PBX call control, auto-attendants, and Direct Routing / Operator Connect (bundled inside M365 E5 & E7!).",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/microsoft-teams-add-on-licensing",
    lastVerified: "2026-11-18",
  },
  {
    id: "power-bi-pro",
    officialStringId: "BI_AZURE_P2",
    name: "Power BI Pro (Add-on)",
    shortName: "Power BI Pro",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-f1", "m365-f3", "o365-e1", "m365-bp", "m365-e3"],
    listPriceUsd: 10.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: false,
    summary: {
      tr: "Kurumsal etkileşimli rapor paylaşımı ve iş zekası analitiği (M365 E5 ve E7 içinde dahildir!).",
      en: "Enterprise BI report publishing, dashboards, and sharing (bundled inside M365 E5 & E7!).",
    },
    officialDocUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type",
    lastVerified: "2026-11-18",
  },
  {
    id: "m365-copilot",
    officialStringId: "Microsoft_365_Copilot",
    name: "Microsoft 365 Copilot (Add-on)",
    shortName: "M365 Copilot",
    family: "addon",
    isAddon: true,
    eligibleBaseSkus: ["m365-f1", "m365-f3", "o365-e1", "m365-bp", "m365-e3", "m365-e5"],
    listPriceUsd: 30.0,
    includesDesktopApps: false,
    includesMailbox: false,
    supportsCopilotAddon: false,
    includesCopilot: true,
    summary: {
      tr: "Microsoft Graph tabanlı kurumsal üretken AI asistanı; Word, Excel, PowerPoint, Outlook, Teams ve Copilot Chat entegrasyonu.",
      en: "Microsoft Graph-grounded enterprise AI assistant integrated across Word, Excel, PowerPoint, Outlook, and Teams.",
    },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-licensing",
    lastVerified: "2026-11-18",
  },
];

const PURVIEW_DOC =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description";
const COPILOT_DLP_DOC =
  "https://learn.microsoft.com/en-us/purview/dlp-microsoft365-copilot-location-learn-about";
const ENDPOINT_DLP_DOC = "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about";
const LABELS_DOC = "https://learn.microsoft.com/en-us/purview/sensitivity-labels";
const AI_PURVIEW_DOC = "https://learn.microsoft.com/en-us/purview/ai-m365-copilot";
const DEFENDER_DOC =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description";
const ENTRA_DOC = "https://learn.microsoft.com/en-us/entra/fundamentals/licensing";
const TEAMS_DOC =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/teams-service-description/teams-feature-comparison";
const INTUNE_DOC = "https://learn.microsoft.com/en-us/mem/intune/fundamentals/licenses";
const BACKUP_DOC = "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview";

const OFFICE_APPS_DOC =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/office-applications-service-description/office-applications-service-description";
const EXCHANGE_DOC =
  "https://learn.microsoft.com/en-us/office365/servicedescriptions/exchange-online-service-description/exchange-online-limits";

export const CAPABILITIES: Capability[] = [
  {
    id: "core-office-desktop-apps",
    category: "collaboration_meetings",
    name: {
      tr: "Masaüstü & Mobil Office Uygulamaları (Word, Excel, PowerPoint, Outlook)",
      en: "Desktop & Mobile Office Apps (Word, Excel, PowerPoint, Outlook)",
    },
    description: {
      tr: "Bilgisayara kurulan tam sürüm Word, Excel, PowerPoint, Outlook uygulamaları ile Web ve mobil düzenleme hakları.",
      en: "Installable desktop Word, Excel, PowerPoint, and Outlook apps alongside Web and mobile editing rights.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": {
        level: "none",
        note: {
          tr: "Masaüstü uygulama yok; Web/Mobil üzerinde yalnızca salt-okunur görüntüleme.",
          en: "No desktop apps; read-only viewing on Web and mobile.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "m365-f3": {
        level: "partial",
        note: {
          tr: "Masaüstü kurulum yok; yalnızca Web ve mobil (10.1 inç altı ekran) düzenleme.",
          en: "No desktop install; Web and mobile (under 10.1-inch screen) editing only.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "o365-e1": {
        level: "partial",
        note: {
          tr: "Masaüstü Office içermez; yalnızca tarayıcı (Web) ve mobil Office içerir.",
          en: "Excludes desktop Office apps; Web and mobile apps only.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "m365-bp": {
        level: "full",
        note: {
          tr: "Tam Masaüstü, Web ve Mobil Office uygulamaları (5 cihaza kadar kurulum) dahildir.",
          en: "Full Desktop, Web, and Mobile Office apps (up to 5 devices/user) included.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "m365-e3": {
        level: "full",
        note: {
          tr: "Kurumsal Masaüstü Office (Microsoft 365 Apps for Enterprise) + Paylaşımlı Bilgisayar Aktivasyonu dahildir.",
          en: "Microsoft 365 Apps for Enterprise + Shared Computer Activation (VDI/RDS) included.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "m365-e5": {
        level: "full",
        note: {
          tr: "Kurumsal Masaüstü, Web ve Mobil Office tam sürüm dahildir.",
          en: "Full Microsoft 365 Apps for Enterprise across desktop, web, and mobile.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
      "m365-e7": {
        level: "full",
        note: {
          tr: "Tam Masaüstü Office + uygulama içi yerleşik Microsoft 365 Copilot dahildir.",
          en: "Full Desktop Office + built-in Microsoft 365 Copilot included.",
        },
        citationUrl: OFFICE_APPS_DOC,
      },
    },
  },
  {
    id: "core-exchange-mailbox",
    category: "collaboration_meetings",
    name: {
      tr: "Kurumsal E-Posta, Takvim & Arşiv (Exchange Online + OneDrive Bulut Depolama)",
      en: "Enterprise Email, Calendar & Archive (Exchange Online + OneDrive Storage)",
    },
    description: {
      tr: "Kullanıcıya özel e-posta kutusu kapasitesi, paylaşımlı takvim, hukuki arşiv ve kişisel OneDrive bulut alanı.",
      en: "Dedicated Exchange mailbox storage, shared calendars, archiving, and personal OneDrive cloud storage.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": {
        level: "none",
        note: {
          tr: "E-posta kutusu (Exchange mailbox) içermez; yalnızca Teams takvimi ve 2 GB OneDrive vardır.",
          en: "Excludes Exchange mailbox; includes Teams calendar and 2 GB OneDrive only.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "m365-f3": {
        level: "partial",
        note: {
          tr: "2 GB saha e-posta kutusu (Kiosk) ve 2 GB OneDrive alanı içerir.",
          en: "Includes 2 GB frontline mailbox and 2 GB OneDrive storage.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "o365-e1": {
        level: "full",
        note: {
          tr: "50 GB Exchange posta kutusu + 1 TB OneDrive depolama dahildir.",
          en: "Includes 50 GB Exchange Plan 1 mailbox + 1 TB OneDrive storage.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "m365-bp": {
        level: "full",
        note: {
          tr: "50 GB posta kutusu + 1.5 TB'a kadar genişleyen e-posta arşivi + 1 TB OneDrive dahildir.",
          en: "50 GB mailbox + auto-expanding archive + 1 TB OneDrive included.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "m365-e3": {
        level: "full",
        note: {
          tr: "100 GB posta kutusu + sınırsız arşiv (Auto-Expanding) + 1–5 TB+ OneDrive dahildir.",
          en: "100 GB Exchange Plan 2 mailbox + unlimited archive + 1–5 TB+ OneDrive.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "m365-e5": {
        level: "full",
        note: {
          tr: "100 GB posta kutusu + sınırsız arşiv + 1–5 TB+ OneDrive dahildir.",
          en: "100 GB mailbox + unlimited archive + 1–5 TB+ OneDrive included.",
        },
        citationUrl: EXCHANGE_DOC,
      },
      "m365-e7": {
        level: "full",
        note: {
          tr: "100 GB posta kutusu + sınırsız arşiv + Outlook içinde yerleşik Copilot dahildir.",
          en: "100 GB mailbox + unlimited archive + built-in Copilot in Outlook.",
        },
        citationUrl: EXCHANGE_DOC,
      },
    },
  },
  {
    id: "core-intune-mdm",
    category: "endpoint_uem_remote",
    name: {
      tr: "Temel Cihaz & Mobil Uygulama Yönetimi (Microsoft Intune Plan 1 / Autopilot)",
      en: "Core Device & Mobile App Management (Microsoft Intune Plan 1 / Autopilot)",
    },
    description: {
      tr: "Windows Autopilot sıfır-dokunuş kurulum, BitLocker disk şifreleme, iOS/Android/macOS cihaz uyumluluk politikaları.",
      en: "Windows Autopilot zero-touch provisioning, BitLocker policies, and iOS/Android/macOS MDM/MAM compliance.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": {
        level: "full",
        note: {
          tr: "Intune Plan 1 tam dahildir.",
          en: "Microsoft Intune Plan 1 included.",
        },
        citationUrl: INTUNE_DOC,
      },
      "m365-f3": {
        level: "full",
        note: {
          tr: "Intune Plan 1 tam dahildir.",
          en: "Microsoft Intune Plan 1 included.",
        },
        citationUrl: INTUNE_DOC,
      },
      "o365-e1": {
        level: "none",
        note: {
          tr: "Office 365 E1 içinde Intune cihaz yönetimi yoktur.",
          en: "Office 365 E1 excludes Microsoft Intune.",
        },
        citationUrl: INTUNE_DOC,
      },
      "m365-bp": {
        level: "full",
        note: {
          tr: "Intune Plan 1 ve Windows Autopilot tam dahildir.",
          en: "Intune Plan 1 and Windows Autopilot included.",
        },
        citationUrl: INTUNE_DOC,
      },
      "m365-e3": {
        level: "full",
        note: {
          tr: "Intune Plan 1, Autopilot ve Configuration Manager ortak yönetimi dahildir.",
          en: "Intune Plan 1, Autopilot, and ConfigMgr co-management included.",
        },
        citationUrl: INTUNE_DOC,
      },
      "m365-e5": {
        level: "full",
        note: {
          tr: "Intune Plan 1 dahildir.",
          en: "Intune Plan 1 included.",
        },
        citationUrl: INTUNE_DOC,
      },
      "m365-e7": {
        level: "full",
        note: {
          tr: "Intune Plan 1 dahildir.",
          en: "Intune Plan 1 included.",
        },
        citationUrl: INTUNE_DOC,
      },
    },
  },
  {
    id: "core-entra-sso-mfa",
    category: "identity_zero_trust",
    name: {
      tr: "Tek Oturum Açma (SSO), MFA & Cihaz/Konum Bazlı Koşullu Erişim (Entra ID P1)",
      en: "Single Sign-On (SSO), MFA & Conditional Access Policies (Entra ID P1)",
    },
    description: {
      tr: "Tüm bulut uygulamalarına tek şifreyle giriş, çok faktörlü doğrulama (MFA), self-servis parola sıfırlama ve Koşullu Erişim.",
      en: "Enterprise app SSO, MFA, self-service password reset (SSPR), and Conditional Access policies.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": {
        level: "full",
        note: {
          tr: "Entra ID Plan 1 (Koşullu Erişim + SSO) tam dahildir.",
          en: "Entra ID Plan 1 (Conditional Access + SSO) included.",
        },
        citationUrl: ENTRA_DOC,
      },
      "m365-f3": {
        level: "full",
        note: {
          tr: "Entra ID Plan 1 tam dahildir.",
          en: "Entra ID Plan 1 included.",
        },
        citationUrl: ENTRA_DOC,
      },
      "o365-e1": {
        level: "partial",
        note: {
          tr: "Yalnızca ücretsiz temel MFA (Security Defaults); Koşullu Erişim (Entra P1) içermez.",
          en: "Free baseline MFA only; excludes Conditional Access (Entra ID P1).",
        },
        citationUrl: ENTRA_DOC,
      },
      "m365-bp": {
        level: "full",
        note: {
          tr: "Entra ID Plan 1 (Koşullu Erişim, SSO ve SSPR) tam dahildir.",
          en: "Entra ID Plan 1 (Conditional Access, SSO, SSPR) included.",
        },
        citationUrl: ENTRA_DOC,
      },
      "m365-e3": {
        level: "full",
        note: {
          tr: "Entra ID Plan 1 tam dahildir.",
          en: "Entra ID Plan 1 included.",
        },
        citationUrl: ENTRA_DOC,
      },
      "m365-e5": {
        level: "full",
        note: {
          tr: "Entra ID Plan 1 + Plan 2 (Risk tabanlı kimlik koruma ve PIM) dahildir.",
          en: "Entra ID Plan 1 + Plan 2 (Risk-based protection & PIM) included.",
        },
        citationUrl: ENTRA_DOC,
      },
      "m365-e7": {
        level: "full",
        note: {
          tr: "Entra ID P1 + P2 + tam Entra Suite dahildir.",
          en: "Entra ID P1 + P2 + full Entra Suite included.",
        },
        citationUrl: ENTRA_DOC,
      },
    },
  },
  {
    id: "collab-chat-meetings-webinars",
    category: "collaboration_meetings",
    name: {
      tr: "Kurumsal Mesajlaşma, Video Toplantı, Webinar & Ortak Çalışma (Teams)",
      en: "Enterprise Messaging, Video Conferencing, Webinars & Co-Authoring",
    },
    description: {
      tr: "Kalıcı ekip kanalları, 1.000 kişilik toplantı, ekran paylaşımı, Town Hall ve gerçek zamanlı belge ortak yazarlığı (Teams vs Slack / Zoom).",
      en: "Persistent channels, 1,000-attendee meetings, Town Halls, and real-time Office document co-authoring (Teams vs Slack / Zoom).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "partial", note: { tr: "Teams sohbet ve toplantı dahil; kayıt/webinar kısıtlı.", en: "Teams chat & meetings included; limited webinar organizer rights." }, citationUrl: TEAMS_DOC },
      "m365-f3": { level: "partial", note: { tr: "Teams saha iletişimi, Walkie Talkie ve Shifts dahildir.", en: "Includes Teams frontline collaboration, Walkie Talkie & Shifts." }, citationUrl: TEAMS_DOC },
      "o365-e1": { level: "full", note: { tr: "Tam Teams toplantı, sohbet ve Town Hall dahildir.", en: "Full Teams meetings, chat, and Town Halls included." }, citationUrl: TEAMS_DOC },
      "m365-bp": { level: "full", note: { tr: "Tam Teams + Webinar (300 katılımcı kayıt) dahildir.", en: "Full Teams + Webinars with registration included." }, citationUrl: TEAMS_DOC },
      "m365-e3": { level: "full", note: { tr: "Tam kurumsal Teams, Webinar ve 10.000 kişilik Town Hall dahildir.", en: "Full enterprise Teams, Webinars & 10k Town Halls." }, citationUrl: TEAMS_DOC },
      "m365-e5": { level: "full", note: { tr: "Tam Teams + PSTN Sesli Konferans dahildir.", en: "Full Teams + PSTN Audio Conferencing included." }, citationUrl: TEAMS_DOC },
      "m365-e7": { level: "full", note: { tr: "Tam Teams + Copilot Toplantı Özetleri & Ajanları dahildir.", en: "Full Teams + Copilot meeting intelligence & agents." }, citationUrl: TEAMS_DOC },
    },
  },
  {
    id: "voice-cloud-pbx",
    category: "voice_telephony",
    name: {
      tr: "Bulut Santral (Cloud PBX), Çağrı Kuyrukları & PSTN Entegrasyonu",
      en: "Cloud PBX Call Control, Auto-Attendants & PSTN Direct Routing",
    },
    description: {
      tr: "Masa telefonu/uygulama üzerinden dış hat arama, IVR karşılama ve operatör bağlantısı (Teams Phone vs Zoom Phone / RingCentral).",
      en: "Enterprise PBX call routing, call queues, IVR, and Operator Connect / Direct Routing (Teams Phone vs Zoom Phone / RingCentral).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Desteklenmez.", en: "Not eligible." }, citationUrl: TEAMS_DOC },
      "m365-f3": { level: "none", note: { tr: "Teams Phone Standard eklentisi gerekir.", en: "Requires Teams Phone Standard add-on." }, citationUrl: TEAMS_DOC },
      "o365-e1": { level: "none", note: { tr: "Teams Phone Standard eklentisi gerekir.", en: "Requires Teams Phone Standard add-on." }, citationUrl: TEAMS_DOC },
      "m365-bp": { level: "none", note: { tr: "Teams Phone eklentisi gerekir.", en: "Requires Teams Phone add-on." }, citationUrl: TEAMS_DOC },
      "m365-e3": { level: "none", note: { tr: "E3 içinde Cloud PBX yoktur; Teams Phone (\$10) eklentisi gerekir.", en: "Excluded in E3; requires Teams Phone Standard (\$10) add-on." }, citationUrl: TEAMS_DOC },
      "m365-e5": { level: "full", note: { tr: "Teams Phone Standard lisans hakkı M365 E5 içinde ÜCRETSİZ dahildir (PSTN dakika planı hariç).", en: "Teams Phone Standard PBX license is BUNDLED inside M365 E5 (PSTN calling plan separate)." }, citationUrl: TEAMS_DOC },
      "m365-e7": { level: "full", note: { tr: "Teams Phone Standard dahildir.", en: "Teams Phone Standard included." }, citationUrl: TEAMS_DOC },
      "teams-phone": { level: "full", note: { tr: "E1/E3/BP/F3 üzerine tam Bulut Santral açar.", en: "Unlocks full Cloud PBX on E1/E3/BP/F3." }, citationUrl: TEAMS_DOC },
    },
  },
  {
    id: "uem-mdm-remote-apple",
    category: "endpoint_uem_remote",
    name: {
      tr: "Birleşik Cihaz Yönetimi (UEM), Uzak Destek & İleri Apple/macOS Yönetimi",
      en: "Unified Endpoint Management (UEM), Remote Help & Advanced Apple MDM",
    },
    description: {
      tr: "Windows/iOS/Android/macOS politika yönetimi, yardım masası uzak ekran bağlantısı ve yerel yönetici yetki kısıtlama (Intune vs Jamf / TeamViewer).",
      en: "Cross-OS MDM compliance, helpdesk remote screen control, and Endpoint Privilege Management (Intune vs Jamf / TeamViewer).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "partial", note: { tr: "Temel Intune P1 dahildir; Uzak Destek (Remote Help) Intune Suite ister.", en: "Includes Intune P1; Remote Help & EPM require Intune Suite." }, citationUrl: INTUNE_DOC },
      "m365-f3": { level: "partial", note: { tr: "Intune P1 dahildir.", en: "Includes Intune P1." }, citationUrl: INTUNE_DOC },
      "o365-e1": { level: "none", note: { tr: "Intune içermez.", en: "Excludes Intune." }, citationUrl: INTUNE_DOC },
      "m365-bp": { level: "partial", note: { tr: "Intune P1 dahildir; Remote Help/EPM Intune Suite ek paketi ister.", en: "Includes Intune P1; Remote Help/EPM require Intune Suite." }, citationUrl: INTUNE_DOC },
      "m365-e3": { level: "partial", note: { tr: "Intune P1 dahildir; Remote Help ve EPM için Intune Suite gerekir.", en: "Includes Intune P1; Remote Help & EPM require Intune Suite." }, citationUrl: INTUNE_DOC },
      "m365-e5": { level: "partial", note: { tr: "DİKKAT: M365 E5 içinde de sadece Intune P1 vardır; Intune Suite (Remote Help, EPM) ayrı eklentidir!", en: "WATCHOUT: Even M365 E5 only includes Intune P1; Intune Suite (Remote Help, EPM) is a separate add-on!" }, citationUrl: INTUNE_DOC },
      "m365-e7": { level: "partial", note: { tr: "Intune P1 dahildir; tam Intune Suite ayrı eklentidir.", en: "Intune P1 included; full Intune Suite remains an add-on." }, citationUrl: INTUNE_DOC },
      "intune-suite": { level: "full", note: { tr: "Remote Help, EPM, Enterprise App Catalog ve Cloud PKI açar.", en: "Unlocks Remote Help, EPM, Enterprise App Catalog & Cloud PKI." }, citationUrl: "https://learn.microsoft.com/en-us/mem/intune/fundamentals/intune-add-ons" },
    },
  },
  {
    id: "backup-immutable-pitr",
    category: "backup_continuity",
    name: {
      tr: "Değiştirilemez (Immutable) M365 Yedekleme & Noktasal Geri Dönüş (PITR)",
      en: "Immutable Air-Gapped M365 SaaS Backup & Point-in-Time Restore",
    },
    description: {
      tr: "Fidye yazılımı veya yönetici silmesine karşı Exchange, SharePoint, OneDrive ve Teams verisini izole kopyadan hızlı geri yükleme.",
      en: "Fast point-in-time recovery of Exchange, SharePoint, OneDrive, and Teams from isolated storage (distinct from retention labels).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Yedekleme içermez.", en: "No backup included." }, citationUrl: BACKUP_DOC },
      "m365-f3": { level: "none", note: { tr: "Yedekleme içermez.", en: "No backup included." }, citationUrl: BACKUP_DOC },
      "o365-e1": { level: "none", note: { tr: "Yalnızca geri dönüşüm kutusu/saklama.", en: "Recycle bin / basic retention only." }, citationUrl: BACKUP_DOC },
      "m365-bp": { level: "none", note: { tr: "Saklama politikası yedekleme değildir.", en: "Retention policies are not point-in-time backup." }, citationUrl: BACKUP_DOC },
      "m365-e3": { level: "none", note: { tr: "RESMİ FARK: Purview Retention hukuki saklama sağlar ama toplu fidye yazılımı anlık geri dönüşü (PITR) sağlamaz; M365 Backup PAYG veya Veeam gerekir.", en: "OFFICIAL DISTINCTION: Purview Retention is compliance hold, NOT fast ransomware point-in-time restore; requires M365 Backup PAYG or Veeam/AvePoint." }, citationUrl: BACKUP_DOC },
      "m365-e5": { level: "none", note: { tr: "E5 içinde de yedekleme yoktur; tüketim bazlı (TB) M365 Backup veya 3. parti yedekleme gerekir!", en: "Even M365 E5 does NOT include SaaS backup; requires PAYG M365 Backup or 3rd-party ISV!" }, citationUrl: BACKUP_DOC },
      "m365-e7": { level: "none", note: { tr: "Kullanıcı lisanslarına yedekleme depolaması dahil değildir.", en: "User SKUs exclude isolated backup storage." }, citationUrl: BACKUP_DOC },
    },
  },
  {
    id: "bi-enterprise-analytics",
    category: "workflow_esign_bi",
    name: {
      tr: "Kurumsal İş Zekası Panoları & Rapor Paylaşımı (BI) + E-İmza Akışları",
      en: "Enterprise BI Dashboards, Report Sharing & Digital Signature Workflows",
    },
    description: {
      tr: "Yönetim panoları yayınlama/görüntüleme (Power BI Pro vs Tableau) ve sözleşme onay/e-imza otomasyonu (Power Automate / DocuSign).",
      en: "Interactive BI dashboard sharing (Power BI Pro vs Tableau) and legally binding document signature workflows.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Power BI Pro ayrı alınır.", en: "Power BI Pro sold separately." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "m365-f3": { level: "partial", note: { tr: "Temel Power Apps/Automate kullanım hakkı; Power BI Pro içermez.", en: "Seeded Power Automate/Apps; excludes Power BI Pro." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "o365-e1": { level: "partial", note: { tr: "Temel Power Automate dahil; Power BI Pro içermez.", en: "Seeded Power Automate; excludes Power BI Pro." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "m365-bp": { level: "partial", note: { tr: "Power BI Pro ayrı eklentidir (\$10).", en: "Power BI Pro requires add-on (\$10)." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "m365-e3": { level: "partial", note: { tr: "Power BI Free (kişisel); kurumsal rapor paylaşımı için Power BI Pro (\$10) veya E5 gerekir.", en: "Power BI Free only; sharing dashboards requires Power BI Pro (\$10) or E5." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "m365-e5": { level: "full", note: { tr: "Power BI Pro lisansı M365 E5 içinde ÜCRETSİZ dahildir! (Nitelikli yasal e-imza için DocuSign/Adobe entegrasyonu önerilir).", en: "Power BI Pro is BUNDLED inside M365 E5! (Qualified external eSignature integrates via DocuSign/Adobe)." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "m365-e7": { level: "full", note: { tr: "Power BI Pro + Copilot in Power BI etkileşimi dahildir.", en: "Includes Power BI Pro + Copilot integration." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
      "power-bi-pro": { level: "full", note: { tr: "Tam Power BI rapor yayınlama ve görüntüleme hakkı verir.", en: "Grants full Power BI publishing and viewing rights." }, citationUrl: "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type" },
    },
  },
  {
    id: "dlp-teams-endpoint",
    category: "purview_data_security",
    name: {
      tr: "Purview Bulut, Teams Sohbet & Uç Nokta (Endpoint) Birleşik DLP",
      en: "Unified Cloud, Teams Chat & OS-Native Endpoint DLP",
    },
    description: {
      tr: "Exchange, SharePoint, OneDrive, Teams sohbetleri ve Windows/macOS uç noktalarında (USB, yazıcı, tarayıcı) ajansız veri sızıntısı önleme.",
      en: "Agentless policy enforcement across Exchange, SharePoint, OneDrive, Teams chats, and Windows/macOS USB/print/browser.",
    },
    isCriticalForCopilot: true,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Purview FLW gerekir.", en: "Requires Purview FLW." }, citationUrl: ENDPOINT_DLP_DOC },
      "m365-f3": { level: "none", note: { tr: "Purview FLW gerekir.", en: "Requires Purview FLW." }, citationUrl: ENDPOINT_DLP_DOC },
      "o365-e1": { level: "none", note: { tr: "DLP içermez.", en: "Excludes DLP." }, citationUrl: PURVIEW_DOC },
      "m365-bp": { level: "partial", note: { tr: "Bulut ve Teams DLP dahil; Endpoint DLP için Purview (BP) eklentisi gerekir.", en: "Includes Cloud & Teams DLP; Endpoint DLP requires Purview (BP) add-on." }, citationUrl: ENDPOINT_DLP_DOC },
      "m365-e3": { level: "partial", note: { tr: "Sadece Exchange/SharePoint/OneDrive DLP vardır; Teams DLP ve Endpoint DLP için Purview Suite gerekir!", en: "Exchange/SPO/OneDrive only; Teams DLP & Endpoint DLP require Purview Suite!" }, citationUrl: ENDPOINT_DLP_DOC },
      "m365-e5": { level: "full", note: { tr: "Tam Bulut, Teams ve Endpoint DLP dahildir.", en: "Full Cloud, Teams, and Endpoint DLP included." }, citationUrl: ENDPOINT_DLP_DOC },
      "m365-e7": { level: "full", note: { tr: "Tam kapsam dahildir.", en: "Full coverage included." }, citationUrl: ENDPOINT_DLP_DOC },
      "purview-suite": { level: "full", note: { tr: "E3 üzerine Teams ve Endpoint DLP açar.", en: "Unlocks Teams & Endpoint DLP on E3." }, citationUrl: ENDPOINT_DLP_DOC },
      "purview-suite-flw": { level: "full", note: { tr: "F1/F3 üzerine Teams ve Endpoint DLP açar.", en: "Unlocks Teams & Endpoint DLP on F1/F3." }, citationUrl: ENDPOINT_DLP_DOC },
      "purview-suite-bp": { level: "full", note: { tr: "BP üzerine Endpoint DLP açar.", en: "Unlocks Endpoint DLP on Business Premium." }, citationUrl: ENDPOINT_DLP_DOC },
    },
  },
  {
    id: "dlp-copilot-mip-dspm",
    category: "ai_copilot_governance",
    name: {
      tr: "M365 Copilot Prompt DLP, Otomatik Etiketleme (MPIP) & DSPM for AI",
      en: "M365 Copilot Inline DLP, Auto-Labeling (MPIP) & DSPM for AI",
    },
    description: {
      tr: "Copilot'un hassas etiketli dosyaları özetlemesini engelleme, otomatik şifreleme ve aşırı paylaşılmış verileri (oversharing) keşfetme.",
      en: "Prevents Copilot synthesis of restricted labels, automates MPIP encryption, and discovers overshared AI data.",
    },
    isCriticalForCopilot: true,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Purview FLW gerekir.", en: "Requires Purview FLW." }, citationUrl: COPILOT_DLP_DOC },
      "m365-f3": { level: "none", note: { tr: "Purview FLW gerekir.", en: "Requires Purview FLW." }, citationUrl: COPILOT_DLP_DOC },
      "o365-e1": { level: "none", note: { tr: "Desteklenmez.", en: "Not included." }, citationUrl: LABELS_DOC },
      "m365-bp": { level: "partial", note: { tr: "Manuel etiketleme dahil; otomatik etiketleme ve tam Copilot DLP için Purview (BP) gerekir.", en: "Manual labels included; auto-labeling & Copilot DLP policy require Purview (BP)." }, citationUrl: COPILOT_DLP_DOC },
      "m365-e3": { level: "partial", note: { tr: "Manuel etiketleme dahil; otomatik etiketleme, Insider Risk ve Copilot DLP politikaları Purview Suite ister.", en: "Manual labels only; auto-labeling, Insider Risk & Copilot DLP location require Purview Suite." }, citationUrl: AI_PURVIEW_DOC },
      "m365-e5": { level: "full", note: { tr: "Tam Auto-Labeling, Copilot DLP, Adaptive Protection ve DSPM for AI.", en: "Full Auto-Labeling, Copilot DLP, Adaptive Protection & DSPM for AI." }, citationUrl: AI_PURVIEW_DOC },
      "m365-e7": { level: "full", note: { tr: "Copilot + Agent 365 + Purview yönetişimi yerleşik.", en: "Copilot + Agent 365 + Purview governance bundled." }, citationUrl: AI_PURVIEW_DOC },
      "purview-suite": { level: "full", note: { tr: "Tam AI veri güvenliği ve otomatik etiketlemeyi açar.", en: "Unlocks full AI data governance & auto-labeling." }, citationUrl: AI_PURVIEW_DOC },
      "purview-suite-flw": { level: "full", note: { tr: "Saha profillerinde otomatik etiketleme ve AI DLP açar.", en: "Unlocks auto-labeling & AI DLP for frontline seats." }, citationUrl: AI_PURVIEW_DOC },
      "purview-suite-bp": { level: "full", note: { tr: "Tam otomatik etiketleme ve AI DLP açar.", en: "Unlocks full auto-labeling & AI DLP." }, citationUrl: AI_PURVIEW_DOC },
    },
  },
  {
    id: "dlp-onprem-network-ocr",
    category: "purview_data_security",
    name: {
      tr: "On-Prem Dosya Sunucusu Tarama, Ağ Trafiği (ICAP/SPAN) & Çevrimdışı Parmak İzi",
      en: "On-Prem File Share Scanner, Network Traffic (ICAP/SPAN) & Offline Fingerprinting",
    },
    description: {
      tr: "Yerel SMB/SQL depolarını tarama, ağ geçidi paket incelemesi ve yapılandırılmamış veride çevrimdışı kısmi parmak izi eşleştirme.",
      en: "Scans local SMB/SQL repositories, inspects network gateways, and performs offline partial data fingerprinting.",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Desteklenmez.", en: "Not included." }, citationUrl: PURVIEW_DOC },
      "m365-f3": { level: "none", note: { tr: "Desteklenmez.", en: "Not included." }, citationUrl: PURVIEW_DOC },
      "o365-e1": { level: "none", note: { tr: "Desteklenmez.", en: "Not included." }, citationUrl: PURVIEW_DOC },
      "m365-bp": { level: "none", note: { tr: "Purview (BP) gerekir.", en: "Requires Purview (BP)." }, citationUrl: PURVIEW_DOC },
      "m365-e3": { level: "partial", note: { tr: "Sadece keşif; zorlama Purview Suite ister.", en: "Discovery only; enforcement requires Purview Suite." }, citationUrl: PURVIEW_DOC },
      "m365-e5": { level: "partial", note: { tr: "MİMARİ FARK: Purview On-Prem Scanner SMB/SQL ve OCR tarar ancak klasik donanım SPAN/ICAP ağ DLP cihazı değildir.", en: "ARCHITECTURAL NOTE: Purview Scanner covers SMB/SQL & OCR, not legacy SPAN/ICAP network appliances." }, citationUrl: PURVIEW_DOC },
      "m365-e7": { level: "partial", note: { tr: "Purview Scanner + Entra Internet Access dahildir; donanım SPAN ağ DLP içermez.", en: "Purview Scanner + Entra Internet Access included; no hardware SPAN DLP." }, citationUrl: PURVIEW_DOC },
      "purview-suite": { level: "partial", note: { tr: "Purview On-Premises Scanner açar.", en: "Enables Purview On-Premises Scanner." }, citationUrl: PURVIEW_DOC },
    },
  },
  {
    id: "sec-edr-xdr",
    category: "endpoint_security",
    name: {
      tr: "Davranışsal EDR / XDR, Canlı Müdahale & Tehdit Avcılığı",
      en: "Behavioral EDR / XDR, Live Response & Threat Hunting",
    },
    description: {
      tr: "Uç nokta davranışsal tehdit algılama, izolasyon ve XDR korelasyonu (Defender for Endpoint P2 vs CrowdStrike / SentinelOne).",
      en: "Advanced endpoint behavioral detection, isolation, and XDR correlation (MDE P2 vs CrowdStrike / SentinelOne).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Dahil değildir.", en: "Not included." }, citationUrl: DEFENDER_DOC },
      "m365-f3": { level: "none", note: { tr: "Dahil değildir.", en: "Not included." }, citationUrl: DEFENDER_DOC },
      "o365-e1": { level: "none", note: { tr: "Dahil değildir.", en: "Not included." }, citationUrl: DEFENDER_DOC },
      "m365-bp": { level: "full", note: { tr: "Defender for Business (EDR dahil, 300 koltuk) içerir.", en: "Includes Defender for Business with EDR (300 cap)." }, citationUrl: DEFENDER_DOC },
      "m365-e3": { level: "partial", note: { tr: "Yalnızca Defender P1 (NGAV + ASR); tam EDR yoktur.", en: "Defender P1 (NGAV + ASR) only; no full EDR." }, citationUrl: DEFENDER_DOC },
      "m365-e5": { level: "full", note: { tr: "Defender for Endpoint P2 dahildir (CrowdStrike/SentinelOne varsa çakışır).", en: "Includes Defender for Endpoint P2 (overlaps CrowdStrike/SentinelOne)." }, citationUrl: DEFENDER_DOC },
      "m365-e7": { level: "full", note: { tr: "Defender for Endpoint P2 dahildir.", en: "Includes Defender for Endpoint P2." }, citationUrl: DEFENDER_DOC },
      "defender-suite": { level: "full", note: { tr: "Defender for Endpoint P2 açar.", en: "Unlocks Defender for Endpoint P2." }, citationUrl: DEFENDER_DOC },
    },
  },
  {
    id: "sec-email-phish-sandbox",
    category: "email_collab_security",
    name: {
      tr: "Gelişmiş E-Posta Kimlik Avı (BEC), Sandbox & Otomatik İnceleme",
      en: "Advanced Email Anti-Phishing (BEC), Sandboxing & AIR",
    },
    description: {
      tr: "Safe Links/Attachments sanal alan analizi ve otomatik olay müdahalesi (MDO P2 vs Trend Micro / Proofpoint).",
      en: "Attachment detonation, time-of-click URL protection, and automated remediation (MDO P2 vs Trend Micro / Proofpoint).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "none", note: { tr: "Posta kutusu içermez.", en: "No mailbox." }, citationUrl: DEFENDER_DOC },
      "m365-f3": { level: "partial", note: { tr: "Temel EOP.", en: "Baseline EOP." }, citationUrl: DEFENDER_DOC },
      "o365-e1": { level: "partial", note: { tr: "Temel EOP + Safe Links Lite.", en: "Baseline EOP + Safe Links Lite." }, citationUrl: DEFENDER_DOC },
      "m365-bp": { level: "partial", note: { tr: "Defender for Office 365 P1 dahildir.", en: "Includes Defender for Office 365 P1." }, citationUrl: DEFENDER_DOC },
      "m365-e3": { level: "partial", note: { tr: "Temel EOP; sandbox/AIR içermez.", en: "Baseline EOP; excludes sandbox/AIR." }, citationUrl: DEFENDER_DOC },
      "m365-e5": { level: "full", note: { tr: "Defender for Office 365 P2 dahildir.", en: "Includes Defender for Office 365 P2." }, citationUrl: DEFENDER_DOC },
      "m365-e7": { level: "full", note: { tr: "Defender for Office 365 P2 dahildir.", en: "Includes Defender for Office 365 P2." }, citationUrl: DEFENDER_DOC },
      "defender-suite": { level: "full", note: { tr: "Defender for Office 365 P2 açar.", en: "Unlocks Defender for Office 365 P2." }, citationUrl: DEFENDER_DOC },
    },
  },
  {
    id: "iam-ztna-sse-governance",
    category: "identity_zero_trust",
    name: {
      tr: "Koşullu Erişim, Kimlik Yönetişimi (IGA) & Sıfır Güven Ağ (ZTNA / SSE)",
      en: "Conditional Access, Identity Governance (IGA) & Zero Trust Access (ZTNA / SSE)",
    },
    description: {
      tr: "Risk tabanlı SSO, yaşam döngüsü otomasyonu ve VPN yerine özel uygulama/internet erişimi (Entra Suite vs Okta / Zscaler).",
      en: "Risk-based SSO, lifecycle governance, and VPN-less private/internet access (Entra Suite vs Okta / Zscaler).",
    },
    isCriticalForCopilot: false,
    skuSupport: {
      "m365-f1": { level: "partial", note: { tr: "Entra ID P1 dahildir.", en: "Includes Entra ID P1." }, citationUrl: ENTRA_DOC },
      "m365-f3": { level: "partial", note: { tr: "Entra ID P1 dahildir.", en: "Includes Entra ID P1." }, citationUrl: ENTRA_DOC },
      "o365-e1": { level: "none", note: { tr: "Yalnızca Entra ID Free.", en: "Entra ID Free only." }, citationUrl: ENTRA_DOC },
      "m365-bp": { level: "partial", note: { tr: "Entra ID P1 dahildir.", en: "Includes Entra ID P1." }, citationUrl: ENTRA_DOC },
      "m365-e3": { level: "partial", note: { tr: "Entra ID P1 dahildir; PIM/IGA/ZTNA içermez.", en: "Entra ID P1 only; excludes PIM/IGA/ZTNA." }, citationUrl: ENTRA_DOC },
      "m365-e5": { level: "partial", note: { tr: "Entra ID P2 (Risk + PIM) dahildir; ZTNA/SSE ve tam IGA için Entra Suite gerekir.", en: "Includes Entra ID P2 (Risk + PIM); ZTNA/SSE & full IGA require Entra Suite." }, citationUrl: ENTRA_DOC },
      "m365-e7": { level: "full", note: { tr: "Tam Microsoft Entra Suite (IGA + Private Access ZTNA + Internet Access SSE) E7 içinde dahildir!", en: "Full Microsoft Entra Suite (IGA + Private Access ZTNA + Internet Access SSE) is bundled in E7!" }, citationUrl: ENTRA_DOC },
      "entra-suite": { level: "full", note: { tr: "Tam IGA + ZTNA + SSE açar.", en: "Unlocks full IGA + ZTNA + SSE." }, citationUrl: ENTRA_DOC },
    },
  },
];

export const COMPETITOR_PRODUCTS: CompetitorProduct[] = [
  {
    id: "slack-pro",
    vendor: "Slack (Salesforce)",
    productName: "Slack Business+ / Enterprise",
    category: "collaboration_meetings",
    relationship: "replaces",
    indicativePriceUsd: 12.5,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Kanal tabanlı kurumsal mesajlaşma, Huddles ve iş akışı otomasyon platformu.",
      en: "Channel-based enterprise messaging, Huddles, and workflow automation platform.",
    },
    partnerPitchBrief: {
      tr: "M365 E1/E3/BP/F3 lisanslarınızda Microsoft Teams zaten dahildir; Slack konsolidasyonu koltuk başına aylık ~$12.50 doğrudan tasarruf sağlar ve M365 Copilot'un toplantı/sohbet hafızasını tekilleştirir.",
      en: "Microsoft Teams is already included in M365 plans; consolidating Slack saves ~$12.50/user/mo while unifying chat context for M365 Copilot.",
    },
    officialUrl: "https://slack.com/pricing",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "Geliştirici ve SaaS webhook ekosisteminde çok çeviktir; ancak tam ölçekli 1.000+ kişilik kurumsal webinar ve yerel Word/Excel ortak düzenlemede M365 ek lisansına ihtiyaç duyar.",
          en: "Highly agile for developer workflows & Slack Connect, though enterprises already paying for M365 carry duplicate collaboration licensing.",
        },
        citationUrl: "https://slack.com/pricing",
      },
    },
  },
  {
    id: "zoom-workplace-phone",
    vendor: "Zoom",
    productName: "Zoom Workplace Business + Zoom Phone",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 22.0,
    overlapsM365Suite: "teams-phone",
    summary: {
      tr: "Kurumsal video toplantı, AI Companion ve bulut santral (Zoom Phone PBX) paketi.",
      en: "Unified video conferencing, AI Companion, and cloud PBX telephony bundle.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 kullanan (veya E3 + Teams Phone $10 ekleyen) kurumlar Zoom Workplace + Zoom Phone (~$22/ay) faturasını tek istemcide konsolide edebilir.",
      en: "Organizations on M365 E5 (which bundles Teams Phone) or E3 + Teams Phone ($10) can retire duplicate ~$22/u/mo video + PBX subscriptions.",
    },
    officialUrl: "https://www.zoom.com/en/pricing/",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "Harici katılımcı video deneyimi çok güçlüdür; M365 Teams ile işlevsel olarak doğrudan örtüşür.",
          en: "Strong external video UX; directly overlaps bundled Microsoft Teams meetings.",
        },
        citationUrl: "https://www.zoom.com/en/pricing/",
      },
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Zoom Phone tam bulut PBX sağlar; M365 E5 içindeki yerleşik Teams Phone Standard ile doğrudan ikame edilebilir.",
          en: "Full Cloud PBX; directly replaceable by Teams Phone Standard bundled in M365 E5 or $10 add-on.",
        },
        citationUrl: "https://www.zoom.com/en/products/voip-phone/",
      },
    },
  },
  {
    id: "veeam-m365",
    vendor: "Veeam",
    productName: "Veeam Data Cloud for Microsoft 365",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "none",
    summary: {
      tr: "Exchange, SharePoint, OneDrive ve Teams için değiştirilemez (immutable) bulut yedekleme ve hızlı fidye yazılımı kurtarma.",
      en: "Immutable air-gapped SaaS backup and granular/bulk restore for Exchange, SharePoint, OneDrive, and Teams.",
    },
    partnerPitchBrief: {
      tr: "TAMAMLAYICI PARTNER FIRSATI: Microsoft Ortak Sorumluluk Modeline göre M365 E3/E5/E7 içindeki Purview Retention bir yedekleme DEĞİLDİR! Veeam, M365 lisanslarıyla çakışmaz; aksine M365 E3/E5 mimarisindeki iş sürekliliği boşluğunu doldurur (ve Microsoft 365 Backup Storage API ile entegre çalışır).",
      en: "COMPLEMENTARY ISV SYNERGY: Per Microsoft's Shared Responsibility Model, Purview Retention in E3/E5/E7 is NOT immutable backup. Veeam fills a genuine gap alongside M365 without license waste.",
    },
    officialUrl: "https://www.veeam.com/products/saas/backup-microsoft-office-365.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "M365 E3/E5/E7 kullanıcı lisanslarında bulunmayan izole, değiştirilemez yedekleme ve tek öğe/tam site anlık geri dönüş yeteneğini sağlar.",
          en: "Delivers air-gapped immutable copies and rapid point-in-time recovery absent from standard M365 E3/E5/E7 user SKUs.",
        },
        citationUrl: "https://www.veeam.com/products/saas/backup-microsoft-office-365.html",
      },
    },
  },
  {
    id: "jamf-pro",
    vendor: "Jamf",
    productName: "Jamf Pro (Apple Enterprise Management)",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "intune-p1-apple",
    summary: {
      tr: "macOS, iOS ve iPadOS filoları için sıfır-gün Apple işletim sistemi desteği ve derin cihaz yönetimi.",
      en: "Same-day Apple OS lifecycle, zero-touch deployment, and deep macOS/iOS management.",
    },
    partnerPitchBrief: {
      tr: "ENTEGRASYON GÜCÜ: Temel MDM için Intune P1 yeterli olsa da yoğun macOS geliştirici/yönetici filolarında Jamf Pro, Microsoft Entra ID ve Intune Partner Device Compliance ile doğrudan entegre çalışarak Sıfır Güven politikalarını güçlendirir.",
      en: "ECOSYSTEM INTEGRATION: While Intune P1 covers standard MDM, Jamf Pro integrates natively with Microsoft Entra Conditional Access & Intune Partner Compliance for demanding macOS fleets.",
    },
    officialUrl: "https://www.jamf.com/products/jamf-pro/",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Apple ekosistemi için altın standarttır ve Microsoft Entra/Intune Cihaz Uyumluluğu API'si ile resmi olarak entegre olur.",
          en: "Deep Apple specialization with official Microsoft Intune / Entra Device Compliance integration.",
        },
        citationUrl: "https://learn.microsoft.com/en-us/mem/intune/protect/jamf-intune-integration",
      },
    },
  },
  {
    id: "teamviewer-tensor",
    vendor: "TeamViewer",
    productName: "TeamViewer Corporate / Tensor",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Çapraz platform uzak masaüstü erişimi, gözetimsiz sunucu/OT cihaz bağlantısı ve yardım masası desteği.",
      en: "Cross-platform remote desktop support, unattended server/OT access, and AR troubleshooting.",
    },
    partnerPitchBrief: {
      tr: "Yalnızca yönetilen Windows/macOS çalışan bilgisayarlarına destek veriliyorsa Intune Suite (Remote Help) ile birleştirilebilir; ancak fabrika OT, Linux veya müşteriye dış destek senaryolarında TeamViewer korunmalıdır (veya Teams içine entegre edilmelidir).",
      en: "Internal managed PC helpdesk can consolidate to Intune Suite Remote Help, whereas external customer support, Linux, and OT devices require retaining TeamViewer.",
    },
    officialUrl: "https://www.teamviewer.com/en/integrations/microsoft-intune/",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Uzak destek tarafında Intune Remote Help'ten daha geniş işletim sistemi (Linux/iOS/OT) kapsar; ancak UEM/MDM yapmaz (Intune konnektörü mevcuttur).",
          en: "Broader OS support for remote control than Intune Remote Help, with official Intune & Teams connectors.",
        },
        citationUrl: "https://www.teamviewer.com/en/integrations/microsoft-intune/",
      },
    },
  },
  {
    id: "docusign-esign",
    vendor: "DocuSign",
    productName: "DocuSign eSignature for Microsoft 365",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 10.0,
    overlapsM365Suite: "none",
    summary: {
      tr: "Teams, Word, SharePoint ve Power Automate içine yerleşen küresel yasal geçerliliğe sahip e-imza ve sözleşme yönetimi.",
      en: "Legally binding global eSignature and CLM deeply embedded inside Teams, SharePoint, Word, and Power Automate.",
    },
    partnerPitchBrief: {
      tr: "ENTEGRASYON SENARYOSU: M365 E3/E5 küresel nitelikli e-imza paketlerini ücretsiz içermez (SharePoint eSignature işlem başı ücretlidir). DocuSign, Teams Approvals ve Power Automate ile yerel entegre çalışarak sözleşme süreçlerini hızlandırır.",
      en: "INTEGRATION FIT: M365 E3/E5 excludes unlimited external eSignature envelopes; DocuSign plugs directly into Teams Approvals, Word, and SharePoint.",
    },
    officialUrl: "https://www.docusign.com/integrations/microsoft",
    lastVerified: "2026-11-24",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "E-imza ve sözleşme iş akışlarını M365 içinde tamamlar; BI raporlama kapsam dışıdır.",
          en: "Enhances M365 document & Teams approval workflows with global eSignature compliance.",
        },
        citationUrl: "https://www.docusign.com/integrations/microsoft",
      },
    },
  },
  {
    id: "tableau-cloud",
    vendor: "Tableau (Salesforce)",
    productName: "Tableau Viewer / Creator Mix",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "power-bi-pro",
    summary: {
      tr: "Görsel veri keşfi ve kurumsal analitik iş zekası platformu.",
      en: "Visual analytics and enterprise business intelligence platform.",
    },
    partnerPitchBrief: {
      tr: "M365 E5'e geçen kurumlarda Power BI Pro lisansı ücretsiz geldiği için standart rapor okuyucularını Tableau'dan Power BI'a taşımak koltuk başına ~$15/ay tasarruf yaratır.",
      en: "Because Power BI Pro ($10 value) is bundled in M365 E5, migrating standard report viewers off Tableau unlocks significant renewal savings.",
    },
    officialUrl: "https://www.tableau.com/pricing/teams-orgs",
    lastVerified: "2026-11-24",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "İleri görsel analitikte çok güçlüdür; ancak M365 E5 içindeki ücretsiz Power BI Pro ile doğrudan bütçe çakışması yaratır.",
          en: "Rich visual analytics, but creates direct license duplication when M365 E5 already includes Power BI Pro.",
        },
        citationUrl: "https://www.tableau.com/pricing/teams-orgs",
      },
    },
  },
  {
    id: "gtb-dlp",
    vendor: "GTB Technologies",
    productName: "GTB Enterprise DLP / Inspector",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 9.5,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Ağ, uç nokta, OCR ve çevrimdışı kısmi parmak izi (fingerprinting) odaklı kurumsal DLP platformu.",
      en: "Enterprise DLP focused on endpoint I/O, network inspection, OCR, and offline unstructured partial fingerprinting.",
    },
    partnerPitchBrief: {
      tr: "M365 Copilot yaygınlaştıracak kurumlarda GTB DLP, Graph içi Copilot prompt/etiket kalıtımını yönetemez; Purview Suite geçişi Copilot güvenliğini açarken ağ katmanı SPAN/ICAP ihtiyacı kontrol edilmelidir.",
      en: "Purview Suite unlocks native M365 Copilot prompt & MPIP label governance that GTB lacks, though network-layer ICAP needs should be verified before retiring GTB.",
    },
    officialUrl: "https://gttb.com/endpoint-enterprise-dlp/",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Ayrı uç nokta ajanıyla USB, yazıcı ve I/O kontrolünde güçlüdür; ancak Teams yerel etiket kalıtımı Purview'a özgüdür.",
          en: "Strong agent-based USB/print/I/O control, though native Teams sensitivity container inheritance requires Purview.",
        },
        citationUrl: "https://gttb.com/endpoint-enterprise-dlp/",
      },
      "dlp-copilot-mip-dspm": {
        level: "none",
        architectureNote: {
          tr: "KRİTİK BOŞLUK: Microsoft Graph içinde çalışan M365 Copilot'un hassas etiketli dosyaları özetlemesini yerel olarak engelleyemez.",
          en: "CRITICAL GAP: Cannot natively govern internal Microsoft Graph M365 Copilot grounding or MPIP label encryption.",
        },
        citationUrl: COPILOT_DLP_DOC,
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "GTB GÜÇLÜ YÖNÜ: Ağ trafiği (SSL/ICAP) incelemesi ve 'phone-home' gerektirmeyen çevrimdışı kısmi parmak izinde Purview'dan daha geniştir.",
          en: "GTB STRENGTH: Broader network SSL/ICAP inspection and offline partial fingerprinting without cloud connectivity.",
        },
        citationUrl: "https://gttb.com/endpoint-enterprise-dlp/",
      },
    },
  },
  {
    id: "crowdstrike-falcon",
    vendor: "CrowdStrike",
    productName: "CrowdStrike Falcon Insight XDR",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 12.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Tek hafif ajanla bulut tabanlı NGAV, davranışsal EDR/XDR ve tehdit avcılığı platformu.",
      en: "Cloud-native single-agent NGAV, behavioral EDR/XDR, and threat hunting platform.",
    },
    partnerPitchBrief: {
      tr: "CrowdStrike korunacaksa M365 E5/E7 almak yerine M365 E3 + sadece ihtiyaç duyulan eklentiler (ör. Purview Suite) seçilmeli; CrowdStrike sözleşmesi biterse E5 konsolidasyonu değerlendirilmelidir.",
      en: "If retaining CrowdStrike, avoid E5/E7 Defender overlap via modular E3 + Purview Suite; alternatively evaluate E5 consolidation at Falcon renewal.",
    },
    officialUrl: "https://www.crowdstrike.com/en-us/platform/endpoint-security/falcon-insight-xdr/",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Defender for Endpoint P2 ile doğrudan çakışır; çoklu işletim sistemi (Linux/macOS/Sunucu) SOC ekiplerinde sıkça tercih edilir.",
          en: "Directly overlaps Defender for Endpoint P2; widely favored by cross-OS SOC teams.",
        },
        citationUrl: "https://www.crowdstrike.com/en-us/platform/endpoint-security/falcon-insight-xdr/",
      },
    },
  },
  {
    id: "trendmicro-email",
    vendor: "Trend Micro (TrendAI)",
    productName: "Vision One Email & Collaboration Security",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "AI tabanlı kimlik avı (BEC) önleme ve e-posta/iş birliği sanal alan (sandbox) koruması.",
      en: "AI-driven phishing, BEC writing-style analysis, and email attachment sandboxing.",
    },
    partnerPitchBrief: {
      tr: "Trend Micro Email Security aktifse M365 E5 içindeki Defender for Office 365 P2 ile işlevsel çakışma oluşturur.",
      en: "Creates direct functional overlap with Defender for Office 365 P2 inside M365 E5/E7.",
    },
    officialUrl: "https://www.trendmicro.com/en_us/business/products/email-and-collaboration.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Defender for Office 365 P2 ile doğrudan örtüşür.",
          en: "Directly overlaps Defender for Office 365 P2.",
        },
        citationUrl: "https://www.trendmicro.com/en_us/business/products/email-and-collaboration.html",
      },
    },
  },
  {
    id: "okta-zscaler-stack",
    vendor: "Okta / Zscaler",
    productName: "Okta Workforce Identity + Zscaler Zero Trust (SSE)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 16.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Bağımsız bulut kimlik yönetişimi (IGA/SSO) ve bulut tabanlı Sıfır Güven ağ erişimi (ZTNA/SWG).",
      en: "Vendor-neutral identity governance (SSO/IGA) paired with cloud Zero Trust Network Access (ZTNA/SWG).",
    },
    partnerPitchBrief: {
      tr: "Okta ve Zscaler yatırımı devam eden bir müşteriye Mayıs 2026 M365 E7 ($99) önerilirse içerideki Entra Suite ($12 değer) mükerrer kalır; E3/E5 modüler kurgu çok daha doğrudur.",
      en: "Retaining Okta + Zscaler makes the Entra Suite bundled inside M365 E7 ($99) redundant; modular E3/E5 avoids duplicate Zero Trust spend.",
    },
    officialUrl: "https://www.okta.com/products/identity-governance/",
    lastVerified: "2026-11-24",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Çoklu bulut bağımsız kimlik ve SSE mimarisinde liderdir; Microsoft Entra Suite ile doğrudan örtüşür.",
          en: "Multi-cloud neutral IAM & SSE; directly overlaps Microsoft Entra Suite.",
        },
        citationUrl: "https://www.zscaler.com/products-and-solutions/zero-trust-exchange",
      },
    },
  },
  {
    id: "google-workspace-ent",
    vendor: "Google",
    productName: "Google Workspace Enterprise Standard",
    category: "collaboration_meetings",
    relationship: "replaces",
    indicativePriceUsd: 27.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Gmail, Google Meet, Drive ve Docs tabanlı bulut-yerel üretkenlik ve ortak çalışma paketi.",
      en: "Cloud-native productivity suite spanning Gmail, Meet, Drive, Docs, and Sheets.",
    },
    partnerPitchBrief: {
      tr: "Şirket birleşmelerinde (M&A) hem Google Workspace hem M365 E3 taşımak kullanıcı başına ~$27/ay çift lisans yükü oluşturur; tek üretkenlik omurgasında birleştirme önerilir.",
      en: "Post-merger dual licensing of Google Workspace alongside M365 E3 adds ~$27/u/mo overlap; consolidating unifies identity, DLP, and AI context.",
    },
    officialUrl: "https://workspace.google.com/pricing",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "Tarayıcı içi ortak çalışmada çok güçlüdür; ancak yerel masaüstü Excel/Word makro uyumluluğu içermez.",
          en: "Strong browser-native collaboration, without installable desktop Office macro parity.",
        },
        citationUrl: "https://workspace.google.com/pricing",
      },
      "dlp-teams-endpoint": {
        level: "partial",
        architectureNote: {
          tr: "Drive ve Gmail DLP içerir; ancak Windows/macOS işletim sistemi düzeyinde ajansız USB/Yazıcı Endpoint DLP sunmaz.",
          en: "Covers Drive/Gmail DLP and Chrome browser rules, not full OS-level Windows/macOS USB/print DLP.",
        },
        citationUrl: "https://support.google.com/a/answer/9646351",
      },
    },
  },
  {
    id: "dropbox-enterprise",
    vendor: "Dropbox",
    productName: "Dropbox Business / Enterprise",
    category: "collaboration_meetings",
    relationship: "replaces",
    indicativePriceUsd: 18.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Hızlı blok düzeyinde dosya senkronizasyonu ve dış ajans/medya dosya paylaşım platformu.",
      en: "Block-level cloud file sync, large media transfer, and external team collaboration.",
    },
    partnerPitchBrief: {
      tr: "M365 lisanslarındaki kullanıcı başı 1 TB – 5 TB OneDrive + SharePoint depolaması standart departmanlarda Dropbox (~$18/u) maliyetini ikame eder.",
      en: "Bundled 1 TB–5 TB OneDrive & SharePoint storage in M365 plans directly replaces standalone file-sync subscriptions for general staff.",
    },
    officialUrl: "https://www.dropbox.com/business",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Büyük medya/CAD dosyası senkronizasyonunda hızlıdır; toplantı ve mesajlaşma omurgası sunmaz.",
          en: "Fast delta file sync for large media assets; lacks unified enterprise chat and conferencing.",
        },
        citationUrl: "https://www.dropbox.com/business",
      },
    },
  },
  {
    id: "ringcentral-ex",
    vendor: "RingCentral",
    productName: "RingCentral RingEX (Cloud PBX)",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 20.0,
    overlapsM365Suite: "teams-phone",
    summary: {
      tr: "Küresel bulut santral (PBX), SMS, faks ve çok ülkeli ses yönlendirme platformu.",
      en: "Global cloud PBX telephony, business SMS, and multi-country PSTN voice platform.",
    },
    partnerPitchBrief: {
      tr: "Standart dahili ve dış hat ses ihtiyacı M365 E5 içindeki yerleşik Teams Phone Standard (veya E3 + $10 eklenti) ile karşılanabilir; yoğun çağrı merkezi kuyrukları ayrıca değerlendirilmelidir.",
      en: "Standard PBX voice consolidates into Teams Phone bundled in E5 (or $10 add-on), though complex contact-center IVR should be verified.",
    },
    officialUrl: "https://www.ringcentral.com/office/plansandpricing.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "40+ ülkede yerel PSTN numara sağlama ve Teams içine gömülü arama eklentisi sunar.",
          en: "Mature global PSTN footprint with optional embedded Microsoft Teams dialer integration.",
        },
        citationUrl: "https://www.ringcentral.com/office/plansandpricing.html",
      },
    },
  },
  {
    id: "avepoint-cloud-backup",
    vendor: "AvePoint",
    productName: "AvePoint Cloud Backup & Opus Governance",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.8,
    overlapsM365Suite: "none",
    summary: {
      tr: "M365, Entra ID, Power Platform ve Planner için otomatik izole yedekleme ve çalışma alanı yaşam döngüsü yönetişimi.",
      en: "Automated SaaS backup and workspace lifecycle governance across M365, Entra ID, Planner, and Power Platform.",
    },
    partnerPitchBrief: {
      tr: "TAMAMLAYICI BOŞLUK DOLDURUCU: M365 kullanıcı lisansları Power Platform, Planner ve Entra ID nesnelerinin anlık yedekten geri yüklenmesini kapsamaz; AvePoint bu boşluğu doldurur.",
      en: "COMPLEMENTARY GAP FILLER: Native M365 SKUs do not back up Planner, Power Platform, or granular Entra objects; AvePoint complements E3/E5.",
    },
    officialUrl: "https://www.avepoint.com/products/cloud/backup",
    lastVerified: "2026-11-24",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Günde 4 kez otomatik değiştirilemez yedekleme ve izinlerle birlikte öğe bazlı kurtarma sağlar.",
          en: "Provides immutable multi-daily backups and permission-intact granular recovery.",
        },
        citationUrl: "https://www.avepoint.com/products/cloud/backup",
      },
    },
  },
  {
    id: "omnissa-ws1",
    vendor: "Omnissa",
    productName: "Omnissa Workspace ONE (UEM)",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 8.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Çoklu işletim sistemi birleşik uç nokta yönetimi (UEM), el terminali/barkod cihazları ve uygulama dağıtımı.",
      en: "Cross-platform Unified Endpoint Management covering desktop, mobile, and rugged frontline devices.",
    },
    partnerPitchBrief: {
      tr: "Standart Windows ve iOS/Android ofis cihazlarında M365 E3/BP/F3 içindeki Intune P1 ile doğrudan örtüşür; ancak özel depo el terminalleri (rugged Android) varsa geçiş öncesi test edilmelidir.",
      en: "Overlaps bundled Intune P1 for corporate Windows/mobile fleets; verify rugged warehouse handheld requirements before migrating.",
    },
    officialUrl: "https://www.omnissa.com/",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Kapsamlı UEM ve uzak destek sunar; M365 abonelerinde Intune P1 ile çift lisans maliyeti oluşturur.",
          en: "Full UEM and remote assist capabilities; overlaps Intune P1 included in M365 E3/E5/BP/F3.",
        },
        citationUrl: "https://www.omnissa.com/",
      },
    },
  },
  {
    id: "adobe-acrobat-sign",
    vendor: "Adobe",
    productName: "Adobe Acrobat Sign & Acrobat Pro for M365",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 14.0,
    overlapsM365Suite: "none",
    summary: {
      tr: "Teams, Word, SharePoint ve Purview MPIP etiketleriyle derin entegre profesyonel PDF düzenleme ve e-imza çözümü.",
      en: "Deeply integrated PDF editing and global eSignature honoring Microsoft Purview sensitivity labels.",
    },
    partnerPitchBrief: {
      tr: "STRATEJİK ENTEGRASYON: M365 paketleri gelişmiş PDF düzenleme ve küresel nitelikli e-imza zarfları içermez; Adobe Acrobat masaüstünde Purview MPIP şifreli etiketleri yerel olarak destekler.",
      en: "STRATEGIC INTEGRATION: M365 excludes pro PDF redaction and global eSignature envelopes; Adobe natively honors Purview MPIP labels.",
    },
    officialUrl: "https://www.adobe.com/acrobat/business/integrations/microsoft-office-365.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "E-imza, PDF düzenleme ve Teams onay akışlarını doğrudan M365 içinde tamamlar.",
          en: "Completes M365 document workflows with native Teams/SharePoint eSignature and PDF redaction.",
        },
        citationUrl: "https://www.adobe.com/acrobat/business/integrations/microsoft-office-365.html",
      },
    },
  },
  {
    id: "uipath-automation",
    vendor: "UiPath",
    productName: "UiPath Business Automation Platform (RPA)",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 18.0,
    overlapsM365Suite: "power-bi-pro",
    summary: {
      tr: "Kurumsal ölçekli gözetimli/gözetimsiz RPA bot orkestrasyonu, belge işleme ve süreç madenciliği.",
      en: "Enterprise attended/unattended RPA orchestration, document understanding, and process mining.",
    },
    partnerPitchBrief: {
      tr: "Basit kişisel Office/Teams otomasyonları M365 içindeki yerleşik Power Automate ile ücretsiz karşılanır; ancak karmaşık eski ERP/Citrix ekran otomasyonlarında UiPath üstünlüğünü korur.",
      en: "Standard Office/SharePoint cloud flows can move to seeded Power Automate, whereas complex Citrix/SAP UI bots warrant retaining UiPath.",
    },
    officialUrl: "https://www.uipath.com/",
    lastVerified: "2026-11-24",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Gözetimsiz RPA ve süreç madenciliğinde çok derindir; temel bulut akışlarında Power Automate ile kesişir.",
          en: "Deep unattended RPA orchestration; overlaps Power Automate on routine personal workflows.",
        },
        citationUrl: "https://www.uipath.com/",
      },
    },
  },
  {
    id: "openai-chatgpt-ent",
    vendor: "OpenAI",
    productName: "ChatGPT Enterprise",
    category: "ai_copilot_governance",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 35.0,
    overlapsM365Suite: "m365-copilot",
    summary: {
      tr: "Sıfır veri eğitimi garantili, yüksek bağlam pencereli genel amaçlı kurumsal üretken AI ve kod/analiz çalışma alanı.",
      en: "Enterprise-grade general reasoning, coding, and data analysis workspace with zero-data-retention guarantees.",
    },
    partnerPitchBrief: {
      tr: "Açık uçlu araştırma ve Ar-Ge kodlamada güçlüdür; ancak Outlook, Teams toplantıları ve Word/Excel içinde Purview MPIP etiket izinlerine uyarak çalışan iş akışları için M365 Copilot gerekir.",
      en: "Strong for open-ended R&D reasoning, whereas in-app Teams/Outlook/Excel grounding honoring Purview MPIP labels requires M365 Copilot.",
    },
    officialUrl: "https://openai.com/chatgpt/enterprise/",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Kurumsal SSO ve uyumluluk API'si sunar; ancak SharePoint/Exchange içi yerel Microsoft Purview MPIP şifreli etiket kalıtımını otomatik uygulamaz.",
          en: "Provides enterprise SSO and compliance API, without native Purview MPIP encrypted sensitivity label inheritance inside Office apps.",
        },
        citationUrl: "https://openai.com/chatgpt/enterprise/",
      },
    },
  },
  {
    id: "forcepoint-dlp",
    vendor: "Forcepoint",
    productName: "Forcepoint Enterprise DLP",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Ağ, web, bulut ve uç nokta kanallarında geniş regülasyon şablonlarına sahip kurumsal DLP.",
      en: "Unified enterprise DLP across web, network, cloud, and endpoint with deep policy templates.",
    },
    partnerPitchBrief: {
      tr: "M365 içi bulut, Teams ve uç nokta DLP ihtiyaçları Purview Suite ile tek konsolda birleştirilebilir; ancak donanımsal ağ ICAP/Proxy politikaları geçiş öncesi incelenmelidir.",
      en: "M365 cloud, Teams, and endpoint DLP consolidate into Purview Suite, while legacy network ICAP/Proxy dependencies require review.",
    },
    officialUrl: "https://www.forcepoint.com/product/dlp-data-loss-prevention",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Ayrı uç nokta ajanıyla güçlü denetim sağlar; Teams/Copilot iç yönetişimi için Purview gerekir.",
          en: "Strong dedicated endpoint agent; internal M365 Copilot grounding governance requires Purview.",
        },
        citationUrl: "https://www.forcepoint.com/product/dlp-data-loss-prevention",
      },
      "dlp-copilot-mip-dspm": {
        level: "none",
        architectureNote: {
          tr: "Microsoft Graph içi M365 Copilot prompt/yanıt sentezini yerel etiketlerle yönetemez.",
          en: "Cannot natively govern internal Microsoft Graph M365 Copilot prompt synthesis.",
        },
        citationUrl: COPILOT_DLP_DOC,
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "Yerel ağ ICAP/SMTP/Web geçidi DLP konusunda çok olgundur.",
          en: "Mature network ICAP, SMTP, and web gateway DLP inspection.",
        },
        citationUrl: "https://www.forcepoint.com/product/dlp-data-loss-prevention",
      },
    },
  },
  {
    id: "varonis-dspm",
    vendor: "Varonis",
    productName: "Varonis Data Security Platform (DSPM)",
    category: "purview_data_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 13.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "SharePoint, OneDrive, hibrit SMB/NAS dosya sistemleri ve Active Directory üzerinde derin izin analizi ve otomatik aşırı paylaşım düzeltme.",
      en: "Deep file/folder permission intelligence, automated oversharing remediation, and behavioral threat detection.",
    },
    partnerPitchBrief: {
      tr: "ENTEGRASYON & DERİNLİK: Varonis, Microsoft Purview MPIP etiketlerini okuyup yazabilir ve Copilot öncesi karmaşık SharePoint/on-prem dosya izinlerini otomatik daraltmada Purview'u tamamlar.",
      en: "ECOSYSTEM ENHANCEMENT: Varonis reads/applies Purview MPIP labels while automating complex SharePoint & NAS permission remediation ahead of Copilot.",
    },
    officialUrl: "https://www.varonis.com/",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "full",
        architectureNote: {
          tr: "Purview etiketleriyle entegre çalışarak aşırı paylaşılmış izinleri otomatik onarır.",
          en: "Integrates with Purview labels to automatically remediate broken inheritance and overshared links.",
        },
        citationUrl: "https://www.varonis.com/",
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "Büyük ölçekli hibrit SMB/NetApp/EMC dosya sunucusu izin ve erişim denetiminde çok güçlüdür.",
          en: "Deepest visibility across hybrid NAS/SMB filers and Active Directory permissions.",
        },
        citationUrl: "https://www.varonis.com/",
      },
    },
  },
  {
    id: "sentinelone-singularity",
    vendor: "SentinelOne",
    productName: "SentinelOne Singularity Complete (EDR/XDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 10.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Otonom davranışsal AI tabanlı uç nokta koruma, EDR ve tek tıkla fidye yazılımı geri alma platformu.",
      en: "Autonomous behavioral AI EPP, EDR, Storyline correlation, and ransomware rollback.",
    },
    partnerPitchBrief: {
      tr: "SentinelOne korunuyorsa M365 E5/E7 içindeki Defender for Endpoint P2 mükerrer maliyet yaratır; E3 + ihtiyaç duyulan modüler paketler tercih edilmelidir.",
      en: "Retaining SentinelOne makes Defender for Endpoint P2 inside M365 E5/E7 redundant; favor modular E3 + add-ons.",
    },
    officialUrl: "https://www.sentinelone.com/platform/endpoint-security/",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Defender for Endpoint P2 ile doğrudan çakışır; bulut bağlantısı olmadan otonom ajan koruması ve rollback sunar.",
          en: "Directly overlaps Defender for Endpoint P2; features autonomous on-agent AI and rollback.",
        },
        citationUrl: "https://www.sentinelone.com/platform/endpoint-security/",
      },
    },
  },
  {
    id: "paloalto-cortex-xdr",
    vendor: "Palo Alto Networks",
    productName: "Cortex XDR Pro",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 13.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Ağ güvenlik duvarı, uç nokta ve bulut telemetrisini birleştiren kurumsal EDR ve XDR platformu.",
      en: "Extended detection and response unifying endpoint, network firewall, and cloud telemetry.",
    },
    partnerPitchBrief: {
      tr: "Palo Alto NGFW yatırımı olan kurumlarda Cortex XDR korunuyorsa M365 E5 yerine modüler E3 + Purview kurgusu mükerrer XDR ödemesini önler.",
      en: "Organizations standardized on Palo Alto NGFW + Cortex XDR avoid duplicate XDR licensing by choosing M365 E3 + Purview Suite over E5.",
    },
    officialUrl: "https://www.paloaltonetworks.com/",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Ağ ve uç nokta korelasyonunda çok güçlüdür; Defender Suite ile bütçe çakışması yaratır.",
          en: "Strong network-to-endpoint XDR correlation; overlaps Microsoft Defender Suite.",
        },
        citationUrl: "https://www.paloaltonetworks.com/",
      },
    },
  },
  {
    id: "proofpoint-core-email",
    vendor: "Proofpoint",
    productName: "Proofpoint Core Email Protection & Adaptive DLP",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 8.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Kurumsal e-posta ağ geçidi (SEG), BEC sahtecilik önleme ve davranışsal e-posta DLP çözümü.",
      en: "Enterprise secure email gateway, BEC defense, and behavioral outbound email DLP.",
    },
    partnerPitchBrief: {
      tr: "Proofpoint korunuyorsa Defender for Office 365 P2 ile çakışır; Proofpoint yenilemesinde ise M365 E5 konsolidasyonu değerlendirilebilir.",
      en: "Overlaps Defender for Office 365 P2 when retained; strong consolidation candidate during EA renewal.",
    },
    officialUrl: "https://www.proofpoint.com/us/products/email-protection",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Gelişmiş BEC ve e-posta tehdit istihbaratında liderdir; MDO P2 ile doğrudan örtüşür.",
          en: "Industry-leading BEC and email threat intel; directly overlaps Defender for Office 365 P2.",
        },
        citationUrl: "https://www.proofpoint.com/us/products/email-protection",
      },
    },
  },
  {
    id: "netskope-one-sse",
    vendor: "Netskope",
    productName: "Netskope One SSE (CASB, SWG, ZTNA & DLP)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 16.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Satır içi bulut uygulama denetimi (CASB), güvenli web ağ geçidi (SWG), ZTNA ve çoklu SaaS/GenAI veri koruma platformu.",
      en: "Unified inline CASB, SWG, ZTNA, and multi-SaaS/GenAI DLP platform.",
    },
    partnerPitchBrief: {
      tr: "Netskope harici SaaS ve genel GenAI trafiğinde derin CASB/DLP sağlar; M365 Copilot içindeki Graph duyarlılık etiketleri için Purview MPIP ile entegre çalıştırılır.",
      en: "Netskope excels at multi-SaaS inline CASB/DLP, while Purview MPIP governs internal M365 Graph & Copilot label inheritance.",
    },
    officialUrl: "https://www.netskope.com/products/security-service-edge",
    lastVerified: "2026-11-24",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Küresel NewEdge ağı üzerinden SWG, CASB ve ZTNA sağlar; Entra Internet/Private Access ile örtüşür.",
          en: "Delivers SWG, CASB, and ZTNA over NewEdge; overlaps Entra Internet/Private Access.",
        },
        citationUrl: "https://www.netskope.com/products/security-service-edge",
      },
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Ağ ve uç nokta DLP politikalarını tek motorda birleştirir; Purview Endpoint DLP ile kısmen çakışır.",
          en: "Unifies inline web/cloud and endpoint DLP; overlaps Purview Endpoint DLP.",
        },
        citationUrl: "https://www.netskope.com/products/data-loss-prevention",
      },
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Tarayıcı tabanlı AI istemlerini denetler ancak M365 Copilot içindeki yerel Graph etiket kalıtımı Purview gerektirir.",
          en: "Monitors browser GenAI prompts, while internal M365 Graph Copilot label enforcement requires Purview.",
        },
        citationUrl: "https://www.netskope.com/products/data-loss-prevention",
      },
    },
  },
  {
    id: "mimecast-email-sec",
    vendor: "Mimecast",
    productName: "Mimecast Advanced Email & Collaboration Security",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Bulut e-posta güvenlik ağ geçidi (SEG) ve API tabanlı M365 kimlik avı, BEC koruması ve e-posta sürekliliği.",
      en: "Cloud SEG and API-based M365 anti-phishing, BEC protection, and email continuity.",
    },
    partnerPitchBrief: {
      tr: "MDO P2 (Defender Suite / E5) kimlik avı ve sandbox katmanını ikame eder; yalnızca bağımsız e-posta kesinti sürekliliği (Continuity) şartsa korunur.",
      en: "Defender for Office 365 P2 consolidates anti-phishing & sandboxing unless standalone mailbox outage continuity is mandated.",
    },
    officialUrl: "https://www.mimecast.com/products/email-security-with-targeted-threat-protection/",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "URL yeniden yazma, ek kum havuzu ve BEC koruması sağlar; Defender for Office 365 P2 ile doğrudan çakışır.",
          en: "Provides URL rewriting, attachment sandboxing, and BEC defense; directly overlaps MDO P2.",
        },
        citationUrl: "https://www.mimecast.com/products/email-security-with-targeted-threat-protection/",
      },
    },
  },
  {
    id: "cyberark-pam",
    vendor: "CyberArk",
    productName: "CyberArk Privileged Access Manager & Identity Security",
    category: "identity_zero_trust",
    relationship: "fills_native_gap",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Sunucu/veritabanı ayrıcalıklı parola kasası (Vault), SSH/RDP oturum kaydı, sır yönetimi (Secrets) ve uç nokta yetki denetimi.",
      en: "Enterprise credential vaulting, SSH/RDP session recording, secrets management, and privilege security.",
    },
    partnerPitchBrief: {
      tr: "Entra ID P2 PIM yalnızca bulut/Entra rollerinde tam zamanında (JIT) yetki verir; sunucu/SSH/veritabanı parola kasası ve oturum kaydı için CyberArk yerel boşluğu doldurur.",
      en: "Entra PIM covers Entra/Azure RBAC JIT roles, NOT SSH/RDP server password vaulting or session recording—CyberArk fills this native gap.",
    },
    officialUrl: "https://www.cyberark.com/products/privileged-access-manager/",
    lastVerified: "2026-11-24",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Entra SSO ve Koşullu Erişim ile entegre çalışarak hibrit sunucu/OT ayrıcalıklı hesap kasası boşluğunu doldurur.",
          en: "Integrates with Entra SSO & Conditional Access while filling server/OT credential vaulting and session isolation gaps.",
        },
        citationUrl: "https://www.cyberark.com/products/privileged-access-manager/",
      },
    },
  },
  {
    id: "rubrik-m365-backup",
    vendor: "Rubrik",
    productName: "Rubrik Security Cloud for Microsoft 365",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Sıfır güven hava boşluklu (air-gapped) M365 yedekleme, fidye yazılımı anomali tespiti ve M365 Backup Storage hızlı kurtarma entegrasyonu.",
      en: "Zero-trust air-gapped M365 SaaS backup, ransomware anomaly hunting, and rapid bulk recovery.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5/E7 lisansları izole yedekleme içermez; Rubrik hem kendi hava boşluklu kasası hem de Microsoft 365 Backup API entegrasyonuyla kritik iş sürekliliği sağlar.",
      en: "M365 user suites exclude air-gapped SaaS backup; Rubrik fills the ransomware point-in-time recovery gap alongside Purview retention.",
    },
    officialUrl: "https://www.rubrik.com/products/microsoft-365-backup",
    lastVerified: "2026-11-24",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Exchange, SharePoint, OneDrive, Teams ve Entra ID nesneleri için değiştirilemez noktasal geri yükleme sağlar.",
          en: "Delivers immutable point-in-time restore across Exchange, SharePoint, OneDrive, Teams, and Entra ID.",
        },
        citationUrl: "https://www.rubrik.com/products/microsoft-365-backup",
      },
    },
  },
  {
    id: "sailpoint-iga",
    vendor: "SailPoint",
    productName: "SailPoint Identity Security Cloud (IGA)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 8.5,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Karmaşık kurumsal ERP (SAP, Oracle, Mainframe) uygulama bağlayıcıları, görev ayrılığı (SoD) denetimi ve rol madenciliği.",
      en: "Deep enterprise IGA with SAP/Oracle/Mainframe connectors, Segregation of Duties (SoD), and AI role mining.",
    },
    partnerPitchBrief: {
      tr: "Standart İK -> AD/Entra yaşam döngüsü için Entra ID Governance yeterlidir; ancak derin SAP GRC / Mainframe SoD kuralları olan kurumlarda SailPoint Entra ile birlikte çalışır.",
      en: "Entra ID Governance handles HR-driven lifecycle & access reviews, while SailPoint coexists when deep SAP/Mainframe SoD governance is required.",
    },
    officialUrl: "https://www.sailpoint.com/products/identity-security-cloud",
    lastVerified: "2026-11-24",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Derin SoD ve yüzlerce on-prem/ERP bağlayıcısı sunar; standart erişim gözden geçirmelerinde Entra Suite ile örtüşür.",
          en: "Provides deep SoD & legacy ERP connectors; overlaps Entra ID Governance on standard lifecycle workflows.",
        },
        citationUrl: "https://www.sailpoint.com/products/identity-security-cloud",
      },
    },
  },
  {
    id: "sophos-intercept-x",
    vendor: "Sophos",
    productName: "Sophos Intercept X Advanced with XDR / MDR",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Fidye yazılımı kripto koruması (CryptoGuard), derin öğrenme tabanlı uç nokta XDR ve 7/24 yönetilen tehdit yanıtı (MDR).",
      en: "Anti-ransomware CryptoGuard, deep-learning endpoint XDR, and optional 24/7 MDR service.",
    },
    partnerPitchBrief: {
      tr: "Sophos yalnızca yazılım EDR olarak kullanılıyorsa Defender P2 / Defender for Business ile konsolide edilir; 7/24 Sophos MDR hizmeti alınıyorsa M365 telemetrisiyle entegre korunabilir.",
      en: "Consolidates into Defender for Endpoint P2 / Business unless the customer relies on Sophos 24/7 Managed Detection & Response (MDR).",
    },
    officialUrl: "https://www.sophos.com/en-us/products/endpoint-antivirus",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Tam uç nokta EDR/XDR koruması sağlar; Defender for Endpoint P2 ile doğrudan çakışır.",
          en: "Full endpoint EDR/XDR protection; directly overlaps Defender for Endpoint P2.",
        },
        citationUrl: "https://www.sophos.com/en-us/products/endpoint-antivirus",
      },
    },
  },
  {
    id: "cloudflare-zero-trust",
    vendor: "Cloudflare",
    productName: "Cloudflare One (Zero Trust ZTNA, SWG & RBI)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Küresel anycast ağ üzerinde VPN'siz ZTNA, DNS/HTTP filtreleme (SWG), uzak tarayıcı izolasyonu (RBI) ve CASB.",
      en: "Global anycast VPN-less ZTNA, DNS/HTTP SWG, Remote Browser Isolation (RBI), and CASB.",
    },
    partnerPitchBrief: {
      tr: "Microsoft 365 ve özel uygulama erişiminde Entra Suite (Internet + Private Access) ile örtüşür; ancak Cloudflare WAF/CDN ve Uzak Tarayıcı İzolasyonu (RBI) kullanan yapılarda Entra ID SSO ile entegre çalışır.",
      en: "Overlaps Entra Internet & Private Access on ZTNA/SWG, while offering native Remote Browser Isolation (RBI) integrated with Entra ID.",
    },
    officialUrl: "https://www.cloudflare.com/zero-trust/",
    lastVerified: "2026-11-24",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "ZTNA ve SWG sağlar ancak Entra ID Governance (IGA) yaşam döngüsü özelliklerini içermez.",
          en: "Delivers ZTNA, SWG, and RBI; does not replace Entra ID Governance lifecycle workflows.",
        },
        citationUrl: "https://www.cloudflare.com/zero-trust/",
      },
    },
  },
  {
    id: "ninjaone-rmm",
    vendor: "NinjaOne",
    productName: "NinjaOne Endpoint Management, Patching & Remote Control",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 4.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Gerçek zamanlı uzaktan izleme ve yönetim (RMM), Windows/macOS/Linux sunucu ve 3. parti uygulama yama otomasyonu, hızlı uzak bağlantı.",
      en: "Real-time RMM scripting, cross-OS server & 3rd-party patching, and instant remote control.",
    },
    partnerPitchBrief: {
      tr: "Intune P1 MDM politikalarını uygularken NinjaOne sunucu yamalama, anlık betik çalıştırma ve MSP çoklu-müşteri RMM operasyonlarında Intune'u tamamlar (Remote Help ihtiyacını da karşılar).",
      en: "Pairs with Intune P1 MDM by adding real-time RMM scripting, Linux/Windows server patching, and fast helpdesk remote control.",
    },
    officialUrl: "https://www.ninjaone.com/endpoint-management/",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Hızlı uzak masaüstü kontrolü ve 3. parti uygulama yamalamada güçlüdür; Intune P1 ile birlikte sıkça kullanılır.",
          en: "Strong real-time patching and remote control; frequently deployed alongside Intune P1.",
        },
        citationUrl: "https://www.ninjaone.com/endpoint-management/",
      },
    },
  },
  {
    id: "citrix-daas",
    vendor: "Citrix",
    productName: "Citrix DaaS & Virtual Apps and Desktops",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "HDX protokolü ile sanal uygulama yayını, çoklu oturum VDI ve hibrit Azure Virtual Desktop (AVD) yönetim katmanı.",
      en: "HDX virtual app delivery, multi-session VDI, and hybrid Azure Virtual Desktop orchestration.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5/F3/BP lisansları Azure Virtual Desktop (AVD) işletim sistemi erişim hakkını ücretsiz içerir! Basit VDI senaryolarında Citrix katmanı doğrudan AVD/Windows 365'e sadeleştirilebilir.",
      en: "M365 E3/E5/BP already include Azure Virtual Desktop (AVD) OS rights; standard VDI workloads can consolidate onto native AVD unless specialized HDX/on-prem hypervisors are required.",
    },
    officialUrl: "https://www.citrix.com/platform/citrix-daas.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Sanal masaüstü/uygulama teslimi sağlar; fiziksel uç nokta MDM için yine Intune P1 kullanılır.",
          en: "Delivers virtualized apps/desktops while relying on Intune P1 for physical endpoint MDM.",
        },
        citationUrl: "https://www.citrix.com/platform/citrix-daas.html",
      },
    },
  },
  {
    id: "atlassian-confluence-jira",
    vendor: "Atlassian",
    productName: "Jira & Confluence Cloud Enterprise",
    category: "collaboration_meetings",
    relationship: "integrates_enhances",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Yazılım geliştirme çevik proje takibi (Jira) ve mühendislik bilgi tabanı/dokümantasyon (Confluence) platformu.",
      en: "Agile software project tracking (Jira) and structured engineering knowledge base (Confluence).",
    },
    partnerPitchBrief: {
      tr: "Genel kurumsal dokümanlarda SharePoint/Loop kullanılsa da yazılım ekiplerinde Jira/Confluence standarttır; M365 Copilot Graph Connector ve Entra ID SSO ile entegre korunması önerilir.",
      en: "Coexists with Teams & SharePoint in engineering orgs via official M365 Copilot Graph Connectors and Entra ID SSO.",
    },
    officialUrl: "https://www.atlassian.com/enterprise/cloud",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Asenkron wiki ve görev takibi sağlar; gerçek zamanlı toplantı/ses için Microsoft Teams ile entegre çalışır.",
          en: "Provides async wiki & issue tracking; integrates into Microsoft Teams for live meetings & chat.",
        },
        citationUrl: "https://www.atlassian.com/enterprise/cloud",
      },
    },
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "global-enterprise-renewal",
    badge: {
      tr: "Tam Ekosistem Dönüşümü (1.000 Kullanıcı — 7 Kategori)",
      en: "Full Ecosystem Renewal (1,000 Seats — Multi-Domain)",
    },
    title: {
      tr: "Slack + Zoom + Tableau Konsolidasyonu & Veeam + Jamf + CrowdStrike Birlikte Çalışma",
      en: "Consolidating Slack + Zoom + Tableau While Coexisting with Veeam + Jamf + CrowdStrike",
    },
    description: {
      tr: "Küresel bir şirketin M365 yenilemesinde Slack, Zoom Phone ve Tableau'yu M365 içine konsolide ederken; Veeam Backup (boşluk doldurucu), Jamf Pro (macOS entegrasyonu) ve CrowdStrike'ı koruyan gerçekçi çok boyutlu senaryo.",
      en: "Models a realistic global renewal: retiring Slack, Zoom Phone & Tableau into M365 while preserving CrowdStrike EDR, Jamf macOS integration, and Veeam SaaS Backup.",
    },
    personas: [
      {
        id: "p-exec-bi-voice",
        name: {
          tr: "Yönetim, Satış & Analitik Ekibi (Masaüstü + Telefon + BI + Copilot)",
          en: "Sales, Exec & Analytics (Desktop + Cloud Phone + BI + Copilot)",
        },
        seats: 300,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: true,
        needsAdvancedDlp: true,
        needsCloudVoice: true,
        needsPowerBi: true,
      },
      {
        id: "p-hq-general",
        name: {
          tr: "Merkez Ofis & Mühendislik (Masaüstü Office + DLP)",
          en: "Core Engineering & Back-Office (Desktop Office + DLP)",
        },
        seats: 400,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: true,
        needsCloudVoice: false,
        needsPowerBi: false,
      },
      {
        id: "p-field-ops",
        name: {
          tr: "Saha, Depo & Mağaza Ekibi (Mobil F3)",
          en: "Field, Warehouse & Retail Crew (Mobile F3)",
        },
        seats: 300,
        currentSkuHint: "m365-f3",
        needsDesktopOffice: false,
        usesOnPremOffice: false,
        mobileOrWebOnly: true,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: true,
        needsCloudVoice: false,
        needsPowerBi: false,
      },
    ],
    competitorSelections: {
      "slack-pro": "migrate",
      "zoom-workplace-phone": "migrate",
      "tableau-cloud": "migrate",
      "veeam-m365": "keep",
      "jamf-pro": "keep",
      "docusign-esign": "keep",
      "crowdstrike-falcon": "keep",
      "gtb-dlp": "none",
      "trendmicro-email": "none",
      "teamviewer-tensor": "none",
      "okta-zscaler-stack": "none",
    },
    requiredCapabilities: [
      "collab-chat-meetings-webinars",
      "voice-cloud-pbx",
      "bi-enterprise-analytics",
      "backup-immutable-pitr",
      "dlp-teams-endpoint",
      "dlp-copilot-mip-dspm",
    ],
  },
  {
    id: "gtb-copilot-enterprise",
    badge: {
      tr: "Güvenlik & Veri Koruma Vakası (1.250 Kullanıcı)",
      en: "Security & Purview Case (1,250 Seats)",
    },
    title: {
      tr: "GTB DLP -> Purview & Copilot Geçişi (CrowdStrike + Trend Micro Korunarak)",
      en: "GTB DLP -> Purview & Copilot Rollout (Retaining CrowdStrike + Trend Micro)",
    },
    description: {
      tr: "CrowdStrike ve Trend Micro yatırımlarını koruyup Copilot yaygınlaştırması için GTB DLP'den Purview ekosistemine geçen E3, E1+On-Prem ve F1 saha profilli kurum.",
      en: "Retains CrowdStrike EDR and Trend Micro Email Security while migrating GTB DLP to Microsoft Purview across E3, E1+On-Prem, and F1 profiles.",
    },
    personas: [
      {
        id: "p-copilot-kw",
        name: {
          tr: "Bilgi İşçileri (Copilot + Masaüstü Office)",
          en: "Knowledge Workers (Copilot + Desktop Office)",
        },
        seats: 250,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: true,
        needsAdvancedDlp: true,
      },
      {
        id: "p-hybrid-onprem",
        name: {
          tr: "Back-Office (Mevcut O365 E1 + On-Prem Office)",
          en: "Back-Office Staff (Legacy O365 E1 + On-Prem Office)",
        },
        seats: 400,
        currentSkuHint: "o365-e1",
        needsDesktopOffice: false,
        usesOnPremOffice: true,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: true,
      },
      {
        id: "p-frontline-mobile",
        name: {
          tr: "Saha Ekibi (Sadece Mobil / Web - F1)",
          en: "Frontline Staff (Mobile / Web Only - F1)",
        },
        seats: 600,
        currentSkuHint: "m365-f1",
        needsDesktopOffice: false,
        usesOnPremOffice: false,
        mobileOrWebOnly: true,
        needsMailbox: false,
        needsCopilot: false,
        needsAdvancedDlp: true,
      },
    ],
    competitorSelections: {
      "slack-pro": "none",
      "zoom-workplace-phone": "none",
      "tableau-cloud": "none",
      "veeam-m365": "none",
      "jamf-pro": "none",
      "docusign-esign": "none",
      "crowdstrike-falcon": "keep",
      "gtb-dlp": "migrate",
      "trendmicro-email": "keep",
      "teamviewer-tensor": "none",
      "okta-zscaler-stack": "none",
    },
    requiredCapabilities: [
      "dlp-teams-endpoint",
      "dlp-copilot-mip-dspm",
      "dlp-onprem-network-ocr",
    ],
  },
  {
    id: "partner-coexistence-pitch",
    badge: {
      tr: "Partner Müşteri Sunumu (380 Kullanıcı — 300 Sınırı + Ekosistem)",
      en: "Partner Pitch Scenario (380 Seats — 300 Cap + ISV Synergy)",
    },
    title: {
      tr: "380 Kişilik Büyüyen Şirket: Business Premium 300 Sınırı + Veeam + DocuSign + Okta",
      en: "380-Seat Mid-Market: Business Premium 300-Cap Split + Veeam + DocuSign + Okta",
    },
    description: {
      tr: "Bir danışmanın veya partner'ın müşteriye hem 300 koltukluk Business Premium avantajını, hem TeamViewer -> Intune Suite karşılaştırmasını hem de Veeam/DocuSign tamamlayıcılığını anlattığı senaryo.",
      en: "Demonstrates Partner Pitch mode: combining the 300-seat Business Premium cap with Veeam backup gap-filling and DocuSign integration.",
    },
    personas: [
      {
        id: "p-smb-hq",
        name: {
          tr: "Yönetim & Hukuk (Masaüstü + Copilot)",
          en: "Leadership & Legal (Desktop + Copilot)",
        },
        seats: 120,
        currentSkuHint: "m365-bp",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: true,
        needsAdvancedDlp: true,
      },
      {
        id: "p-smb-ops",
        name: {
          tr: "Operasyon & Teknik Destek",
          en: "Operations & Support Staff",
        },
        seats: 260,
        currentSkuHint: "m365-bp",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: true,
      },
    ],
    competitorSelections: {
      "slack-pro": "migrate",
      "zoom-workplace-phone": "none",
      "tableau-cloud": "none",
      "veeam-m365": "keep",
      "jamf-pro": "none",
      "docusign-esign": "keep",
      "crowdstrike-falcon": "none",
      "gtb-dlp": "none",
      "trendmicro-email": "none",
      "teamviewer-tensor": "migrate",
      "okta-zscaler-stack": "keep",
    },
    requiredCapabilities: [
      "collab-chat-meetings-webinars",
      "uem-mdm-remote-apple",
      "backup-immutable-pitr",
      "dlp-teams-endpoint",
      "dlp-copilot-mip-dspm",
    ],
  },
];
