import type { LocalizedText } from "./catalog";

export type AddonCategory =
  | "ai_agents"
  | "defender_security"
  | "purview_compliance_backup"
  | "entra_intune_cloudpc"
  | "teams_voice_rooms"
  | "power_project_visio_viva";

export type AddonLicenseModel =
  | "user"
  | "step_up"
  | "device_room"
  | "tenant_capacity";

export type AddonCellStatus =
  | "bundled"
  | "step_up"
  | "seeded_upgrade"
  | "eligible"
  | "conditional"
  | "ineligible";

export type BasePlanColumnId =
  | "m365-f1"
  | "m365-f3"
  | "o365-e1"
  | "m365-bp"
  | "m365-e3"
  | "m365-e5"
  | "m365-e7";

export interface OfficialAddonMatrixItem {
  id: string;
  /** Maps to catalog.ts addon id when directly modeled in the MILP BoM solver */
  optimizerAddonId?: string;
  category: AddonCategory;
  name: string;
  shortName: string;
  officialStringId: string;
  servicePlanCount: number;
  keyServicePlans: string[];
  licenseModel: AddonLicenseModel;
  /** Indicative public commercial list price (USD/unit/month) — shown ONLY when opt-in cost mode is active */
  indicativeUsd: number;
  unitLabel: LocalizedText;
  officialDocUrl: string;
  /** Exact eligibility/bundling status across the 7 core Microsoft 365 base plans */
  planSupport: Record<BasePlanColumnId, AddonCellStatus>;
  /** Concise 1-line rule shown in table column */
  keyRule: LocalizedText;
  /** Expanded technical prerequisite & upgrade break-even detail */
  prerequisiteDetail: LocalizedText;
  upgradeGuidance: LocalizedText;
}

export const ADDON_CATEGORY_LABELS: Record<AddonCategory, LocalizedText> = {
  ai_agents: {
    tr: "AI, Copilot & Ajanlar",
    en: "AI, Copilot & Agents",
  },
  defender_security: {
    tr: "Defender & Siber Güvenlik",
    en: "Defender & Cybersecurity",
  },
  purview_compliance_backup: {
    tr: "Purview, Denetim & Yedekleme",
    en: "Purview, Audit & Backup",
  },
  entra_intune_cloudpc: {
    tr: "Entra, Intune & Cloud PC",
    en: "Entra, Intune & Cloud PC",
  },
  teams_voice_rooms: {
    tr: "Teams, Ses & Odalar",
    en: "Teams, Voice & Rooms",
  },
  power_project_visio_viva: {
    tr: "Power, Project, Visio & Viva",
    en: "Power, Project, Visio & Viva",
  },
};

export const ADDON_MODEL_LABELS: Record<AddonLicenseModel, LocalizedText> = {
  user: { tr: "Kullanıcı Eklentisi", en: "User Add-on" },
  step_up: { tr: "Step-Up Eklenti", en: "Step-Up Add-on" },
  device_room: { tr: "Cihaz / Oda Lisansı", en: "Device / Room" },
  tenant_capacity: { tr: "Tenant / Kapasite", en: "Tenant / Capacity" },
};

