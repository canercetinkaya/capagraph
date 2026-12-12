import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  M365_SKUS,
  RELATIONSHIP_LABELS,
  type Capability,
  type CapabilityCategory,
  type CompetitorProduct,
  type LocalizedText,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { getProductSourceStatus } from "@/lib/product-feature-evidence";
import { getCatalogEditorialEvidence, getScopedCatalogFeatures } from "@/lib/catalog-editorial-evidence";
import { getComparisonSlug } from "@/lib/seo-comparisons";

export const SITE_URL = "https://capagraph.com";

export const CATEGORY_SEO_SLUGS: Record<CapabilityCategory, string> = {
  endpoint_security: "endpoint-security-edr-xdr",
  email_collab_security: "email-security-phishing",
  purview_data_security: "data-classification-dlp-dspm",
  identity_zero_trust: "identity-pam-zero-trust-sse",
  collaboration_meetings: "collaboration-productivity-meetings",
  ai_copilot_governance: "ai-copilot-governance",
  endpoint_uem_remote: "endpoint-uem-mdm-remote-support",
  backup_continuity: "m365-saas-backup-continuity",
  voice_telephony: "cloud-voice-pstn-telephony",
  workflow_esign_bi: "bi-analytics-esignature-workflow",
};

const SLUG_TO_CATEGORY: Record<string, CapabilityCategory> = Object.fromEntries(
  Object.entries(CATEGORY_SEO_SLUGS).map(([k, v]) => [v, k as CapabilityCategory])
) as Record<string, CapabilityCategory>;

const CATEGORY_SEO_META: Record<
  CapabilityCategory,
  {
    headlineEn: string;
    headlineTr: string;
    leadEn: string;
    leadTr: string;
    m365CounterpartEn: string;
    m365CounterpartTr: string;
    keywords: string[];
  }
