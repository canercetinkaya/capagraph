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
  endpoint_security: {
    tr: "Uç Nokta Güvenliği (EDR / XDR)",
    en: "Endpoint Security (EDR / XDR)",
  },
  email_collab_security: {
    tr: "E-Posta & İş Birliği Güvenliği",
    en: "Email & Collaboration Security",
  },
  purview_data_security: {
    tr: "Veri Sınıflandırma, DLP & DSPM (Purview)",
    en: "Data Classification, DLP & DSPM (Purview)",
  },
  identity_zero_trust: {
    tr: "Kimlik, PAM & Sıfır Güven Ağ (Entra / SSE)",
    en: "Identity, PAM & Zero Trust (Entra / SSE)",
  },
  collaboration_meetings: {
    tr: "Üretkenlik, İletişim & Ortak Çalışma",
    en: "Productivity, Collaboration & Meetings",
  },
  ai_copilot_governance: {
    tr: "Copilot & Üretken AI Yönetişimi",
    en: "Copilot & GenAI Governance",
  },
  endpoint_uem_remote: {
    tr: "Cihaz Yönetimi (UEM), Apple & Uzak Destek",
    en: "Endpoint UEM, Apple & Remote Help",
  },
  backup_continuity: {
    tr: "M365 Yedekleme & İş Sürekliliği",
    en: "SaaS Backup & Continuity",
  },
  voice_telephony: {
    tr: "Bulut Santral & Ses (PSTN / Voice)",
    en: "Cloud Voice & Telephony",
  },
  workflow_esign_bi: {
    tr: "İş Zekası (BI), E-İmza & Otomasyon",
    en: "BI Analytics, eSignature & Workflow",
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
    officialUrl: "https://zoom.us/pricing",
    lastVerified: "2026-11-24",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "Harici katılımcı video deneyimi çok güçlüdür; M365 Teams ile işlevsel olarak doğrudan örtüşür.",
          en: "Strong external video UX; directly overlaps bundled Microsoft Teams meetings.",
        },
        citationUrl: "https://zoom.us/pricing",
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
    officialUrl: "https://helpcenter.veeam.com/docs/vdc/userguide/m365_dashboard.html",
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
      "core-intune-mdm": {
        level: "partial",
        architectureNote: {
          tr: "macOS, iOS ve iPadOS için sıfır dokunuşlu (ADE) kurulum ve BYOD yönetimi sunar; Windows ve Android cihazları kapsamaz.",
          en: "Provides zero-touch Apple ADE provisioning and BYOD management for Mac, iPhone, and iPad; Apple-only.",
        },
        citationUrl: "https://www.jamf.com/products/jamf-pro/",
      },
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Apple ekosistemi için altın standarttır ve Microsoft Entra/Intune Cihaz Uyumluluğu API'si ile resmi olarak entegre olur.",
          en: "Deep Apple specialization with official Microsoft Intune / Entra Device Compliance integration.",
        },
        citationUrl: "https://learn.microsoft.com/en-us/intune/device-security/conditional-access-integration/configure-jamf-cloud-connector",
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
    officialUrl: "https://help.tableau.com/current/online/en-us/to_tab_cloud_plus_features.htm",
    lastVerified: "2026-11-24",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "İleri görsel analitikte çok güçlüdür; ancak M365 E5 içindeki ücretsiz Power BI Pro ile doğrudan bütçe çakışması yaratır.",
          en: "Rich visual analytics, but creates direct license duplication when M365 E5 already includes Power BI Pro.",
        },
        citationUrl: "https://help.tableau.com/current/online/en-us/to_tab_cloud_plus_features.htm",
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
    officialUrl: "https://developer.crowdstrike.com/api-reference/collections/real-time-response/",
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
    officialUrl: "https://www.trendaisecurity.com/en-us/platform/email-security",
    lastVerified: "2026-11-24",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Defender for Office 365 P2 ile doğrudan örtüşür.",
          en: "Directly overlaps Defender for Office 365 P2.",
        },
        citationUrl: "https://www.trendaisecurity.com/en-us/platform/email-security",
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
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "Okta Workforce Identity; 8.000+ uygulama için SAML/OIDC SSO, FastPass/FIDO2 kimlik avına dirençli MFA ve cihaz uyumluluk denetimi sunar.",
          en: "Okta Workforce Identity provides SAML/OIDC SSO across 8,000+ integrations, FastPass/FIDO2 MFA, and device posture policies.",
        },
        citationUrl: "https://www.okta.com/products/adaptive-multi-factor-authentication/",
      },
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
      tr: "Gmail, Google Meet, Drive, Docs, Vault, Endpoint Management ve yerleşik Gemini AI içeren bulut-yerel kurumsal üretkenlik ve güvenlik platformu.",
      en: "Cloud-native enterprise productivity and security suite spanning Gmail, Meet, Drive, Docs, Vault, Endpoint Management, and built-in Gemini AI.",
    },
    partnerPitchBrief: {
      tr: "Şirket birleşmelerinde (M&A) hem Google Workspace hem M365 E3 taşımak kullanıcı başına ~$27/ay çift lisans yükü oluşturur; tek üretkenlik omurgasında birleştirme önerilir.",
      en: "Post-merger dual licensing of Google Workspace alongside M365 E3 adds ~$27/u/mo overlap; consolidating unifies identity, DLP, and AI context.",
    },
    officialUrl: "https://knowledge.workspace.google.com/admin/getting-started/editions/compare-enterprise-editions",
    lastVerified: "2026-11-27",
    capabilities: {
      "core-office-desktop-apps": {
        level: "partial",
        architectureNote: {
          tr: "Web ve Chrome çevrimdışı modda Google Docs, Sheets ve Slides sunar (Enterprise Standard'da 300 kullanıcı sınırı yoktur); kurulabilir masaüstü Word/Excel VBA ikililerini içermez.",
          en: "Delivers browser and Chrome-offline Docs, Sheets, and Slides with no 300-seat cap in Enterprise Standard, without installable desktop Office binaries.",
        },
        citationUrl: "https://support.google.com/docs/answer/6388102?hl=en",
      },
      "core-exchange-mailbox": {
        level: "full",
        architectureNote: {
          tr: "Kullanıcı başına 5 TiB havuzlanmış Gmail + Drive depolaması ve yerleşik Google Vault (saklama, yasal tutma, eDiscovery) içerir; ayrılan çalışan arşivi için Archived User lisansı gerekir.",
          en: "Includes 5 TiB/user pooled Gmail & Drive storage plus built-in Google Vault retention, legal holds, and eDiscovery; former-employee archiving requires Archived User licenses.",
        },
        citationUrl: "https://knowledge.workspace.google.com/vault/getting-started/supported-services-and-data-types",
      },
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "Google Chat, Meet (Enterprise Standard'da 500 katılımcı, 100.000 canlı yayın), Docs Smart Canvas, Sites ve Google Vids içerir; 1.000 katılımcı ve CSE için Enterprise Plus gerekir.",
          en: "Includes Google Chat, Meet (500 attendees & 100k live stream in Enterprise Standard), Docs Smart Canvas, Sites, and Vids; 1,000 attendees and CSE require Enterprise Plus.",
        },
        citationUrl: "https://knowledge.workspace.google.com/admin/getting-started/editions/compare-enterprise-editions",
      },
      "dlp-teams-endpoint": {
        level: "partial",
        architectureNote: {
          tr: "Gmail, Drive ve Chat için OCR/Regex tabanlı bulut DLP ve Chrome tarayıcı kısıtlamaları sunar; işletim sistemi çekirdeği düzeyinde Windows/macOS USB DLP ajanı içermez.",
          en: "Provides native Gmail, Drive, and Chat DLP with OCR/regex detectors plus Chrome browser controls, without OS-kernel Windows/macOS USB endpoint DLP.",
        },
        citationUrl: "https://knowledge.workspace.google.com/admin/security/prevent-data-leaks-in-email-and-attachments-gmail-dlp",
      },
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "SAML/OIDC SSO, FIDO2 Passkey/güvenlik anahtarı zorunluluğu ve Enterprise Standard içinde yerleşik Context-Aware Access (cihaz/IP koşullu erişim) sunar.",
          en: "Provides SAML/OIDC SSO, FIDO2 passkey/security-key enforcement, and built-in Context-Aware Access device posture policies in Enterprise Standard.",
        },
        citationUrl: "https://knowledge.workspace.google.com/admin/security/protect-your-business-with-context-aware-access",
      },
      "core-intune-mdm": {
        level: "partial",
        architectureNote: {
          tr: "Gelişmiş Android/iOS mobil yönetimi (Work Profile, kurumsal silme) ve GCPW ile temel Windows 10/11 BitLocker/güncelleme yönetimi sunar; tam Autopatch/Linux UEM içermez.",
          en: "Includes Advanced Mobile Management for Android/iOS plus GCPW Windows 10/11 BitLocker and update policies, without full Intune Autopatch or Linux UEM.",
        },
        citationUrl: "https://knowledge.workspace.google.com/admin/devices/compare-mobile-management-features",
      },
      "dlp-copilot-mip-dspm": {
        level: "full",
        architectureNote: {
          tr: "Enterprise Standard paketi; kurumsal veri korumalı Gemini uygulamasını, Docs/Gmail/Meet içi yerleşik Gemini asistanını, Workspace Studio'yu, Drive sınıflandırma etiketlerini ve Gemini DLP'yi ek ücret olmadan içerir.",
          en: "Enterprise Standard bundles the Gemini app, in-app Gemini across Docs/Gmail/Meet, Workspace Studio, Drive classification labels, and DLP for Gemini at no extra add-on fee.",
        },
        citationUrl: "https://knowledge.workspace.google.com/admin/security/about-dlp-for-gemini",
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
    officialUrl: "https://help.dropbox.com/account-access/enterprise-console",
    lastVerified: "2026-11-24",
    capabilities: {
      "core-exchange-mailbox": {
        level: "partial",
        architectureNote: {
          tr: "E-posta kutusu içermez; yalnızca OneDrive/SharePoint bulut dosya depolama katmanıyla çakışır.",
          en: "No email mailbox; overlaps strictly with OneDrive and SharePoint cloud file storage.",
        },
        citationUrl: "https://help.dropbox.com/storage-space/storage-space",
      },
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
    officialUrl: "https://developer.omnissa.com/workspace-one-uem-apis/",
    lastVerified: "2026-11-27",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Windows, macOS, iOS ve Android için MDM ve uygulama koruma (MAM) sunar; M365 Intune P1 ile doğrudan örtüşür.",
          en: "Provides cross-platform MDM and mobile application management (MAM), overlapping Microsoft Intune P1.",
        },
        citationUrl: "https://developer.omnissa.com/ws1-sdk-for-android/guides/MobileApplicationManagement.pdf",
      },
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Kapsamlı UEM ve uzak destek sunar; M365 abonelerinde Intune P1 ile çift lisans maliyeti oluşturur.",
          en: "Full UEM and remote assist capabilities; overlaps Intune P1 included in M365 E3/E5/BP/F3.",
        },
        citationUrl: "https://developer.omnissa.com/ws1-sdk-for-android/guides/MobileApplicationManagement.pdf",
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
    officialUrl: "https://developer.adobe.com/acrobat-sign/docs/overview/developer_guide/webhookapis",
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
    officialUrl: "https://www.uipath.com/platform",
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
    officialUrl: "https://chatgpt.com/business/enterprise/",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Kurumsal SSO ve uyumluluk API'si sunar; ancak SharePoint/Exchange içi yerel Microsoft Purview MPIP şifreli etiket kalıtımını otomatik uygulamaz.",
          en: "Provides enterprise SSO and compliance API, without native Purview MPIP encrypted sensitivity label inheritance inside Office apps.",
        },
        citationUrl: "https://chatgpt.com/business/enterprise/",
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
    officialUrl: "https://help.forcepoint.com/F1E/en-us/v26/ep_install/89395BD2-33B4-438D-A1F1-D3DD25F6BD30.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Ayrı uç nokta ajanıyla güçlü denetim sağlar; Teams/Copilot iç yönetişimi için Purview gerekir.",
          en: "Strong dedicated endpoint agent; internal M365 Copilot grounding governance requires Purview.",
        },
        citationUrl: "https://help.forcepoint.com/F1E/en-us/v26/ep_install/89395BD2-33B4-438D-A1F1-D3DD25F6BD30.html",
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
    officialUrl: "https://aws.amazon.com/marketplace/pp/prodview-pmib5vdf6rmys",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Defender for Endpoint P2 ile doğrudan çakışır; bulut bağlantısı olmadan otonom ajan koruması ve rollback sunar.",
          en: "Directly overlaps Defender for Endpoint P2; features autonomous on-agent AI and rollback.",
        },
        citationUrl: "https://www.sec.gov/Archives/edgar/data/1583708/000158370826000020/s-20260131.htm",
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
    officialUrl: "https://cortex-docs.paloaltonetworks.com/cortex-xdr",
    lastVerified: "2026-12-03",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Ağ ve uç nokta korelasyonunda çok güçlüdür; Defender Suite ile bütçe çakışması yaratır.",
          en: "Strong network-to-endpoint XDR correlation; overlaps Microsoft Defender Suite.",
        },
        citationUrl: "https://cortex-docs.paloaltonetworks.com/cortex-xdr/learn-about-cortex-xdr/cortex-xdr-license-plan",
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
    officialUrl: "https://docs.netskope.com/en/real-time-protection",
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
        citationUrl: "https://docs.netskope.com/en/epdlpcontrol",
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
    officialUrl: "https://mimecastsupport.zendesk.com/hc/en-us/articles/48988235562003-Email-Security-API-Choosing-Email-Security-Deployment-Option-MX-Record-Based-or-API-Based-Deployment",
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
    officialUrl: "https://knowledgebase.paloaltonetworks.com/KCSArticleDetail?id=kA1hj0000001ZTbCAM&lang=en_US",
    lastVerified: "2026-11-27",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Idira PAM Self-Hosted 15.2, Windows Server 2025 üzerinde Vault, Central Policy Manager ve Privileged Session Manager bileşenlerini destekler.",
          en: "Idira PAM Self-Hosted 15.2 supports the Vault, Central Policy Manager, and Privileged Session Manager on Windows Server 2025.",
        },
        citationUrl: "https://knowledgebase.paloaltonetworks.com/KCSArticleDetail?id=kA1hj0000000rp7CAA&lang=en_US",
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
    officialUrl: "https://docs.rubrik.com/en-us/saas/m365_backup_storage/m365_backup_storage_gated_overview.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Exchange, SharePoint, OneDrive, Teams ve Entra ID nesneleri için değiştirilemez noktasal geri yükleme sağlar.",
          en: "Delivers immutable point-in-time restore across Exchange, SharePoint, OneDrive, Teams, and Entra ID.",
        },
        citationUrl: "https://docs.rubrik.com/en-us/saas/m365_backup_storage/m365_backup_storage_gated_overview.html",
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
      "core-intune-mdm": {
        level: "partial",
        architectureNote: {
          tr: "Windows, macOS, Linux ve 8.800+ üçüncü parti uygulama için otonom yama yönetimi sunar; mobil BYOD MAM uygulama koruma politikalarında Intune P1 ile birlikte çalışır.",
          en: "Delivers autonomous OS and 8,800+ third-party application patching across Windows, macOS, and Linux alongside Intune P1 MDM.",
        },
        citationUrl: "https://www.ninjaone.com/patch-management/",
      },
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
    officialUrl: "https://docs.citrix.com/us/en/citrix-daas/overview.html",
    lastVerified: "2026-11-24",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Sanal masaüstü/uygulama teslimi sağlar; fiziksel uç nokta MDM için yine Intune P1 kullanılır.",
          en: "Delivers virtualized apps/desktops while relying on Intune P1 for physical endpoint MDM.",
        },
        citationUrl: "https://docs.citrix.com/us/en/citrix-daas/overview.html",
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
    officialUrl: "https://support.atlassian.com/confluence-cloud/docs/create-and-collaborate-in-real-time-with-live-docs/",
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
  {
    id: "cisco-webex-suite",
    vendor: "Cisco",
    productName: "Cisco Webex Suite (Meetings, Messaging & Calling)",
    category: "collaboration_meetings",
    relationship: "replaces",
    indicativePriceUsd: 14.5,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Kurumsal video konferans, mesajlaşma, webinar ve bulut santral paketini birleştiren iş birliği platformu.",
      en: "Unified enterprise video conferencing, team messaging, webinars, and cloud calling suite.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5/BP içinde Microsoft Teams toplantı ve sohbet halihazırda dahildir; yalnızca Cisco toplantı odası donanımı varsa Teams Rooms CVI/MTR uyumluluğu ile çift lisans sadeleştirilebilir.",
      en: "Microsoft Teams is already included in M365 base plans; Cisco room hardware can interoperate via MTR/CVI while consolidating per-user Webex software licenses.",
    },
    officialUrl: "https://help.webex.com/en-us/article/nhxkyce/Webex-Suite-Meetings-Security-technical-paper",
    lastVerified: "2026-11-25",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "full",
        architectureNote: {
          tr: "1.000 katılımcılı toplantı, gürültü engelleme ve ekip mesajlaşması sunar; M365 Teams ile doğrudan çakışır.",
          en: "Provides 1,000-attendee meetings, AI noise removal, and messaging overlapping directly with Microsoft Teams.",
        },
        citationUrl: "https://help.webex.com/en-us/article/nhxkyce/Webex-Suite-Meetings-Security-technical-paper",
      },
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Webex Calling bulut santral yeteneği sunar; M365 E5 içindeki Teams Phone Standard ile ikame edilebilir.",
          en: "Includes Webex Calling Cloud PBX, overlapping Teams Phone Standard in M365 E5.",
        },
        citationUrl: "https://www.cisco.com/c/en/us/support/docs/unified-communications/webex-calling/218377-configure-call-forwarding-selective-for.html",
      },
    },
  },
  {
    id: "box-enterprise",
    vendor: "Box",
    productName: "Box Enterprise / Enterprise Plus",
    category: "collaboration_meetings",
    relationship: "replaces",
    indicativePriceUsd: 20.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Bulut tabanlı kurumsal içerik yönetimi (ECM), dış paydaş dosya paylaşımı ve e-imza platformu.",
      en: "Cloud enterprise content management (ECM), external file sharing, and workflow platform.",
    },
    partnerPitchBrief: {
      tr: "Her M365 E3/E5/BP kullanıcısına zaten 1–5 TB OneDrive ve SharePoint depolama verilir; özel regülasyon iş akışı yoksa Box dosyalarını SharePoint/OneDrive'a taşımak ciddi tasarruf sağlar.",
      en: "M365 plans bundle 1–5 TB OneDrive and SharePoint per user; migrating standard file shares from Box eliminates duplicate cloud storage spend.",
    },
    officialUrl: "https://support.box.com/hc/en-us/articles/360043695714-Admin-Console-Guide",
    lastVerified: "2026-11-25",
    capabilities: {
      "core-exchange-mailbox": {
        level: "partial",
        architectureNote: {
          tr: "E-posta kutusu içermez; yalnızca OneDrive/SharePoint bulut depolama katmanıyla çakışır.",
          en: "No email mailbox; overlaps strictly with OneDrive and SharePoint cloud file storage.",
        },
        citationUrl: "https://support.box.com/hc/en-us/articles/36705044805267-Introducing-the-Box-Enterprise-Advanced-Plan",
      },
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Office Online ve Teams eklentisiyle belge ortak çalışması sağlar; görüntülü toplantı içermez.",
          en: "Supports co-authoring via Office Online integration; excludes native video meetings.",
        },
        citationUrl: "https://support.box.com/hc/en-us/articles/36705044805267-Introducing-the-Box-Enterprise-Advanced-Plan",
      },
    },
  },
  {
    id: "notion-enterprise",
    vendor: "Notion",
    productName: "Notion Enterprise (Wiki, Docs & AI)",
    category: "collaboration_meetings",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Modüler kurumsal bilgi tabanı (wiki), bağlantılı veritabanı tabloları ve proje notları çalışma alanı.",
      en: "Connected enterprise wiki, modular block documents, and lightweight project databases.",
    },
    partnerPitchBrief: {
      tr: "Microsoft Loop ve SharePoint sayfaları temel ekip wiki ihtiyacını M365 içinde ücretsiz karşılar; ürün ekipleri Notion'u koruyorsa Entra ID SAML SSO ile entegre edilir.",
      en: "Microsoft Loop and SharePoint cover internal team wikis at $0 extra; product teams keeping Notion integrate via Entra ID SAML SSO.",
    },
    officialUrl: "https://www.notion.com/help/organization-level-controls",
    lastVerified: "2026-11-25",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Microsoft Loop/OneNote benzeri modüler doküman ortak yazarlığı sunar; sesli/görüntülü toplantı içermez.",
          en: "Provides modular block co-authoring similar to Microsoft Loop; no native voice/video conferencing.",
        },
        citationUrl: "https://www.notion.com/enterprise",
      },
    },
  },
  {
    id: "miro-enterprise",
    vendor: "Miro",
    productName: "Miro Enterprise Visual Collaboration",
    category: "collaboration_meetings",
    relationship: "integrates_enhances",
    indicativePriceUsd: 16.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Çevik ürün tasarım atölyeleri, mimari diyagramlama ve sonsuz görsel beyaz tahta platformu.",
      en: "Infinite visual whiteboard, agile sprint ceremonies, and architecture diagramming canvas.",
    },
    partnerPitchBrief: {
      tr: "Genel kullanıcılar için M365 içindeki Microsoft Whiteboard yeterlidir; sadece Ar-Ge/UX ekiplerinde Miro korunup geri kalan koltuklar Microsoft Whiteboard'a sadeleştirilmelidir.",
      en: "Standard users can rely on bundled Microsoft Whiteboard while retaining Miro seats selectively for UX and engineering teams.",
    },
    officialUrl: "https://help.miro.com/hc/en-us/articles/35405180333202-Talktrack",
    lastVerified: "2026-11-25",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Microsoft Teams toplantıları içine gömülen ileri görsel beyaz tahta sunar.",
          en: "Advanced visual canvas embedding directly inside Microsoft Teams meetings.",
        },
        citationUrl: "https://miro.com/enterprise/",
      },
    },
  },
  {
    id: "genesys-cloud-cx",
    vendor: "Genesys",
    productName: "Genesys Cloud CX (Omnichannel Contact Center)",
    category: "voice_telephony",
    relationship: "integrates_enhances",
    indicativePriceUsd: 75.0,
    overlapsM365Suite: "teams-phone",
    summary: {
      tr: "Çok kanallı (ses, WhatsApp, web chat) müşteri hizmetleri çağrı merkezi, WFM ve kalite kayıt platformu.",
      en: "Enterprise omnichannel contact center (CCaaS), workforce engagement, and compliance recording.",
    },
    partnerPitchBrief: {
      tr: "DİKKAT: M365 Teams Phone bir kurumsal santraldir (UCaaS), tam teşekküllü çağrı merkezi (CCaaS) değildir! Müşteri temsilcilerinde Genesys korunmalı, arka ofis dahili hatları Teams Phone ile birleştirilmelidir.",
      en: "Teams Phone is UCaaS PBX, not full omnichannel CCaaS; retain Genesys for contact center agents while integrating back-office extensions via Teams Phone.",
    },
    officialUrl: "https://help.genesys.cloud/articles/about-genesys-cloud-contact-center/",
    lastVerified: "2026-11-25",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Tam omnichannel ACD, süpervizör dinleme (whisper/barge) ve yasal ses kaydı ile Teams Phone'un ötesine geçer.",
          en: "Extends beyond Teams Phone with omnichannel ACD routing, supervisor barge-in, and WFM.",
        },
        citationUrl: "https://help.genesys.cloud/articles/about-genesys-cloud-contact-center/",
      },
    },
  },
  {
    id: "eight-by-eight-voice",
    vendor: "8x8",
    productName: "8x8 Work & Operator Connect for Teams",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "teams-phone",
    summary: {
      tr: "Küresel bulut santral (Cloud PBX), uluslararası PSTN arama paketleri ve SMS/video iletişim çözümü.",
      en: "Global cloud PBX telephony, international PSTN calling plans, and unified communications.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 alan kurumlarda Teams Phone PBX lisansı zaten ücretsiz gelir; ayrı bir 8x8 uygulama arayüzü yerine sadece PSTN operatör dakika paketi (Operator Connect) bırakılarak konsolide edilir.",
      en: "M365 E5 already bundles Teams Phone Standard; consolidate standalone 8x8 UC apps onto native Teams Phone.",
    },
    officialUrl: "https://help.8x8.com/documentation/docs/set-up-your-voice-for-teams-service",
    lastVerified: "2026-11-27",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Bulut PBX, IVR ve çağrı kuyrukları sağlar; M365 Teams Phone Standard ile doğrudan çakışır.",
          en: "Cloud PBX, IVR, and call queues overlapping Microsoft Teams Phone Standard.",
        },
        citationUrl: "https://cdn.8x8.com/files/mfagl40e/production/a9eb57be8f58d1e472876f40a4a3b069b7af1053.pdf",
      },
    },
  },
  {
    id: "druva-m365-backup",
    vendor: "Druva",
    productName: "Druva Data Security Cloud for M365 & Entra ID",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.0,
    overlapsM365Suite: "none",
    summary: {
      tr: "AWS üzerinde %100 SaaS mimarili, hava boşluklu (air-gapped) Exchange, SharePoint, OneDrive, Teams ve Entra ID yedekleme.",
      en: "100% SaaS air-gapped immutable backup for Exchange, SharePoint, OneDrive, Teams, and Entra ID.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5/E7 kullanıcı lisanslarına izole SaaS yedekleme dahil değildir. Druva altyapı kurulumu gerektirmeden M365 fidye yazılımı geri dönüş boşluğunu doldurur.",
      en: "M365 per-user SKUs exclude isolated SaaS backup; Druva fills this native resilience gap with zero infrastructure.",
    },
    officialUrl: "https://help.druva.com/en/articles/10110557-microsoft-365-backup-express-overview",
    lastVerified: "2026-11-25",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Tenant dışı izole WORM yedekleme ve Entra ID/Intune politika yedeği sağlar.",
          en: "Delivers off-tenant immutable WORM backups plus Entra ID & Intune configuration recovery.",
        },
        citationUrl: "https://help.druva.com/en/articles/10110557-microsoft-365-backup-express-overview",
      },
    },
  },
  {
    id: "commvault-cloud-m365",
    vendor: "Commvault",
    productName: "Commvault Cloud Backup & Recovery for M365",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "none",
    summary: {
      tr: "Hibrit veri merkezi sunucuları ile Microsoft 365 ve Entra ID iş yüklerini tek konsolda yedekleyen kurumsal platform.",
      en: "Unified enterprise cyber-recovery and immutable SaaS backup across M365, Entra ID, and hybrid data centers.",
    },
    partnerPitchBrief: {
      tr: "Purview saklama politikaları (Retention) yedekleme değildir; mevcut Commvault yatırımı olan kurumlarda M365 koruması için korunması doğrudur.",
      en: "Purview retention is not air-gapped backup; retaining Commvault Cloud ensures true ransomware point-in-time recovery.",
    },
    officialUrl: "https://www.commvault.com/microsoft-365-backup",
    lastVerified: "2026-11-25",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Değiştirilemez izole depolama ve tekil öğe/izin geri yükleme sağlar.",
          en: "Provides air-gapped immutable storage and granular item/permission recovery.",
        },
        citationUrl: "https://www.commvault.com/microsoft-365-backup",
      },
    },
  },
  {
    id: "cohesity-dataprotect-m365",
    vendor: "Cohesity",
    productName: "Cohesity DataProtect for Microsoft 365",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 4.2,
    overlapsM365Suite: "none",
    summary: {
      tr: "Fidye yazılımı anomalisi algılayan değiştirilemez (immutable) kurumsal M365 veri koruma çözümü.",
      en: "Immutable M365 SaaS data protection with AI-powered ransomware anomaly detection.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 bile izole yedek kopyası tutmaz; Cohesity kurumsal iş sürekliliği ve NIS2/DORA regülasyon uyumu için tamamlayıcıdır.",
      en: "Complements M365 E3/E5 by providing isolated WORM backup copies required for DORA/NIS2 cyber resilience.",
    },
    officialUrl: "https://docs.cohesity.com/docs/altasaasprotection/3.16.1/170187601-173916348-0/v167346423-173916348",
    lastVerified: "2026-11-27",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Exchange, SharePoint, OneDrive ve Teams için hızlı noktasal geri dönüş (PITR) sağlar.",
          en: "Provides rapid point-in-time recovery across Exchange, SharePoint, OneDrive, and Teams.",
        },
        citationUrl: "https://docs.cohesity.com/docs/altasaasprotection/3.16.1/170187601-173916348-0/v167346423-173916348",
      },
    },
  },
  {
    id: "manageengine-endpoint-central",
    vendor: "ManageEngine",
    productName: "Endpoint Central (UEM, Patching & Remote Control)",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Windows/Mac/Linux yama yönetimi, yazılım dağıtımı, envanter ve yardım masası uzak masaüstü kontrol aracı.",
      en: "Unified endpoint management, 3rd-party OS/app patching, asset inventory, and remote troubleshooting.",
    },
    partnerPitchBrief: {
      tr: "Temel MDM ve Windows güncellemeleri M365 içindeki Intune P1 + Autopatch ile ücretsiz karşılanır; ancak sunucu yamaları ve gözetimsiz uzak erişim için ManageEngine ya korunur ya da Intune Suite ile kıyaslanır.",
      en: "Intune P1 + Windows Autopatch cover baseline OS MDM in M365; evaluate Intune Suite ($10) vs retaining Endpoint Central ($4.50) if server patching and unattended remote access are needed.",
    },
    officialUrl: "https://www.manageengine.com/products/desktop-central/",
    lastVerified: "2026-11-25",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Cihaz yapılandırma ve işletim sistemi dağıtımı sağlar; M365 içindeki Intune Plan 1 ile çakışır.",
          en: "Provides OS imaging, policies, and MDM overlapping bundled Intune Plan 1.",
        },
        citationUrl: "https://www.manageengine.com/products/desktop-central/",
      },
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "850+ üçüncü parti uygulama yaması ve gözetimsiz uzak ekran bağlantısını tek ajanla sunar.",
          en: "Includes 850+ third-party app patching and unattended remote control in one agent.",
        },
        citationUrl: "https://www.manageengine.com/products/desktop-central/",
      },
    },
  },
  {
    id: "ivanti-neurons-uem",
    vendor: "Ivanti",
    productName: "Ivanti Neurons for UEM & Patch Management",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 7.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Kurumsal cihaz yönetimi (eski MobileIron/LANDesk), kendi kendini iyileştiren uç nokta otomasyonu ve yama yönetimi.",
      en: "Enterprise UEM (formerly MobileIron/LANDesk), self-healing endpoint automation, and 3rd-party patching.",
    },
    partnerPitchBrief: {
      tr: "M365 Business Premium, E3 ve E5 zaten Intune Plan 1 içerir; eski MobileIron/Ivanti MDM profillerini Intune'a taşımak hem lisans maliyeti hem Koşullu Erişim (Entra) uyumu kazandırır.",
      en: "Migrating legacy Ivanti/MobileIron MDM onto bundled Microsoft Intune P1 eliminates redundant UEM licensing and streamlines Entra Conditional Access.",
    },
    officialUrl: "https://www.ivanti.com/products/ivanti-neurons-for-uem",
    lastVerified: "2026-11-25",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "iOS, Android, Windows ve macOS MDM yönetimi sağlar; Intune P1 ile doğrudan çakışır.",
          en: "Cross-platform MDM overlapping directly with Microsoft Intune Plan 1.",
        },
        citationUrl: "https://www.ivanti.com/products/ivanti-neurons-for-uem",
      },
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Gelişmiş 3. parti yama kataloğu ve DEX analitiği içerir (M365 tarafında Intune Suite gerektirir).",
          en: "Provides 3rd-party patching and DEX analytics (which require Intune Suite add-on in M365).",
        },
        citationUrl: "https://www.ivanti.com/products/ivanti-neurons-for-uem",
      },
    },
  },
  {
    id: "beyondtrust-epm-pra",
    vendor: "BeyondTrust",
    productName: "BeyondTrust Endpoint Privilege Management & Remote Support",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Windows/Mac/Linux yerel yönetici yetkisini kaldırma (EPM) ve güvenli dış/iç uzak destek platformu.",
      en: "Cross-platform Endpoint Privilege Management (least privilege) and secure remote support.",
    },
    partnerPitchBrief: {
      tr: "Yalnızca Windows istemcilerde yerel admin yetkisi kaldırılacaksa Intune Suite EPM kullanılabilir; ancak Linux/Unix sunucular ve dış tedarikçi erişimi (PRA) varsa BeyondTrust korunmalıdır.",
      en: "Intune Suite covers basic Windows EPM, whereas BeyondTrust spans Windows, macOS, Linux/Unix servers, and vendor privileged remote access.",
    },
    officialUrl: "https://docs.beyondtrust.com/epm-wm/docs/welcome-to-endpoint-privilege-management-for-windows-and-mac",
    lastVerified: "2026-11-25",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Windows, macOS ve Linux üzerinde tam EPM ve denetimli uzak destek oturum kaydı sağlar.",
          en: "Delivers granular EPM across Windows, macOS, and Linux plus audited remote support sessions.",
        },
        citationUrl: "https://docs.beyondtrust.com/epm-wm/docs/welcome-to-endpoint-privilege-management-for-windows-and-mac",
      },
    },
  },
  {
    id: "anydesk-enterprise",
    vendor: "AnyDesk",
    productName: "AnyDesk Enterprise Remote Desktop",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 5.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Düşük gecikmeli uzak masaüstü erişimi, yardım masası ekran paylaşımı ve gözetimsiz cihaz bağlantısı.",
      en: "Low-latency remote desktop support, screen sharing, and unattended endpoint access.",
    },
    partnerPitchBrief: {
      tr: "Yalnızca kurum içi çalışanlara yardım masası desteği veriliyorsa Teams ekran paylaşımı veya Intune Remote Help değerlendirilebilir; dış müşterilere ve sunuculara bağlanılıyorsa AnyDesk daha esnektir.",
      en: "Internal helpdesk sessions overlap Teams/Intune Remote Help, while external customer or unmanaged server access favors retaining AnyDesk.",
    },
    officialUrl: "https://support.anydesk.com/docs/anydesk-licenses",
    lastVerified: "2026-11-25",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Hızlı uzak masaüstü kontrolü sağlar ancak MDM cihaz politikası yönetimi içermez.",
          en: "Fast cross-OS remote desktop control; does not provide MDM compliance management.",
        },
        citationUrl: "https://support.anydesk.com/docs/anydesk-licenses",
      },
    },
  },
  {
    id: "qlik-sense-enterprise",
    vendor: "Qlik",
    productName: "Qlik Cloud Analytics (Qlik Sense Enterprise)",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 20.0,
    overlapsM365Suite: "power-bi-pro",
    summary: {
      tr: "İlişkisel (associative) bellek içi veri keşfi, kurumsal iş zekası panoları ve veri entegrasyon platformu.",
      en: "Associative in-memory analytics engine, interactive BI dashboards, and enterprise data integration.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 içinde Power BI Pro ücretsiz gelir (E3 üzerine +$10). Standart yönetim raporlarını Power BI'a taşımak yüksek Qlik görüntüleyici (Viewer) lisans maliyetini ortadan kaldırır.",
      en: "Power BI Pro is bundled in M365 E5 ($10 standalone); migrating standard BI viewers off Qlik unlocks substantial per-seat savings.",
    },
    officialUrl: "https://www.qlik.com/us/products/qlik-sense",
    lastVerified: "2026-11-25",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "Çok kaynaklı etkileşimli BI panoları sunar; M365 Power BI Pro ile doğrudan çakışır.",
          en: "Enterprise BI dashboards and associative data modeling overlapping Microsoft Power BI Pro.",
        },
        citationUrl: "https://www.qlik.com/us/products/qlik-sense",
      },
    },
  },
  {
    id: "asana-enterprise",
    vendor: "Asana",
    productName: "Asana Enterprise Work Management",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 24.99,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Departmanlar arası iş takibi, hedef (OKR) hizalama, zaman çizelgesi ve pazarlama/operasyon proje yönetimi.",
      en: "Cross-functional work management, OKR goal tracking, timelines, and operational workflows.",
    },
    partnerPitchBrief: {
      tr: "Basit görev panoları kullanan ekipler M365 içindeki ücretsiz Microsoft Planner + Loop'a geçirilebilir; karmaşık portföy otomasyonu kullanan birimler Teams + Entra SSO entegrasyonuyla korunabilir.",
      en: "Casual task users can consolidate onto bundled Microsoft Planner, retaining Asana licenses only for complex cross-org portfolio teams.",
    },
    officialUrl: "https://developers.asana.com/reference/getauditlogevents",
    lastVerified: "2026-11-25",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "İş akışı otomasyonu ve proje durum panoları sağlar; Teams ve Power BI ile entegre olur.",
          en: "Provides project workflow automation and portfolio dashboards integrating with Teams & Power BI.",
        },
        citationUrl: "https://asana.com/enterprise",
      },
    },
  },
  {
    id: "monday-work-os",
    vendor: "monday.com",
    productName: "monday.com Enterprise Work OS",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 19.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Kodsuz iş akışı tabloları, proje portföy panoları ve departman süreç otomasyonu platformu.",
      en: "Customizable no-code Work OS boards, project dashboards, and operational automations.",
    },
    partnerPitchBrief: {
      tr: "Temel liste ve görev takibi Microsoft Lists ve Planner ile M365 içinde ücretsizdir; aktif otomasyon kurmayan izleyici koltuklar sadeleştirilmelidir.",
      en: "Microsoft Lists, Planner, and Power Automate cover internal tracking in M365; right-size monday.com to active workflow builders.",
    },
    officialUrl: "https://monday.com/enterprise",
    lastVerified: "2026-11-25",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Operasyonel panolar ve form otomasyonu sunar; kurumsal BI ambarı yerine geçmez.",
          en: "Delivers operational work boards and no-code automations alongside M365.",
        },
        citationUrl: "https://monday.com/enterprise",
      },
    },
  },
  {
    id: "smartsheet-enterprise",
    vendor: "Smartsheet",
    productName: "Smartsheet Enterprise Work Management",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 19.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Excel benzeri elektronik tablo arayüzünde Gantt proje planlama, kaynak yönetimi ve onay otomasyonu.",
      en: "Spreadsheet-style Gantt project tracking, resource management, and automated approval workflows.",
    },
    partnerPitchBrief: {
      tr: "Salt görüntüleyici (Viewer) kullanıcılar ücretsiz plana çekilip standart tablolar Excel Online / Microsoft Lists'e taşınarak lisans adedi optimize edilir.",
      en: "Consolidate basic grid tracking into Excel Co-Authoring and Microsoft Lists while keeping Smartsheet for PMO leads.",
    },
    officialUrl: "https://www.smartsheet.com/pricing",
    lastVerified: "2026-11-25",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Proje portföy özetleri ve onay akışları sağlar; Power BI konnektörü mevcuttur.",
          en: "Provides PMO rollups and approval workflows with native Power BI connector.",
        },
        citationUrl: "https://www.smartsheet.com/enterprise",
      },
    },
  },
  {
    id: "trellix-dlp",
    vendor: "Trellix",
    productName: "Trellix Data Loss Prevention (Endpoint & Network)",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Uç nokta (USB, yazıcı, pano) cihaz kontrolü, ağ trafiği incelemesi ve veri keşfi sunan kurumsal DLP çözümü (eski McAfee DLP).",
      en: "Enterprise Endpoint, Discover, and Network DLP suite (formerly McAfee DLP).",
    },
    partnerPitchBrief: {
      tr: "Windows/macOS uç nokta ve M365 bulut (Teams/Exchange/OneDrive) DLP ihtiyacında ek ajan gerektirmeyen Purview Suite'e geçmek istemci yükünü azaltır ve Copilot DLP uyumu sağlar.",
      en: "Consolidating onto OS-native Microsoft Purview Suite removes heavy legacy DLP agents and unlocks native M365 Copilot prompt DLP.",
    },
    officialUrl: "https://docs.trellix.com/data-and-email/docs/key-features-9",
    lastVerified: "2026-11-25",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Güçlü USB/çevre birimi kontrolü sağlar ancak M365 Teams sohbet içi yerleşik DLP için Purview gerekir.",
          en: "Strong USB/peripheral endpoint control, but lacks native agentless M365 Teams chat DLP.",
        },
        citationUrl: "https://docs.trellix.com/data-and-email/docs/key-features-9",
      },
      "dlp-copilot-mip-dspm": {
        level: "none",
        architectureNote: {
          tr: "M365 Copilot içsel duyarlılık etiketi ve prompt politikalarını doğrudan yönetemez.",
          en: "Cannot natively enforce inline M365 Copilot sensitivity label grounding rules.",
        },
        citationUrl: "https://docs.trellix.com/data-and-email/docs/key-features-9",
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "Fiziksel/sanal ağ DLP (ICAP/SMTP) cihazlarıyla on-prem ağ trafiği incelemesinde güçlüdür.",
          en: "Provides dedicated Network DLP appliances for ICAP/SMTP gateway inspection.",
        },
        citationUrl: "https://docs.trellix.com/data-and-email/docs/key-features-9",
      },
    },
  },
  {
    id: "symantec-dlp",
    vendor: "Broadcom (Symantec)",
    productName: "Symantec Data Loss Prevention (Enterprise DLP)",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 11.5,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Büyük ölçekli bankacılık/regülasyon ortamlarında yaygın uç nokta, ağ (SPAN/ICAP), keşif ve bulut DLP platformu.",
      en: "Heavyweight enterprise Endpoint, Network (SPAN/ICAP), Storage Discover, and Cloud DLP platform.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 veya Purview Suite kullanan kurumlar uç nokta, Exchange, SharePoint, Teams ve Copilot DLP'yi Microsoft Purview'a taşıyarak yüksek Symantec yenileme maliyetlerini düşürebilir (yalnızca donanım SPAN ağ DLP gerekiyorsa dikkat edilmelidir).",
      en: "Organizations on M365 E5/Purview Suite can migrate Endpoint, Cloud, Teams, and Copilot DLP off Symantec, watching out only for legacy hardware SPAN/ICAP network taps.",
    },
    officialUrl: "https://support.broadcom.com/web/ecx/support-content-notification/-/external/content/ReleaseAnnouncements/Symantec-Data-Loss-Prevention-26-1-Available/37427",
    lastVerified: "2026-11-25",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Symantec DLP 26.1, yönetilen uç noktalarda indeksleme gerektirmeden yapılandırılmış veri tanımlayıcılarını destekler.",
          en: "Symantec DLP 26.1 supports structured data identifiers on managed endpoints without indexing.",
        },
        citationUrl: "https://support.broadcom.com/web/ecx/support-content-notification/-/external/content/ReleaseAnnouncements/Symantec-Data-Loss-Prevention-26-1-Available/37427",
      },
      "dlp-copilot-mip-dspm": {
        level: "none",
        architectureNote: {
          tr: "M365 Copilot içi gerçek zamanlı prompt engelleme ve MPIP otomatik etiketleme Microsoft Purview'a özgüdür.",
          en: "Inline M365 Copilot prompt blocking and native Office MPIP auto-labeling require Microsoft Purview.",
        },
        citationUrl: "https://www.broadcom.com/products/cybersecurity/information-protection/data-loss-prevention",
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "EDM, IDM parmak izi ve donanım ağ (SPAN/TAP/ICAP) paket incelemesi sunar.",
          en: "Full EDM/IDM fingerprinting and dedicated SPAN/TAP/ICAP network DLP inspection.",
        },
        citationUrl: "https://www.broadcom.com/products/cybersecurity/information-protection/data-loss-prevention",
      },
    },
  },
  {
    id: "digital-guardian-dlp",
    vendor: "Fortra",
    productName: "Digital Guardian Endpoint & Network DLP",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 10.5,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Windows, macOS ve Linux iş istasyonlarında fikri mülkiyet (CAD/kaynak kodu) sızıntısını önleyen çekirdek düzeyinde DLP.",
      en: "Cross-OS kernel-level DLP focused on intellectual property, CAD files, and Linux/macOS/Windows endpoints.",
    },
    partnerPitchBrief: {
      tr: "Standart ofis çalışanlarında Purview Endpoint DLP yeterlidir; ancak ağır Linux Ar-Ge iş istasyonlarında içerik bazlı DLP zorunluysa Digital Guardian o alt grupta korunabilir.",
      en: "Standard Windows/macOS knowledge workers consolidate onto Purview Suite, while specialized Linux CAD workstations may retain Digital Guardian.",
    },
    officialUrl: "https://static.fortra.com/digital-guardian/pdfs/brochure/fta-dg-br.pdf",
    lastVerified: "2026-11-27",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Windows, macOS ve Linux uç nokta DLP sunar.",
          en: "Delivers deep Endpoint DLP across Windows, macOS, and Linux desktops.",
        },
        citationUrl: "https://static.fortra.com/digital-guardian/pdfs/datasheets/fta-dgsc-fortra-data-protection-ds.pdf",
      },
      "dlp-copilot-mip-dspm": {
        level: "none",
        architectureNote: {
          tr: "Microsoft Graph ve M365 Copilot içi yerleşik DLP denetimi sağlamaz.",
          en: "Does not govern internal M365 Copilot Graph grounding or inline prompt policies.",
        },
        citationUrl: "https://static.fortra.com/digital-guardian/pdfs/datasheets/fta-dgsc-fortra-data-protection-ds.pdf",
      },
    },
  },
  {
    id: "anthropic-claude-ent",
    vendor: "Anthropic",
    productName: "Claude for Enterprise",
    category: "ai_copilot_governance",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 35.0,
    overlapsM365Suite: "m365-copilot",
    summary: {
      tr: "Geniş bağlam pencereli (500K token), GitHub/kod analizi ve derin doküman sentezi odaklı kurumsal üretken AI asistanı.",
      en: "Large-context (500K token) enterprise AI assistant with Artifacts, SSO, and GitHub/code reasoning.",
    },
    partnerPitchBrief: {
      tr: "Yazılım/analiz ekipleri kod ve uzun PDF incelemesi için Claude Enterprise kullanırken; Word/Excel/PowerPoint/Teams toplantı içi otomasyonda M365 Copilot tamamlayıcı veya alternatif olarak konumlanır.",
      en: "Excels at deep coding and 500K-token synthesis; M365 Copilot remains unique for native in-app Word, Excel, PowerPoint, Outlook, and Teams meeting automation.",
    },
    officialUrl: "https://claude.com/solutions/enterprise",
    lastVerified: "2026-11-25",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "SSO ve eğitim dışı veri gizliliği sağlar; Purview duyarlılık etiketli Office dosyalarını yerel çözemez.",
          en: "Enterprise SSO and zero-training privacy, but cannot natively decrypt Purview RMS-encrypted Office labels.",
        },
        citationUrl: "https://claude.com/solutions/enterprise",
      },
    },
  },
  {
    id: "glean-work-ai",
    vendor: "Glean",
    productName: "Glean Work AI (Enterprise Search & Agents)",
    category: "ai_copilot_governance",
    relationship: "integrates_enhances",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-copilot",
    summary: {
      tr: "100+ SaaS uygulamasını (Jira, Slack, Salesforce, Google, M365) izin duyarlı tek bir kurumsal AI arama ve ajan katmanında birleştiren platform.",
      en: "Permission-aware enterprise AI search and agent platform spanning 100+ heterogeneous SaaS apps.",
    },
    partnerPitchBrief: {
      tr: "Verilerinin tamamı Microsoft ekosisteminde olan kurumlarda M365 Copilot yeterlidir; çoklu bulut (Slack + Jira + Salesforce + Box) ağırlıklı şirketlerde Glean güçlü bir kurumsal arama katmanıdır.",
      en: "Microsoft-centric tenants standardize on M365 Copilot, while multi-SaaS engineering enterprises often deploy Glean for cross-platform search.",
    },
    officialUrl: "https://www.glean.com/product/overview",
    lastVerified: "2026-11-25",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Kaynak uygulama ACL izinlerine uyar; Office masaüstü şerit (ribbon) içi üretim M365 Copilot'a özgüdür.",
          en: "Enforces source-app ACL permissions across 100+ connectors; lacks native Word/Excel ribbon authoring.",
        },
        citationUrl: "https://www.glean.com/product/overview",
      },
    },
  },
  {
    id: "kaspersky-next-edr",
    vendor: "Kaspersky",
    productName: "Kaspersky Next EDR Optimum / Expert",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Davranışsal uç nokta tehdit koruması (EPP + EDR), kök neden analizi ve fidye yazılımı engelleme çözümü.",
      en: "Endpoint protection (EPP) and EDR with root-cause visualization and anti-ransomware.",
    },
    partnerPitchBrief: {
      tr: "M365 Business Premium (300 koltuk) ve M365 E5 / Defender Suite içinde Windows çekirdeğine gömülü Defender for Endpoint EDR zaten gelir; çift ajan ve çift lisans maliyeti sadeleştirilebilir.",
      en: "M365 Business Premium and E5 / Defender Suite include OS-native Defender for Endpoint EDR, enabling single-agent consolidation.",
    },
    officialUrl: "https://www.kaspersky.com/next-edr-optimum",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Uç nokta EPP + EDR tehdit analizi sunar; Defender for Endpoint P2 ile doğrudan çakışır.",
          en: "Provides EPP + EDR behavioral detection overlapping Microsoft Defender for Endpoint P2.",
        },
        citationUrl: "https://www.kaspersky.com/Next",
      },
    },
  },
  {
    id: "bitdefender-gravityzone",
    vendor: "Bitdefender",
    productName: "Bitdefender GravityZone Business Security Enterprise (XDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 6.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Düşük sistem kaynak tüketimli kurumsal EPP, EDR, risk analitiği ve çapraz uç nokta XDR platformu.",
      en: "Lightweight enterprise EPP, EDR, risk analytics, and XDR security platform.",
    },
    partnerPitchBrief: {
      tr: "Bitdefender korunacaksa M365 E5 yerine M365 E3 seçilerek Defender Suite için mükerrer ödeme engellenir; ya da E5/BP'ye geçilerek Bitdefender faturası kapatılır.",
      en: "Either retain Bitdefender on modular M365 E3 (avoiding redundant Defender Suite spend) or consolidate onto native Defender in BP/E5.",
    },
    officialUrl: "https://www.bitdefender.com/en-us/business/products/enterprise-security",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Tam davranışsal EDR, yama/risk skoru ve XDR korelasyonu sağlar.",
          en: "Delivers full behavioral EDR, endpoint risk scoring, and XDR incident correlation.",
        },
        citationUrl: "https://www.bitdefender.com/en-us/business/products/enterprise-security",
      },
    },
  },
  {
    id: "fortinet-fortiedr",
    vendor: "Fortinet",
    productName: "FortiEDR & FortiClient ZTNA",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 7.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Gerçek zamanlı enfeksiyon sonrası engelleme sağlayan FortiEDR ve FortiGate güvenlik duvarlarıyla entegre uç nokta istemcisi.",
      en: "Real-time post-infection containment EDR and Security Fabric endpoint agent.",
    },
    partnerPitchBrief: {
      tr: "FortiGate ağ altyapısıyla sıkı telemetri paylaşımı nedeniyle FortiEDR korunuyorsa M365 tarafında E5 yerine E3 + Purview modüler kurgusu seçilerek çift EDR ödemesi önlenir.",
      en: "If FortiEDR is retained for Fortinet Security Fabric integration, pair with modular M365 E3 instead of paying twice for Defender Suite.",
    },
    officialUrl: "https://docs.fortinet.com/document/fortiedr/7.2.5/administration-guide/354083/introducing-fortiedr",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Çekirdek düzeyinde otomatik süreç durdurma ve EDR müdahalesi sağlar.",
          en: "Kernel-level automated threat containment and EDR response.",
        },
        citationUrl: "https://docs.fortinet.com/document/fortiedr/7.2.5/administration-guide/354083/introducing-fortiedr",
      },
    },
  },
  {
    id: "eset-protect-enterprise",
    vendor: "ESET",
    productName: "ESET PROTECT Enterprise (EDR / XDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Çok katmanlı uç nokta antivirüs, bulut sandbox ve ESET Inspect XDR tehdit avcılığı paketi.",
      en: "Multi-layered endpoint protection, cloud sandboxing, and ESET Inspect XDR.",
    },
    partnerPitchBrief: {
      tr: "300 koltuk altı şirketlerde M365 Business Premium zaten Defender for Business (EDR dahil) içerdiğinden ESET lisans maliyeti doğrudan konsolide edilebilir.",
      en: "M365 Business Premium (up to 300 seats) and E5 already bundle Microsoft Defender EDR, making ESET a prime consolidation candidate.",
    },
    officialUrl: "https://www.eset.com/uk/business/enterprise-protection/",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "EPP, bulut dosya patlatma ve Inspect XDR görünürlüğü sağlar; Defender P2 ile çakışır.",
          en: "Includes EPP, cloud sandbox, and Inspect XDR overlapping Defender for Endpoint.",
        },
        citationUrl: "https://www.eset.com/uk/business/enterprise-protection/",
      },
    },
  },
  {
    id: "checkpoint-harmony-endpoint",
    vendor: "Check Point",
    productName: "Check Point Harmony Endpoint & Email",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 8.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Fidye yazılımı geri alma (behavioral guard), tarayıcı sıfır-oltalama koruması ve XDR uç nokta güvenliği.",
      en: "Endpoint EDR, behavioral ransomware forensics, and browser zero-phishing protection.",
    },
    partnerPitchBrief: {
      tr: "Check Point Infinity anlaşması korunacaksa M365 E3 modüler pakette kalınır; yenileme döneminde ise Microsoft Defender XDR'a geçişle tek konsol avantajı kazanılır.",
      en: "Avoid paying for both Check Point Harmony and M365 Defender Suite; choose either modular E3 + Harmony or consolidated M365 E5.",
    },
    officialUrl: "https://sc1.checkpoint.com/documents/Infinity_Portal/WebAdminGuides/EN/Harmony-Endpoint-Admin-Guide/Endpoint-Security/Admin-Guide/Topics/Important_Information/Revision%20History.html",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Otomatik fidye yazılımı temizliği ve tam EDR zaman çizelgesi sağlar.",
          en: "Automated ransomware remediation and behavioral EDR forensics.",
        },
        citationUrl: "https://www.checkpoint.com/harmony/endpoint-security/",
      },
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Harmony Email & Collaboration (eski Avanan) API tabanlı M365 e-posta/Teams koruması sunar.",
          en: "Harmony Email (Avanan) provides inline API anti-phishing for Exchange & Teams.",
        },
        citationUrl: "https://www.checkpoint.com/harmony/email-office/",
      },
    },
  },
  {
    id: "abnormal-email-security",
    vendor: "Abnormal Security",
    productName: "Abnormal Inbound Email & Account Takeover Protection",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Microsoft Graph API üzerinden MX değiştirmeden kurulan, davranışsal yapay zeka tabanlı BEC (CEO dolandırıcılığı) ve tedarikçi kimlik avı koruma platformu.",
      en: "API-native behavioral AI defense against Business Email Compromise (BEC), vendor fraud, and account takeover.",
    },
    partnerPitchBrief: {
      tr: "Temel spam/zararlı ek taramasını M365 EOP/Defender yaparken, Abnormal API üzerinden sıfır-gün metin tabanlı fatura/CEO dolandırıcılığını yakalar; yüksek finansal riskli kurumlarda M365'i güçlendirir.",
      en: "Integrates via Microsoft Graph API in 60 seconds without MX changes, augmenting native EOP/Defender against payloadless BEC attacks.",
    },
    officialUrl: "https://abnormal.ai/platform/inbound-email-security",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Davranışsal kimlik grafiğiyle metin tabanlı BEC ve ele geçirilmiş tedarikçi hesaplarını tespit eder.",
          en: "Behavioral identity graph stops payloadless BEC and compromised vendor supply-chain emails.",
        },
        citationUrl: "https://abnormal.ai/platform/inbound-email-security",
      },
    },
  },
  {
    id: "barracuda-email-protection",
    vendor: "Barracuda",
    productName: "Barracuda Email Protection (Gateway, BEC & Backup)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "E-posta ağ geçidi filtreleme, oltalama koruması, arşivleme ve buluttan buluta M365 yedekleme paketi.",
      en: "Email security gateway, AI impersonation protection, archiving, and cloud-to-cloud M365 backup.",
    },
    partnerPitchBrief: {
      tr: "E-posta güvenliği kısmı M365 Business Premium (MDO P1) ve E5 (MDO P2) ile doğrudan çakışır; yalnızca üst paketteki Cloud-to-Cloud Backup modülü kullanılıyorsa yedekleme boşluğuna dikkat edilmelidir.",
      en: "Email filtering overlaps Defender for Office 365 in BP/E5; verify whether Barracuda's bundled M365 Backup is relied upon before retiring.",
    },
    officialUrl: "https://www.barracuda.com/products/email-protection",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Gelen/giden e-posta kum havuzu (sandbox), link koruması ve BEC algılama sunar.",
          en: "Inbound/outbound attachment sandboxing, link protection, and BEC defense.",
        },
        citationUrl: "https://www.barracuda.com/products/email-protection",
      },
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Üst paketlerinde Exchange, SharePoint, OneDrive ve Teams bulut yedeklemesi içerir.",
          en: "Higher tiers bundle Cloud-to-Cloud Backup for Exchange, SharePoint, OneDrive, and Teams.",
        },
        citationUrl: "https://www.barracuda.com/products/email-protection/cloud-to-cloud-backup",
      },
    },
  },
  {
    id: "knowbe4-security-awareness",
    vendor: "KnowBe4",
    productName: "KnowBe4 Security Awareness Training & PhishER",
    category: "email_collab_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 3.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Zengin çok dilli siber güvenlik farkındalık eğitim kütüphanesi, otomatik oltalama simülasyonu ve PhishER triyaj platformu.",
      en: "Global security awareness content library, automated phishing simulations, and PhishER user-report triage.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 / Defender Suite içinde 'Attack Simulation Training' ücretsiz gelir! Standart oltalama testi için E5 yeterlidir; KnowBe4 yalnızca çok geniş İK uyum video kütüphanesi istenirse korunur.",
      en: "M365 E5 / Defender Suite bundles Attack Simulation Training at no extra cost; retain KnowBe4 only if extensive multi-language compliance video libraries are required.",
    },
    officialUrl: "https://www.knowbe4.com/products/enterprise-security-awareness-training",
    lastVerified: "2026-11-25",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "partial",
        architectureNote: {
          tr: "Oltalama simülasyonu ve kullanıcı rapor triyajı sağlar; teknik e-posta ağ geçidi/sandbox değildir.",
          en: "Covers phishing simulation & user-reported triage; not an inline malware sandbox.",
        },
        citationUrl: "https://www.knowbe4.com/products/enterprise-security-awareness-training",
      },
    },
  },
  {
    id: "cisco-duo-umbrella",
    vendor: "Cisco",
    productName: "Cisco Duo MFA + Cisco Umbrella (SSE / DNS)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Kullanıcı dostu push/passkey MFA, cihaz sağlığı doğrulama (Duo) ve DNS/SWG güvenli internet erişimi (Umbrella).",
      en: "Workforce MFA & device posture (Cisco Duo) paired with DNS-layer security & SWG (Cisco Umbrella).",
    },
    partnerPitchBrief: {
      tr: "Temel MFA ve Koşullu Erişim M365 BP/E3/E5 içindeki Entra ID P1 ile zaten ücretsizdir; web filtreleme ve ZTNA tarafı ise Microsoft Entra Suite ile doğrudan karşılaştırılabilir.",
      en: "Baseline MFA & Conditional Access are already included in Entra ID P1 (F1/F3/BP/E3/E5), while Umbrella SWG/ZTNA overlaps Microsoft Entra Suite.",
    },
    officialUrl: "https://duo.com/editions-and-pricing",
    lastVerified: "2026-11-25",
    capabilities: {
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "Uygulama SSO, MFA ve cihaz güveni kontrolleri sunar; Entra ID P1 ile çakışır.",
          en: "Provides SSO, push/FIDO2 MFA, and device trust overlapping Entra ID P1.",
        },
        citationUrl: "https://duo.com/editions-and-pricing",
      },
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Umbrella DNS/SWG web filtreleme ve VPN'siz ZTNA sağlar; IGA yaşam döngüsü içermez.",
          en: "Delivers DNS/SWG web security and ZTNA; excludes HR-driven Identity Governance (IGA).",
        },
        citationUrl: "https://umbrella.cisco.com/products/packages",
      },
    },
  },
  {
    id: "ping-identity-workforce",
    vendor: "Ping Identity",
    productName: "PingOne for Workforce (SSO, MFA & Directory)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 8.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Karmaşık hibrit/on-prem federasyon ortamları için kurumsal tek oturum açma (SSO), uyarlanabilir MFA ve dizin orkestrasyonu.",
      en: "Enterprise workforce identity federation, adaptive MFA, and hybrid directory orchestration.",
    },
    partnerPitchBrief: {
      tr: "Standart iş gücü bulut SSO/MFA senaryolarında M365 içindeki Entra ID P1/P2 ek maliyetsiz aynı işi yapar; Ping genellikle karmaşık müşteri kimliği (CIAM) veya özel eski on-prem header federasyonlarında korunur.",
      en: "Workforce SAML/OIDC SSO and MFA can consolidate onto bundled Entra ID P1/P2 unless specialized legacy header-based federation or CIAM is required.",
    },
    officialUrl: "https://www.pingidentity.com/en/platform.html",
    lastVerified: "2026-11-25",
    capabilities: {
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "Kurumsal SAML/OIDC federasyon ve uyarlanabilir MFA sağlar; Entra ID P1 ile çakışır.",
          en: "Enterprise SAML/OIDC federation and adaptive MFA overlapping Microsoft Entra ID P1.",
        },
        citationUrl: "https://www.pingidentity.com/en/platform.html",
      },
      "iam-ztna-sse-governance": {
        level: "partial",
        architectureNote: {
          tr: "Kimlik orkestrasyonu ve IGA modülleri sunar; bulut SWG ağ geçidi içermez.",
          en: "Provides identity orchestration and IGA; does not include a cloud SWG web proxy.",
        },
        citationUrl: "https://www.pingidentity.com/en/platform.html",
      },
    },
  },
  {
    id: "delinea-secret-server",
    vendor: "Delinea",
    productName: "Delinea Secret Server & Privilege Manager (PAM)",
    category: "identity_zero_trust",
    relationship: "fills_native_gap",
    indicativePriceUsd: 9.5,
    overlapsM365Suite: "none",
    summary: {
      tr: "Sunucu/veritabanı paylaşımlı yönetici parolası kasası (Vault), otomatik parola rotasyonu ve SSH/RDP oturum kaydı.",
      en: "Shared privileged password vaulting, automated secret rotation, and SSH/RDP session recording.",
    },
    partnerPitchBrief: {
      tr: "Entra PIM yalnızca bulut rollerini (Global Admin vb.) tam zamanında yükseltir; yerel sunucu, ağ cihazı ve veritabanı parola kasası (Vault) tutmaz. Delinea PAM M365'in doğal boşluğunu doldurur.",
      en: "Entra PIM governs cloud directory roles, NOT server/DB password vaulting or RDP/SSH video recording; Delinea fills this native PAM gap.",
    },
    officialUrl: "https://delinea.com/products/secret-server",
    lastVerified: "2026-11-25",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "partial",
        architectureNote: {
          tr: "Ayrıcalıklı sunucu parola kasası ve oturum izleme boşluğunu doldurur; Entra ID ile SSO entegre çalışır.",
          en: "Fills server/infrastructure PAM vaulting & session recording alongside Entra ID.",
        },
        citationUrl: "https://delinea.com/products/secret-server",
      },
    },
  },
  {
    id: "spirion-data-classification",
    vendor: "Spirion (archTIS)",
    productName: "Spirion Sensitive Data Platform (Classification & Discovery)",
    category: "purview_data_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 7.5,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Yüksek doğruluklu hassas veri keşfi, otomatik veri sınıflandırma (classification) ve gizlilik uyumluluk platformu.",
      en: "High-accuracy sensitive data discovery, automated classification, and privacy compliance platform.",
    },
    partnerPitchBrief: {
      tr: "Microsoft Purview MIP etiketleme ekosistemini kurum içi ve karma depolarda yüksek hassasiyetli PII/PHI keşfi ve kalıcı sınıflandırma ile tamamlar.",
      en: "Complements Microsoft Purview MPIP labeling with high-precision sensitive data discovery and persistent classification across hybrid stores.",
    },
    officialUrl: "https://www.archtis.com/spirion-sensitive-data-platform/",
    lastVerified: "2026-12-01",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "full",
        architectureNote: {
          tr: "Otomatik veri keşfi ve hassasiyet sınıflandırmasıyla Purview Information Protection etiketleme süreçlerini besler.",
          en: "Automates sensitive data discovery and classification to feed Purview Information Protection labeling.",
        },
        citationUrl: "https://www.archtis.com/spirion-sensitive-data-platform/",
      },
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "Kurum içi dosya sunucuları ve yapılandırılmış veritabanlarında hassas veri taraması ve sınıflandırma yapar.",
          en: "Discovers and classifies sensitive data across on-premises file shares and structured databases.",
        },
        citationUrl: "https://www.archtis.com/spirion-sensitive-data-platform/",
      },
    },
  },
  {
    id: "netwrix-endpoint-protector",
    vendor: "Netwrix",
    productName: "Netwrix Endpoint Protector (CoSoSys DLP)",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Windows, macOS ve Linux uç noktaları için içerik farkındalıklı USB/cihaz kontrolü ve çapraz platform Endpoint DLP.",
      en: "Cross-platform Endpoint DLP and content-aware USB/device control across Windows, macOS, and Linux.",
    },
    partnerPitchBrief: {
      tr: "macOS ve Linux ağırlıklı ortamlarda güçlü yerel USB/çıkarılabilir medya DLP kontrolü sağlar; M365 Copilot içi Graph koruması için Purview Suite gereklidir.",
      en: "Delivers strong cross-OS Windows, macOS, and Linux USB/endpoint DLP, while native M365 Copilot Graph governance requires Purview Suite.",
    },
    officialUrl: "https://www.endpointprotector.com/solutions/data-loss-prevention",
    lastVerified: "2026-12-01",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Windows, macOS ve Linux uç noktalarında USB, yazıcı, pano ve tarayıcı veri aktarımını ajan üzerinden denetler.",
          en: "Enforces endpoint DLP for USB, printing, clipboard, and browser transfers across Windows, macOS, and Linux.",
        },
        citationUrl: "https://www.endpointprotector.com/solutions/data-loss-prevention",
      },
    },
  },
  {
    id: "safetica-dlp",
    vendor: "Safetica",
    productName: "Safetica Intelligent Data Security (DLP & Insider Risk)",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Uç nokta ve bulut veri kaybı önleme (DLP), veri sınıflandırma ve içeriden tehdit risk analitiği platformu.",
      en: "Unified Endpoint & Cloud DLP, data classification, and insider risk protection platform.",
    },
    partnerPitchBrief: {
      tr: "Hızlı kurulumlu uç nokta DLP ve içeriden tehdit denetimi sunar; M365 E5/Purview Suite geçişinde çift lisans çakışması değerlendirilmelidir.",
      en: "Provides fast-deployment endpoint DLP and insider risk visibility; evaluate consolidation overlap when adopting M365 E5 or Purview Suite.",
    },
    officialUrl: "https://support.safetica.com/en/knowledge-base/create-data-policies",
    lastVerified: "2026-12-01",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Uç noktalarda USB, web yükleme, e-posta ve yazıcı kanallarında hassas veri çıkışını engeller ve denetler.",
          en: "Monitors and blocks sensitive data exfiltration across USB, web uploads, email, and print channels.",
        },
        citationUrl: "https://safetica.com/solutions/data-loss-prevention",
      },
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "İçeriden risk tespiti ve veri sınıflandırma desteği sunar; yerel Microsoft Graph Copilot prompt denetimi Purview'a özgüdür.",
          en: "Provides insider risk detection and classification; native Microsoft Graph Copilot prompt blocking remains Purview-native.",
        },
        citationUrl: "https://safetica.com/solutions/data-loss-prevention",
      },
    },
  },
  {
    id: "cyera-dspm",
    vendor: "Cyera",
    productName: "Cyera Data Security Platform (DSPM)",
    category: "purview_data_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Ajansız çoklu bulut veri keşfi, yapay zekâ destekli sınıflandırma ve AI veri güvenliği duruş yönetimi (DSPM).",
      en: "Agentless multi-cloud Data Security Posture Management (DSPM), AI classification, and oversharing remediation.",
    },
    partnerPitchBrief: {
      tr: "AWS, GCP, Snowflake, Databricks ve M365 genelinde gölge verileri ajansız keşfederek Purview DSPM'yi çoklu bulut ölçeğinde güçlendirir.",
      en: "Extends Purview DSPM with agentless shadow-data discovery and AI-powered classification across AWS, GCP, Azure, and SaaS.",
    },
    officialUrl: "https://www.cyera.com/platform/dspm",
    lastVerified: "2026-12-01",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "full",
        architectureNote: {
          tr: "Çoklu bulut ve SaaS veri depolarında hassas veri keşfi, aşırı paylaşım analizi ve AI veri duruşu yönetimi sağlar.",
          en: "Delivers agentless multi-cloud DSPM, sensitive data classification, and pre-AI oversharing risk posture.",
        },
        citationUrl: "https://www.cyera.com/platform/dspm",
      },
    },
  },
  {
    id: "fortinet-fortimail",
    vendor: "Fortinet",
    productName: "Fortinet FortiMail (Email Security Gateway & API)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "FortiGuard tehdit istihbaratıyla güçlendirilmiş kurumsal e-posta ağ geçidi (SEG), API entegrasyonu, BEC ve sandbox koruması.",
      en: "Enterprise email security gateway (SEG) and Microsoft 365 API protection powered by FortiGuard threat intelligence.",
    },
    partnerPitchBrief: {
      tr: "Fortinet Security Fabric kullanan kurumlarda yaygın SEG/API e-posta korumasıdır; M365 E5 içindeki Defender for Office 365 P2 ile doğrudan çakışır.",
      en: "Widely deployed inside Fortinet Security Fabric estates; directly overlaps Defender for Office 365 P2 included in M365 E5.",
    },
    officialUrl: "https://docs.fortinet.com/document/fortimail/8.0.2/administration-guide/887639/configuring-antispam-profiles",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Ağ geçidi (SEG) ve Microsoft 365 API modlarında anti-spam, kimlik avı, BEC ve FortiSandbox ek patlatma koruması sunar.",
          en: "Delivers gateway (SEG) and M365 API anti-phishing, BEC defense, and FortiSandbox attachment detonation.",
        },
        citationUrl: "https://docs.fortinet.com/document/fortimail/8.0.2/administration-guide/887639/configuring-antispam-profiles",
      },
    },
  },
  {
    id: "cisco-secure-email",
    vendor: "Cisco",
    productName: "Cisco Secure Email Threat Defense",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 5.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Cisco Talos istihbaratı destekli bulut-yerel API ve ağ geçidi e-posta kimlik avı, BEC ve zararlı yazılım koruması.",
      en: "Cloud-native API and gateway email threat defense backed by Cisco Talos intelligence against phishing and BEC.",
    },
    partnerPitchBrief: {
      tr: "Cisco Talos entegrasyonuyla güçlü BEC ve kimlik avı tespiti sağlar; M365 E5/Defender Suite konsolidasyonunda doğrudan maliyet çakışması oluşturur.",
      en: "Pairs Cisco Talos telemetry with M365 API integration; directly overlaps Defender for Office 365 P2 in M365 E5.",
    },
    officialUrl: "https://www.cisco.com/site/us/en/products/security/secure-email/index.html",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Microsoft 365 ile doğrudan API üzerinden entegre olarak kimlik avı, BEC, zararlı ek ve teslimat sonrası geri çekme sağlar.",
          en: "Integrates via M365 API and gateway modes for phishing, BEC, malware sandboxing, and post-delivery remediation.",
        },
        citationUrl: "https://www.cisco.com/site/us/en/products/security/secure-email/index.html",
      },
    },
  },
  {
    id: "checkpoint-harmony-email",
    vendor: "Check Point",
    productName: "Check Point Harmony Email & Collaboration (Avanan)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Microsoft 365, Teams, OneDrive ve SharePoint için satır içi API tabanlı (Avanan) kimlik avı, BEC ve iş birliği koruması.",
      en: "Inline API-based email and collaboration security (Avanan) protecting Exchange Online, Teams, OneDrive, and SharePoint.",
    },
    partnerPitchBrief: {
      tr: "MX kaydı değiştirmeden API üzerinden teslimat öncesi kimlik avı ve Teams/OneDrive taraması yapar; M365 E5 Defender for Office 365 P2 ile doğrudan rekabet eder.",
      en: "Prevents phishing before the inbox via inline M365 API without MX changes; directly overlaps Defender for Office 365 P2.",
    },
    officialUrl: "https://sc1.checkpoint.com/documents/Harmony_Email_and_Collaboration/Email_Security/Admin_Guide/Topics/dlp-policy-outgoing-emails-part2/dlp-workflows-for-outgoing-emails.html",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "API tabanlı satır içi kimlik avı, BEC, QR kod ve Teams/SharePoint/OneDrive dosya güvenliği sunar.",
          en: "Provides inline API phishing, BEC, QR inspection, and Teams/SharePoint/OneDrive collaboration security.",
        },
        citationUrl: "https://aws.amazon.com/marketplace/pp/prodview-5v23pwcdewapi",
      },
    },
  },
  {
    id: "darktrace-email",
    vendor: "Darktrace",
    productName: "Darktrace / EMAIL (Self-Learning AI)",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Kurum içi iletişim alışkanlıklarını öğrenen davranışsal yapay zekâ ile yeni nesil kimlik avı, BEC ve hesap ele geçirme koruması.",
      en: "Self-learning behavioral AI email security stopping novel phishing, BEC, and account takeover via M365 API.",
    },
    partnerPitchBrief: {
      tr: "İmza tabanlı filtreleri aşan sıfırıncı gün sosyal mühendislik ve hesap ele geçirme saldırılarına karşı Defender üzerine API katmanı olarak konumlanır.",
      en: "Deploys via API alongside Exchange Online/Defender to catch novel social engineering and lateral mailbox hijacking.",
    },
    officialUrl: "https://www.darktrace.com/products/email",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Davranışsal yapay zekâ ile BEC, kimlik avı bağlantıları ve olağandışı giden e-postaları otonom olarak sınırlar.",
          en: "Applies behavioral AI to neutralize BEC, malicious links, and anomalous outbound/internal email threats.",
        },
        citationUrl: "https://www.darktrace.com/products/email",
      },
    },
  },
  {
    id: "trendmicro-vision-one-edr",
    vendor: "Trend Micro (TrendAI)",
    productName: "TrendAI Vision One Endpoint Security (EDR / XDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 10.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "İş istasyonu, sunucu ve bulut iş yükleri için birleşik EPP, davranışsal EDR/XDR ve sanal yama koruması.",
      en: "Unified EPP, behavioral EDR/XDR, and vulnerability virtual patching across workstations, servers, and cloud workloads.",
    },
    partnerPitchBrief: {
      tr: "TrendAI Vision One uç nokta koruması aktifse M365 E5 içindeki Defender for Endpoint P2 ile doğrudan bütçe çakışması yaratır.",
      en: "Directly overlaps Defender for Endpoint P2 inside M365 E5/E7 when retained across enterprise endpoints.",
    },
    officialUrl: "https://docs.trendmicro.com/en-us/documentation/article/trend-micro-cloud-one-workload-security-network-isolation",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Windows, macOS, Linux ve sunucularda NGAV, EDR/XDR korelasyonu, tehdit avcılığı ve CREM zafiyet yönetimi sunar.",
          en: "Provides cross-OS NGAV, EDR/XDR incident correlation, threat hunting, and risk exposure management.",
        },
        citationUrl: "https://www.trendaisecurity.com/en-us/platform/endpoint-security",
      },
    },
  },
  {
    id: "cisco-secure-endpoint",
    vendor: "Cisco",
    productName: "Cisco Secure Endpoint (AMP EDR / XDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 9.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Cisco Talos istihbaratı ve Orbital osquery tehdit avcılığı ile birleşik bulut tabanlı EPP/EDR ve XDR platformu.",
      en: "Cloud-native EPP, behavioral EDR, and Orbital osquery threat hunting backed by Cisco Talos and Cisco XDR.",
    },
    partnerPitchBrief: {
      tr: "Cisco XDR ekosisteminde standart uç nokta sensörüdür; M365 E5 Defender for Endpoint P2 ile doğrudan konsolidasyon adayıdır.",
      en: "Standard endpoint sensor in Cisco XDR estates; direct consolidation counterpart to Defender for Endpoint P2 in M365 E5.",
    },
    officialUrl: "https://www.cisco.com/site/us/en/products/security/endpoint-security/secure-endpoint/index.html",
    lastVerified: "2026-12-01",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Sürekli dosya analizi, cihaz izolasyonu, Orbital osquery tehdit avcılığı ve Cisco XDR olay korelasyonu sunar.",
          en: "Delivers continuous file analysis, host isolation, Orbital osquery hunting, and Cisco XDR correlation.",
        },
        citationUrl: "https://www.cisco.com/site/us/en/products/security/endpoint-security/secure-endpoint/index.html",
      },
    },
  },
  {
    id: "trellix-endpoint-edr",
    vendor: "Trellix",
    productName: "Trellix Endpoint Security (ENS / EDR / HX)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "McAfee ENS ve FireEye HX teknolojilerini birleştiren kurumsal uç nokta koruma (EPP), EDR ve XDR platformu.",
      en: "Enterprise EPP, behavioral EDR, and XDR unifying McAfee ENS and FireEye HX endpoint defense.",
    },
    partnerPitchBrief: {
      tr: "Trellix ENS/EDR yenileme dönemlerinde M365 E5 Defender for Endpoint P2 konsolidasyonu yüksek lisans tasarrufu sağlar.",
      en: "Prime consolidation target for Defender for Endpoint P2 during M365 E5/E7 enterprise renewals.",
    },
    officialUrl: "https://docs.trellix.com/docs/endpoint-detection-and-response-edr",
    lastVerified: "2026-12-03",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Çoklu işletim sisteminde tehdit önleme, uyarlanabilir savunma, cihaz izolasyonu ve EDR olay soruşturması sağlar.",
          en: "Provides cross-OS threat prevention, adaptive defense, host containment, and EDR investigation.",
        },
        citationUrl: "https://docs.trellix.com/endpoint-security",
      },
    },
  },
  {
    id: "paloalto-prisma-access",
    vendor: "Palo Alto Networks",
    productName: "Palo Alto Networks Prisma Access (SSE / SASE)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 14.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Bulut tabanlı ZTNA 2.0, Güvenli Web Ağ Geçidi (SWG), CASB, FWaaS ve kurumsal tarayıcı güvenliğini birleştiren SASE/SSE platformu.",
      en: "Cloud-delivered SSE/SASE unifying ZTNA 2.0, Secure Web Gateway (SWG), CASB, and Enterprise DLP.",
    },
    partnerPitchBrief: {
      tr: "Prisma Access yatırımı süren kurumlarda M365 E7 içindeki Entra Suite (Global Secure Access) ile ağ erişimi tarafında çakışma oluşur; modüler E3/E5 kurgusu önerilir.",
      en: "Overlaps Microsoft Entra Global Secure Access (SSE/ZTNA) bundled in M365 E7; pair with modular E3/E5 when retaining Prisma Access.",
    },
    officialUrl: "https://docs.paloaltonetworks.com/prisma-access/administration/prisma-access-overview",
    lastVerified: "2026-12-01",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "ZTNA 2.0 özel uygulama erişimi, SWG internet güvenliği ve CASB SaaS oturum denetimiyle Entra Global Secure Access'in doğrudan muadilidir.",
          en: "Directly overlaps Entra Global Secure Access with ZTNA 2.0 private access, SWG, and inline CASB.",
        },
        citationUrl: "https://www.paloaltonetworks.com/sase/access",
      },
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Enterprise DLP ve AI Access Security modülleriyle gölge yapay zekâ ve bulut veri çıkışını denetler.",
          en: "Governs shadow GenAI and cloud egress through Prisma Access Enterprise DLP and AI Access Security.",
        },
        citationUrl: "https://www.paloaltonetworks.com/sase/access",
      },
    },
  },
  {
    id: "acronis-cyber-protect",
    vendor: "Acronis",
    productName: "Acronis Cyber Protect Cloud (M365 Backup)",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 3.5,
    overlapsM365Suite: "m365-backup-payg",
    summary: {
      tr: "Exchange Online, SharePoint, OneDrive ve Teams için buluttan buluta değiştirilemez (immutable) yedekleme ve hızlı kurtarma.",
      en: "Cloud-to-cloud immutable backup and fast point-in-time recovery for Exchange Online, SharePoint, OneDrive, and Teams.",
    },
    partnerPitchBrief: {
      tr: "M365 yerel saklama ilkeleri gerçek bir harici yedek değildir; Acronis özellikle KOBİ ve MSP ortamlarında düşük maliyetli bağımsız M365 yedekleme boşluğunu doldurur.",
      en: "Fills Microsoft 365's independent off-tenant backup gap with fast Exchange, OneDrive, SharePoint, and Teams recovery.",
    },
    officialUrl: "https://www.acronis.com/en/platform/backup/",
    lastVerified: "2026-12-01",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Kiracı dışı izole bulut depolamada Exchange, OneDrive, SharePoint ve Teams için öğe düzeyinde hızlı kurtarma sunar.",
          en: "Provides tenant-isolated cloud backup and granular item restore for Exchange, OneDrive, SharePoint, and Teams.",
        },
        citationUrl: "https://www.acronis.com/en/platform/backup/",
      },
    },
  },
  {
    id: "ironscales-email",
    vendor: "IRONSCALES",
    productName: "IRONSCALES Agentic AI Email Security & SAT",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Microsoft 365 ve Teams için API tabanlı uyarlanabilir yapay zekâ kimlik avı, BEC, hesap ele geçirme koruması ve entegre oltalama simülasyonu.",
      en: "API-native adaptive AI email security stopping phishing, BEC, and account takeover across Microsoft 365 and Teams with built-in phishing simulation.",
    },
    partnerPitchBrief: {
      tr: "MX kaydı değiştirmeden posta kutusu seviyesinde çalışır; M365 E5 içindeki Defender for Office 365 P2 ve Attack Simulation Training ile doğrudan çakışır.",
      en: "Operates at the mailbox level via Graph API without MX changes, directly overlapping Defender for Office 365 P2 and Attack Simulation Training.",
    },
    officialUrl: "https://ironscales.com/platform",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Posta kutusu düzeyi otomatik olay müdahalesi, kitle kaynaklı tehdit istihbaratı, Teams koruması ve oltalama simülasyonu sunar.",
          en: "Delivers mailbox-level automated remediation, crowdsourced threat intelligence, Teams protection, and integrated phishing simulations.",
        },
        citationUrl: "https://ironscales.com/platform",
      },
    },
  },
  {
    id: "sublime-email-security",
    vendor: "Sublime Security",
    productName: "Sublime Security Programmable Email Security",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 4.8,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Kod olarak tespit (Message Query Language) ve otonom yapay zekâ analist ajanlarıyla çalışan API tabanlı bulut e-posta güvenlik platformu.",
      en: "API-connected cloud email security built on programmable detection-as-code (MQL) and autonomous AI triage agents for Microsoft 365.",
    },
    partnerPitchBrief: {
      tr: "Tespit mühendisliği ekipleri için şeffaf MQL kuralları ve otomatik kötüye kullanım kutusu (abuse mailbox) triyajı sunar; Defender for Office 365 P2 ile örtüşür.",
      en: "Provides transparent MQL detection rules and autonomous abuse-mailbox triage alongside or replacing Defender for Office 365 P2.",
    },
    officialUrl: "https://docs.sublime.security/docs/overview",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "MQL tespit kuralları, QR/OCR derin içerik analizi, VIP taklit koruması ve otonom kullanıcı bildirimi triyajı sağlar.",
          en: "Combines programmable MQL rules, QR/OCR inspection, M365 VIP impersonation sync, and autonomous user-report triage.",
        },
        citationUrl: "https://docs.sublime.security/docs/overview",
      },
    },
  },
  {
    id: "sophos-email-security",
    vendor: "Sophos",
    productName: "Sophos Email Security (Mailflow & Gateway)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 3.8,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Microsoft 365 Mailflow API veya MX ağ geçidi üzerinden çalışan kimlik avı, zararlı yazılım, BEC ve teslimat sonrası geri çekme çözümü.",
      en: "Cloud email security protecting Microsoft 365 via native Exchange Mailflow API or MX gateway against phishing, BEC, and malware.",
    },
    partnerPitchBrief: {
      tr: "Sophos Central/MDR kullanan kurumlarda sık görülür; M365 E5 veya Defender for Office 365 eklentisi ile aynı gelen kutusu koruma bütçesini paylaşır.",
      en: "Integrates with Sophos Central XDR/MDR and M365 Quarantine, overlapping Defender for Office 365 P1/P2.",
    },
    officialUrl: "https://docs.sophos.com/fusion/customer/help/en-us/ManageYourProducts/EmailSecurity/",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "DNS/MX değiştirmeden M365 Mailflow entegrasyonu, birleşik M365 karantina yönetimi ve kimlik avı engelleme sunar.",
          en: "Supports MX-less M365 Mailflow deployment, unified M365 quarantine management, and anti-phishing inspection.",
        },
        citationUrl: "https://docs.sophos.com/fusion/customer/help/en-us/ManageYourProducts/EmailSecurity/",
      },
    },
  },
  {
    id: "cloudflare-email-security",
    vendor: "Cloudflare",
    productName: "Cloudflare Email Security (formerly Area 1)",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 4.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Saldırgan altyapısını önceden tarayarak kimlik avı, BEC ve tedarik zinciri e-posta saldırılarını MX/satır içi veya M365 API üzerinden durduran bulut koruması.",
      en: "Pre-emptive cloud email security stopping phishing, BEC, and supply-chain spoofing via inline MX, journaling, or Microsoft 365 Graph API.",
    },
    partnerPitchBrief: {
      tr: "Cloudflare One Zero Trust ile tek panelde birleşir; M365 E5 yenilemelerinde Defender for Office 365 ile çift ödeme yaratıp yaratmadığı kontrol edilmelidir.",
      en: "Unifies with Cloudflare One SSE and deploys inline or via M365 post-delivery API, overlapping Defender for Office 365.",
    },
    officialUrl: "https://developers.cloudflare.com/cloudflare-one/email-security/",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "MX/Inline teslimat öncesi engelleme ve M365 API teslimat sonrası otomatik geri çekme modlarını destekler.",
          en: "Supports both pre-delivery MX/Inline interception and post-delivery Microsoft 365 API threat retraction.",
        },
        citationUrl: "https://developers.cloudflare.com/cloudflare-one/email-security/",
      },
    },
  },
  {
    id: "libracyber-email-security",
    vendor: "LibraCyber",
    productName: "LibraCyber Email Security (Libraesva)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 3.9,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Gelişmiş kimlik avı/BEC engelleme, uyarlanabilir akıllı uyarı bantları, DMARC, e-posta arşivleme ve farkındalık eğitimini birleştiren Avrupa merkezli platform.",
      en: "European email security suite combining SEG/API threat defense, BEC detection, Smart Banners, DMARC, archiving, and awareness training.",
    },
    partnerPitchBrief: {
      tr: "AB veri egemenliği arayan kurumlarda tercih edilir; M365 E5 içindeki Defender for Office 365 P2 ve Attack Simulation yetenekleriyle doğrudan çakışır.",
      en: "Favored for European data sovereignty while directly overlapping Defender for Office 365 P2 and phishing simulation.",
    },
    officialUrl: "https://www.libracyber.com/platform/email-security/",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Sıfırıncı gün zararlı yazılım koruması, BEC niyet analizi, dinamik Smart Banners ve oltalama simülasyonu içerir.",
          en: "Combines zero-day sandboxing, AI intent analysis for BEC, contextual Smart Banners, and phishing simulations.",
        },
        citationUrl: "https://www.libracyber.com/platform/email-security/",
      },
    },
  },
  {
    id: "fortra-cloud-email",
    vendor: "Fortra",
    productName: "Fortra Email Security (Cloud Email Protection & Agari DMARC)",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Agari kimlik/BEC koruması, kurumsal DMARC otomasyonu, Clearswift içerik temizleme ve PhishLabs tehdit triyajını birleştiren e-posta güvenliği ailesi.",
      en: "Unified email security portfolio combining Cloud Email Protection (Agari BEC defense), automated DMARC enforcement, and suspicious email triage.",
    },
    partnerPitchBrief: {
      tr: "Gelen kutusu BEC koruması Defender for Office 365 P2 ile çakışırken, harici alan adı DMARC otomasyonu M365'i tamamlayıcı katman olarak kalabilir.",
      en: "Inbox BEC detection overlaps Defender for Office 365 P2, whereas hosted DMARC enforcement complements Exchange Online.",
    },
    officialUrl: "https://www.fortra.com/platform/cloud-email-protection",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "M365 API tabanlı BEC/kimlik taklidi tespiti, teslimat sonrası otomatik temizleme ve DMARC kimlik doğrulaması sunar.",
          en: "Provides API-based BEC and executive impersonation defense, post-delivery remediation, and DMARC automation.",
        },
        citationUrl: "https://www.fortra.com/platform/cloud-email-protection",
      },
    },
  },
  {
    id: "rpost-rmail",
    vendor: "RPost",
    productName: "RPost RMail Email Security & Registered Encryption",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 5.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Outlook entegreli uçtan uca e-posta şifreleme, mahkemede geçerli teslimat kanıtı (Registered Email), dinleme tespiti ve giden DLP koruması.",
      en: "Outlook-integrated email encryption, court-admissible Registered Receipt delivery proof, AI eavesdropping detection, and outbound DLP.",
    },
    partnerPitchBrief: {
      tr: "Standart şifreleme ihtiyacı Purview Message Encryption (OME) ile karşılanabilir; ancak hukuki tebligat ispatı (Registered Receipt) gereken sektörlerde M365'i tamamlar.",
      en: "Overlaps Purview Message Encryption for routine encrypted mail while filling legal certified-delivery proof requirements.",
    },
    officialUrl: "https://rpost.com/rpostone-platform",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "partial",
        architectureNote: {
          tr: "PRE-Crime/RAPTOR AI ile hesap ele geçirme, dinleme (eavesdropping) ve yanlış alıcı hatalarını Outlook içinden engeller.",
          en: "Focuses on outbound human-error prevention, eavesdropping detection, and BEC reconnaissance alerts alongside inbound gateways.",
        },
        citationUrl: "https://rpost.com/rpostone-platform",
      },
    },
  },
  {
    id: "varonis-interceptor-email",
    vendor: "Varonis",
    productName: "Varonis Interceptor (AI-Native Email Security)",
    category: "email_collab_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 5.2,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "SlashNext teknolojisi üzerine kurulu, çok kanallı sosyal mühendislik, QR/bağlantı oltalama ve BEC saldırılarını durduran yapay zekâ tabanlı e-posta koruması.",
      en: "AI-native email and messaging security (built on SlashNext) detecting multi-stage phishing, BEC, and social engineering attacks.",
    },
    partnerPitchBrief: {
      tr: "Varonis DSPM/MDDR müşterilerinde veri güvenliğiyle birleştirilir; e-posta katmanında M365 E5 Defender for Office 365 P2 ile çakışma analizi yapılmalıdır.",
      en: "Extends Varonis DSPM/MDDR to the inbox, overlapping Microsoft Defender for Office 365 P2 anti-phishing controls.",
    },
    officialUrl: "https://www.varonis.com/blog/varonis-interceptor",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Yapay zekâ tabanlı kimlik avı, BEC, kimlik taklidi tespiti ve posta kutusundan otomatik tehdit temizleme sağlar.",
          en: "Delivers AI phishing, BEC, and impersonation detection with automated mailbox threat removal.",
        },
        citationUrl: "https://www.varonis.com/blog/varonis-interceptor",
      },
    },
  },
  {
    id: "retarus-email-security",
    vendor: "Retarus",
    productName: "Retarus Secure Email Platform (ATP & M365 API/SEG)",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 4.2,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Avrupa veri merkezleri üzerinden hem MX ağ geçidi (SEG) hem de M365 API dağıtımı sunan çoklu antivirüs, kum havuzu ve Patient Zero Detection çözümü.",
      en: "Sovereign European cloud email security supporting both MX Secure Email Gateway and Microsoft 365 API deployment with sandboxing and Patient Zero Detection.",
    },
    partnerPitchBrief: {
      tr: "Karma E1/E3/E5 ortamlarında veya sıkı Avrupa regülasyonlarında kullanılır; tam E5 geçişinde Defender for Office 365 P2 ile bütçe çakışması oluşturur.",
      en: "Provides multi-engine ATP, CxO fraud detection, and post-delivery retraction overlapping Defender for Office 365 P2.",
    },
    officialUrl: "https://docs.retarus.com/seg/microsoft-365-configuration-administrator-manual",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Dörtlü tarama motoru, yapay zekâ kum havuzu, tıklama anı URL koruması ve teslimat sonrası otomatik geri çekme içerir.",
          en: "Includes multi-engine malware scanning, sandboxing, Time-of-Click URL rewriting, and patented post-delivery retraction.",
        },
        citationUrl: "https://www.retarus.com/products/email-security/",
      },
    },
  },
  {
    id: "tanium-aem",
    vendor: "Tanium",
    productName: "Tanium Autonomous Endpoint Management (AEM)",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 9.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Yüz binlerce uç noktada gerçek zamanlı sorgulama, otonom işletim sistemi/üçüncü parti yama dağıtımı ve risk bazlı zafiyet giderme platformu.",
      en: "Real-time autonomous endpoint management, staged OS and third-party patching, and vulnerability remediation at massive enterprise scale.",
    },
    partnerPitchBrief: {
      tr: "Microsoft Intune + Windows Autopatch temel MDM ihtiyacını karşılarken; Tanium büyük ölçekli sunucu/iş istasyonu gerçek zamanlı yama ve telemetri katmanında konumlanır.",
      en: "Complements Microsoft Intune with real-time linear-chain endpoint querying and autonomous cross-OS patch orchestration, overlapping Intune Suite patching.",
    },
    officialUrl: "https://www.tanium.com/solutions/autonomous-patch-management",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Windows, macOS ve Linux üzerinde gerçek zamanlı otonom yama, yazılım dağıtımı ve uyumluluk doğrulaması sağlar.",
          en: "Delivers real-time cross-OS patching, software deployment, and staged ring rollouts at enterprise scale.",
        },
        citationUrl: "https://help.tanium.com/bundle/ug_patch_cloud/page/patch/overview.html",
      },
    },
  },
  {
    id: "hcl-bigfix-workspace",
    vendor: "HCLSoftware",
    productName: "HCL BigFix Workspace+ & Enterprise Patch",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "100'den fazla işletim sistemi varyantı (Windows, macOS, Linux, UNIX) ve üçüncü parti uygulamalar için yüksek ilk-sefer başarı oranlı kurumsal yama ve uç nokta yönetimi.",
      en: "Heterogeneous endpoint management and automated Fixlet patching across Windows, macOS, Linux, UNIX, and third-party applications.",
    },
    partnerPitchBrief: {
      tr: "Standart Windows/macOS istemcileri Intune'a konsolide edilebilir; BigFix özellikle heterojen Linux/UNIX sunucu ve sıkı SLA yama raporlaması gereken yerlerde korunur.",
      en: "Overlaps Intune and Intune Suite on Windows/macOS workstations while extending continuous Fixlet patch compliance to Linux/UNIX servers.",
    },
    officialUrl: "https://help.hcl-software.com/bigfix/11.0/patch/Patch/Patch_Dashboard/c_patch_compliance_report.html",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "full",
        architectureNote: {
          tr: "Politika tabanlı sürekli yama otomasyonu, MDM yaşam döngüsü ve denetime hazır yama uyumluluk raporlaması sunar.",
          en: "Provides continuous Fixlet patch policies, MDM lifecycle management, and audit-ready patch compliance reporting.",
        },
        citationUrl: "https://help.hcl-software.com/bigfix/11.0/patch/Patch/Patch_Dashboard/c_patch_compliance_report.html",
      },
    },
  },
  {
    id: "adaptiva-onesite",
    vendor: "Adaptiva",
    productName: "Adaptiva OneSite Autonomous Endpoint Management & Patch",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 6.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Sunucu altyapısı gerektirmeyen eşler arası (P2P) bant genişliği optimizasyonu, Windows/BIOS/1.700+ üçüncü parti uygulama için otonom yama ve AirGap desteği.",
      en: "Peer-to-peer autonomous endpoint management and zero-infrastructure patching across Windows, drivers, BIOS, and 1,700+ third-party applications.",
    },
    partnerPitchBrief: {
      tr: "Intune ve Microsoft Defender zafiyet sinyalleriyle entegre çalışır; üçüncü parti uygulama yamalamada Intune Enterprise App Management ile çakışır.",
      en: "Integrates with Microsoft Intune and Defender vulnerability signals while overlapping Intune Enterprise App Management for third-party patching.",
    },
    officialUrl: "https://docs.adaptiva.com/platform/user-guide",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "WAN dar boğazı yaratmayan P2P içerik dağıtımı, dalga bazlı otonom yama ve gerçek zamanlı geri alma (rollback) kontrolleri sunar.",
          en: "Combines WAN-aware peer-to-peer distribution, risk-prioritized deployment waves, and real-time patch pause/rollback.",
        },
        citationUrl: "https://adaptiva.com/products/onesite-patch",
      },
    },
  },
  {
    id: "saviynt-identity-cloud",
    vendor: "Saviynt",
    productName: "Saviynt Enterprise Identity Cloud (IGA & PAM)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 9.0,
    overlapsM365Suite: "entra-id-governance",
    summary: {
      tr: "Kimlik yönetişimi (IGA), görevler ayrılığı (SoD) denetimi, üçüncü parti yaşam döngüsü ve bulut ayrıcalıklı erişim yönetimini (PAM) birleştiren SaaS platformu.",
      en: "Converged SaaS Identity Governance and Administration (IGA), fine-grained application SoD controls, third-party lifecycle, and cloud PAM.",
    },
    partnerPitchBrief: {
      tr: "Temel erişim incelemeleri ve yaşam döngüsü iş akışlarında Entra ID Governance ile çakışır; SAP/ERP derin görevler ayrılığı (SoD) gereken kurumlarda Entra'yı tamamlar.",
      en: "Overlaps Microsoft Entra ID Governance on access reviews and lifecycle workflows while extending deep SoD governance to SAP/ERP ecosystems.",
    },
    officialUrl: "https://saviynt.com/products/identity-governance-and-administration",
    lastVerified: "2026-12-08",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Entra ID ve Microsoft Teams onay akışlarıyla entegre IGA, erişim sertifikasyonu, dış kimlik yönetimi ve bulut PAM sunar.",
          en: "Provides converged IGA, access certifications, Teams-integrated approvals, and just-in-time privileged access.",
        },
        citationUrl: "https://saviynt.com/products/identity-governance-and-administration",
      },
    },
  },
  {
    id: "dialpad-connect",
    vendor: "Dialpad",
    productName: "Dialpad Connect & AI Contact Center",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Gerçek zamanlı yapay zekâ çağrı transkripsiyonu, bulut santral (Cloud PBX), iş mesajlaşması ve Microsoft Teams Direct Routing entegrasyonlu UCaaS platformu.",
      en: "AI-powered Cloud PBX, business messaging, and contact center platform supporting native Microsoft Teams Direct Routing and embedded calling.",
    },
    partnerPitchBrief: {
      tr: "Standart kurumsal ses ihtiyacı M365 E5 içindeki Teams Phone Standard ile konsolide edilebilir; Dialpad korunacaksa Direct Routing kurgulanmalıdır.",
      en: "Overlaps Teams Phone Standard inside M365 E5 for enterprise telephony, or integrates into Teams via Direct Routing.",
    },
    officialUrl: "https://www.dialpad.com/microsoft-teams-integration/",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Bulut PBX çağrı yönlendirme, canlı yapay zekâ transkripsiyonu, IVR ve Microsoft Teams içi telefon entegrasyonu sağlar.",
          en: "Delivers cloud PBX call control, live AI transcription, auto-attendants, and embedded Microsoft Teams calling.",
        },
        citationUrl: "https://www.dialpad.com/microsoft-teams-integration/",
      },
    },
  },
  {
    id: "goto-connect",
    vendor: "GoTo",
    productName: "GoTo Connect Cloud PBX & Contact Center",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 16.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Görsel çağrı akışı editörü, bulut santral, yapay zekâ resepsiyonist ve sertifikalı Microsoft Teams Connector sunan birleşik iletişim (UCaaS) çözümü.",
      en: "Cloud PBX phone system, visual dial-plan editor, and contact center platform with native GoTo Connect Teams Connector integration.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 planına geçen kurumlarda Teams Phone Standard ile doğrudan lisans çakışması yaratır; konsolidasyonla koltuk başı iletişim maliyeti düşürülür.",
      en: "Directly overlaps Microsoft Teams Phone Standard in M365 E5 while supporting Teams dial-pad integration via Teams Connector.",
    },
    officialUrl: "https://www.goto.com/connect/solutions/cloud-pbx-phone-system",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Bulut santral, otomatik karşılama (IVR), kuyruk yönetimi ve Microsoft Teams tuş takımı entegrasyonu içerir.",
          en: "Provides cloud PBX extensions, IVR call queues, attendant console, and native Microsoft Teams dial-pad integration.",
        },
        citationUrl: "https://www.goto.com/integrations/teamsconnector",
      },
    },
  },
  {
    id: "google-looker",
    vendor: "Google Cloud",
    productName: "Google Cloud Looker (Semantic BI & Analytics)",
    category: "workflow_esign_bi",
    relationship: "replaces",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "LookML merkezi anlamsal veri modelleme dili, canlı veritabanı sorgulama, gömülü analitik ve konuşma tabanlı veri ajanları sunan kurumsal BI platformu.",
      en: "Enterprise business intelligence and embedded analytics platform powered by the LookML semantic modeling layer and conversational data agents.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 her kullanıcıya Power BI Pro lisansı içerir; BigQuery dışındaki genel kurumsal raporlamaları Power BI'a taşımak yüksek BI lisans tekrarını önler.",
      en: "Overlaps Power BI Pro bundled at $0 incremental cost inside M365 E5 for enterprise dashboards and governed semantic models.",
    },
    officialUrl: "https://docs.cloud.google.com/looker/docs/dashboards",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "LookML merkezi semantik katmanı, canlı SQL panoları ve doğal dilde konuşma tabanlı analitik ajanları sunar.",
          en: "Delivers governed LookML semantic models, live database dashboards, and conversational analytics agents.",
        },
        citationUrl: "https://docs.cloud.google.com/looker/docs/conversational-analytics-overview",
      },
    },
  },
  {
    id: "thoughtspot-analytics",
    vendor: "ThoughtSpot",
    productName: "ThoughtSpot Agentic Analytics & Liveboards",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 25.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Bulut veri ambarları üzerinde arama ve yapay zekâ ajanı (Spotter) tabanlı self-servis iş zekâsı, etkileşimli Liveboards ve gömülü analitik platformu.",
      en: "AI-native conversational analytics (Spotter) and interactive Liveboards running directly on cloud data warehouses.",
    },
    partnerPitchBrief: {
      tr: "Standart yönetici panoları ve self-servis rapor paylaşımı M365 E5 içindeki Power BI Pro + Copilot ile konsolide edilerek koltuk başı maliyet azaltılabilir.",
      en: "Overlaps Power BI Pro bundled in M365 E5 for interactive enterprise dashboards and natural-language data exploration.",
    },
    officialUrl: "https://docs.thoughtspot.com/cloud/latest/business-user",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "Spotter konuşma tabanlı analitik, etkileşimli Liveboards ve yapay zekâ destekli anomali/içgörü keşfi sağlar.",
          en: "Provides Spotter conversational BI search, interactive Liveboards, and AI-guided Answer Explorer drill-downs.",
        },
        citationUrl: "https://docs.thoughtspot.com/cloud/latest/spotter-viz",
      },
    },
  },
  {
    id: "hornetsecurity-365",
    vendor: "Hornetsecurity",
    productName: "Hornetsecurity 365 Total Protection",
    category: "email_collab_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 4.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Microsoft 365 için gelişmiş e-posta tehdit savunması, oltalama simülasyonu, izin yönetişimi ve bulut yedekleme paketi.",
      en: "Integrated Microsoft 365 email threat defense, security awareness training, permission governance, and cloud backup suite.",
    },
    partnerPitchBrief: {
      tr: "Gelen e-posta filtreleme ve farkındalık katmanı Defender for Office 365 Plan 2 ile örtüşür; harici değişmez M365 yedekleme modülü tamamlayıcıdır.",
      en: "Overlaps Defender for Office 365 Plan 2 on phishing defense and attack simulation while offering supplemental M365 backup.",
    },
    officialUrl: "https://www.hornetsecurity.com/en/services/365-total-protection/",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "Microsoft 365 posta kutuları için yapay zekâ tabanlı kimlik avı engelleme, sandbox analizi ve otomatik farkındalık eğitimi sağlar.",
          en: "Provides AI-driven phishing defense, attachment sandboxing, and automated security awareness for Microsoft 365 mailboxes.",
        },
        citationUrl: "https://www.hornetsecurity.com/en/services/365-total-backup/",
      },
    },
  },
  {
    id: "perception-point-email",
    vendor: "Perception Point",
    productName: "Perception Point Advanced Email & Workspace Security",
    category: "email_collab_security",
    relationship: "replaces",
    indicativePriceUsd: 5.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Exchange Online, Teams, OneDrive ve kurumsal tarayıcılar genelinde API tabanlı çok katmanlı BEC, kimlik avı ve dinamik zararlı yazılım önleme platformu.",
      en: "API-native advanced email, collaboration, and browser threat prevention against BEC, phishing, and evasive malware.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 Security / Defender Suite kapsamındaki Defender for Office 365 Plan 2 ile e-posta ve Teams tehdit korumasında konsolidasyon adayıdır.",
      en: "Consolidation candidate against Defender for Office 365 Plan 2 for Exchange Online and Teams threat protection.",
    },
    officialUrl: "https://perception-point.io/platform/advanced-email-security/",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-email-phish-sandbox": {
        level: "full",
        architectureNote: {
          tr: "API tabanlı satır içi BEC tespiti, özyinelemeli içerik paket açma ve yönetilen olay müdahale triyajı sunar.",
          en: "Delivers API-native BEC detection, recursive dynamic payload analysis, and automated incident triage.",
        },
        citationUrl: "https://perception-point.io/platform/",
      },
    },
  },
  {
    id: "broadcom-symantec-endpoint",
    vendor: "Broadcom (Symantec)",
    productName: "Symantec Endpoint Security Complete (SES)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 6.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Saldırı yüzeyi azaltma, Active Directory tehdit savunması ve bulut/hibrit EDR yeteneklerine sahip kurumsal uç nokta koruma platformu.",
      en: "Enterprise endpoint protection platform combining attack surface reduction, Active Directory defense, and EDR.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 / Defender Suite geçişlerinde Windows ve macOS uç noktalarında Defender for Endpoint P2 ile doğrudan konsolide edilerek ajan karmaşası azaltılır.",
      en: "Prime consolidation target into native Microsoft Defender for Endpoint P2 during M365 E5 / Defender Suite renewals.",
    },
    officialUrl: "https://www.broadcom.com/products/cybersecurity/endpoint",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Uyarlanabilir koruma, Active Directory yanal hareket engelleme ve uç nokta tespit/müdahale (EDR) kontrolleri sağlar.",
          en: "Provides adaptive endpoint protection, Active Directory lateral-movement defense, and enterprise EDR telemetry.",
        },
        citationUrl: "https://www.broadcom.com/products/cybersecurity/endpoint",
      },
    },
  },
  {
    id: "cybereason-edr",
    vendor: "Cybereason",
    productName: "Cybereason Defense Platform (NGAV & EDR)",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 7.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Operasyon merkezli saldırı korelasyonu (MalOp), fidye yazılımı önleme ve davranışsal EDR/XDR sunan uç nokta güvenlik platformu.",
      en: "Operation-centric endpoint prevention and EDR platform correlating multi-stage attacks into unified MalOp timelines.",
    },
    partnerPitchBrief: {
      tr: "Defender for Endpoint P2 + Defender XDR birleşik sinyal korelasyonu ile M365 E5 yenilemelerinde tek ajana indirgenebilir.",
      en: "Consolidates cleanly into Microsoft Defender for Endpoint P2 and unified Defender XDR incident correlation.",
    },
    officialUrl: "https://www.cybereason.com/platform/endpoint-detection-response-edr",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Davranışsal fidye yazılımı engelleme, MalOp saldırı zinciri korelasyonu ve uzaktan uç nokta izolasyonu sağlar.",
          en: "Delivers behavioral anti-ransomware prevention, MalOp attack-chain correlation, and remote host isolation.",
        },
        citationUrl: "https://www.cybereason.com/platform/endpoint-prevention",
      },
    },
  },
  {
    id: "withsecure-elements",
    vendor: "WithSecure",
    productName: "WithSecure Elements Endpoint Protection & EDR",
    category: "endpoint_security",
    relationship: "replaces",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Avrupa veri egemenliği odaklı bulut tabanlı EPP, uygulama kontrolü, zafiyet yönetimi ve EDR/XDR platformu.",
      en: "European cloud-native endpoint protection, patch/vulnerability management, and behavioral EDR platform.",
    },
    partnerPitchBrief: {
      tr: "M365 Business Premium (Defender for Business) veya M365 E5 (Defender for Endpoint P2) ile doğrudan konsolide edilebilir.",
      en: "Direct consolidation candidate into Defender for Business or Defender for Endpoint P2 across Windows and macOS fleets.",
    },
    officialUrl: "https://www.withsecure.com/en/solutions/software-and-services/elements-endpoint-detection-and-response",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Derin davranışsal analiz (DeepGuard), otomatik geri alma ve bulut tabanlı EDR olay incelemesi sunar.",
          en: "Provides DeepGuard behavioral exploit blocking, automated rollback, and cloud-managed EDR investigation.",
        },
        citationUrl: "https://support.withsecure.com/userguides/withsecure.html",
      },
    },
  },
  {
    id: "elastic-security-xdr",
    vendor: "Elastic",
    productName: "Elastic Security for Endpoint & XDR",
    category: "endpoint_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 8.0,
    overlapsM365Suite: "defender-suite",
    summary: {
      tr: "Açık kurallara dayalı Elastic Agent uç nokta zararlı yazılım/fidye yazılımı önleme, EDR telemetrisi ve yapay zekâ destekli XDR/SIEM analitiği.",
      en: "Unified Elastic Agent endpoint prevention, EDR telemetry, and search-powered XDR/SIEM analytics.",
    },
    partnerPitchBrief: {
      tr: "Uç nokta EPP/EDR ajanı Defender for Endpoint P2 ile konsolide edilirken, merkezi log analitiği senaryoları hibrit değerlendirilebilir.",
      en: "Overlaps Defender for Endpoint P2 on host prevention and EDR while serving open search-based SOC analytics.",
    },
    officialUrl: "https://www.elastic.co/security/xdr",
    lastVerified: "2026-12-08",
    capabilities: {
      "sec-edr-xdr": {
        level: "full",
        architectureNote: {
          tr: "Çekirdek düzeyinde fidye yazılımı/bellek istismarı koruması ve açık tespit kurallarıyla XDR avcılığı sağlar.",
          en: "Delivers host malware/ransomware prevention, memory exploit defense, and open-rule XDR threat hunting.",
        },
        citationUrl: "https://www.elastic.co/security",
      },
    },
  },
  {
    id: "bigid-dspm",
    vendor: "BigID",
    productName: "BigID Data Security Posture Management (DSPM) & AI Governance",
    category: "purview_data_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 12.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Çoklu bulut, veri gölleri, SaaS ve yapay zekâ eğitim boru hatlarında hassas veri keşfi, sınıflandırma, gizlilik ve DSPM platformu.",
      en: "Enterprise sensitive data discovery, classification, privacy automation, and multi-cloud DSPM for data and AI.",
    },
    partnerPitchBrief: {
      tr: "BigID keşif etiketlerini Microsoft Purview duyarlılık etiketleriyle eşitleyerek heterojen veri ambarları ile M365 Copilot yönetişimini köprüler.",
      en: "Complements Microsoft Purview by syncing external multi-cloud data discovery into Purview MPIP sensitivity labels.",
    },
    officialUrl: "https://docs.bigid.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Çoklu bulut DSPM ve AI veri envanterinde derindir; Office/Teams içi yerel Copilot etiket zorlaması Purview gerektirir.",
          en: "Strong multi-cloud DSPM and AI data discovery; native in-app M365 Copilot MPIP enforcement requires Purview.",
        },
        citationUrl: "https://docs.bigid.com/docs/overview",
      },
    },
  },
  {
    id: "thales-ciphertrust-dsp",
    vendor: "Thales",
    productName: "Thales CipherTrust Data Security Platform",
    category: "purview_data_security",
    relationship: "integrates_enhances",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Veri keşfi/sınıflandırma, kurumsal şifreleme, tokenizasyon ve HSM tabanlı çoklu bulut anahtar yönetimi (DKE/BYOK) platformu.",
      en: "Data discovery, classification, tokenization, and HSM-backed enterprise key management (BYOK/HYOK/DKE) platform.",
    },
    partnerPitchBrief: {
      tr: "M365 E5 / Purview Suite Çift Anahtarlı Şifreleme (Double Key Encryption) için donanım HSM saklama katmanı olarak Purview'u güçlendirir.",
      en: "Integrates with Microsoft Purview Double Key Encryption (DKE) and Customer Key for sovereign HSM key custody.",
    },
    officialUrl: "https://cpl.thalesgroup.com/encryption/data-discovery-and-classification",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "HSM tabanlı DKE anahtar kontrolü ve veri keşfi sağlar; M365 yerel DLP ve Copilot yönetişimi Purview ile çalışır.",
          en: "Provides HSM-backed DKE key custody and discovery while relying on Purview for native M365 DLP and Copilot controls.",
        },
        citationUrl: "https://cpl.thalesgroup.com/encryption",
      },
    },
  },
  {
    id: "ibm-guardium-dsp",
    vendor: "IBM",
    productName: "IBM Guardium Data Security Center (DSPM & Encryption)",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 12.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Veritabanı etkinlik izleme (DAM), bulut DSPM, kuantum-güvenli kriptografi yönetimi ve yapay zekâ güvenlik yönetişimi platformu.",
      en: "Unified data security platform spanning database activity monitoring (DAM), cloud DSPM, and AI data governance.",
    },
    partnerPitchBrief: {
      tr: "Yapılandırılmış veritabanı denetiminde tamamlayıcıdır; M365 dosya, e-posta, Teams ve uç nokta DLP katmanı Purview Suite ile karşılanır.",
      en: "Specializes in structured database auditing and multi-cloud DSPM, whereas M365 document/Teams/endpoint DLP belongs in Purview.",
    },
    officialUrl: "https://www.ibm.com/products/guardium-data-security-center",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-onprem-network-ocr": {
        level: "full",
        architectureNote: {
          tr: "Kurumsal ilişkisel veritabanları ve hibrit veri depolarında gerçek zamanlı etkinlik izleme ve maskeleme sunar.",
          en: "Delivers real-time database activity monitoring, auditing, and dynamic masking across hybrid data stores.",
        },
        citationUrl: "https://www.ibm.com/products/guardium-data-protection",
      },
    },
  },
  {
    id: "cyberhaven-ddr",
    vendor: "Cyberhaven",
    productName: "Cyberhaven Data Detection & Response (DDR) & Lineage DLP",
    category: "purview_data_security",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 11.0,
    overlapsM365Suite: "purview-suite",
    summary: {
      tr: "Veri soykütüğü (data lineage) grafiği tabanlı uç nokta DLP, içeriden gelen risk tespiti ve gölge yapay zekâ (Shadow AI) veri sızıntısı önleme platformu.",
      en: "Data-lineage-driven endpoint DLP, insider risk DDR, and Shadow AI prompt exfiltration prevention platform.",
    },
    partnerPitchBrief: {
      tr: "Tarayıcı ve uç nokta veri sızıntısı kontrolleri Purview Endpoint DLP + Insider Risk Management ile konsolidasyon açısından karşılaştırılmalıdır.",
      en: "Overlaps Microsoft Purview Endpoint DLP, Insider Risk Management, and browser AI prompt DLP controls.",
    },
    officialUrl: "https://www.cyberhaven.com/product/data-loss-prevention",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-teams-endpoint": {
        level: "full",
        architectureNote: {
          tr: "Uç nokta ve tarayıcılar üzerinde uçtan uca veri soykütüğü takibiyle hassas dosya ve GenAI yüklemelerini engeller.",
          en: "Tracks end-to-end file lineage on endpoints and browsers to block unauthorized cloud and GenAI uploads.",
        },
        citationUrl: "https://www.cyberhaven.com/product/dspm",
      },
    },
  },
  {
    id: "iboss-zero-trust-sse",
    vendor: "iboss",
    productName: "iboss Zero Trust Security Service Edge (SSE)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 10.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Konteynerize bulut ağ geçitleri üzerinden ZTNA, güvenli web ağ geçidi (SWG), CASB, tarayıcı izolasyonu ve satır içi DLP sunan SSE platformu.",
      en: "Containerized cloud Security Service Edge delivering ZTNA, SWG, CASB, browser isolation, and inline cloud DLP.",
    },
    partnerPitchBrief: {
      tr: "Özel uygulama ZTNA ve M365 trafik profili katmanları Microsoft Entra Suite (Global Secure Access) ile konsolidasyon potansiyeli taşır.",
      en: "Overlaps Microsoft Entra Suite (Internet Access & Private Access) on ZTNA and identity-centric web filtering.",
    },
    officialUrl: "https://www.iboss.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Konteynerize ZTNA, SWG, CASB ve uzak tarayıcı izolasyonu ile sıfır güven ağ erişimi sağlar.",
          en: "Provides containerized ZTNA, SWG, CASB, and remote browser isolation for hybrid workforces.",
        },
        citationUrl: "https://www.iboss.com/platform/",
      },
    },
  },
  {
    id: "cato-sase-cloud",
    vendor: "Cato Networks",
    productName: "Cato SASE Cloud & SSE 360",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 12.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Tek geçişli bulut omurgası üzerinde SD-WAN, ZTNA, SWG, CASB/DLP ve FWaaS yeteneklerini birleştiren yakınsanmış SASE/SSE platformu.",
      en: "Single-vendor converged SASE and SSE 360 cloud backbone unifying ZTNA, SWG, CASB/DLP, FWaaS, and SD-WAN.",
    },
    partnerPitchBrief: {
      tr: "Şube SD-WAN omurgasında tamamlayıcıdır; kullanıcı bazlı ZTNA ve internet filtreleme katmanı Entra Suite ile kesişir.",
      en: "Complements M365 on physical branch SD-WAN while overlapping Entra Suite Global Secure Access on user ZTNA and SWG.",
    },
    officialUrl: "https://www.catonetworks.com/sase/sse-360/",
    lastVerified: "2026-12-08",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Küresel PoP omurgası üzerinde birleşik ZTNA, SWG, CASB ve satır içi ağ tehdit önleme sunar.",
          en: "Delivers unified ZTNA, SWG, CASB, and inline threat prevention over a converged global SASE backbone.",
        },
        citationUrl: "https://www.catonetworks.com/sase/ztna/",
      },
    },
  },
  {
    id: "one-identity-manager",
    vendor: "One Identity",
    productName: "One Identity Manager & Active Roles (IGA / IAM)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 8.5,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Hibrit Active Directory, Entra ID, SAP ve kurumsal uygulamalar genelinde kimlik yönetişimi (IGA), erişim sertifikasyonu ve ayrıcalıklı yönetim platformu.",
      en: "Hybrid Active Directory and cloud Identity Governance and Administration (IGA), lifecycle provisioning, and access certification.",
    },
    partnerPitchBrief: {
      tr: "Standart yaşam döngüsü iş akışları ve erişim incelemeleri Entra ID Governance (Entra Suite) ile konsolide edilebilir; karmaşık on-prem AD/SAP kuralları hibrit kalabilir.",
      en: "Routine lifecycle workflows and access reviews overlap Entra ID Governance, while deep legacy AD/SAP rules may coexist.",
    },
    officialUrl: "https://docs.oneidentity.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Rol tabanlı kimlik yaşam döngüsü otomasyonu, görevler ayrılığı (SoD) denetimi ve hibrit AD/M365 yönetişimi sağlar.",
          en: "Provides role-based identity lifecycle governance, SoD policy checks, and hybrid Active Directory / M365 management.",
        },
        citationUrl: "https://docs.oneidentity.com/bundle/one-identity-manager_overview_9.2/page/sources/overview/m365ov.htm",
      },
    },
  },
  {
    id: "rsa-id-plus",
    vendor: "RSA",
    productName: "RSA ID Plus & SecurID Workforce Access",
    category: "identity_zero_trust",
    relationship: "replaces",
    indicativePriceUsd: 6.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Donanım/yazılım FIDO2 parola-sız kimlik doğrulama, donanım tokenları, risk tabanlı MFA ve hibrit kurumsal SSO erişim platformu.",
      en: "Phishing-resistant FIDO2 passwordless authentication, hardware tokens, risk-based MFA, and hybrid workforce SSO.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5 kapsamındaki Microsoft Entra ID FIDO2 passkey, Authenticator ve Koşullu Erişim ile donanım token/MFA maliyetleri konsolide edilebilir.",
      en: "Consolidation candidate into Microsoft Entra ID FIDO2 passkeys, phishing-resistant MFA, and Conditional Access.",
    },
    officialUrl: "https://www.rsa.com/products/id-plus/",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "FIDO2 donanım anahtarları, SecurID tokenları ve risk tabanlı koşullu erişim politikalarıyla çok faktörlü doğrulama sunar.",
          en: "Delivers FIDO2 hardware credentials, SecurID tokens, and risk-adaptive multi-factor workforce authentication.",
        },
        citationUrl: "https://www.rsa.com/products/securid/",
      },
    },
  },
  {
    id: "ibm-verify-identity",
    vendor: "IBM",
    productName: "IBM Security Verify (IAM & Identity Governance)",
    category: "identity_zero_trust",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 7.5,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Kurumsal çok faktörlü kimlik doğrulama, SSO, uyarlanabilir erişim ve hibrit kurumsal sistemler için IGA kimlik yönetişimi paketi.",
      en: "Enterprise workforce SSO, adaptive MFA, and hybrid Identity Governance and Administration (IGA) suite.",
    },
    partnerPitchBrief: {
      tr: "Bulut SSO/MFA ve erişim incelemeleri Microsoft Entra ID P1/P2 ve Entra ID Governance içine konsolide edilerek çift IdP maliyeti önlenir.",
      en: "Workforce SSO, adaptive MFA, and access reviews consolidate into Microsoft Entra ID P2 and Entra Suite.",
    },
    officialUrl: "https://www.ibm.com/products/verify-identity",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-entra-sso-mfa": {
        level: "full",
        architectureNote: {
          tr: "SAML/OIDC tek oturum açma, parola-sız FIDO2 doğrulama ve uyarlanabilir risk tabanlı erişim sunar.",
          en: "Provides SAML/OIDC single sign-on, FIDO2 passwordless login, and risk-based adaptive access.",
        },
        citationUrl: "https://www.ibm.com/products/verify-governance",
      },
      "iam-ztna-sse-governance": {
        level: "full",
        architectureNote: {
          tr: "Kurumsal rol madenciliği, görevler ayrılığı (SoD) ve otomatik erişim sertifikasyonu kampanyaları sağlar.",
          en: "Delivers enterprise role lifecycle management, SoD enforcement, and automated access certifications.",
        },
        citationUrl: "https://www.ibm.com/products/verify-governance",
      },
    },
  },
  {
    id: "keeper-pam",
    vendor: "Keeper Security",
    productName: "KeeperPAM Zero-Knowledge Privileged Access Management",
    category: "identity_zero_trust",
    relationship: "fills_native_gap",
    indicativePriceUsd: 8.0,
    overlapsM365Suite: "entra-suite",
    summary: {
      tr: "Sıfır bilgi (zero-knowledge) şifreli parola/sır kasası, aracısız SSH/RDP ayrıcalıklı oturum kaydı ve otomatik kimlik bilgisi rotasyonu.",
      en: "Zero-knowledge encrypted privileged credential vault, agentless SSH/RDP session recording, and automated secret rotation.",
    },
    partnerPitchBrief: {
      tr: "Entra PIM bulut yönetici rollerinde JIT sağlarken, KeeperPAM paylaşımlı sunucu/veritabanı parola kasası ve SSH/RDP oturum kaydı boşluğunu doldurur.",
      en: "Fills non-M365 infrastructure credential vaulting, secret rotation, and SSH/RDP session recording alongside Entra PIM.",
    },
    officialUrl: "https://docs.keeper.io/en/keeperpam",
    lastVerified: "2026-12-08",
    capabilities: {
      "iam-ztna-sse-governance": {
        level: "partial",
        architectureNote: {
          tr: "Sıfır bilgi şifreli sır kasası ve ayrıcalıklı oturum izolasyonu sağlar; M365 bulut ZTNA/IGA için Entra Suite ile birlikte çalışır.",
          en: "Provides zero-knowledge credential vaulting and session recording while pairing with Entra ID for M365 identity governance.",
        },
        citationUrl: "https://www.keepersecurity.com/privileged-access-management/",
      },
    },
  },
  {
    id: "absolute-secure-endpoint",
    vendor: "Absolute Security",
    productName: "Absolute Secure Endpoint & Application Persistence",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 5.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "BIOS/firmware düzeyinde yerleşik kalıcılıkla (Persistence) silinse bile Microsoft Intune ve güvenlik ajanlarını otomatik onaran otonom uç nokta dayanıklılık platformu.",
      en: "Firmware-embedded endpoint resilience platform delivering self-healing persistence for UEM/EDR agents, asset intelligence, and remote freeze/wipe.",
    },
    partnerPitchBrief: {
      tr: "OEM BIOS seviyesinde Intune ve Defender ajanlarının devre dışı bırakılmasını önleyip kendi kendini onarmasını sağlayarak Microsoft Intune'u tamamlar.",
      en: "Complements Microsoft Intune and Defender by enforcing firmware-level self-healing agent persistence and offline device freeze.",
    },
    officialUrl: "https://www.absolute.com/platform/application-persistence/",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-intune-mdm": {
        level: "partial",
        architectureNote: {
          tr: "BIOS düzeyinde ajan kendi kendini onarma, donanım envanteri ve uzaktan kilitleme/silme ile UEM katmanını güçlendirir.",
          en: "Enhances UEM with firmware-embedded agent self-healing, tamper-proof telemetry, and remote device freeze/wipe.",
        },
        citationUrl: "https://www.absolute.com/platform/",
      },
    },
  },
  {
    id: "soti-mobicontrol",
    vendor: "SOTI",
    productName: "SOTI ONE & MobiControl Enterprise Mobility / IoT UEM",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 5.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Endüstriyel el terminalleri, barkod okuyucular, dayanıklı (rugged) Android/Linux cihazlar, kiosklar ve saha filoları için uzmanlaşmış UEM ve uzaktan destek platformu.",
      en: "Enterprise UEM and remote diagnostics platform purpose-built for rugged handhelds, warehouse scanners, kiosks, and frontline mobility.",
    },
    partnerPitchBrief: {
      tr: "Standart kurumsal iOS/Android/Windows yönetimi Intune içine konsolide edilirken, özel Zebra/endüstriyel IoT yazıcı ve el terminali filolarında hibrit korunabilir.",
      en: "Knowledge-worker iOS/Android/Windows devices consolidate into Intune, while specialized rugged warehouse/IoT hardware may retain SOTI.",
    },
    officialUrl: "https://soti.net/products/soti-mobicontrol/",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Android Enterprise, iOS, Windows ve Linux/endüstriyel cihazlar için kiosk kilitleme ve OTA politika dağıtımı sunar.",
          en: "Delivers multi-OS MDM, rugged kiosk lockdown, and over-the-air package provisioning.",
        },
        citationUrl: "https://soti.net/mc/help/v2024.0/en/start.html",
      },
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Canlı uzaktan ekran kontrolü ve batarya/cihaz sağlığı telemetrisi sağlar.",
          en: "Provides live remote control diagnostics and smart battery/hardware health analytics for field fleets.",
        },
        citationUrl: "https://soti.net/mc/help/v2024.0/en/start.html",
      },
    },
  },
  {
    id: "hexnode-uem",
    vendor: "Hexnode",
    productName: "Hexnode Unified Endpoint Management (UEM)",
    category: "endpoint_uem_remote",
    relationship: "replaces",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Windows, macOS, iOS, Android ve tvOS cihazlar için bulut tabanlı MDM/UEM, çoklu uygulama kiosk modu ve uyumluluk otomasyonu.",
      en: "Cloud-based Unified Endpoint Management supporting Windows, macOS, iOS, Android, kiosk lockdown, and compliance policies.",
    },
    partnerPitchBrief: {
      tr: "M365 Business Premium veya M365 E3/E5 lisanslarında yerleşik gelen Microsoft Intune P1 ile doğrudan konsolide edilerek çift MDM maliyeti kaldırılır.",
      en: "Direct consolidation candidate into Microsoft Intune Plan 1 already bundled in M365 Business Premium, E3, and E5.",
    },
    officialUrl: "https://www.hexnode.com/uem/",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Merkezi cihaz kaydı, uygulama dağıtımı, yama politikaları ve çoklu platform kiosk yönetimi sağlar.",
          en: "Provides zero-touch device enrollment, app deployment, OS patch policies, and multi-platform kiosk management.",
        },
        citationUrl: "https://www.hexnode.com/mobile-device-management/help/",
      },
    },
  },
  {
    id: "kaseya-vsa",
    vendor: "Kaseya",
    productName: "Kaseya VSA 10 Autonomous RMM & Endpoint Management",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Sunucu ve iş istasyonları için uzaktan izleme/yönetim (RMM), üçüncü parti yama otomasyonu, betik çalıştırma ve uzaktan kontrol platformu.",
      en: "Remote monitoring and management (RMM), automated OS/third-party patching, scripting orchestration, and remote control across workstations and servers.",
    },
    partnerPitchBrief: {
      tr: "Son kullanıcı Windows/macOS cihaz yönetimi ve uzak yardım Microsoft Intune + Intune Suite (Remote Help / Enterprise App Management) ile konsolide edilebilir.",
      en: "End-user PC patching, app cataloging, and remote support overlap Microsoft Intune + Intune Suite, while server RMM remains distinct.",
    },
    officialUrl: "https://www.kaseya.com/products/vsa/",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Otomatik işletim sistemi ve 3. parti uygulama yaması, envanter keşfi ve politika otomasyonu sunar.",
          en: "Delivers automated OS and third-party software patching, asset discovery, and policy automation.",
        },
        citationUrl: "https://help.vsa10.kaseya.com/help/Content/0-Home/Home.htm",
      },
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Tek tıkla uzaktan masaüstü kontrolü ve arka plan sorun giderme araçları içerir.",
          en: "Includes live remote desktop control and background PowerShell/terminal remediation without interrupting users.",
        },
        citationUrl: "https://help.vsa10.kaseya.com/help/Content/0-Home/Home.htm",
      },
    },
  },
  {
    id: "nable-uem",
    vendor: "N-able",
    productName: "N-able N-central & N-sight Unified Endpoint Management",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 4.5,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Dağıtık BT ekipleri ve kurumsal ortamlar için birleşik RMM, yama yönetimi, Microsoft Intune entegrasyonu ve hızlı uzaktan destek platformu.",
      en: "Unified RMM, automated patch management, remote access, and multi-tenant endpoint automation platform.",
    },
    partnerPitchBrief: {
      tr: "Kullanıcı bilgisayarlarında Intune P1 + Intune Suite ile büyük ölçüde örtüşür; sunucu ve ağ cihazı izleme katmanında tamamlayıcıdır.",
      en: "Overlaps Microsoft Intune and Intune Suite on workstation management and remote help while extending RMM to servers and network gear.",
    },
    officialUrl: "https://www.n-able.com/products/n-sight-rmm",
    lastVerified: "2026-12-08",
    capabilities: {
      "core-intune-mdm": {
        level: "full",
        architectureNote: {
          tr: "Merkezi yama otomasyonu, betik tabanlı yapılandırma ve Intune eş-yönetim görünürlüğü sağlar.",
          en: "Provides centralized patch automation, scripted configuration drift remediation, and endpoint monitoring.",
        },
        citationUrl: "https://www.n-able.com/products/n-central-rmm",
      },
    },
  },
  {
    id: "nexthink-infinity",
    vendor: "Nexthink",
    productName: "Nexthink Infinity Digital Employee Experience (DEX)",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 6.0,
    overlapsM365Suite: "intune-suite",
    summary: {
      tr: "Gerçek zamanlı uç nokta/uygulama performans telemetrisi, çalışan memnuniyet analizi ve kendi kendini iyileştiren (self-healing) DEX otomasyon platformu.",
      en: "Digital Employee Experience (DEX) platform combining real-time endpoint/app experience telemetry, sentiment campaigns, and automated remediation.",
    },
    partnerPitchBrief: {
      tr: "Temel önyükleme/uygulama sağlığı analitiğinde Intune Suite (Advanced Analytics) ile kesişir; derin SaaS/ağ DEX ve çalışan geri bildiriminde Intune'u zenginleştirir.",
      en: "Overlaps Intune Advanced Analytics on baseline device health while adding deep cross-SaaS DEX diagnostics and employee sentiment workflows.",
    },
    officialUrl: "https://www.nexthink.com/platform",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Gerçek zamanlı dijital çalışan deneyimi (DEX) puanlaması ve otomatik sorun giderme akışları sunar; MDM kaydı için Intune ile birlikte çalışır.",
          en: "Delivers real-time DEX scoring and automated endpoint self-healing alongside Microsoft Intune MDM.",
        },
        citationUrl: "https://docs.nexthink.com/",
      },
    },
  },
  {
    id: "aws-workspaces",
    vendor: "Amazon Web Services",
    productName: "Amazon WorkSpaces Family (Cloud DaaS & VDI)",
    category: "endpoint_uem_remote",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 35.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Kalıcı (WorkSpaces Personal) ve havuzlanmış (WorkSpaces Pools) sanal masaüstleri ile güvenli tarayıcı akışı sunan AWS bulut DaaS platformu.",
      en: "Managed cloud Desktop-as-a-Service (DaaS) offering persistent virtual desktops and non-persistent pooled sessions on AWS.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5 paylaşımlı bilgisayar aktivasyonu ve Windows 365 / Azure Virtual Desktop mimarileriyle bulut VDI katmanında doğrudan karşılaştırılır.",
      en: "Competes with Windows 365 Cloud PC and Azure Virtual Desktop while requiring eligible M365 Shared Computer Activation licensing rules.",
    },
    officialUrl: "https://docs.aws.amazon.com/workspaces/latest/adminguide/amazon-workspaces.html",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Kalıcı ve havuzlanmış bulut masaüstü (DaaS) akışı sağlar; Microsoft 365 Apps ve Intune politikaları sanal masaüstü içinde uygulanır.",
          en: "Provides persistent and pooled cloud virtual desktops where M365 Apps and Intune policies run inside the guest OS.",
        },
        citationUrl: "https://docs.aws.amazon.com/workspaces/latest/adminguide/workspaces-pools.html",
      },
    },
  },
  {
    id: "parallels-ras",
    vendor: "Parallels",
    productName: "Parallels RAS & DaaS (Virtual Apps & Desktops)",
    category: "endpoint_uem_remote",
    relationship: "integrates_enhances",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Azure Virtual Desktop, şirket içi hipervizörler ve hibrit bulut üzerinde sanal uygulama yayınlama ve çoklu oturum VDI/DaaS orkestrasyon platformu.",
      en: "Hybrid application publishing and VDI/DaaS delivery platform integrating natively with Azure Virtual Desktop and on-prem hypervisors.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5 Windows Enterprise çoklu oturum hakları ve Azure Virtual Desktop üzerinde hibrit VDI yönetimini sadeleştirir.",
      en: "Integrates directly with Azure Virtual Desktop and M365 E3/E5 multi-session Windows rights for hybrid VDI delivery.",
    },
    officialUrl: "https://www.parallels.com/products/ras/",
    lastVerified: "2026-12-08",
    capabilities: {
      "uem-mdm-remote-apple": {
        level: "partial",
        architectureNote: {
          tr: "Çoklu oturum sanal masaüstü ve uygulama yayınlama orkestrasyonu sunar; MDM/UEM katmanı Intune ile yönetilir.",
          en: "Delivers multi-session virtual desktop and application streaming while pairing with Intune for endpoint compliance.",
        },
        citationUrl: "https://www.parallels.com/products/ras/remote-application-server/",
      },
    },
  },
  {
    id: "vonage-business-comms",
    vendor: "Vonage (Ericsson)",
    productName: "Vonage Business Communications & Contact Center",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 19.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Küresel bulut santral (UCaaS), Microsoft Teams ses entegrasyonu, programlanabilir iletişim API'leri ve bulut çağrı merkezi platformu.",
      en: "Cloud PBX telephony, Microsoft Teams voice connector, programmable communications, and integrated cloud contact center.",
    },
    partnerPitchBrief: {
      tr: "Kurum içi kurumsal telefon (PSTN/PBX) koltukları M365 E5 içindeki Microsoft Teams Phone Standard ile konsolide edilerek ayrı UCaaS faturası düşürülebilir.",
      en: "Internal workforce telephony consolidates into Microsoft Teams Phone bundled in M365 E5, with optional Operator Connect/Direct Routing.",
    },
    officialUrl: "https://www.vonage.com/unified-communications/features/",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Küresel PSTN arama, IVR kuyrukları, çağrı kaydı ve Microsoft Teams telefon entegrasyonu sağlar.",
          en: "Provides global PSTN cloud PBX calling, auto-attendant IVRs, call recording, and Microsoft Teams telephony integration.",
        },
        citationUrl: "https://www.vonage.com/unified-communications/",
      },
    },
  },
  {
    id: "wildix-ucaas",
    vendor: "Wildix",
    productName: "Wildix WebRTC Cloud PBX & x-bees UCaaS",
    category: "voice_telephony",
    relationship: "replaces",
    indicativePriceUsd: 18.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Tarayıcı tabanlı güvenli WebRTC bulut santral, satış odaklı iletişim iş akışları ve Microsoft Teams ses entegrasyonu sunan UCaaS platformu.",
      en: "Browser-native WebRTC cloud PBX, sales communication workflows, and Microsoft Teams voice integration platform.",
    },
    partnerPitchBrief: {
      tr: "Standart kurumsal santral ve dahili sesli iletişim ihtiyaçları M365 E5 kapsamındaki Teams Phone Standard ile tek istemcide birleştirilebilir.",
      en: "Consolidates standard enterprise cloud PBX seats into Microsoft Teams Phone included with M365 E5.",
    },
    officialUrl: "https://www.wildix.com/product/",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "WebRTC tabanlı bulut PBX, SIP trunk yönlendirme, çağrı kuyrukları ve Teams entegrasyonu sunar.",
          en: "Delivers WebRTC cloud PBX telephony, SIP trunking, call queues, and Microsoft Teams presence/voice integration.",
        },
        citationUrl: "https://wildix.atlassian.net/wiki/spaces/DOC/overview",
      },
    },
  },
  {
    id: "nice-cxone",
    vendor: "NiCE",
    productName: "NiCE CXone Mpower Cloud Contact Center (CCaaS)",
    category: "voice_telephony",
    relationship: "integrates_enhances",
    indicativePriceUsd: 75.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Çok kanallı müşteri hizmetleri yönlendirme (ACD), iş gücü optimizasyonu (WEM), kalite analitiği ve üretken AI ajanlarına sahip kurumsal CCaaS lideri.",
      en: "Enterprise CCaaS platform delivering omnichannel routing, Workforce Engagement Management (WEM), AI self-service, and Teams Phone integration.",
    },
    partnerPitchBrief: {
      tr: "Arka ofis çalışanları M365 E5 Teams Phone üzerinde kalırken, müşteri hizmetleri temsilcilerinde sertifikalı Teams CCaaS entegrasyonuyla boşluk doldurur.",
      en: "Pairs certified omnichannel CCaaS and WEM for contact-center agents with Microsoft Teams Phone for enterprise knowledge workers.",
    },
    officialUrl: "https://www.nice.com/products/cxone",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Sertifikalı Microsoft Teams Phone entegrasyonu, çok kanallı ACD yönlendirme, çağrı kaydı ve WEM analitiği sağlar.",
          en: "Provides certified Microsoft Teams Phone integration, omnichannel ACD routing, compliance recording, and WEM.",
        },
        citationUrl: "https://help.nice-incontact.com/",
      },
    },
  },
  {
    id: "five9-intelligent-cx",
    vendor: "Five9",
    productName: "Five9 Intelligent CX Cloud Contact Center",
    category: "voice_telephony",
    relationship: "integrates_enhances",
    indicativePriceUsd: 70.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Yapay zekâ destekli sanal müşteri temsilcileri (IVA), çok kanallı iletişim merkezi ve Microsoft Teams UC-CC telefon köprüsü sunan CCaaS platformu.",
      en: "Cloud contact center platform featuring AI intelligent virtual agents (IVA), omnichannel routing, WEM, and Microsoft Teams telephony integration.",
    },
    partnerPitchBrief: {
      tr: "Kurum geneli dahili telefon ihtiyacı Teams Phone ile karşılanırken, yoğun çağrı merkezi operasyonlarında Teams sertifikalı CCaaS katmanı olarak konumlanır.",
      en: "Complements Microsoft Teams Phone enterprise telephony with specialized omnichannel CCaaS, IVA automation, and supervisor WEM.",
    },
    officialUrl: "https://www.five9.com/products",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Microsoft Teams Direct Routing / UC adaptörü ile birleşik rehber, durum bilgisi ve çok kanallı çağrı merkezi sunar.",
          en: "Delivers Microsoft Teams UC-CC directory/presence sync, Direct Routing voice, and omnichannel contact center queues.",
        },
        citationUrl: "https://documentation.five9.com/",
      },
    },
  },
  {
    id: "talkdesk-cx-cloud",
    vendor: "Talkdesk",
    productName: "Talkdesk CX Cloud & Ascend AI Contact Center",
    category: "voice_telephony",
    relationship: "integrates_enhances",
    indicativePriceUsd: 68.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Sektörel yapay zekâ iş akışları, gerçek zamanlı temsilci asistanı, WFM ve sertifikalı Microsoft Teams bağlayıcısı sunan bulut iletişim merkezi.",
      en: "AI-native cloud contact center offering vertical CX workflows, real-time agent assist, WFM, and certified Microsoft Teams integration.",
    },
    partnerPitchBrief: {
      tr: "Standart ofis kullanıcılarında pahalı CCaaS koltukları yerine M365 E5 Teams Phone kullanılırken, müşteri temsilcileri Teams bağlayıcısıyla entegre çalışır.",
      en: "Optimizes licensing by keeping office staff on M365 E5 Teams Phone while bridging dedicated CX agents via Talkdesk for Microsoft Teams.",
    },
    officialUrl: "https://www.talkdesk.com/cloud-contact-center/integrations/microsoft-teams/",
    lastVerified: "2026-12-08",
    capabilities: {
      "voice-cloud-pbx": {
        level: "full",
        architectureNote: {
          tr: "Microsoft Teams içinde gömülü çağrı merkezi kontrolleri, çift yönlü durum eşitleme ve çok kanallı yönlendirme sağlar.",
          en: "Provides embedded Microsoft Teams contact center controls, bidirectional presence sync, and omnichannel routing.",
        },
        citationUrl: "https://www.talkdesk.com/cloud-contact-center/",
      },
    },
  },
  {
    id: "aws-quicksight",
    vendor: "Amazon Web Services",
    productName: "Amazon QuickSight Enterprise & Amazon Q in QuickSight",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 24.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "AWS veri kaynaklarına yerel bağlı, sunucusuz ölçeklenen kurumsal BI panoları, sayfalandırılmış raporlar ve doğal dilde üretken BI (Amazon Q) platformu.",
      en: "Serverless cloud business intelligence with SPICE in-memory acceleration, paginated reports, and generative BI via Amazon Q.",
    },
    partnerPitchBrief: {
      tr: "Kurumsal yönetim panoları ve Excel/Teams bağlantılı raporlama katmanı M365 E5 içinde yerleşik gelen Power BI Pro ile konsolide edilebilir.",
      en: "Overlaps Power BI Pro bundled in M365 E5 for corporate dashboards, row-level security, and natural-language Q&A.",
    },
    officialUrl: "https://docs.aws.amazon.com/quicksight/latest/user/welcome.html",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "SPICE bellek içi motoru, satır düzeyinde güvenlik (RLS) ve doğal dilde üretken BI panoları sunar.",
          en: "Delivers SPICE in-memory analytics, row-level security (RLS), paginated reporting, and generative BI authoring.",
        },
        citationUrl: "https://docs.aws.amazon.com/quicksight/latest/user/quicksight-q.html",
      },
    },
  },
  {
    id: "databricks-ai-bi",
    vendor: "Databricks",
    productName: "Databricks AI/BI Dashboards & Genie",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 20.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Unity Catalog yönetişimi altında doğrudan Lakehouse üzerinde çalışan düşük gecikmeli AI/BI panoları ve konuşma tabanlı Genie analitik asistanı.",
      en: "Lakehouse-native AI/BI Dashboards and conversational Genie spaces governed by Databricks Unity Catalog.",
    },
    partnerPitchBrief: {
      tr: "Databricks Lakehouse aynı zamanda Power BI DirectQuery/Direct Lake ile doğrudan entegre çalıştığından M365 E5 Power BI Pro ile güçlü hibrit mimari kurar.",
      en: "Coexists natively with M365 E5 Power BI Pro via DirectQuery connectors while offering Lakehouse-native Genie exploration.",
    },
    officialUrl: "https://docs.databricks.com/en/ai-bi/index.html",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "Unity Catalog izinlerini devralan etkileşimli AI/BI panoları ve doğal dilde Genie veri sorgulama sağlar.",
          en: "Provides interactive AI/BI dashboards and conversational Genie analytics inheriting Unity Catalog permissions.",
        },
        citationUrl: "https://www.databricks.com/product/ai-bi",
      },
    },
  },
  {
    id: "sigma-computing-bi",
    vendor: "Sigma Computing",
    productName: "Sigma Cloud Spreadsheet BI & AI Analytics",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 25.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Bulut veri ambarları üzerinde canlı hesap tablosu (spreadsheet) arayüzü, veri geri yazma (writeback) ve yapay zekâ destekli kurumsal BI platformu.",
      en: "Spreadsheet-native cloud BI platform running live queries, writeback apps, and AI analytics directly on cloud data warehouses.",
    },
    partnerPitchBrief: {
      tr: "Excel canlı veri bağlantıları ve M365 E5 içindeki Power BI Pro semantik modelleri ile finans/iş analisti BI lisanslarında konsolidasyon fırsatı sunar.",
      en: "Overlaps M365 E5 Power BI Pro and Excel connected semantic models for business-user analytics.",
    },
    officialUrl: "https://www.sigmacomputing.com/product",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "full",
        architectureNote: {
          tr: "Canlı veri ambarı sorgulama, hesap tablosu modelleme, geri yazma tabloları ve yönetilen BI panoları sunar.",
          en: "Delivers live cloud-warehouse spreadsheet modeling, writeback workflows, and governed BI dashboards.",
        },
        citationUrl: "https://www.sigmacomputing.com/product/ai",
      },
    },
  },
  {
    id: "automation-anywhere-360",
    vendor: "Automation Anywhere",
    productName: "Automation Anywhere Automation 360 & AI Agent Studio",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 28.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Bulut tabanlı gözetimli/gözetimsiz RPA botları, akıllı belge işleme (IDP) ve kurumsal süreç otomasyonu için AI Agent Studio platformu.",
      en: "Cloud-native enterprise RPA, Intelligent Document Processing (IDP), and AI Agent Studio orchestration platform.",
    },
    partnerPitchBrief: {
      tr: "Kişisel masaüstü ve M365 içi bulut iş akışları Power Automate ile konsolide edilirken, ağır ERP/mainframe gözetimsiz botlarında hibrit çalışabilir.",
      en: "Routine personal and M365 workflows consolidate into Power Automate, while heavy cross-ERP unattended bot farms may coexist.",
    },
    officialUrl: "https://www.automationanywhere.com/products/automation-360",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Kurumsal RPA, IDP belge çıkarımı ve süreç orkestrasyonunda derindir; kişisel M365 akışlarında Power Automate ile kesişir.",
          en: "Deep enterprise RPA and IDP orchestration; overlaps Power Automate on M365 personal and cloud workflows.",
        },
        citationUrl: "https://www.automationanywhere.com/products/ai-agent-studio",
      },
    },
  },
  {
    id: "ssc-blue-prism",
    vendor: "SS&C Blue Prism",
    productName: "SS&C Blue Prism Enterprise RPA & Process Orchestration",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Regüle finans ve kamu sektörleri için merkezi yönetişimli gözetimsiz dijital iş gücü (RPA) ve uçtan uca iş süreci orkestrasyonu.",
      en: "Centrally governed unattended RPA digital workforce and business process orchestration for regulated enterprises.",
    },
    partnerPitchBrief: {
      tr: "Kullanıcı masaüstü otomasyonları M365 içindeki Power Automate haklarıyla karşılanarak pahalı RPA lisansları yalnızca kritik arka ofis kuyruklarına daraltılabilir.",
      en: "Attended desktop and Office 365 automations shift to bundled Power Automate rights, scoping Blue Prism to regulated back-office queues.",
    },
    officialUrl: "https://www.blueprism.com/products/enterprise/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Merkezi denetimli gözetimsiz RPA kuyrukları sunar; M365 uygulama içi akışlarda Power Automate ile örtüşür.",
          en: "Provides centrally audited unattended RPA digital workers while overlapping Power Automate on desktop/M365 flows.",
        },
        citationUrl: "https://www.blueprism.com/products/",
      },
    },
  },
  {
    id: "outsystems-odc",
    vendor: "OutSystems",
    productName: "OutSystems Developer Cloud (Enterprise Low-Code / LCAP)",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 25.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Tam yaşam döngülü kurumsal düşük kodlu uygulama geliştirme (LCAP), yapay zekâ ajan orkestrasyonu ve yüksek ölçekli web/mobil uygulama platformu.",
      en: "Enterprise Low-Code Application Platform (LCAP) for mission-critical web, mobile, and AI-augmented custom applications.",
    },
    partnerPitchBrief: {
      tr: "Departman içi formlar ve SharePoint/Teams iş uygulamaları M365 yerleşik Power Apps ile çözülerek LCAP lisansları yalnızca harici müşteri uygulamalarına odaklanır.",
      en: "Internal departmental apps consolidate into M365 Power Apps, reserving OutSystems for complex customer-facing software.",
    },
    officialUrl: "https://www.outsystems.com/low-code-platform/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Kurumsal tam yığın düşük kodlu yazılım geliştirmede güçlüdür; dahili M365 formlarında Power Apps ile kesişir.",
          en: "Full-stack enterprise low-code platform; overlaps bundled M365 Power Apps for internal line-of-business apps.",
        },
        citationUrl: "https://success.outsystems.com/documentation/",
      },
    },
  },
  {
    id: "mendix-lowcode",
    vendor: "Mendix (Siemens)",
    productName: "Mendix Enterprise Low-Code Application Platform",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 22.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Görsel model tabanlı kurumsal düşük kodlu uygulama geliştirme, çoklu bulut/endüstriyel IoT entegrasyonu ve yönetişimli vatandaş geliştirici platformu.",
      en: "Model-driven enterprise Low-Code Application Platform supporting multi-cloud deployment, governance, and industrial workflows.",
    },
    partnerPitchBrief: {
      tr: "Kurum içi onay, form ve çalışan uygulamaları M365 içindeki Power Apps + Power Automate ile konsolide edilerek koltuk maliyeti optimize edilir.",
      en: "Internal workforce workflows and forms overlap M365 Power Apps & Power Automate, while industrial/multi-cloud apps coexist.",
    },
    officialUrl: "https://docs.mendix.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Görsel düşük kodlu uygulama geliştirme ve CI/CD yönetişimi sunar; M365 içi iş uygulamalarında Power Platform ile örtüşür.",
          en: "Delivers model-driven low-code app development and governance, overlapping Power Platform on internal M365 workflows.",
        },
        citationUrl: "https://www.mendix.com/platform/",
      },
    },
  },
  {
    id: "appian-platform",
    vendor: "Appian",
    productName: "Appian AI Process Platform (BPM, LCAP & RPA)",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Veri kumaşı (Data Fabric), karmaşık iş süreci yönetimi (BPM/DPA), kurumsal düşük kod, RPA ve belge yapay zekâsını birleştiren süreç otomasyon platformu.",
      en: "Unified enterprise process orchestration platform combining Data Fabric, BPM case management, low-code apps, RPA, and AI IDP.",
    },
    partnerPitchBrief: {
      tr: "Ağır vaka yönetimi (case management) senaryolarında tamamlayıcıdır; rutin departman otomasyonları M365 Power Platform içine taşınıp maliyet düşürülebilir.",
      en: "Specializes in complex regulated case orchestration while routine departmental automations consolidate into M365 Power Platform.",
    },
    officialUrl: "https://docs.appian.com/suite/help/latest/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Uçtan uca BPM vaka yönetimi, Data Fabric ve RPA orkestrasyonu sağlar; hafif iş akışlarında Power Automate ile kesişir.",
          en: "Provides enterprise BPM case orchestration, Data Fabric, and RPA, overlapping Power Automate on departmental flows.",
        },
        citationUrl: "https://appian.com/products/platform/process-automation",
      },
    },
  },
  {
    id: "servicenow-now-assist",
    vendor: "ServiceNow",
    productName: "ServiceNow Now Platform & Now Assist AI Agents",
    category: "ai_copilot_governance",
    relationship: "integrates_enhances",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-copilot",
    summary: {
      tr: "ITSM, İK ve kurumsal iş akışları üzerinde otonom ajan orkestrasyonu, AI Control Tower yönetişimi ve kurumsal bilgi sentezi sunan Now Assist platformu.",
      en: "Enterprise workflow AI assistant and AI Agent orchestrator across ITSM, HRSD, CSM, and AI Control Tower governance.",
    },
    partnerPitchBrief: {
      tr: "ServiceNow Now Assist ve Microsoft 365 Copilot çift yönlü bağlayıcılarla birlikte çalışır; Office/Teams belge üretimi M365 Copilot'ta, ITSM bilet otomasyonu ServiceNow'dadır.",
      en: "Integrates natively with Microsoft 365 Copilot connectors, pairing ServiceNow ticket/workflow agents with Office/Teams productivity.",
    },
    officialUrl: "https://docs.servicenow.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "ServiceNow iş akışları ve AI Control Tower yönetişiminde güçlüdür; SharePoint/Exchange MPIP etiketli içerik sentezi M365 Copilot gerektirir.",
          en: "Governs ServiceNow workflow agents while integrating with M365 Copilot for MPIP-protected Office/SharePoint content.",
        },
        citationUrl: "https://www.servicenow.com/docs/p/product-directory/product-directory.html",
      },
    },
  },
  {
    id: "coveo-ai-search",
    vendor: "Coveo",
    productName: "Coveo AI-Relevance & Enterprise Generative Search",
    category: "ai_copilot_governance",
    relationship: "integrates_enhances",
    indicativePriceUsd: 15.0,
    overlapsM365Suite: "m365-copilot",
    summary: {
      tr: "SharePoint, Salesforce, Confluence ve ServiceNow kaynaklarını kaynak izinlerine (ACL) saygı duyarak birleştiren kurumsal RAG ve üretken yapay zekâ arama motoru.",
      en: "Permission-trimmed enterprise AI search and RAG grounding engine indexing SharePoint, Salesforce, ServiceNow, and knowledge bases.",
    },
    partnerPitchBrief: {
      tr: "Müşteri destek portalları ve heterojen bilgi bankası aramasında tamamlayıcıdır; Office uygulamaları içi doğrudan üretim için M365 Copilot kullanılır.",
      en: "Complements M365 Copilot with omnichannel customer/portal AI search while overlapping internal Graph-connected enterprise search.",
    },
    officialUrl: "https://docs.coveo.com/en/0/coveo-documentation",
    lastVerified: "2026-12-08",
    capabilities: {
      "dlp-copilot-mip-dspm": {
        level: "partial",
        architectureNote: {
          tr: "Kaynak ACL izinlerine duyarlı kurumsal RAG araması sağlar; Word/Excel/PowerPoint uygulama içi düzenleme M365 Copilot ile yapılır.",
          en: "Delivers ACL-trimmed enterprise RAG search across heterogeneous repositories without native in-app Office authoring.",
        },
        citationUrl: "https://docs.coveo.com/coveo-platform/",
      },
    },
  },
  {
    id: "opentext-content-cloud",
    vendor: "OpenText",
    productName: "OpenText Content Cloud (Extended ECM & Documentum)",
    category: "collaboration_meetings",
    relationship: "integrates_enhances",
    indicativePriceUsd: 22.0,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "SAP, Salesforce ve Microsoft 365 ile derin entegre kurumsal belge yönetimi (ECM), kayıt yönetişimi, arşivleme ve Content Aviator AI platformu.",
      en: "Enterprise content management (Extended ECM & Documentum), regulated records governance, archiving, and Content Aviator AI.",
    },
    partnerPitchBrief: {
      tr: "Genel ekip dosya alanları SharePoint/OneDrive'a konsolide edilirken, ağır SAP/regüle mühendislik kayıt yönetişiminde M365 Teams/SharePoint ile entegre çalışır.",
      en: "General file collaboration consolidates into SharePoint Online, while SAP-linked regulated ECM records integrate with Teams and M365.",
    },
    officialUrl: "https://www.opentext.com/products/content-cloud",
    lastVerified: "2026-12-08",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "SAP/ERP bağlantılı kurumsal içerik yaşam döngüsü ve Teams içi çalışma alanı entegrasyonu sunar.",
          en: "Provides SAP/ERP-connected enterprise content workspaces integrated into Microsoft Teams and SharePoint.",
        },
        citationUrl: "https://www.opentext.com/products/documentum",
      },
    },
  },
  {
    id: "hyland-content-cloud",
    vendor: "Hyland",
    productName: "Hyland OnBase & Alfresco Content Cloud",
    category: "collaboration_meetings",
    relationship: "integrates_enhances",
    indicativePriceUsd: 20.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Sağlık, finans ve kamu sektörlerinde yüksek hacimli belge yakalama, vaka odaklı kurumsal içerik hizmetleri (ECM) ve kayıt yönetimi platformu.",
      en: "Enterprise content services platform (OnBase & Alfresco) delivering document capture, case workflows, and compliance records management.",
    },
    partnerPitchBrief: {
      tr: "Günlük kurumsal doküman ortak çalışması SharePoint/OneDrive'a taşınarak ECM lisansları yalnızca sektörel vaka/arşiv süreçlerine optimize edilebilir.",
      en: "Everyday document collaboration shifts to SharePoint Online while preserving Hyland for vertical case and records workflows.",
    },
    officialUrl: "https://www.hyland.com/en/products/onbase",
    lastVerified: "2026-12-08",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Yapılandırılmış vaka yönetimi, belge yakalama ve Office/Outlook eklentileriyle içerik yönetişimi sağlar.",
          en: "Delivers structured content capture, case workflows, and governed repositories with Microsoft Office/Outlook connectors.",
        },
        citationUrl: "https://www.hyland.com/en/products/alfresco-platform",
      },
    },
  },
  {
    id: "m-files-platform",
    vendor: "M-Files",
    productName: "M-Files Knowledge Work Automation & M365 Document Management",
    category: "collaboration_meetings",
    relationship: "integrates_enhances",
    indicativePriceUsd: 19.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Klasör yerine meta-veri odaklı belge otomasyonu, sürüm/onay iş akışları ve doğrudan Microsoft Teams/SharePoint/Outlook içine gömülü bilgi yönetimi.",
      en: "Metadata-driven document management and workflow automation natively embedded across Microsoft Teams, SharePoint, and Outlook.",
    },
    partnerPitchBrief: {
      tr: "Verileri SharePoint Embedded / M365 üzerinde tutarak meta-veri otomasyonu sağladığından M365 E3/Copilot mimarisini zenginleştiren güçlü bir ISV ortağıdır.",
      en: "Enhances Microsoft 365 and Copilot readiness via metadata-driven document governance built on SharePoint Embedded.",
    },
    officialUrl: "https://www.m-files.com/m-files-platform/",
    lastVerified: "2026-12-08",
    capabilities: {
      "collab-chat-meetings-webinars": {
        level: "partial",
        architectureNote: {
          tr: "Meta-veri tabanlı belge sınıflandırma, otomatik onay akışları ve yerel Teams/Outlook entegrasyonu sunar.",
          en: "Provides metadata-driven document indexing, compliance workflows, and native Teams/Outlook/SharePoint integration.",
        },
        citationUrl: "https://userguide.m-files.com/user-guide/latest/eng/",
      },
    },
  },
  {
    id: "wrike-work-mgmt",
    vendor: "Wrike",
    productName: "Wrike Collaborative Work & Project Management",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 18.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Kurumsal proje portföy planlama, kaynak kapasite yönetimi, yaratıcı içerik onaylama (proofing) ve departmanlar arası iş otomasyonu platformu.",
      en: "Enterprise collaborative work management platform featuring resource capacity planning, Gantt/Kanban workflows, and creative proofing.",
    },
    partnerPitchBrief: {
      tr: "Genel görev ve ekip takibi M365 E3/E5 içindeki Planner + Loop + Lists ile konsolide edilerek Wrike lisansları yalnızca PMO/ajans ekiplerine daraltılabilir.",
      en: "Routine team task management consolidates into bundled Microsoft Planner, Loop, and Lists, scoping Wrike to specialized PMO/creative teams.",
    },
    officialUrl: "https://www.wrike.com/features/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Proje portföy panoları, kaynak yükü analitiği ve çapraz departman iş akışı otomasyonu sağlar.",
          en: "Delivers project portfolio dashboards, resource utilization analytics, and cross-functional work automation.",
        },
        citationUrl: "https://help.wrike.com/hc/en-us",
      },
    },
  },
  {
    id: "clickup-enterprise",
    vendor: "ClickUp",
    productName: "ClickUp Enterprise Work Management & ClickUp Brain",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 19.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Görev/sprint yönetimi, ortak belgeler, beyaz tahta, hedef (OKR) takibi ve ClickUp Brain yapay zekâ asistanını birleştiren üretkenlik platformu.",
      en: "Converged collaborative work management combining tasks, docs, whiteboards, OKR dashboards, and ClickUp Brain AI.",
    },
    partnerPitchBrief: {
      tr: "Microsoft Planner, Loop, Whiteboard ve Teams ile yüksek oranda örtüştüğünden M365 yenilemelerinde doğrudan lisans konsolidasyon adayıdır.",
      en: "High functional overlap with bundled Microsoft Planner, Loop, Whiteboard, and Teams makes ClickUp a prime consolidation candidate.",
    },
    officialUrl: "https://clickup.com/features",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Görev/OKR yürütme panoları, doküman iş birliği ve iş akışı otomasyonu sunar.",
          en: "Provides sprint/task management, collaborative docs, whiteboards, and executive work dashboards.",
        },
        citationUrl: "https://clickup.com/security",
      },
    },
  },
  {
    id: "planview-adaptivework",
    vendor: "Planview",
    productName: "Planview AdaptiveWork & Strategic Portfolio Management",
    category: "workflow_esign_bi",
    relationship: "integrates_enhances",
    indicativePriceUsd: 30.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Kurumsal PMO, stratejik portföy yönetimi (SPM), finansal kaynak/kapasite planlama ve uyarlanabilir proje yönetişimi platformu.",
      en: "Enterprise Strategic Portfolio Management (SPM) and Adaptive Project Management platform for PMO governance and financial capacity planning.",
    },
    partnerPitchBrief: {
      tr: "Stratejik PMO finansallarında M365'i tamamlarken, genel çalışanların günlük görev takibi M365 içindeki Planner/Teams üzerinde tutularak koltuk sayısı optimize edilir.",
      en: "Complements M365 for executive PMO portfolio financials while general staff stay on bundled Microsoft Planner and Teams.",
    },
    officialUrl: "https://www.planview.com/products-solutions/products/adaptivework/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Stratejik portföy bütçeleme, kaynak kapasite tahmini ve PMO yönetişim raporlaması sağlar.",
          en: "Delivers strategic portfolio budgeting, resource demand forecasting, and enterprise PMO analytics.",
        },
        citationUrl: "https://success.planview.com/Planview_AdaptiveWork",
      },
    },
  },
  {
    id: "airtable-enterprise",
    vendor: "Airtable",
    productName: "Airtable Enterprise Scale (Connected Apps & CWM)",
    category: "workflow_esign_bi",
    relationship: "hybrid_overlap",
    indicativePriceUsd: 27.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "İlişkisel bulut veritabanı tabloları üzerine kodsuz arayüz tasarımı, iş birliği otomasyonu ve gömülü yapay zekâ iş akışları sunan CWM/düşük kod platformu.",
      en: "Relational no-code connected apps and collaborative work management platform with interface designer and AI automations.",
    },
    partnerPitchBrief: {
      tr: "Departman listeleri, özel arayüzler ve otomasyon akışları M365 içindeki Microsoft Lists + SharePoint + Power Apps + Dataverse for Teams ile konsolide edilebilir.",
      en: "Overlaps Microsoft Lists, Power Apps, and Power Automate bundled in M365 for departmental databases and workflow apps.",
    },
    officialUrl: "https://www.airtable.com/platform",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "İlişkisel operasyonel veri tabloları, kodsuz arayüzler ve iş akışı tetikleyicileri sağlar.",
          en: "Provides relational operational tables, no-code custom interfaces, and automated workflow triggers.",
        },
        citationUrl: "https://www.airtable.com/company/trust-and-security",
      },
    },
  },
  {
    id: "ironclad-clm",
    vendor: "Ironclad",
    productName: "Ironclad AI Contract Lifecycle Management (CLM)",
    category: "workflow_esign_bi",
    relationship: "fills_native_gap",
    indicativePriceUsd: 25.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Microsoft Word tabanlı yapay zekâ sözleşme müzakere/redline otomasyonu, onay iş akışları, e-imza ve yükümlülük takibi sunan kurumsal CLM lideri.",
      en: "AI-powered Contract Lifecycle Management (CLM) platform featuring native Microsoft Word redlining, workflow approvals, eSignature, and obligation analytics.",
    },
    partnerPitchBrief: {
      tr: "M365'te uçtan uca hukuki sözleşme müzakere ve yükümlülük motoru bulunmadığından Word, Teams ve SharePoint ile entegre boşluk doldurucu olarak konumlanır.",
      en: "Fills native enterprise CLM redlining, playbook negotiation, and obligation tracking while integrating deeply with Microsoft Word and Teams.",
    },
    officialUrl: "https://ironcladapp.com/product/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Hukuki sözleşme yaşam döngüsü (CLM), AI redline analizi ve Word/Teams onay entegrasyonu sunar.",
          en: "Delivers AI contract redlining, legal playbook workflows, and obligation repository integrated with Word and Teams.",
        },
        citationUrl: "https://support.ironcladapp.com/hc/en-us",
      },
    },
  },
  {
    id: "icertis-contract-intel",
    vendor: "Icertis",
    productName: "Icertis Contract Intelligence (Enterprise CLM)",
    category: "workflow_esign_bi",
    relationship: "fills_native_gap",
    indicativePriceUsd: 28.0,
    overlapsM365Suite: "m365-e3",
    summary: {
      tr: "Küresel tedarik, satış ve hukuk operasyonları için SAP/Dynamics/Microsoft 365 entegre kurumsal sözleşme zekâsı ve CLM yönetişim platformu.",
      en: "Enterprise Contract Intelligence and CLM platform governing complex procurement/sales agreements with native Microsoft 365 and ERP integrations.",
    },
    partnerPitchBrief: {
      tr: "Microsoft Word, Teams ve Copilot ile doğrudan entegre çalışan stratejik ISV CLM çözümü olarak M365 sözleşme yönetişimi boşluğunu kapatır.",
      en: "Strategic Microsoft-integrated CLM platform filling enterprise contract authoring, risk scoring, and ERP obligation tracking.",
    },
    officialUrl: "https://www.icertis.com/",
    lastVerified: "2026-12-08",
    capabilities: {
      "bi-enterprise-analytics": {
        level: "partial",
        architectureNote: {
          tr: "Kurumsal sözleşme risk puanlama, madde kütüphanesi ve Word/Teams içi CLM iş akışları sağlar.",
          en: "Provides enterprise contract risk intelligence, clause governance, and native Microsoft Word/Teams CLM workflows.",
        },
        citationUrl: "https://www.icertis.com/solutions/",
      },
    },
  },
  {
    id: "hycu-rcloud-m365",
    vendor: "HYCU",
    productName: "HYCU R-Cloud Backup for Microsoft 365 & Entra ID",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 3.5,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Exchange, SharePoint, OneDrive, Teams ve Microsoft Entra ID nesneleri için değişmez (WORM) müşteri kontrolünde depolama destekli SaaS yedekleme platformu.",
      en: "SaaS data protection platform delivering immutable WORM backups and granular restore across Microsoft 365 workloads and Entra ID.",
    },
    partnerPitchBrief: {
      tr: "M365 E3/E5 koltuk lisansları harici hava boşluklu SaaS ve Entra ID yapılandırma yedeği içermediğinden kritik siber dayanıklılık boşluğunu doldurur.",
      en: "Fills the external immutable backup and granular Entra ID / M365 item-level recovery gap not bundled in M365 seat SKUs.",
    },
    officialUrl: "https://www.hycu.com/solutions/data-protection/microsoft-365",
    lastVerified: "2026-12-08",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Değişmez WORM yedeği, öğe bazlı M365 kurtarma ve Entra ID dizin nesnesi geri yükleme sunar.",
          en: "Delivers immutable WORM storage, granular M365 item recovery, and Microsoft Entra ID object restoration.",
        },
        citationUrl: "https://www.hycu.com/products/r-cloud",
      },
    },
  },
  {
    id: "keepit-m365-backup",
    vendor: "Keepit",
    productName: "Keepit Independent Cloud Backup for Microsoft 365 & Entra ID",
    category: "backup_continuity",
    relationship: "fills_native_gap",
    indicativePriceUsd: 3.8,
    overlapsM365Suite: "m365-e5",
    summary: {
      tr: "Hiper ölçekleyicilerden bağımsız kendi özel veri merkezlerinde blokzincir doğrulanmış değişmez Microsoft 365, Power Platform ve Entra ID SaaS yedeği.",
      en: "Vendor-independent cloud backup on dedicated sovereign infrastructure for Microsoft 365, Teams, Power Platform, and Entra ID.",
    },
    partnerPitchBrief: {
      tr: "Azure/AWS dışındaki bağımsız değiştirilemez veri kasası mimarisiyle DORA/NIS2 uyumluluğunda M365'in doğal harici yedek boşluğunu kapatır.",
      en: "Addresses DORA/NIS2 exit-strategy and cyber-resilience mandates with independent air-gapped M365 and Entra ID backup.",
    },
    officialUrl: "https://www.keepit.com/keepit-platform/",
    lastVerified: "2026-12-08",
    capabilities: {
      "backup-immutable-pitr": {
        level: "full",
        architectureNote: {
          tr: "Bağımsız bulut üzerinde blokzincir bütünlük doğrulamalı değişmez M365 ve Entra ID kurtarma sağlar.",
          en: "Provides blockchain-verified immutable backup and point-in-time recovery across M365 and Entra ID on independent cloud hardware.",
        },
        citationUrl: "https://www.keepit.com/services/backup-entra-id/",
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