export const OFFICIAL_ADDON_MATRIX: OfficialAddonMatrixItem[] = [
  // ============================================================================
  // 1. AI, COPILOT & AJANLAR (4)
  // ============================================================================
  {
    id: "addon-m365-copilot",
    optimizerAddonId: "m365-copilot",
    category: "ai_agents",
    name: "Microsoft 365 Copilot",
    shortName: "M365 Copilot",
    officialStringId: "Microsoft_365_Copilot",
    servicePlanCount: 6,
    keyServicePlans: [
      "M365_COPILOT_APPS",
      "M365_COPILOT_BUSINESS_CHAT",
      "M365_COPILOT_TEAMS",
      "M365_COPILOT_CONNECTORS",
      "GRAPH_CONNECTORS_COPILOT",
    ],
    licenseModel: "user",
    indicativeUsd: 30,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "E5 + Entra Suite + Copilot birlikteyse M365 E7'ye geçiş avantajlıdır.",
      en: "If combining E5 + Entra Suite + Copilot, step up to M365 E7.",
    },
    prerequisiteDetail: {
      tr: "F1/F3, O365 E1/E3/E5, Business Basic/Standard/Premium veya M365 E3/E5 temel lisansı gerekir.",
      en: "Requires F1/F3, O365 E1/E3/E5, Business Basic/Standard/Premium, or M365 E3/E5 base plan.",
    },
    upgradeGuidance: {
      tr: "SharePoint Advanced Management yetkilerini kiracı düzeyinde açar; tam veri sızıntısı koruması için Purview Suite önerilir.",
      en: "Unlocks SharePoint Advanced Management rights; pair with Purview Suite for Copilot prompt DLP.",
    },
  },
  {
    id: "addon-agent-365",
    category: "ai_agents",
    name: "Microsoft Agent 365",
    shortName: "Agent 365",
    officialStringId: "AGENT_365",
    servicePlanCount: 12,
    keyServicePlans: [
      "AGENT_365",
      "AUDIT_FOR_AGENTS",
      "DATA_LOSS_PREVENTION_FOR_AGENTS",
      "COMMUNICATION_COMPLIANCE_FOR_AGENTS",
      "DATA_LIFECYCLE_MANAGEMENT_FOR_AGENTS",
    ],
    licenseModel: "user",
    indicativeUsd: 15,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/microsoft-365-plans-and-pricing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Otonom ajan denetimi ve ajan DLP katmanı; yalnızca M365 E7 içinde dahildir.",
      en: "Autonomous agent governance & agent DLP; bundled natively only in M365 E7.",
    },
    prerequisiteDetail: {
      tr: "Uygun M365 temel kullanıcı lisansı üzerine eklenir; ajan kimliği ve ajan Purview politikalarını içerir.",
      en: "Attaches to eligible M365 user plans; provisions agent audit, DLP, and lifecycle controls.",
    },
    upgradeGuidance: {
      tr: "Copilot + Agent 365 birlikte alındığında M365 E7 (Frontier Suite) paketine geçiş değerlendirilmelidir.",
      en: "Evaluate M365 E7 (Frontier Suite) when licensing both M365 Copilot and Agent 365.",
    },
  },
  {
    id: "addon-copilot-studio",
    category: "ai_agents",
    name: "Microsoft Copilot Studio (Kapasite + Kullanıcı)",
    shortName: "Copilot Studio",
    officialStringId: "VIRTUAL_AGENT_USL",
    servicePlanCount: 3,
    keyServicePlans: [
      "VIRTUAL_AGENT_USL",
      "CDS_VIRTUAL_AGENT_USL",
      "FLOW_VIRTUAL_AGENT_USL",
    ],
    licenseModel: "tenant_capacity",
    indicativeUsd: 200,
    unitLabel: { tr: "25B mesaj/ay", en: "25K msgs/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-licensing-subscriptions",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "Dış kanal ve otonom ajan tüketimi için mesaj paketi / PAYG gerekir.",
      en: "Requires message pack or PAYG meter for external channels & autonomous triggers.",
    },
    prerequisiteDetail: {
      tr: "Ajan yayınlayacak yazarlara ücretsiz USL (`VIRTUAL_AGENT_USL`) atanır; tüketim kiracı mesaj havuzundan düşer.",
      en: "Assign zero-cost author USL (`VIRTUAL_AGENT_USL`) to makers; consumption draws from tenant message packs.",
    },
    upgradeGuidance: {
      tr: "M365 Copilot (ve E7) lisanslı kullanıcıların M365 içi ajan kullanımları ek mesaj kredisi tüketmez.",
      en: "Internal M365 agent usage by M365 Copilot / E7 licensed users is zero-rated.",
    },
  },
  {
    id: "addon-copilot-role-sales",
    category: "ai_agents",
    name: "Microsoft 365 Copilot for Sales / Service / Finance",
    shortName: "Copilot (Rol Bazlı)",
    officialStringId: "Microsoft_Copilot_for_Sales",
    servicePlanCount: 12,
    keyServicePlans: [
      "Microsoft_Copilot_for_Sales",
      "M365_COPILOT_APPS",
      "M365_COPILOT_TEAMS",
      "M365_COPILOT_CONNECTORS",
    ],
    licenseModel: "step_up",
    indicativeUsd: 50,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoft-sales-copilot/introduction",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "step_up",
    },
    keyRule: {
      tr: "M365 Copilot'u kapsar; mevcut Copilot/E7 sahipleri yalnızca fark (Step-Up) öder.",
      en: "Includes M365 Copilot; existing Copilot/E7 users pay only the role step-up.",
    },
    prerequisiteDetail: {
      tr: "Masaüstü/Web Office ve CRM/ERP (Dynamics 365, Salesforce, SAP) bağlantısı gerektirir.",
      en: "Requires Office/M365 base license plus Dynamics 365, Salesforce, or ERP connector.",
    },
    upgradeGuidance: {
      tr: "Halihazırda M365 Copilot veya E7 varsa tam paket yerine yalnızca rol eklentisi alınır.",
      en: "Attach role add-on SKU onto existing M365 Copilot or E7 seats.",
    },
  },

  // ============================================================================
  // 2. DEFENDER & SİBER GÜVENLİK (12)
  // ============================================================================
  {
    id: "addon-defender-suite",
    optimizerAddonId: "defender-suite",
    category: "defender_security",
    name: "Microsoft Defender Suite (E5 Security)",
    shortName: "Defender Suite (E5 Sec)",
    officialStringId: "IDENTITY_THREAT_PROTECTION",
    servicePlanCount: 8,
    keyServicePlans: [
      "WINDEFATP",
      "THREAT_INTELLIGENCE",
      "ATP_ENTERPRISE",
      "ATA",
      "AAD_PREMIUM_P2",
      "MTP",
    ],
    licenseModel: "user",
    indicativeUsd: 12,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "conditional",
      "m365-bp": "ineligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "M365 E3 üzerine MDE P2 + MDO P2 + MDI + MDA + Entra P2 ekler; Purview de lazımsa E5 seçin.",
      en: "Adds MDE P2, MDO P2, MDI, MDA & Entra P2 to E3; pick E5 if Purview is also needed.",
    },
    prerequisiteDetail: {
      tr: "M365 E3 veya (Office 365 E1/E3 + EMS E3) önkoşulu gerektirir.",
      en: "Requires M365 E3 or (Office 365 E1/E3 + EMS E3) prerequisite.",
    },
    upgradeGuidance: {
      tr: "Defender Suite + Purview Suite birlikte alındığında doğrudan M365 E5 daha kapsamlıdır (Teams Phone + PBI Pro dahil).",
      en: "When combining Defender Suite + Purview Suite, M365 E5 is superior (adds Teams Phone + PBI Pro).",
    },
  },
  {
    id: "addon-defender-suite-bp",
    category: "defender_security",
    name: "Microsoft Defender Suite for Business Premium",
    shortName: "Defender Suite (BP)",
    officialStringId: "DEFENDER_SUITE_BP",
    servicePlanCount: 6,
    keyServicePlans: [
      "AAD_PREMIUM_P2",
      "THREAT_INTELLIGENCE",
      "ATA",
      "ADALLOM_S_STANDALONE",
      "WINDEFATP",
    ],
    licenseModel: "user",
    indicativeUsd: 10,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://techcommunity.microsoft.com/blog/microsoft-security-blog/introducing-new-security-and-compliance-add-ons-for-microsoft-365-business-premi/4449297",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "ineligible",
      "m365-bp": "eligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "≤300 KOBİ havuzunda E3/E5'e çıkmadan Business Premium'a XDR + Entra P2 + MDI ekler.",
      en: "Brings enterprise XDR, MDO P2, MDI & Entra P2 to Business Premium (≤300 cap).",
    },
    prerequisiteDetail: {
      tr: "Yalnızca Microsoft 365 Business Premium temel lisansı üzerine (maksimum 300 koltuk) atanabilir.",
      en: "Exclusively eligible on Microsoft 365 Business Premium up to 300 seats.",
    },
    upgradeGuidance: {
      tr: "Hem Defender (BP) hem Purview (BP) hem Teams Phone gerekiyorsa bile 300 koltuğa kadar E5'ten daha ekonomiktir.",
      en: "Allows SMBs ≤300 seats to achieve E5-grade security without migrating base plans to E3/E5.",
    },
  },
  {
    id: "addon-f5-security",
    category: "defender_security",
    name: "Microsoft 365 F5 Security Add-on",
    shortName: "F5 Security (Saha)",
    officialStringId: "SPE_F5_SEC",
    servicePlanCount: 7,
    keyServicePlans: [
      "AAD_PREMIUM_P2",
      "WINDEFATP",
      "ATP_ENTERPRISE",
      "THREAT_INTELLIGENCE",
      "ATA",
      "MTP",
    ],
    licenseModel: "user",
    indicativeUsd: 8,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/frontline-plans-and-pricing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "ineligible",
      "m365-bp": "ineligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Yalnızca F1 / F3 saha çalışanlarına E5 seviyesinde Defender XDR ve Entra P2 sağlar.",
      en: "Unlocks E5-grade Defender XDR and Entra ID P2 exclusively for F1 / F3 frontline seats.",
    },
    prerequisiteDetail: {
      tr: "Microsoft 365 F1 veya F3 temel lisansı ve saha çalışanı uygunluk kriteri (≤10.9\" ekran / paylaşımlı cihaz) gerekir.",
      en: "Requires M365 F1 or F3 base license under frontline device/role eligibility rules.",
    },
    upgradeGuidance: {
      tr: "Saha çalışanlarında Purview uyumluluk da gerekiyorsa tek başına F5 Security yerine F5 Security + Compliance seçin.",
      en: "Choose F5 Security + Compliance bundle if frontline seats also need Purview DLP.",
    },
  },
  {
    id: "addon-f5-sec-comp",
    category: "defender_security",
    name: "Microsoft 365 F5 Security + Compliance Add-on",
    shortName: "F5 Sec + Compliance",
    officialStringId: "SPE_F5_SECCOMP",
    servicePlanCount: 28,
    keyServicePlans: [
      "WINDEFATP",
      "MTP",
      "COMMUNICATIONS_DLP",
      "MICROSOFT_COMMUNICATION_COMPLIANCE",
      "CUSTOMER_KEY",
      "DATA_INVESTIGATIONS",
    ],
    licenseModel: "user",
    indicativeUsd: 13,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://www.microsoft.com/en-us/microsoft-365/enterprise/frontline-plans-and-pricing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "ineligible",
      "m365-bp": "ineligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "F5 Security + F5 Compliance ayrı almaktan daha avantajlı birleşik saha paketidir.",
      en: "Combined frontline bundle cheaper than purchasing F5 Security + F5 Compliance separately.",
    },
    prerequisiteDetail: {
      tr: "Yalnızca Microsoft 365 F1 ve F3 saha lisansları üzerine atanabilir.",
      en: "Requires Microsoft 365 F1 or F3 frontline base license.",
    },
    upgradeGuidance: {
      tr: "Kiracı genelinde E5 güvenlik/DLP politikalarını saha kullanıcılarına tam uyumlu yaymak için standart pakettir.",
      en: "Standard choice for extending tenant-wide E5 security & Purview governance to frontline workers.",
    },
  },
  {
    id: "addon-ems-e3",
    category: "defender_security",
    name: "Enterprise Mobility + Security E3 (EMS E3)",
    shortName: "EMS E3",
    officialStringId: "EMS",
    servicePlanCount: 7,
    keyServicePlans: [
      "AAD_PREMIUM",
      "INTUNE_A",
      "RMS_S_ENTERPRISE",
      "RMS_S_PREMIUM",
      "MFA_PREMIUM",
    ],
    licenseModel: "user",
    indicativeUsd: 10.6,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/ems-service-description",
    planSupport: {
      "m365-f1": "bundled",
      "m365-f3": "bundled",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Office 365 E1/E3 üzerine Entra ID P1 + Intune P1 + AIP P1 ekler; M365 paketlerinde zaten dahildir.",
      en: "Adds Entra ID P1 + Intune P1 + AIP P1 onto O365 E1/E3; already bundled in M365 suites.",
    },
    prerequisiteDetail: {
      tr: "Bağımsız veya Office 365 E1 / E3 üzerine atanır.",
      en: "Standalone or attached to Office 365 E1 / E3.",
    },
    upgradeGuidance: {
      tr: "O365 E3 + EMS E3 + Windows E3 birleşimi yerine doğrudan M365 E3 almak operasyonel ve ticari standarttır.",
      en: "Consolidate O365 E3 + EMS E3 into M365 E3 unless desktop OS/Office is covered separately.",
    },
  },
  {
    id: "addon-ems-e5",
    category: "defender_security",
    name: "Enterprise Mobility + Security E5 (EMS E5)",
    shortName: "EMS E5",
    officialStringId: "EMSPREMIUM",
    servicePlanCount: 10,
    keyServicePlans: [
      "AAD_PREMIUM_P2",
      "INTUNE_A",
      "ATA",
      "ADALLOM_S_STANDALONE",
      "RMS_S_PREMIUM2",
    ],
    licenseModel: "user",
    indicativeUsd: 16.4,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/ems-service-description",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "O365 E1'e Entra P2 + MDI + MDA + Intune P1 katar; MDE P2 ve MDO P2 içermez!",
      en: "Adds Entra P2 + MDI + MDA + Intune P1 to O365 E1; excludes MDE P2 & MDO P2!",
    },
    prerequisiteDetail: {
      tr: "Bağımsız veya O365 E1 / M365 E3 üzerine eklenebilir; uç nokta EDR (MDE P2) içermez.",
      en: "Standalone or attachable to O365 E1 / M365 E3; note that MDE P2 is NOT inside EMS E5.",
    },
    upgradeGuidance: {
      tr: "M365 E3 üzerinde EMS E5 yerine Defender Suite (`IDENTITY_THREAT_PROTECTION`) almak daha ucuz ve MDE P2 + MDO P2 içerir!",
      en: "On M365 E3, always prefer Defender Suite over EMS E5—it costs less and adds MDE P2 + MDO P2.",
    },
  },
  {
    id: "addon-mdo-p1",
    category: "defender_security",
    name: "Microsoft Defender for Office 365 Plan 1",
    shortName: "Defender for O365 P1",
    officialStringId: "ATP_ENTERPRISE",
    servicePlanCount: 1,
    keyServicePlans: ["ATP_ENTERPRISE"],
    licenseModel: "user",
    indicativeUsd: 2,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-office-365/mdo-about",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "M365 E3 içinde dahil DEĞİLDİR (yalnızca EOP vardır); Safe Links & Safe Attachments açar.",
      en: "NOT included in M365 E3 (only EOP is); adds Safe Links & Safe Attachments.",
    },
    prerequisiteDetail: {
      tr: "Exchange Online posta kutusu gerekir (F1 üzerinde önce Exchange Online Kiosk/P1 eklenmelidir).",
      en: "Requires an Exchange Online mailbox (F1 requires Exchange Online Kiosk/P1 first).",
    },
    upgradeGuidance: {
      tr: "Business Premium içinde ücretsiz gelir; M365 E3'te kimlik avı koruması için en kritik tekil eklentidir.",
      en: "Bundled in Business Premium; critical standalone gap-filler for M365 E3 tenants.",
    },
  },
  {
    id: "addon-mdo-p2",
    category: "defender_security",
    name: "Microsoft Defender for Office 365 Plan 2",
    shortName: "Defender for O365 P2",
    officialStringId: "THREAT_INTELLIGENCE",
    servicePlanCount: 3,
    keyServicePlans: ["THREAT_INTELLIGENCE", "ATP_ENTERPRISE", "MTP"],
    licenseModel: "user",
    indicativeUsd: 5,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-office-365/mdo-about",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Oltalama simülasyonu (Attack Simulation), AIR otomatik müdahale ve Threat Explorer ekler.",
      en: "Unlocks Attack Simulation Training, Automated Investigation (AIR), and Threat Explorer.",
    },
    prerequisiteDetail: {
      tr: "P1 yeteneklerini kapsar; Business Premium (MDO P1 dahil) üzerine P2 yükseltmesi olarak da eklenebilir.",
      en: "Includes MDO P1; upgrades Business Premium from P1 to P2 or attaches directly to E1/F3/E3.",
    },
    upgradeGuidance: {
      tr: "MDE P2 veya Entra P2 de alınıyorsa tekil MDO P2 yerine Defender Suite tercih edilmelidir.",
      en: "Consolidate into Defender Suite if pairing MDO P2 with MDE P2 or Entra ID P2.",
    },
  },
  {
    id: "addon-mde-p2",
    category: "defender_security",
    name: "Microsoft Defender for Endpoint Plan 2",
    shortName: "Defender Endpoint P2",
    officialStringId: "WIN_DEF_ATP",
    servicePlanCount: 2,
    keyServicePlans: ["WINDEFATP", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "user",
    indicativeUsd: 5.2,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-endpoint/microsoft-defender-endpoint",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "E3 (MDE P1) ve BP (Defender for Business) üzerine tam EDR, Threat Hunting ve 6 ay log açar.",
      en: "Upgrades E3 (MDE P1) and BP (Defender Business) to full EDR, Hunting & 6-month telemetry.",
    },
    prerequisiteDetail: {
      tr: "Kullanıcı başına 5 cihaza kadar Windows, macOS, Linux, iOS ve Android EDR kapsaması sağlar.",
      en: "Covers up to 5 concurrent devices per user across Windows, macOS, Linux, iOS, and Android.",
    },
    upgradeGuidance: {
      tr: "MDE P2 + MDO P2 + Entra P2 toplamı Defender Suite sınırını aştığı için 2+ güvenlik ürününde Suite'e geçilir.",
      en: "Switch to Defender Suite once stacking MDE P2 with any second E5 security workload.",
    },
  },
  {
    id: "addon-defender-tvm",
    category: "defender_security",
    name: "Microsoft Defender Vulnerability Management Add-on",
    shortName: "Defender Vuln Mgmt",
    officialStringId: "TVM_Premium_Add_on",
    servicePlanCount: 1,
    keyServicePlans: ["TVM_PREMIUM_1"],
    licenseModel: "user",
    indicativeUsd: 2,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-vulnerability-management/defender-vulnerability-management-capabilities",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "conditional",
      "o365-e1": "conditional",
      "m365-bp": "eligible",
      "m365-e3": "conditional",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "M365 E5 ve E7 içinde bile AYRIDIR; sertifika envanteri, CIS benchmark ve tarayıcı eklenti analizi açar.",
      en: "Separate add-on even on E5 & E7; adds cert inventory, CIS baselines & browser extension risk.",
    },
    prerequisiteDetail: {
      tr: "MDE Plan 2 veya Defender for Business (Business Premium) önkoşulu gerektirir; F1/F3/E1/E3'te önce MDE P2/F5 gerekir.",
      en: "Requires MDE Plan 2 or Defender for Business; standalone TVM SKU exists if no MDE P2 is present.",
    },
    upgradeGuidance: {
      tr: "Qualys/Tenable konsolidasyonunda E5 üzerine eklenen en kritik zafiyet yönetimi tamamlayıcısıdır.",
      en: "Essential E5 add-on when consolidating third-party endpoint vulnerability scanners.",
    },
  },
  {
    id: "addon-mdi",
    category: "defender_security",
    name: "Microsoft Defender for Identity",
    shortName: "Defender for Identity",
    officialStringId: "ATA",
    servicePlanCount: 3,
    keyServicePlans: ["ATA", "ADALLOM_FOR_AATP", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "user",
    indicativeUsd: 5.5,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-for-identity/licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "On-prem Active Directory Domain Controller (AD DS / AD FS / AD CS) kimlik tehdit algılama (ITDR).",
      en: "On-premises Active Directory (AD DS / AD FS / AD CS) identity threat detection (ITDR).",
    },
    prerequisiteDetail: {
      tr: "Active Directory dizinindeki tüm aktif kullanıcı sayısı kadar lisanslanması gerekir.",
      en: "Must be licensed for all enabled human users synchronized from Protected Active Directory forests.",
    },
    upgradeGuidance: {
      tr: "EMS E5, Defender Suite, F5 Security ve M365 E5/E7 içinde dahildir.",
      en: "Bundled inside EMS E5, Defender Suite, F5 Security, and M365 E5/E7.",
    },
  },
  {
    id: "addon-mda-casb",
    category: "defender_security",
    name: "Microsoft Defender for Cloud Apps (CASB)",
    shortName: "Defender Cloud Apps",
    officialStringId: "ADALLOM_STANDALONE",
    servicePlanCount: 2,
    keyServicePlans: ["ADALLOM_S_STANDALONE", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "user",
    indicativeUsd: 3.5,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-cloud-apps/editions-cloud-app-security-o365",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Shadow IT keşfi, OAuth uygulama yönetişimi ve gerçek zamanlı SaaS oturum kontrolü (CASB).",
      en: "Shadow IT discovery, OAuth app governance & real-time Conditional Access App Control (CASB).",
    },
    prerequisiteDetail: {
      tr: "E3/BP içinde yalnızca temel Cloud App Discovery vardır; tam SaaS DLP/CASB için bu eklenti gerekir.",
      en: "E3/BP include basic discovery only; full SaaS API connectors & session proxy require this SKU.",
    },
    upgradeGuidance: {
      tr: "EMS E5, Defender Suite ve M365 E5/E7 içinde dahildir.",
      en: "Included in EMS E5, Defender Suite, and M365 E5/E7.",
    },
  },

  // ============================================================================
  // 3. PURVIEW, DENETİM & YEDEKLEME (9)
  // ============================================================================
  {
    id: "addon-purview-suite",
    optimizerAddonId: "purview-suite",
    category: "purview_compliance_backup",
    name: "Microsoft Purview Suite (E5 Compliance)",
    shortName: "Purview Suite (E5 Comp)",
    officialStringId: "INFORMATION_PROTECTION_COMPLIANCE",
    servicePlanCount: 23,
    keyServicePlans: [
      "MIP_S_CLP2",
      "MICROSOFTENDPOINTDLP",
      "COMMUNICATIONS_DLP",
      "INSIDER_RISK",
      "EQUIVIO_ANALYTICS",
      "M365_ADVANCED_AUDITING",
    ],
    licenseModel: "user",
    indicativeUsd: 12,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "conditional",
      "m365-bp": "ineligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "3. parti EDR korunurken E3 üzerine Endpoint DLP, Auto-Labeling, Insider Risk ve DSPM for AI açar.",
      en: "Unlocks Endpoint DLP, Auto-Labeling, Insider Risk & DSPM for AI on E3 when keeping 3rd-party EDR.",
    },
    prerequisiteDetail: {
      tr: "M365 E3 veya (Office 365 E3 + EMS E3) önkoşulu gerektirir.",
      en: "Requires M365 E3 or (Office 365 E3 + EMS E3) prerequisite.",
    },
    upgradeGuidance: {
      tr: "Copilot veri güvenliği için altın standarttır; Defender Suite de alınacaksa doğrudan E5 seçilir.",
      en: "Gold standard for Copilot data governance; switch to M365 E5 if Defender Suite is also needed.",
    },
  },
  {
    id: "addon-purview-suite-bp",
    optimizerAddonId: "purview-suite-bp",
    category: "purview_compliance_backup",
    name: "Microsoft Purview Suite for Business Premium",
    shortName: "Purview Suite (BP)",
    officialStringId: "PURVIEW_SUITE_BP",
    servicePlanCount: 21,
    keyServicePlans: [
      "MIP_S_CLP2",
      "MICROSOFTENDPOINTDLP",
      "COMMUNICATIONS_DLP",
      "INSIDER_RISK",
      "EQUIVIO_ANALYTICS",
    ],
    licenseModel: "user",
    indicativeUsd: 10,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://techcommunity.microsoft.com/blog/microsoft-security-blog/introducing-new-security-and-compliance-add-ons-for-microsoft-365-business-premi/4449297",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "ineligible",
      "m365-bp": "eligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Business Premium (≤300 koltuk) üzerine E5 düzeyinde Endpoint/Teams DLP ve Otomatik Etiketleme ekler.",
      en: "Brings E5-grade Endpoint/Teams DLP, Insider Risk & Auto-Labeling to Business Premium (≤300).",
    },
    prerequisiteDetail: {
      tr: "Yalnızca Microsoft 365 Business Premium temel lisansı üzerine (maksimum 300 koltuk) atanabilir.",
      en: "Requires Microsoft 365 Business Premium base plan (max 300 seats).",
    },
    upgradeGuidance: {
      tr: "KOBİ segmentinde Copilot hazırlığı için E3/E5'e göç zorunluluğunu ortadan kaldırır.",
      en: "Eliminates forced E3/E5 migration for regulated SMBs ≤300 seats adopting Copilot.",
    },
  },
  {
    id: "addon-f5-compliance",
    optimizerAddonId: "purview-suite-flw",
    category: "purview_compliance_backup",
    name: "Microsoft 365 F5 Compliance Add-on",
    shortName: "F5 Compliance (Saha)",
    officialStringId: "SPE_F5_COMP",
    servicePlanCount: 21,
    keyServicePlans: [
      "MICROSOFTENDPOINTDLP",
      "EQUIVIO_ANALYTICS",
      "RECORDS_MANAGEMENT",
      "ML_CLASSIFICATION",
      "INSIDER_RISK",
    ],
    licenseModel: "user",
    indicativeUsd: 8,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "ineligible",
      "m365-bp": "ineligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "F1 / F3 saha çalışanlarına tam Purview Teams DLP, Auto-Labeling, Insider Risk ve eDiscovery açar.",
      en: "Grants full Purview Teams DLP, Auto-Labeling, Insider Risk & eDiscovery to F1 / F3 seats.",
    },
    prerequisiteDetail: {
      tr: "Yalnızca Microsoft 365 F1 veya F3 saha lisansları üzerine eklenir.",
      en: "Eligible exclusively on Microsoft 365 F1 and F3 frontline base plans.",
    },
    upgradeGuidance: {
      tr: "F5 Security de gerekiyorsa birleşik F5 Security + Compliance (`SPE_F5_SECCOMP`) seçilmelidir.",
      en: "Combine into F5 Security + Compliance (`SPE_F5_SECCOMP`) if frontline security is also required.",
    },
  },
  {
    id: "addon-10yr-audit",
    category: "purview_compliance_backup",
    name: "Purview 10-Year Audit Log Retention Add-on",
    shortName: "10-Yıl Audit Saklama",
    officialStringId: "10_ALR_ADDON",
    servicePlanCount: 1,
    keyServicePlans: ["Auditing_10Year_ Retention_ Add_On"],
    licenseModel: "user",
    indicativeUsd: 2,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/purview/audit-premium",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "conditional",
      "o365-e1": "ineligible",
      "m365-bp": "conditional",
      "m365-e3": "conditional",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "E5 ve E7 içinde yalnızca 1 yıl Audit (Premium) vardır; 10 yıl log saklama için AYRIDIR.",
      en: "E5 & E7 include 1-year Audit (Premium) only; 10-year retention requires this separate add-on.",
    },
    prerequisiteDetail: {
      tr: "Kullanıcıda Purview Audit (Premium) (E5, E7, Purview Suite veya F5 Compliance) bulunması şarttır.",
      en: "Requires Purview Audit (Premium) via E5, E7, Purview Suite, or F5 Compliance.",
    },
    upgradeGuidance: {
      tr: "BDDK, finans, sağlık ve savunma regülasyonlarında 1 yılı aşan M365 denetim izi için zorunludur.",
      en: "Mandatory for banking/healthcare mandates requiring >1-year immutable M365 audit logs.",
    },
  },
  {
    id: "addon-compliance-manager-premium",
    category: "purview_compliance_backup",
    name: "Compliance Manager Premium Assessment Add-on",
    shortName: "Compliance Mgr Şablon",
    officialStringId: "CMPA_addon",
    servicePlanCount: 1,
    keyServicePlans: ["COMPLIANCE_MANAGER_PREMIUM_ASSESSMENT_ADDON"],
    licenseModel: "tenant_capacity",
    indicativeUsd: 300,
    unitLabel: { tr: "şablon/ay", en: "template/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/purview/compliance-manager-licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "E5 / Purview Suite 3 ücretsiz regülasyon şablonu verir; 4. şablondan itibaren (ISO, NIST, DORA) eklenir.",
      en: "E5 / Purview Suite include 3 free regulatory templates; needed for additional frameworks (ISO, DORA).",
    },
    prerequisiteDetail: {
      tr: "Kiracı bazlı değerlendirme şablonu lisansıdır; kullanıcı başına atanmaz.",
      en: "Tenant-scoped regulatory template license; not licensed per seat.",
    },
    upgradeGuidance: {
      tr: "Çoklu ülke/regülasyon (GDPR + DORA + ISO 27001 + NIST + PCI-DSS) denetimi yapan kurumlar için eklenir.",
      en: "Used by multi-framework regulated enterprises exceeding 3 active Purview assessments.",
    },
  },
  {
    id: "addon-priva-privacy",
    category: "purview_compliance_backup",
    name: "Microsoft Priva (Privacy Risk & Subject Rights)",
    shortName: "Microsoft Priva (KVKK/GDPR)",
    officialStringId: "PRIVACY_MANAGEMENT_RISK",
    servicePlanCount: 3,
    keyServicePlans: [
      "PRIVACY_MANGEMENT_RISK",
      "PRIVACY_MANGEMENT_RISK_EXCHANGE",
      "MIP_S_Exchange",
    ],
    licenseModel: "user",
    indicativeUsd: 5,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/priva/priva-overview",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "M365 E5 ve E7 içinde DAHİL DEĞİLDİR; kişisel veri aşırılığı ve KVKK/GDPR ilgili kişi taleplerini yönetir.",
      en: "NOT bundled in E5 or E7; automates PII overexposure & GDPR/KVKK Subject Rights Requests.",
    },
    prerequisiteDetail: {
      tr: "Risk Management kullanıcı başına; Subject Rights Request (SRR) ise talep paketi (1/10/50/100) olarak lisanslanır.",
      en: "Risk Management is per-user; Subject Rights Requests are licensed in 1/10/50/100 request packs.",
    },
    upgradeGuidance: {
      tr: "Purview DLP ile entegre çalışır ancak ayrı bir ürün ailesidir (E5 Compliance kapsamı dışındadır).",
      en: "Complements Purview DLP for privacy-specific data minimization and DSAR automation.",
    },
  },
  {
    id: "addon-m365-backup",
    category: "purview_compliance_backup",
    name: "Microsoft 365 Backup (Azure PAYG Kapasite)",
    shortName: "M365 Backup (PAYG)",
    officialStringId: "M365_BACKUP_STORAGE",
    servicePlanCount: 1,
    keyServicePlans: ["M365_BACKUP_PAYG_METER"],
    licenseModel: "tenant_capacity",
    indicativeUsd: 150,
    unitLabel: { tr: "1 TB/ay", en: "1 TB/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Hiçbir M365 paketinde (E5/E7 dahil) yedekleme yoktur; GB başına Azure PAYG tüketimiyle çalışır.",
      en: "No M365 suite (including E5/E7) includes immutable PITR backup; billed per protected GB via Azure PAYG.",
    },
    prerequisiteDetail: {
      tr: "Aktif Azure aboneliği (Pay-As-You-Go) bağlanarak Exchange, SharePoint ve OneDrive korunan GB havuzu üzerinden faturalandırılır.",
      en: "Links to an Azure Pay-As-You-Go subscription metered per protected GB across Exchange, SharePoint, and OneDrive.",
    },
    upgradeGuidance: {
      tr: "Purview Retention fidye yazılımına karşı hızlı PITR geri yükleme sağlamaz; M365 Backup veya 3. parti yedek şarttır.",
      en: "Purview Retention is not a fast ransomware PITR recovery tool; pair with M365 Backup or 3rd-party SaaS backup.",
    },
  },
  {
    id: "addon-exo-archiving",
    category: "purview_compliance_backup",
    name: "Exchange Online Archiving",
    shortName: "Exchange Archiving",
    officialStringId: "EXCHANGEARCHIVE_ADDON",
    servicePlanCount: 1,
    keyServicePlans: ["EXCHANGE_S_ARCHIVE_ADDON"],
    licenseModel: "user",
    indicativeUsd: 3,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/exchange-online-archiving-service-description/exchange-online-archiving-service-description",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "O365 E1 ve F3 posta kutularına 1.5 TB otomatik genişleyen In-Place Archive ekler; BP/E3/E5'te dahildir.",
      en: "Adds up to 1.5 TB auto-expanding archive to O365 E1 & F3; already bundled in BP, E3, E5 & E7.",
    },
    prerequisiteDetail: {
      tr: "Exchange Online Plan 1 (O365 E1) veya Kiosk (M365 F3) posta kutusu üzerine atanır.",
      en: "Attaches to Exchange Online Plan 1 (O365 E1) or Exchange Kiosk (M365 F3).",
    },
    upgradeGuidance: {
      tr: "Business Premium ve M365 E3/E5/E7 (Exchange Plan 2) içinde zaten dahildir.",
      en: "Included natively in Business Premium and Exchange Online Plan 2 (E3/E5/E7).",
    },
  },
  {
    id: "addon-sharepoint-sam-syntex",
    category: "purview_compliance_backup",
    name: "SharePoint Advanced Management (SAM) & Syntex",
    shortName: "SharePoint Adv Mgmt",
    officialStringId: "Intelligent_Content_Services",
    servicePlanCount: 3,
    keyServicePlans: [
      "Intelligent_Content_Services",
      "Intelligent_Content_Services_SPO_type",
      "CDS_O365_E5_KM",
    ],
    licenseModel: "user",
    indicativeUsd: 3,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/sharepoint/advanced-management",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Aşırı paylaşım (oversharing) ve Restricted Content Discovery kontrolü; M365 Copilot / E7 ile ücretsiz açılır.",
      en: "Oversharing governance & Restricted Content Discovery; unlocked at no extra cost with M365 Copilot / E7.",
    },
    prerequisiteDetail: {
      tr: "SharePoint içeren herhangi bir M365 planına eklenebilir; kiracıda M365 Copilot varsa haklar açılır.",
      en: "Eligible on any SharePoint plan; included for tenants holding Microsoft 365 Copilot licenses.",
    },
    upgradeGuidance: {
      tr: "Henüz Copilot almadan SharePoint izin hijyeni yapmak isteyen E3/E5 kurumları için tekil alınır.",
      en: "Purchase standalone during pre-Copilot readiness if M365 Copilot seats are not yet deployed.",
    },
  },

  // ============================================================================
  // 4. ENTRA, INTUNE & CLOUD PC (9)
  // ============================================================================
  {
    id: "addon-entra-suite",
    optimizerAddonId: "entra-suite",
    category: "entra_intune_cloudpc",
    name: "Microsoft Entra Suite (SSE / ZTNA / ID Gov)",
    shortName: "Entra Suite",
    officialStringId: "Microsoft_Entra_Suite_Step_Up_for_Microsoft_Entra_ID_P2",
    servicePlanCount: 4,
    keyServicePlans: [
      "Entra_Premium_Private_Access",
      "Entra_Premium_Internet_Access",
      "Entra_Identity_Governance",
      "Verifiable_Credentials_Service_Request",
    ],
    licenseModel: "step_up",
    indicativeUsd: 12,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl: "https://learn.microsoft.com/en-us/entra/fundamentals/licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "conditional",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "step_up",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "E3/BP'de tam eklenti, E5'te (Entra P2 dahil olduğundan) Step-Up indirimli; M365 E7 içinde DAHİLDİR.",
      en: "Full add-on on E3/BP, discounted Step-Up on E5 (has Entra P2); bundled natively in M365 E7.",
    },
    prerequisiteDetail: {
      tr: "Temel olarak Microsoft Entra ID P1 gerektirir (O365 E1 üzerinde önce Entra ID P1 eklenmelidir).",
      en: "Requires Microsoft Entra ID P1 base prerequisite (O365 E1 requires Entra ID P1 first).",
    },
    upgradeGuidance: {
      tr: "ZTNA (Private Access) + SWG (Internet Access) + IGA birleştirir; E5 + Copilot + Entra birlikteyse E7 seçin.",
      en: "Unifies ZTNA, SWG & IGA; step up to M365 E7 if combining with E5 and M365 Copilot.",
    },
  },
  {
    id: "addon-entra-id-p1",
    category: "entra_intune_cloudpc",
    name: "Microsoft Entra ID P1",
    shortName: "Entra ID P1",
    officialStringId: "AAD_PREMIUM",
    servicePlanCount: 4,
    keyServicePlans: ["AAD_PREMIUM", "MFA_PREMIUM", "ADALLOM_S_DISCOVERY"],
    licenseModel: "user",
    indicativeUsd: 6,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl: "https://learn.microsoft.com/en-us/entra/fundamentals/licensing",
    planSupport: {
      "m365-f1": "bundled",
      "m365-f3": "bundled",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Office 365 E1 kullanıcılarına Koşullu Erişim (Conditional Access) ve SSO açar; tüm M365 planlarında dahildir.",
      en: "Adds Conditional Access & enterprise SSO to O365 E1; already bundled in all M365 suites.",
    },
    prerequisiteDetail: {
      tr: "Office 365 E1/E3 gibi yalnız Office paketlerinde Conditional Access bulunmadığından zorunlu kimlik katmanıdır.",
      en: "Required on Office-only plans (O365 E1/E3, Business Basic/Standard) to enforce Conditional Access.",
    },
    upgradeGuidance: {
      tr: "Intune P1 de gerekiyorsa tekil Entra P1 yerine EMS E3 veya M365 F3/BP/E3 tercih edilmelidir.",
      en: "Prefer EMS E3 or M365 F3/BP/E3 if Intune MDM is also needed alongside Entra ID P1.",
    },
  },
  {
    id: "addon-entra-id-p2",
    category: "entra_intune_cloudpc",
    name: "Microsoft Entra ID P2",
    shortName: "Entra ID P2",
    officialStringId: "AAD_PREMIUM_P2",
    servicePlanCount: 5,
    keyServicePlans: ["AAD_PREMIUM_P2", "AAD_PREMIUM", "MFA_PREMIUM"],
    licenseModel: "user",
    indicativeUsd: 9,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl: "https://learn.microsoft.com/en-us/entra/fundamentals/licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Risk tabanlı Koşullu Erişim (ID Protection), PIM (ayrıcalıklı rol) ve Access Reviews ekler.",
      en: "Unlocks Identity Protection (risk-based CA), Privileged Identity Mgmt (PIM) & Access Reviews.",
    },
    prerequisiteDetail: {
      tr: "PIM kullanan yöneticiler ve risk politikası uygulanan tüm kullanıcılar için lisanslanmalıdır.",
      en: "Must be licensed for all users covered by PIM or risk-based Conditional Access policies.",
    },
    upgradeGuidance: {
      tr: "M365 E3 üzerinde tek başına Entra P2 yerine az farkla tüm Defender Suite (Entra P2 dahil!) çok daha verimlidir.",
      en: "On M365 E3, Defender Suite costs slightly more than standalone Entra P2 while adding full XDR.",
    },
  },
  {
    id: "addon-entra-workload-id",
    category: "entra_intune_cloudpc",
    name: "Microsoft Entra Workload ID Premium",
    shortName: "Entra Workload ID",
    officialStringId: "Workload_Identities_P2",
    servicePlanCount: 1,
    keyServicePlans: ["AAD_WRKLDID_P2"],
    licenseModel: "tenant_capacity",
    indicativeUsd: 3,
    unitLabel: { tr: "servis kimliği/ay", en: "workload/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "İnsan dışı uygulama / Service Principal / API kimlikleri için Koşullu Erişim ve risk koruması (E5/E7'de ayrı).",
      en: "Conditional Access & risk detection for non-human Service Principals/apps (separate even on E5/E7).",
    },
    prerequisiteDetail: {
      tr: "Kullanıcı başına değil, korunan kurumsal uygulama / Service Principal başına lisanslanır.",
      en: "Licensed per protected enterprise application / Service Principal rather than human seats.",
    },
    upgradeGuidance: {
      tr: "Üretim API kimlikleri, otomasyon botları ve CI/CD iş yüklerini korumak için kiracıya eklenir.",
      en: "Attach per critical production Service Principal alongside human Entra ID P1/P2.",
    },
  },
  {
    id: "addon-intune-suite",
    optimizerAddonId: "intune-suite",
    category: "entra_intune_cloudpc",
    name: "Microsoft Intune Suite",
    shortName: "Intune Suite",
    officialStringId: "Microsoft_Intune_Suite",
    servicePlanCount: 5,
    keyServicePlans: [
      "REMOTE_HELP",
      "Intune-EPM",
      "INTUNE_P2",
      "Intune_AdvancedEA",
      "Intune-MAMTunnel",
    ],
    licenseModel: "user",
    indicativeUsd: 10,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/mem/intune/fundamentals/intune-add-ons",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "conditional",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "M365 E5 ve E7 içinde DAHİL DEĞİLDİR; Remote Help, EPM (admin yetki yönetimi), Cloud PKI ve App Catalog açar.",
      en: "NOT bundled in E5 or E7; adds Remote Help, Endpoint Privilege Mgmt (EPM), Cloud PKI & App Catalog.",
    },
    prerequisiteDetail: {
      tr: "Microsoft Intune Plan 1 önkoşulu gerekir (F1, F3, BP, E3, E5, E7 içinde vardır; O365 E1'de önce Intune P1 gerekir).",
      en: "Requires Intune Plan 1 (included in F1, F3, BP, E3, E5, E7; O365 E1 needs standalone Intune P1 first).",
    },
    upgradeGuidance: {
      tr: "TeamViewer + BeyondTrust EPM + 3. parti yama katalog araçlarını tek Intune konsolunda birleştirir.",
      en: "Consolidates TeamViewer/BeyondTrust EPM/PatchMyPC equivalents into native Intune.",
    },
  },
  {
    id: "addon-intune-p1",
    category: "entra_intune_cloudpc",
    name: "Microsoft Intune Plan 1 (Kullanıcı / Cihaz)",
    shortName: "Intune Plan 1",
    officialStringId: "INTUNE_A",
    servicePlanCount: 1,
    keyServicePlans: ["INTUNE_A"],
    licenseModel: "user",
    indicativeUsd: 8,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/mem/intune/fundamentals/licenses",
    planSupport: {
      "m365-f1": "bundled",
      "m365-f3": "bundled",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "O365 E1 veya kullanıcı atanmamış paylaşımlı kiosk cihazlara (`INTUNE_A_D`) MDM/MAM yönetimi katar.",
      en: "Adds MDM/MAM to O365 E1 or userless shared kiosk devices (`INTUNE_A_D`); bundled in all M365 plans.",
    },
    prerequisiteDetail: {
      tr: "Kullanıcı bazlı (`INTUNE_A`) veya paylaşımlı cihaz bazlı (`INTUNE_A_D`) olarak alınabilir.",
      en: "Available per-user (`INTUNE_A`) or per shared userless device (`INTUNE_A_D`).",
    },
    upgradeGuidance: {
      tr: "O365 E1 üzerinde hem Entra P1 hem Intune P1 gerekiyorsa tekil almak yerine EMS E3 tercih edilir.",
      en: "Combine into EMS E3 if O365 E1 users need both Intune Plan 1 and Entra ID P1.",
    },
  },
  {
    id: "addon-w365-enterprise",
    category: "entra_intune_cloudpc",
    name: "Windows 365 Enterprise / Frontline Cloud PC",
    shortName: "Windows 365 Enterprise",
    officialStringId: "CPC_E_2C_8GB_128GB",
    servicePlanCount: 2,
    keyServicePlans: ["CPC_2", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "user",
    indicativeUsd: 41,
    unitLabel: { tr: "Cloud PC/ay", en: "Cloud PC/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/windows-365/enterprise/requirements",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "eligible",
      "o365-e1": "conditional",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Bulut VDI masaüstü (2vCPU/8GB'dan 16vCPU'ya); Intune P1 + Entra P1 + Windows E3 önkoşulu ister.",
      en: "Persistent/Frontline Cloud PC VDI; requires Intune P1 + Entra ID P1 + Windows E3 prerequisites.",
    },
    prerequisiteDetail: {
      tr: "M365 F3, BP, E3, E5 ve E7 tüm önkoşulları karşılar; O365 E1 ve F1'de ek Windows E3 / Intune gerekir.",
      en: "F3, BP, E3, E5 & E7 satisfy prerequisites natively; O365 E1 requires Windows E3 + EMS E3.",
    },
    upgradeGuidance: {
      tr: "Vardiya çalışanları için 1 Cloud PC lisansını 3 kişinin dönüşümlü kullandığı Windows 365 Frontline modu mevcuttur.",
      en: "Use Windows 365 Frontline (Shared) to share 1 Cloud PC across up to 3 shift workers.",
    },
  },
  {
    id: "addon-w365-business",
    category: "entra_intune_cloudpc",
    name: "Windows 365 Business Cloud PC",
    shortName: "Windows 365 Business",
    officialStringId: "CPC_B_2C_8RAM_128GB",
    servicePlanCount: 4,
    keyServicePlans: ["CPC_SS_2", "M365_LIGHTHOUSE_CUSTOMER_PLAN1"],
    licenseModel: "user",
    indicativeUsd: 41,
    unitLabel: { tr: "Cloud PC/ay", en: "Cloud PC/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/windows-365/business/windows-365-business",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Önkoşulsuz (≤300 koltuk) bağımsız Cloud PC; Windows Pro cihazlarda Hybrid Benefit indirimi vardır.",
      en: "Zero-prerequisite Cloud PC (≤300 seats); Windows Hybrid Benefit discount for Win Pro endpoints.",
    },
    prerequisiteDetail: {
      tr: "Intune veya Windows E3 önkoşulu aramaz; O365 E1 veya dış yükleniciler için hemen açılabilir.",
      en: "Requires zero Intune or Windows E3 prerequisites; ideal for SMBs or external contractors.",
    },
    upgradeGuidance: {
      tr: "Merkezi Intune yönetimi ve özel VNet entegrasyonu gerekiyorsa Windows 365 Enterprise seçilmelidir.",
      en: "Choose Windows 365 Enterprise if full Intune Autopatch or custom Azure VNet injection is needed.",
    },
  },
  {
    id: "addon-win11-vda-e5",
    category: "entra_intune_cloudpc",
    name: "Windows 10/11 Enterprise E3 / E5 (VDA)",
    shortName: "Windows Ent E3/E5 VDA",
    officialStringId: "WIN10_VDA_E5",
    servicePlanCount: 6,
    keyServicePlans: [
      "WINDEFATP",
      "Windows_Autopatch",
      "UNIVERSAL_PRINT_01",
      "WINDOWSUPDATEFORBUSINESS_DEPLOYMENTSERVICE",
    ],
    licenseModel: "user",
    indicativeUsd: 11,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/windows/deployment/deploy-enterprise-licenses",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "eligible",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "O365 E1 kullanıcılarına Azure Virtual Desktop (AVD) / Citrix VDA erişim hakkı verir; E3/E5/E7'de dahildir.",
      en: "Grants Azure Virtual Desktop (AVD) / Citrix VDA rights to O365 E1; bundled in M365 E3/E5/E7.",
    },
    prerequisiteDetail: {
      tr: "Windows Pro olmayan ince istemcilerden (Thin Client) VDI erişimi için VDA hakkı zorunludur.",
      en: "VDA rights are mandatory when accessing virtual desktops from non-Windows Pro thin clients.",
    },
    upgradeGuidance: {
      tr: "M365 F3, Business Premium ve M365 E3/E5/E7 Azure Virtual Desktop (AVD) kullanım hakkını zaten içerir.",
      en: "M365 F3, Business Premium, E3, E5 & E7 already include Azure Virtual Desktop (AVD) per-user rights.",
    },
  },

  // ============================================================================
  // 5. TEAMS, SES & ODALAR (7)
  // ============================================================================
  {
    id: "addon-teams-eea-enterprise",
    category: "teams_voice_rooms",
    name: "Microsoft Teams Enterprise / EEA (Avrupa Ayrık Lisans)",
    shortName: "Teams EEA / Enterprise",
    officialStringId: "Microsoft_Teams_EEA_New",
    servicePlanCount: 12,
    keyServicePlans: [
      "TEAMS1",
      "MCOSTANDARD",
      "MCOIMP",
      "MICROSOFTBOOKINGS",
      "WHITEBOARD_PLAN1",
    ],
    licenseModel: "user",
    indicativeUsd: 5.25,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/licensing-enhance-teams",
    planSupport: {
      "m365-f1": "conditional",
      "m365-f3": "conditional",
      "o365-e1": "conditional",
      "m365-bp": "conditional",
      "m365-e3": "conditional",
      "m365-e5": "conditional",
      "m365-e7": "conditional",
    },
    keyRule: {
      tr: "Global paketlerde dahildir; EEA / `(no Teams)` ayrık baz paketlerinde Teams açmak için ZORUNLU eklentidir.",
      en: "Bundled in Global suites; required standalone license on EEA / `(no Teams)` base SKUs.",
    },
    prerequisiteDetail: {
      tr: "`no Teams` ibareli M365/O365 temel paketleriyle eşleştirilir.",
      en: "Pairs with EEA or Worldwide `(no Teams)` base suites when Teams collaboration is needed.",
    },
    upgradeGuidance: {
      tr: "Slack veya Zoom tercih eden kurumlar `(no Teams)` baz paket seçerek çift işbirliği ödemesinden kaçınır.",
      en: "Select `(no Teams)` base SKUs without this add-on when standardizing on Slack or Zoom.",
    },
  },
  {
    id: "addon-teams-premium",
    category: "teams_voice_rooms",
    name: "Microsoft Teams Premium",
    shortName: "Teams Premium",
    officialStringId: "M365_TEAMS_PREMIUM",
    servicePlanCount: 6,
    keyServicePlans: [
      "TEAMSPRO_MGMT",
      "TEAMSPRO_PROTECTION",
      "TEAMSPRO_CUST",
      "TEAMSPRO_VIRTUALAPPT",
      "QUEUES_APP",
    ],
    licenseModel: "user",
    indicativeUsd: 7,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/licensing-enhance-teams",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "E5 ve E7'de DAHİL DEĞİLDİR; filigran (watermark), şifreli toplantı, canlı çeviri, gelişmiş webinar ve RTMP açar.",
      en: "NOT bundled in E5 or E7; adds meeting watermarking, E2EE, live translation, advanced webinars & RTMP.",
    },
    prerequisiteDetail: {
      tr: "Aktif Microsoft Teams lisansı (dahili veya EEA ayrık Teams) önkoşulu gerektirir.",
      en: "Requires an active Microsoft Teams license (bundled or standalone Teams EEA/Enterprise).",
    },
    upgradeGuidance: {
      tr: "Akıllı toplantı özeti Copilot/E7 ile de gelir; ancak filigran, gelişmiş webinar ve sanal randevu yalnız Teams Premium'dadır.",
      en: "Copilot covers Intelligent Recap, but meeting watermarking & advanced webinars still require Teams Premium.",
    },
  },
  {
    id: "addon-teams-phone",
    optimizerAddonId: "teams-phone",
    category: "teams_voice_rooms",
    name: "Microsoft Teams Phone Standard",
    shortName: "Teams Phone Standard",
    officialStringId: "MCOEV",
    servicePlanCount: 1,
    keyServicePlans: ["MCOEV"],
    licenseModel: "user",
    indicativeUsd: 10,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/microsoft-teams-add-on-licensing",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Bulut santral (PBX), IVR, Direct Routing & Operator Connect; M365 E5 ve E7 içinde ÜCRETSİZ dahildir.",
      en: "Cloud PBX, auto-attendants, Direct Routing & Operator Connect; bundled FREE inside M365 E5 & E7.",
    },
    prerequisiteDetail: {
      tr: "Microsoft Teams lisansı gerekir (F1 salt-okunur takvim kısıtı nedeniyle uygun değildir; F3'ten başlar). Dış arama için operatör/Calling Plan gerekir.",
      en: "Requires Teams license (F3+, O365 E1+, BP, E3); external PSTN minutes require Calling Plan or Direct Routing/Operator Connect.",
    },
    upgradeGuidance: {
      tr: "IVR ve Çağrı Kuyrukları için kullanılan sanal hesaplara ücretsiz `PHONESYSTEM_VIRTUALUSER` (Resource Account) atanır.",
      en: "Assign free `PHONESYSTEM_VIRTUALUSER` Resource Accounts for auto-attendants and call queues.",
    },
  },
  {
    id: "addon-teams-phone-smb",
    category: "teams_voice_rooms",
    name: "Teams Phone Standard for SMB / Business Voice",
    shortName: "Teams Phone (SMB)",
    officialStringId: "MCOEVSMB_1",
    servicePlanCount: 1,
    keyServicePlans: ["MCOEVSMB"],
    licenseModel: "user",
    indicativeUsd: 8,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/business-voice/whats-business-voice",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "ineligible",
      "m365-bp": "eligible",
      "m365-e3": "ineligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Yalnızca Business Basic / Standard / Premium (≤300 koltuk) için indirimli KOBİ bulut santral lisansıdır.",
      en: "Discounted SMB Cloud PBX SKU exclusively for Business Basic/Standard/Premium (≤300 seats).",
    },
    prerequisiteDetail: {
      tr: "Microsoft 365 Business ailesi (maks. 300 koltuk) önkoşulu gerektirir.",
      en: "Requires Microsoft 365 Business family base plan (up to 300 seats).",
    },
    upgradeGuidance: {
      tr: "300 koltuk altında Kurumsal `MCOEV` yerine SMB koduyla maliyet avantajı sağlar.",
      en: "Lower-cost alternative to enterprise `MCOEV` for Business Premium tenants ≤300 seats.",
    },
  },
  {
    id: "addon-teams-calling-plan",
    category: "teams_voice_rooms",
    name: "Teams Domestic / PAYG Calling Plan (PSTN Dakika)",
    shortName: "Teams Calling Plan",
    officialStringId: "MCOPSTN_5",
    servicePlanCount: 2,
    keyServicePlans: ["MCOPSTN5", "MCOSMS5"],
    licenseModel: "user",
    indicativeUsd: 12,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/calling-plans-for-office-365",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "conditional",
      "o365-e1": "conditional",
      "m365-bp": "conditional",
      "m365-e3": "conditional",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "M365 E5/E7 yalnız santrali (Teams Phone) içerir; PSTN dış hat dakikası için Calling Plan veya SBC/Operatör gerekir.",
      en: "E5/E7 include PBX control only; external PSTN dial-out requires Calling Plan, Operator Connect, or Direct Routing.",
    },
    prerequisiteDetail: {
      tr: "Teams Phone Standard (`MCOEV` veya E5/E7) önkoşulu ve ülke kapsama uygunluğu gerektirir.",
      en: "Requires Teams Phone Standard (`MCOEV` or E5/E7) and Microsoft PSTN country availability.",
    },
    upgradeGuidance: {
      tr: "Türkiye gibi yerel operatör regülasyonu olan ülkelerde Calling Plan yerine Direct Routing (SBC) / Operator Connect kullanılır.",
      en: "Use Direct Routing (SBC) or local Operator Connect in regions where Microsoft Calling Plans are unavailable.",
    },
  },
  {
    id: "addon-audio-conferencing",
    category: "teams_voice_rooms",
    name: "Microsoft 365 Audio Conferencing (Select Dial-Out)",
    shortName: "Audio Conferencing",
    officialStringId: "MCOMEETADV",
    servicePlanCount: 1,
    keyServicePlans: ["MCOMEETADV"],
    licenseModel: "user",
    indicativeUsd: 0,
    unitLabel: { tr: "organizatör/ay", en: "organizer/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/audio-conferencing-in-office-365",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Teams toplantılarına telefonla arama (Dial-In) köprüsü ekler (ücretsiz dial-in SKU mevcuttur; E5/E7'de dahildir).",
      en: "Adds PSTN dial-in bridge numbers to Teams meetings (zero-cost dial-in SKU available; bundled in E5/E7).",
    },
    prerequisiteDetail: {
      tr: "Yalnızca toplantı düzenleyecek (organizer) kullanıcılara ve Microsoft Teams lisansı üzerine atanır.",
      en: "Required only for meeting organizers on top of an active Teams license.",
    },
    upgradeGuidance: {
      tr: "Toplantıdan dışarı telefon araması (Dial-Out) için Communication Credits veya Pay-Per-Minute eklenir.",
      en: "Attach Communication Credits (`MCOPSTNC`) for international dial-out minutes.",
    },
  },
  {
    id: "addon-teams-rooms-pro",
    category: "teams_voice_rooms",
    name: "Microsoft Teams Rooms Pro",
    shortName: "Teams Rooms Pro",
    officialStringId: "Microsoft_Teams_Rooms_Pro",
    servicePlanCount: 8,
    keyServicePlans: [
      "TEAMS1",
      "MCOEV",
      "MCOMEETADV",
      "INTUNE_A",
      "AAD_PREMIUM",
    ],
    licenseModel: "device_room",
    indicativeUsd: 40,
    unitLabel: { tr: "oda/ay", en: "room/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/rooms/rooms-licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Oda başına cihaz lisansıdır (ilk 25 odaya kadar Basic ücretsiz; çift ekran, AI ses/kamera ve Intune için Pro gerekir).",
      en: "Per-room device license (Basic free up to 25 rooms; Pro required for dual-screen, IntelliFrame & Intune).",
    },
    prerequisiteDetail: {
      tr: "İnsan kullanıcı lisansı (E3/E5) toplantı odası donanımlarında KULLANILAMAZ; oda hesabı (`Room`) Pro ile lisanslanır.",
      en: "Human user SKUs (E3/E5) violate compliance on room devices; dedicate Teams Rooms Basic/Pro per room.",
    },
    upgradeGuidance: {
      tr: "Teams Rooms Pro kendi içinde Intune P1, Entra P1, Teams Phone ve Audio Conferencing haklarını barındırır.",
      en: "Includes Intune P1, Entra ID P1, Teams Phone Standard & Audio Conferencing for the room device.",
    },
  },

  // ============================================================================
  // 6. POWER PLATFORM, PROJECT, VISIO, VIVA & DEPOLAMA (9)
  // ============================================================================
  {
    id: "addon-power-bi-pro",
    optimizerAddonId: "power-bi-pro",
    category: "power_project_visio_viva",
    name: "Power BI Pro",
    shortName: "Power BI Pro",
    officialStringId: "POWER_BI_PRO",
    servicePlanCount: 2,
    keyServicePlans: ["BI_AZURE_P2", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "user",
    indicativeUsd: 10,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/power-bi/fundamentals/service-features-license-type",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "Etkileşimli BI rapor yayınlama ve görüntüleme; M365 E5 ve E7 içinde ÜCRETSİZ dahildir.",
      en: "Interactive BI publishing & consumption; bundled FREE inside M365 E5 & E7.",
    },
    prerequisiteDetail: {
      tr: "Microsoft Fabric F64+ kapasitesi yoksa hem rapor hazırlayan hem okuyan kullanıcılara Pro gerekir.",
      en: "Required for both report authors and viewers unless backed by Fabric F64+ capacity.",
    },
    upgradeGuidance: {
      tr: "Teams Phone + Power BI Pro + Güvenlik/Uyum birlikte alındığında E3 + eklentiler yerine M365 E5'e geçilir.",
      en: "Strong consolidation lever toward M365 E5 when paired with Teams Phone or Security/Purview.",
    },
  },
  {
    id: "addon-power-bi-ppu",
    category: "power_project_visio_viva",
    name: "Power BI Premium Per User (PPU / Step-Up)",
    shortName: "Power BI PPU",
    officialStringId: "PBI_PREMIUM_PER_USER_ADDON",
    servicePlanCount: 1,
    keyServicePlans: ["BI_AZURE_P3"],
    licenseModel: "step_up",
    indicativeUsd: 20,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-per-user-faq",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "step_up",
      "m365-e7": "step_up",
    },
    keyRule: {
      tr: "100 GB veri modeli, Paginated Reports ve XMLA uç noktası; E5/E7 sahipleri yalnız fark (`PPU Add-On`) öder.",
      en: "100 GB models, Paginated Reports & XMLA endpoints; E5/E7 seats pay discounted Step-Up (`BI_AZURE_P3`).",
    },
    prerequisiteDetail: {
      tr: "PPU çalışma alanındaki raporları yalnızca diğer PPU lisanslı kullanıcılar görüntüleyebilir.",
      en: "Content in a PPU workspace can only be viewed by other PPU-licensed users.",
    },
    upgradeGuidance: {
      tr: "M365 E5 ve E7 kullanıcılarına tam `PBI_PREMIUM_PER_USER` yerine indirimli `PBI_PREMIUM_PER_USER_ADDON` atanmalıdır!",
      en: "Always use `PBI_PREMIUM_PER_USER_ADDON` (Step-Up SKU) instead of full PPU on M365 E5/E7 seats!",
    },
  },
  {
    id: "addon-power-apps-premium",
    category: "power_project_visio_viva",
    name: "Power Apps Premium",
    shortName: "Power Apps Premium",
    officialStringId: "POWERAPPS_PER_USER",
    servicePlanCount: 7,
    keyServicePlans: [
      "POWERAPPS_PER_USER",
      "DYN365_CDS_P2",
      "Flow_PowerApps_PerUser",
      "CDSAICAPACITY_PERUSER_NEW",
    ],
    licenseModel: "user",
    indicativeUsd: 20,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/power-platform/admin/pricing-billing-skus",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "seeded_upgrade",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "M365 yalnız standart SharePoint/Lists Power Apps içerir; SQL, SAP, Özel HTTP konektörü ve Dataverse için AYRIDIR.",
      en: "M365 seeds standard SharePoint connectors only; SQL, SAP, Custom HTTP & full Dataverse require Premium.",
    },
    prerequisiteDetail: {
      tr: "Tek uygulama için alternatif olarak uygulama başına `POWERAPPS_PER_APP_NEW` (uygulama bazlı lisans) alınabilir.",
      en: "For 1–2 custom apps, evaluate per-app licensing (`POWERAPPS_PER_APP_NEW`) before full Premium.",
    },
    upgradeGuidance: {
      tr: "250 MB Dataverse DB ve 2 GB dosya kapasitesi kullanıcı başına kiracı havuzuna eklenir.",
      en: "Accrues 250 MB Dataverse DB and 2 GB file capacity per licensed user to the tenant pool.",
    },
  },
  {
    id: "addon-power-automate-premium",
    category: "power_project_visio_viva",
    name: "Power Automate Premium / Process (RPA)",
    shortName: "Power Automate RPA",
    officialStringId: "POWERAUTOMATE_ATTENDED_RPA",
    servicePlanCount: 3,
    keyServicePlans: [
      "POWER_AUTOMATE_ATTENDED_RPA",
      "CDS_ATTENDED_RPA",
      "EXCHANGE_S_FOUNDATION",
    ],
    licenseModel: "user",
    indicativeUsd: 15,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/power-platform/admin/power-automate-licensing/types",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "seeded_upgrade",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "E5 ve E7 içinde masaüstü RPA ve Premium konektörler YOKTUR; gözetimli RPA (`Premium`) veya gözetimsiz bot (`Process`) eklenir.",
      en: "E5 & E7 exclude Desktop RPA & Premium connectors; add Premium (attended) or Process (unattended bot).",
    },
    prerequisiteDetail: {
      tr: "Gözetimsiz (Unattended) sunucu botları için makine/süreç başına `Power_Automate_per_process` bot lisansı gerekir.",
      en: "Unattended RPA bots require per-bot `Power_Automate_per_process` rather than human user SKUs.",
    },
    upgradeGuidance: {
      tr: "UiPath / Automation Anywhere konsolidasyonunda masaüstü UI otomasyonu ve Process Mining sağlar.",
      en: "Primary Microsoft SKU when consolidating UiPath or Automation Anywhere attended/unattended RPA.",
    },
  },
  {
    id: "addon-planner-project",
    category: "power_project_visio_viva",
    name: "Planner & Project Plan 1 / Plan 3 / Plan 5",
    shortName: "Planner & Project P3",
    officialStringId: "PROJECTPROFESSIONAL",
    servicePlanCount: 8,
    keyServicePlans: [
      "PROJECT_PROFESSIONAL",
      "PROJECT_CLIENT_SUBSCRIPTION",
      "SHAREPOINT_PROJECT",
      "FLOW_FOR_PROJECT",
    ],
    licenseModel: "user",
    indicativeUsd: 30,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/project-online-service-description/project-online-service-description",
    planSupport: {
      "m365-f1": "seeded_upgrade",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "seeded_upgrade",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "M365 yalnız temel Kanban Planner verir; Gantt, bağımlılık, kaynak yönetimi ve Masaüstü Project için AYRIDIR.",
      en: "M365 includes basic Kanban Planner only; Gantt, dependencies, roadmaps & Project Desktop require P1/P3/P5.",
    },
    prerequisiteDetail: {
      tr: "Web Gantt için Planner Plan 1 (`PROJECT_P1`), Masaüstü Project istemcisi dahil tam PMO için Plan 3 (`PROJECTPROFESSIONAL`) seçilir.",
      en: "Choose Planner Plan 1 (`PROJECT_P1`) for web Gantt/goals or Plan 3 (`PROJECTPROFESSIONAL`) for Project Desktop.",
    },
    upgradeGuidance: {
      tr: "Projeleri yalnızca görüntüleyen ekip üyelerine ek lisans gerekmez (M365 temel görüntüleme hakkı yeterlidir).",
      en: "Team members viewing shared plans in Teams do not require paid Project licenses.",
    },
  },
  {
    id: "addon-visio-plan",
    category: "power_project_visio_viva",
    name: "Visio Plan 1 / Visio Plan 2",
    shortName: "Visio Plan 1 / 2",
    officialStringId: "VISIOCLIENT",
    servicePlanCount: 4,
    keyServicePlans: [
      "VISIO_CLIENT_SUBSCRIPTION",
      "VISIOONLINE",
      "ONEDRIVE_BASIC",
    ],
    licenseModel: "user",
    indicativeUsd: 15,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/visio-online-service-description/visio-online-service-description",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "seeded_upgrade",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "M365 yalnız hafif Web Visio içerir; BPMN 2.0, ağ mimari şablonları ve Masaüstü Visio uygulaması AYRIDIR.",
      en: "M365 includes lightweight Visio web app only; BPMN 2.0, CAD/network stencils & Desktop app require Plan 1/2.",
    },
    prerequisiteDetail: {
      tr: "Web diyagram için Plan 1 (`VISIOONLINE_PLAN1`), Masaüstü Visio uygulaması ve veri bağlantılı şemalar için Plan 2 (`VISIOCLIENT`) seçilir.",
      en: "Plan 1 (`VISIOONLINE_PLAN1`) covers advanced web diagrams; Plan 2 (`VISIOCLIENT`) adds Visio Desktop.",
    },
    upgradeGuidance: {
      tr: "M365 E5 veya E7 yükseltmesi tam Visio Plan 1/2 sağlamaz; yalnızca mimar/analist koltuklarına eklenir.",
      en: "License selectively for architects and business analysts; viewers can open diagrams via M365 web.",
    },
  },
  {
    id: "addon-viva-suite",
    category: "power_project_visio_viva",
    name: "Microsoft Viva Suite (Insights, Glint, Learning, Pulse)",
    shortName: "Microsoft Viva Suite",
    officialStringId: "VIVA",
    servicePlanCount: 8,
    keyServicePlans: [
      "WORKPLACE_ANALYTICS_INSIGHTS_USER",
      "VIVAENGAGE_COMMUNITIES_AND_COMMUNICATIONS",
      "VIVAENGAGE_KNOWLEDGE",
      "CORTEX",
    ],
    licenseModel: "user",
    indicativeUsd: 12,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl: "https://learn.microsoft.com/en-us/viva/licensing",
    planSupport: {
      "m365-f1": "seeded_upgrade",
      "m365-f3": "seeded_upgrade",
      "o365-e1": "seeded_upgrade",
      "m365-bp": "seeded_upgrade",
      "m365-e3": "seeded_upgrade",
      "m365-e5": "seeded_upgrade",
      "m365-e7": "seeded_upgrade",
    },
    keyRule: {
      tr: "M365 temel Viva Engage/Connections içerir; Glint anketleri, yönetici işyeri analitiği ve LMS entegrasyonu AYRIDIR.",
      en: "M365 seeds basic Engage/Connections; Glint surveys, org Workplace Analytics & LMS connectors require Viva Suite.",
    },
    prerequisiteDetail: {
      tr: "Tam paket (`VIVA`) veya yalnız İK anketleri için tekil Viva Glint (`Viva_Glint_Standalone`) olarak alınabilir.",
      en: "Available as full Viva Suite (`VIVA`) or modular Viva Glint (`Viva_Glint_Standalone`).",
    },
    upgradeGuidance: {
      tr: "Copilot benimseme (Adoption) panoları olan Copilot Dashboard ise M365 Copilot lisansıyla ücretsiz açılır.",
      en: "Note: Copilot Adoption Dashboard is included with M365 Copilot without requiring Viva Suite.",
    },
  },
  {
    id: "addon-extra-file-storage",
    category: "power_project_visio_viva",
    name: "Office 365 Extra File Storage (SharePoint Ek GB/TB)",
    shortName: "Extra File Storage",
    officialStringId: "SHAREPOINTSTORAGE",
    servicePlanCount: 1,
    keyServicePlans: ["SHAREPOINTSTORAGE"],
    licenseModel: "tenant_capacity",
    indicativeUsd: 200,
    unitLabel: { tr: "1 TB/ay", en: "1 TB/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/office365/servicedescriptions/sharepoint-online-service-description/sharepoint-online-limits",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Kiracı SharePoint havuzu (1 TB + lisans başına +10 GB) dolduğunda GB/TB bazında ek sıcak depolama açar.",
      en: "Expands tenant SharePoint hot storage pool above base 1 TB + 10 GB/licensed seat.",
    },
    prerequisiteDetail: {
      tr: "SharePoint Online içeren herhangi bir kiracıya 1 GB artışlarla eklenir (F1/F3 kullanıcı başına +10 GB havuz üretmez!).",
      en: "Added in 1 GB increments to tenant pool (note: F1/F3 seats contribute 0 GB to pooled SharePoint quota!).",
    },
    upgradeGuidance: {
      tr: "Soğuk veriler için tam Extra File Storage yerine Microsoft 365 Archive soğuk depolama katmanı 4 kat daha verimlidir.",
      en: "Evaluate Microsoft 365 Archive cold storage tier for inactive SharePoint sites before buying hot storage.",
    },
  },
  {
    id: "addon-multigeo-universal-print",
    category: "power_project_visio_viva",
    name: "Microsoft 365 Multi-Geo Capabilities",
    shortName: "M365 Multi-Geo",
    officialStringId: "OFFICE365_MULTIGEO",
    servicePlanCount: 3,
    keyServicePlans: [
      "EXCHANGEONLINE_MULTIGEO",
      "SHAREPOINTONLINE_MULTIGEO",
      "TEAMSMULTIGEO",
    ],
    licenseModel: "user",
    indicativeUsd: 2,
    unitLabel: { tr: "uydu kullanıcı/ay", en: "geo user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoft-365/enterprise/microsoft-365-multi-geo",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "ineligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Tek M365 kiracısında ülke bazlı veri yerleşimi (AB, ABD, Asya uydu bölgeleri); E5 ve E7'de bile AYRIDIR.",
      en: "Country-level data residency across satellite geos inside a single tenant; separate add-on even on E5 & E7.",
    },
    prerequisiteDetail: {
      tr: "Kiracıda en az 250 M365 servis lisansı ve Kurumsal anlaşma (EA/MCA-E/CSP) gerekir; yalnız uydu bölge kullanıcıları için alınır.",
      en: "Requires ≥250 M365 seats in the tenant; licensed only for seats homed in non-central satellite geos.",
    },
    upgradeGuidance: {
      tr: "Çok uluslu holdinglerin ayrı ayrı tenant açmak yerine tek global kiracıda yerel veri regülasyonunu sağlamasını mümkün kılar.",
      en: "Avoids multi-tenant sprawl for multinationals subject to regional data residency laws.",
    },
  },
  {
    id: "addon-mde-server",
    category: "defender_security",
    name: "Microsoft Defender for Endpoint Server / Business Servers",
    shortName: "Defender for Servers",
    officialStringId: "MDATP_Server",
    servicePlanCount: 2,
    keyServicePlans: ["WINDEFATP", "EXCHANGE_S_FOUNDATION"],
    licenseModel: "device_room",
    indicativeUsd: 6,
    unitLabel: { tr: "sunucu/ay", en: "server/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/defender-endpoint/defender-endpoint-plan-1-2",
    planSupport: {
      "m365-f1": "ineligible",
      "m365-f3": "ineligible",
      "o365-e1": "ineligible",
      "m365-bp": "eligible",
      "m365-e3": "conditional",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Kullanıcı MDE/E5 lisansları Windows/Linux SUNUCULARI kapsamaz; sunucu işletim sistemleri ayrıca lisanslanır.",
      en: "User MDE/E5 licenses do NOT cover Windows/Linux Server OS; servers require dedicated Server SKUs.",
    },
    prerequisiteDetail: {
      tr: "Business Premium için `Defender for Business Servers` (maks. 60 sunucu); Kurumsal için `MDATP_Server` veya Defender for Cloud P1/P2 gerekir.",
      en: "Requires `Defender for Business Servers` (≤60 servers on BP) or `MDATP_Server` / Defender for Cloud.",
    },
    upgradeGuidance: {
      tr: "Hibrit veri merkezlerinde ve Azure VM'lerde merkezi Defender XDR koruması için sunucu başına eklenir.",
      en: "Attach per physical/virtual Windows or Linux Server to unify server EDR inside Defender XDR.",
    },
  },
  {
    id: "addon-entra-id-governance",
    category: "entra_intune_cloudpc",
    name: "Microsoft Entra ID Governance (IGA / Step-Up)",
    shortName: "Entra ID Governance",
    officialStringId: "Entra_Identity_Governance",
    servicePlanCount: 2,
    keyServicePlans: ["Entra_Identity_Governance"],
    licenseModel: "step_up",
    indicativeUsd: 7,
    unitLabel: { tr: "kullanıcı/ay", en: "user/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/entra/id-governance/licensing-fundamentals",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "conditional",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "step_up",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "İşe giriş/çıkış otomasyonu (Lifecycle Workflows) ve yetki katalogları; E5'te Step-Up indirimli, E7'de DAHİLDİR.",
      en: "Joiner-Mover-Leaver Lifecycle Workflows & IGA; Step-Up on E5 (has Entra P2), bundled in M365 E7.",
    },
    prerequisiteDetail: {
      tr: "En az Entra ID P1 gerektirir; Entra ID P2 (veya E5) sahiplerine indirimli Step-Up SKU uygulanır.",
      en: "Requires Entra ID P1; discounted Step-Up SKU applies when Entra ID P2 / E5 is already owned.",
    },
    upgradeGuidance: {
      tr: "ZTNA veya SWG (Entra Private/Internet Access) de planlanıyorsa tekil IGA yerine tam Entra Suite seçin.",
      en: "Choose full Entra Suite instead if pairing IGA with Entra Private Access or Internet Access.",
    },
  },
  {
    id: "addon-teams-shared-devices",
    category: "teams_voice_rooms",
    name: "Microsoft Teams Shared Devices (Ortak Alan Telefonu)",
    shortName: "Teams Shared Devices",
    officialStringId: "MCOCAP",
    servicePlanCount: 6,
    keyServicePlans: ["MCOEV_COMMONAREA", "INTUNE_A", "TEAMS1", "AAD_PREMIUM"],
    licenseModel: "device_room",
    indicativeUsd: 8,
    unitLabel: { tr: "cihaz/ay", en: "device/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/microsoftteams/teams-add-on-licensing/microsoft-teams-add-on-licensing",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "eligible",
      "o365-e1": "eligible",
      "m365-bp": "eligible",
      "m365-e3": "eligible",
      "m365-e5": "eligible",
      "m365-e7": "eligible",
    },
    keyRule: {
      tr: "Lobi/fabrika/resepsiyon masa telefonları, Teams Panel ve sıcak masa (hot-desking) ekranları için cihaz lisansıdır.",
      en: "Device license for lobby/factory common area IP phones, Teams Panels, and hot-desking displays.",
    },
    prerequisiteDetail: {
      tr: "Kişiye değil ortak alan telefonuna/paneline atanır; kendi içinde Teams Phone ve Intune cihaz yönetimi içerir.",
      en: "Assigned per physical lobby phone or room scheduling panel; bundles Teams Phone & Intune device rights.",
    },
    upgradeGuidance: {
      tr: "Toplantı odası kamera/ses barı varsa Shared Devices yerine Teams Rooms Basic/Pro kullanılmalıdır.",
      en: "Use Teams Rooms Basic/Pro for full conference room AV bars; use Shared Devices for IP phones & panels.",
    },
  },
  {
    id: "addon-universal-print",
    category: "power_project_visio_viva",
    name: "Universal Print (Bulut Yazdırma & Ek İş Paketi)",
    shortName: "Universal Print",
    officialStringId: "UNIVERSAL_PRINT",
    servicePlanCount: 2,
    keyServicePlans: ["UNIVERSAL_PRINT_01"],
    licenseModel: "tenant_capacity",
    indicativeUsd: 25,
    unitLabel: { tr: "500 iş paketi/ay", en: "500 jobs/mo" },
    officialDocUrl:
      "https://learn.microsoft.com/en-us/universal-print/fundamentals/universal-print-license",
    planSupport: {
      "m365-f1": "eligible",
      "m365-f3": "bundled",
      "o365-e1": "eligible",
      "m365-bp": "bundled",
      "m365-e3": "bundled",
      "m365-e5": "bundled",
      "m365-e7": "bundled",
    },
    keyRule: {
      tr: "F3/BP/E3/E5/E7 kullanıcı başına 100 yazdırma işi/ay içerir; O365 E1/F1 veya yüksek hacim için 500/10.000 iş paketi eklenir.",
      en: "F3/BP/E3/E5/E7 include 100 print jobs/user/mo pooled; attach 500/10K job packs for O365 E1 or high print volume.",
    },
    prerequisiteDetail: {
      tr: "Sunucusuz (Print Server olmadan) Entra ID + Intune üzerinden bulut yazdırma sağlar.",
      en: "Eliminates on-premises Windows Print Servers via Entra ID & Intune cloud print management.",
    },
    upgradeGuidance: {
      tr: "Kiracı havuzundaki toplam yazdırma kotası yetiyorsa yalnız O365 E1 kullanıcıları için tekil lisans gerekir.",
      en: "Print jobs pool at the tenant level across all licensed M365 F3/BP/E3/E5/E7 users.",
    },
  },
];