> = {
  endpoint_security: {
    headlineEn: "Enterprise EDR & XDR Solutions vs Microsoft Defender for Endpoint",
    headlineTr: "Kurumsal EDR & XDR Çözümleri vs Microsoft Defender for Endpoint",
    leadEn:
      "Source-verified feature comparison of leading Endpoint Detection & Response (EDR) and XDR platforms against Microsoft Defender for Endpoint Plan 1/Plan 2 and Microsoft 365 E5 Security.",
    leadTr:
      "Önde gelen kurumsal EDR ve XDR platformlarının Microsoft Defender for Endpoint Plan 1/Plan 2 ve Microsoft 365 E5 Security ile resmi kaynak doğrulamalı özellik karşılaştırması.",
    m365CounterpartEn: "Microsoft Defender for Endpoint P1/P2 & M365 E5 Security",
    m365CounterpartTr: "Microsoft Defender for Endpoint P1/P2 ve M365 E5 Security",
    keywords: [
      "EDR comparison",
      "XDR vs Microsoft Defender for Endpoint",
      "CrowdStrike vs Defender",
      "SentinelOne vs Defender",
      "Cortex XDR vs M365 E5",
      "Sophos Intercept X vs Defender",
      "Trend Micro Vision One EDR",
      "Cisco Secure Endpoint",
      "Trellix EDR",
      "WINDEFATP",
    ],
  },
  email_collab_security: {
    headlineEn: "Enterprise Email Security vs Microsoft Defender for Office 365",
    headlineTr: "Kurumsal E-Posta Güvenliği vs Microsoft Defender for Office 365",
    leadEn:
      "Evidence-backed comparison of Secure Email Gateways (SEG), API-based ICES anti-phishing, BEC defense, and security awareness platforms against Microsoft Defender for Office 365 Plan 1 & Plan 2.",
    leadTr:
      "Kurumsal E-Posta Güvenlik Ağ Geçitleri (SEG), API tabanlı oltalama/BEC koruması ve güvenlik farkındalığı ürünlerinin Microsoft Defender for Office 365 Plan 1 ve Plan 2 ile resmi kanıtlı karşılaştırması.",
    m365CounterpartEn: "Microsoft Defender for Office 365 Plan 1 & Plan 2",
    m365CounterpartTr: "Microsoft Defender for Office 365 Plan 1 ve Plan 2",
    keywords: [
      "Email Security vs Defender for Office 365",
      "Proofpoint vs Microsoft Defender",
      "Mimecast vs Microsoft 365 E5",
      "Abnormal Security vs Defender",
      "FortiMail vs Defender for Office 365",
      "Cisco Secure Email vs M365",
      "Check Point Harmony Email",
      "Darktrace Email",
      "ATP_ENTERPRISE",
      "THREAT_INTELLIGENCE",
    ],
  },
  purview_data_security: {
    headlineEn: "Enterprise Data Classification, DLP & DSPM vs Microsoft Purview",
    headlineTr: "Kurumsal Veri Sınıflandırma, DLP & DSPM vs Microsoft Purview",
    leadEn:
      "Compare enterprise Data Loss Prevention (DLP), sensitive data classification, exact data match (EDM), OCR, and Data Security Posture Management (DSPM) platforms against Microsoft Purview Suite and M365 E5 Compliance.",
    leadTr:
      "Kurumsal Veri Kaybı Önleme (DLP), hassas veri sınıflandırma, EDM, OCR ve DSPM platformlarını Microsoft Purview Suite ve M365 E5 Compliance ile atomik özellik düzeyinde kıyaslayın.",
    m365CounterpartEn: "Microsoft Purview Suite (MIP, Endpoint DLP, DSPM for AI)",
    m365CounterpartTr: "Microsoft Purview Suite (MIP, Endpoint DLP, DSPM for AI)",
    keywords: [
      "Enterprise DLP vs Microsoft Purview",
      "Data Classification vs Purview MIP",
      "DSPM vs Microsoft Purview",
      "Forcepoint DLP vs Purview",
      "Symantec DLP vs Purview",
      "Spirion Data Classification",
      "Netwrix Endpoint Protector",
      "Safetica DLP",
      "Cyera DSPM",
      "Varonis DSPM",
      "MIP_S_CLP2",
      "INFORMATION_BARRIERS",
    ],
  },
  identity_zero_trust: {
    headlineEn: "Identity, PAM, ZTNA & SSE Platforms vs Microsoft Entra Suite",
    headlineTr: "Kimlik, PAM, ZTNA & SSE Platformları vs Microsoft Entra Suite",
    leadEn:
      "Compare enterprise Identity Providers (IdP), Identity Governance (IGA), Privileged Access Management (PAM), and Security Service Edge (SSE/ZTNA) tools against Microsoft Entra ID P1/P2 and Entra Suite.",
    leadTr:
      "Kurumsal Kimlik Sağlayıcıları (IdP), Kimlik Yönetişimi (IGA), Ayrıcalıklı Erişim (PAM) ve ZTNA/SSE çözümlerini Microsoft Entra ID P1/P2 ve Entra Suite ile karşılaştırın.",
    m365CounterpartEn: "Microsoft Entra ID P1/P2, Entra ID Governance & Entra Suite",
    m365CounterpartTr: "Microsoft Entra ID P1/P2, Entra ID Governance ve Entra Suite",
    keywords: [
      "Okta vs Microsoft Entra ID",
      "Zscaler vs Microsoft Entra Global Secure Access",
      "Palo Alto Prisma Access vs Entra Suite",
      "Netskope SSE vs Purview & Entra",
      "CyberArk PAM vs Entra PIM",
      "SailPoint IGA vs Entra ID Governance",
      "Cloudflare Zero Trust vs Entra",
      "AAD_PREMIUM_P2",
    ],
  },
  collaboration_meetings: {
    headlineEn: "Enterprise Collaboration, Productivity & Cloud Storage vs Microsoft 365",
    headlineTr: "Kurumsal İş Birliği, Üretkenlik & Bulut Depolama vs Microsoft 365",
    leadEn:
      "Compare Google Workspace, Slack, Zoom Workplace, Cisco Webex, Notion, Miro, Atlassian, Box, and Dropbox against Microsoft 365 Apps, Teams, SharePoint, and OneDrive.",
    leadTr:
      "Google Workspace, Slack, Zoom Workplace, Cisco Webex, Notion, Miro, Atlassian, Box ve Dropbox ürünlerini Microsoft 365 Apps, Teams, SharePoint ve OneDrive ile karşılaştırın.",
    m365CounterpartEn: "Microsoft 365 E3/E5, Teams Enterprise & SharePoint",
    m365CounterpartTr: "Microsoft 365 E3/E5, Teams Enterprise ve SharePoint",
    keywords: [
      "Google Workspace vs Microsoft 365",
      "Slack vs Microsoft Teams",
      "Zoom Workplace vs Microsoft Teams",
      "Cisco Webex vs Microsoft Teams",
      "Box vs OneDrive SharePoint",
      "Dropbox vs SharePoint",
      "Notion vs Microsoft Loop",
    ],
  },
  ai_copilot_governance: {
    headlineEn: "Enterprise GenAI & Copilot Governance vs Microsoft 365 Copilot",
    headlineTr: "Kurumsal Üretken Yapay Zeka & Yönetişim vs Microsoft 365 Copilot",
    leadEn:
      "Evaluate ChatGPT Enterprise, Claude for Enterprise, and Glean Work AI against Microsoft 365 Copilot and Purview DSPM for AI governance controls.",
    leadTr:
      "ChatGPT Enterprise, Claude for Enterprise ve Glean Work AI platformlarını Microsoft 365 Copilot ve Purview DSPM for AI yönetişim kontrolleriyle karşılaştırın.",
    m365CounterpartEn: "Microsoft 365 Copilot & Purview DSPM for AI",
    m365CounterpartTr: "Microsoft 365 Copilot ve Purview DSPM for AI",
    keywords: [
      "ChatGPT Enterprise vs Microsoft 365 Copilot",
      "Claude Enterprise vs Microsoft 365 Copilot",
      "Glean Work AI vs Microsoft 365 Copilot",
      "Enterprise AI Governance",
      "Purview DSPM for AI",
    ],
  },
  endpoint_uem_remote: {
    headlineEn: "Endpoint UEM, Apple MDM & Remote Support vs Microsoft Intune Suite",
    headlineTr: "Cihaz Yönetimi (UEM), Apple MDM & Uzak Destek vs Microsoft Intune Suite",
    leadEn:
      "Compare Jamf Pro, Omnissa Workspace ONE, Ivanti Neurons, ManageEngine, NinjaOne, TeamViewer, AnyDesk, BeyondTrust, and Citrix DaaS against Microsoft Intune Plan 1 and Intune Suite.",
    leadTr:
      "Jamf Pro, Omnissa Workspace ONE, Ivanti Neurons, ManageEngine, NinjaOne, TeamViewer, AnyDesk, BeyondTrust ve Citrix DaaS ürünlerini Microsoft Intune Plan 1 ve Intune Suite ile kıyaslayın.",
    m365CounterpartEn: "Microsoft Intune Plan 1, Intune Suite & Windows 365",
    m365CounterpartTr: "Microsoft Intune Plan 1, Intune Suite ve Windows 365",
    keywords: [
      "Jamf Pro vs Microsoft Intune",
      "Workspace ONE vs Intune",
      "TeamViewer vs Intune Remote Help",
      "BeyondTrust EPM vs Intune EPM",
      "ManageEngine Endpoint Central vs Intune",
      "INTUNE_A",
    ],
  },
  backup_continuity: {
    headlineEn: "Microsoft 365 SaaS Backup & Immutability vs Microsoft 365 Backup",
    headlineTr: "Microsoft 365 SaaS Yedekleme & Değişmezlik vs Microsoft 365 Backup",
    leadEn:
      "Compare Veeam, Rubrik, AvePoint, Druva, Commvault Cloud, Cohesity, and Acronis Cyber Protect for immutable point-in-time Exchange, SharePoint, OneDrive, and Teams recovery.",
    leadTr:
      "Veeam, Rubrik, AvePoint, Druva, Commvault Cloud, Cohesity ve Acronis Cyber Protect ürünlerinin değişmez (immutable) Exchange, SharePoint, OneDrive ve Teams yedekleme kabiliyetlerini karşılaştırın.",
    m365CounterpartEn: "Microsoft 365 Backup (PAYG) & Native Retention",
    m365CounterpartTr: "Microsoft 365 Backup (PAYG) ve Yerel Saklama",
    keywords: [
      "Microsoft 365 Backup comparison",
      "Veeam vs Microsoft 365 Backup",
      "Rubrik M365 Backup",
      "AvePoint Cloud Backup",
      "Druva M365 Backup",
      "Commvault Cloud M365",
      "Acronis Cyber Protect M365",
    ],
  },
  voice_telephony: {
    headlineEn: "Enterprise Cloud Voice, PBX & CCaaS vs Microsoft Teams Phone",
    headlineTr: "Kurumsal Bulut Santral, PBX & CCaaS vs Microsoft Teams Phone",
    leadEn:
      "Compare RingCentral, 8x8, Genesys Cloud CX, Zoom Phone, and Webex Calling against Microsoft Teams Phone Standard and Operator Connect / Direct Routing.",
    leadTr:
      "RingCentral, 8x8, Genesys Cloud CX, Zoom Phone ve Webex Calling çözümlerini Microsoft Teams Phone Standard ve Direct Routing ile kıyaslayın.",
    m365CounterpartEn: "Microsoft Teams Phone Standard (MCOEV)",
    m365CounterpartTr: "Microsoft Teams Phone Standard (MCOEV)",
    keywords: [
      "RingCentral vs Microsoft Teams Phone",
      "8x8 vs Teams Phone",
      "Genesys Cloud CX vs Teams",
      "Zoom Phone vs Teams Phone",
      "MCOEV",
    ],
  },
  workflow_esign_bi: {
    headlineEn: "Enterprise BI, eSignature, RPA & Work Management vs Power Platform",
    headlineTr: "Kurumsal BI, E-İmza, RPA & İş Yönetimi vs Microsoft Power Platform",
    leadEn:
      "Compare Tableau, Qlik Sense, DocuSign, Adobe Acrobat Sign, UiPath, Asana, monday.com, and Smartsheet against Power BI Pro/Premium, Power Automate, and Planner.",
    leadTr:
      "Tableau, Qlik Sense, DocuSign, Adobe Acrobat Sign, UiPath, Asana, monday.com ve Smartsheet ürünlerini Power BI Pro/Premium, Power Automate ve Planner ile karşılaştırın.",
    m365CounterpartEn: "Power BI Pro (BI_AZURE_P2), Power Automate & Planner",
    m365CounterpartTr: "Power BI Pro (BI_AZURE_P2), Power Automate ve Planner",
    keywords: [
      "Tableau vs Power BI",
      "Qlik Sense vs Power BI",
      "DocuSign vs Microsoft 365 eSignature",
      "UiPath vs Power Automate",
      "Asana vs Microsoft Planner",
      "BI_AZURE_P2",
    ],
  },
};

export interface ProductCoverageSummary {
  competitor: CompetitorProduct;
  slug: string;
  verifiedCount: number;
  inScopeCount: number;
  pct: number;
  tier: "high" | "mid" | "low" | "restricted";
  isRestricted: boolean;
}

export function computeProductCoverage(comp: CompetitorProduct): ProductCoverageSummary {
  const relevant = getScopedCatalogFeatures(comp.id);
  const verifiedCount = relevant.filter(sf => getCatalogEditorialEvidence(comp.id, sf.ontologyId)).length;
  const inScopeCount = relevant.length;
  const status = getProductSourceStatus(comp.id);
  const isRestricted = Boolean(status?.isPublisherRestricted);
  const pct = inScopeCount > 0 ? Math.round((verifiedCount / inScopeCount) * 100) : 0;
  let tier: ProductCoverageSummary["tier"] = "restricted";
  if (verifiedCount === 0 && isRestricted) {
    tier = "restricted";
  } else if (pct >= 75) {
    tier = "high";
  } else if (pct >= 40) {
    tier = "mid";
  } else if (pct > 0) {
    tier = "low";
  }

  return {
    competitor: comp,
    slug: getComparisonSlug(comp),
    verifiedCount,
    inScopeCount,
    pct,
    tier,
    isRestricted,
  };
}

export function getCategorySlug(category: CapabilityCategory): string {
  return CATEGORY_SEO_SLUGS[category];
}

export function getAllCategorySlugs(): { slug: string }[] {
  return (Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map((cat) => ({
    slug: CATEGORY_SEO_SLUGS[cat],
  }));
}

export function getRelatedCompetitors(
  comp: CompetitorProduct,
  limit = 6
): ProductCoverageSummary[] {
  return COMPETITOR_PRODUCTS.filter(
    (c) => c.category === comp.category && c.id !== comp.id
  )
    .map(computeProductCoverage)
    .sort((a, b) => b.pct - a.pct || b.verifiedCount - a.verifiedCount)
    .slice(0, limit);
}

export function buildCompetitorKeywords(
  comp: CompetitorProduct,
  counterpartSkuName: string | null,
  servicePlanCodes: (string | undefined)[],
  featureNamesEn: string[]
): string[] {
  const catMeta = CATEGORY_SEO_META[comp.category];
  const shortProduct = comp.productName.split("(")[0].trim();
  const base = [
    comp.productName,
    shortProduct,
    comp.vendor,
    `${shortProduct} vs Microsoft 365`,
    `${comp.vendor} vs Microsoft 365`,
    counterpartSkuName ? `${shortProduct} vs ${counterpartSkuName.split("[")[0].trim()}` : "",
    CATEGORY_LABELS[comp.category].en,
    CATEGORY_LABELS[comp.category].tr,
    ...catMeta.keywords.slice(0, 5),
    ...servicePlanCodes.filter((c): c is string => Boolean(c)).slice(0, 8),
    ...featureNamesEn.slice(0, 6),
  ];
  return [...new Set(base.map((s) => s.trim()).filter(Boolean))];
}

export interface CategoryHubModel {
  category: CapabilityCategory;
  slug: string;
  label: LocalizedText;
  headline: LocalizedText;
  lead: LocalizedText;
  m365Counterpart: LocalizedText;
  keywords: string[];
  products: ProductCoverageSummary[];
  capabilities: Capability[];
  faqItems: { question: LocalizedText; answer: LocalizedText }[];
  metadataTitle: string;
  metadataDescription: string;
  lastVerified: string;
}

export function buildCategoryHubBySlug(slug: string): CategoryHubModel | null {
  const category = SLUG_TO_CATEGORY[slug];
  if (!category) return null;

  const meta = CATEGORY_SEO_META[category];
  const label = CATEGORY_LABELS[category];
  const products = COMPETITOR_PRODUCTS.filter((c) => c.category === category)
    .map(computeProductCoverage)
    .sort((a, b) => b.pct - a.pct || b.verifiedCount - a.verifiedCount);

  const capabilities = CAPABILITIES.filter((cap) => cap.category === category);
  const lastVerified =
    products
      .map((p) => p.competitor.lastVerified)
      .sort()
      .reverse()[0] ?? "2026-12-01";

  const topVendors = products
    .slice(0, 5)
    .map((p) => p.competitor.productName.split("(")[0].trim())
    .join(", ");

  const faqItems: { question: LocalizedText; answer: LocalizedText }[] = [
    {
      question: {
        en: `Which ${label.en} vendors are compared against Microsoft 365 on Capagraph?`,
        tr: `Capagraph üzerinde Microsoft 365 ile hangi ${label.tr} ürünleri karşılaştırılıyor?`,
      },
      answer: {
        en: `Capagraph tracks ${products.length} enterprise solutions in ${label.en}, including ${topVendors}, mapped feature-by-feature against ${meta.m365CounterpartEn} using official vendor documentation.`,
        tr: `Capagraph, ${label.tr} kategorisinde ${topVendors} dahil toplam ${products.length} kurumsal çözümü resmi doküman kanıtlarıyla ${meta.m365CounterpartTr} karşısında atomik özellik düzeyinde karşılaştırır.`,
      },
    },
    {
      question: {
        en: `Does Microsoft 365 E5 replace third-party ${label.en} tools?`,
        tr: `Microsoft 365 E5 üçüncü parti ${label.tr} ürünlerinin yerini tamamen alabilir mi?`,
      },
      answer: {
        en: `Overlap depends on specific sub-features, platform coverage (Windows/macOS/Linux/on-prem), and add-on prerequisites. Capagraph classifies each vendor as Direct Alternative, Hybrid Overlap, Enhances M365, or Fills Native Gap with direct official citations.`,
        tr: `Örtüşme oranı alt özelliklere, işletim sistemi/on-prem kapsamına ve add-on önkoşullarına bağlıdır. Capagraph her ürünü resmi kaynak atıflarıyla Doğrudan Alternatif, Kısmi Çakışma, M365 Güçlendirici veya Yerel Boşluk Tamamlayıcı olarak sınıflandırır.`,
      },
    },
  ];

  const dynamicKeywords = [
    ...meta.keywords,
    ...products.map((p) => p.competitor.productName.split("(")[0].trim()),
    ...products.map((p) => `${p.competitor.vendor} vs Microsoft 365`),
  ];

  return {
    category,
    slug,
    label,
    headline: { en: meta.headlineEn, tr: meta.headlineTr },
    lead: { en: meta.leadEn, tr: meta.leadTr },
    m365Counterpart: { en: meta.m365CounterpartEn, tr: meta.m365CounterpartTr },
    keywords: [...new Set(dynamicKeywords)],
    products,
    capabilities,
    faqItems,
    metadataTitle: `${meta.headlineEn} (${products.length} Products)`,
    metadataDescription: `${meta.leadEn} Compare ${topVendors} and ${products.length} verified vendors.`,
    lastVerified,
  };
}

export function getAllCapabilitySlugs(): { slug: string }[] {
  return CAPABILITIES.map((cap) => ({ slug: cap.id }));
}

export interface CapabilityHubModel {
  capability: Capability;
  slug: string;
  categorySlug: string;
  categoryLabel: LocalizedText;
  subFeatures: {
    id: string;
    name: LocalizedText;
    subcategory: LocalizedText;
    servicePlanCode?: string;
    bpLevel: string;
    e3Level: string;
    e5Level: string;
    addonNames: string;
    separateSku?: LocalizedText;
    microsoftDocUrl: string;
    ruleNote?: LocalizedText;
  }[];
  competitors: ProductCoverageSummary[];
  servicePlanCodes: string[];
  keywords: string[];
  faqItems: { question: LocalizedText; answer: LocalizedText }[];
  pageTitle?: LocalizedText;
  firstAnswer?: LocalizedText;
  firstAnswerSource?: string;
  metadataTitle: string;
  metadataDescription: string;
}

const INTUNE_CORE_PAGE = {
  pageTitle: { en: "Microsoft Intune Core Capabilities", tr: "Microsoft Intune’un Temel Özellikleri" },
  firstAnswer: {
    en: "Intune Plan 1 covers enrollment, configuration, device compliance and app deployment. On supported iOS and Android apps, it can protect work data without enrolling the personal device. Microsoft 365 Business Premium, E3 and E5 include Plan 1. For advanced features, check the exact entitlement in your subscription rather than assuming it comes with Plan 1.",
    tr: "Intune Plan 1 ile cihazları kaydedebilir, yapılandırabilir, uyumluluğu denetleyebilir ve uygulama dağıtabilirsiniz. Kişisel iOS ve Android cihazları kaydetmeden de desteklenen uygulamalardaki iş verilerini koruyabilirsiniz. Microsoft 365 Business Premium, E3 ve E5, Plan 1’i içerir. İleri özellikler de gerekiyorsa her birinin aboneliğinize dahil olup olmadığını ayrıca kontrol edin.",
  },
  firstAnswerSource: "https://learn.microsoft.com/en-us/intune/fundamentals/licensing",
  metadataTitle: "Microsoft Intune Core Capabilities: Plan 1, MDM & MAM",
  metadataDescription: "See what Intune Plan 1 covers: device enrollment, compliance, app deployment and BYOD app protection. Check Microsoft 365 Business Premium, E3 and E5.",
};

export function buildCapabilityHubBySlug(slug: string): CapabilityHubModel | null {
  const capability = CAPABILITIES.find((c) => c.id === slug);
  if (!capability) return null;

  const categorySlug = getCategorySlug(capability.category);
  const categoryLabel = CATEGORY_LABELS[capability.category];

  const subFeatures = ALL_SUB_FEATURES.filter(
    (sf) => sf.parentCapabilityId === capability.id
  ).map((sf) => {
    const addons = sf.unlockedByAddons
      .map((id) => M365_SKUS.find((sku) => sku.id === id)?.shortName)
      .filter(Boolean);
    return {
      id: sf.id,
      name: sf.name,
      subcategory: sf.subcategory ?? {
        tr: "Lisans Karar Noktaları",
        en: "Licensing Decision Points",
      },
      servicePlanCode: sf.servicePlanCode,
      bpLevel: sf.basePlanSupport["m365-bp"] ?? "none",
      e3Level: sf.basePlanSupport["m365-e3"] ?? "none",
      e5Level: sf.basePlanSupport["m365-e5"] ?? "none",
      addonNames: [...new Set(addons)].join(" / "),
      separateSku: sf.separateSku,
      microsoftDocUrl: sf.microsoftDocUrl,
      ruleNote: sf.ruleNote,
    };
  });

  const servicePlanCodes = [
    ...new Set(
      subFeatures
        .map((sf) => sf.servicePlanCode)
        .filter((c): c is string => Boolean(c))
    ),
  ];

  const competitors = COMPETITOR_PRODUCTS.filter(
    (c) => Boolean(c.capabilities[capability.id]) || c.category === capability.category
  )
    .map(computeProductCoverage)
    .sort((a, b) => b.pct - a.pct || b.verifiedCount - a.verifiedCount);

  const e3Note = capability.skuSupport["m365-e3"]?.note;
  const e5Note = capability.skuSupport["m365-e5"]?.note;

  const faqItems: { question: LocalizedText; answer: LocalizedText }[] = [
    {
      question: {
        en: `Is ${capability.name.en} included in Microsoft 365 E3 or does it require E5 / Add-on?`,
        tr: `${capability.name.tr} Microsoft 365 E3 paketinde dahil mi yoksa E5 / Eklenti (Add-on) mi gerektirir?`,
      },
      answer: {
        en: `M365 E3: ${e3Note?.en ?? "See detailed feature breakdown."} M365 E5: ${e5Note?.en ?? "See detailed feature breakdown."}`,
        tr: `M365 E3: ${e3Note?.tr ?? "Detaylı alt özellik tablosunu inceleyin."} M365 E5: ${e5Note?.tr ?? "Detaylı alt özellik tablosunu inceleyin."}`,
      },
    },
    {
      question: {
        en: `Which official Microsoft Service Plan codes map to ${capability.name.en}?`,
        tr: `${capability.name.tr} için hangi resmi Microsoft Service Plan kodları eşlenir?`,
      },
      answer: {
        en:
          servicePlanCodes.length > 0
            ? `Mapped official Microsoft Service Plan string IDs include: ${servicePlanCodes.join(", ")}.`
            : `This capability spans ${subFeatures.length} atomic licensing decision points documented with direct Microsoft Learn citations.`,
        tr:
          servicePlanCodes.length > 0
            ? `Eşlenen resmi Microsoft Service Plan kodları: ${servicePlanCodes.join(", ")}.`
            : `Bu yetenek, doğrudan Microsoft Learn atıflarıyla belgelenen ${subFeatures.length} atomik lisans karar noktasını kapsar.`,
      },
    },
  ];

  const keywords = [
    capability.name.en,
    capability.name.tr,
    `${capability.name.en} Microsoft 365 E3 vs E5`,
    categoryLabel.en,
    ...servicePlanCodes,
    ...subFeatures.slice(0, 8).map((sf) => sf.name.en),
    ...competitors.slice(0, 6).map((c) => c.competitor.productName.split("(")[0].trim()),
  ];

  return {
    capability,
    slug: capability.id,
    categorySlug,
    categoryLabel,
    subFeatures,
    competitors,
    servicePlanCodes,
    keywords: [...new Set(keywords)],
    faqItems,
    metadataTitle: `${capability.name.en} — M365 E3 vs E5, Add-ons & ${competitors.length} Alternatives`,
    metadataDescription: `${capability.description.en} Explore ${subFeatures.length} atomic features, official Microsoft Service Plan codes (${servicePlanCodes.slice(0, 4).join(", ")}), and ${competitors.length} enterprise alternatives.`,
    ...(slug === "core-intune-mdm" ? INTUNE_CORE_PAGE : {}),
  };
}

export function getRelationshipBadgeLabel(
  rel: CompetitorProduct["relationship"],
  locale: "tr" | "en"
): string {
  return RELATIONSHIP_LABELS[rel][locale];
}
