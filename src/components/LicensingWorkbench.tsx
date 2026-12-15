"use client";

import EvidenceNotice from "./EvidenceNotice";

import { decodeScenario, encodeScenario } from "@/lib/public-scenario";
import { showToast } from "@/lib/toast";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSlidingPill } from "@/hooks/useSlidingPill";
import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  Capability,
  CompetitorAction,
  CompetitorProduct,
  Locale,
  M365_SKUS,
  M365Sku,
  RELATIONSHIP_LABELS,
  SCENARIO_PRESETS,
  SupportLevel,
  WorkforcePersona,
} from "@/data/catalog";
import {
  ALL_SUB_FEATURES,
  SubFeatureItem,
  groupSubFeaturesBySubcategory,
  subFeatureSearchText,
} from "@/data/subfeatures";
import { AgreementMode, runDeterministicOptimizer } from "@/lib/optimizer";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import {
  getProductEvidenceNodes,
  getProductFeatureEvidence,
  getProductSourceStatus,
  getUnverifiedReason,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";
import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";
import TcoConsolidationPanel from "@/components/TcoConsolidationPanel";
import {
  LicensingRegime,
  REGIME_LABELS,
  getEducationCapabilityOverride,
  getEeaTeamsAddonBadge,
  getMatrixColumnsForRegime,
  isTeamsDependentCapability,
  isTeamsDependentSubFeature,
} from "@/lib/licensing-regimes";
import SiteNav from "@/components/SiteNav";
import CompetitorPicker from "@/components/CompetitorPicker";
import { useLocale } from "@/components/LocaleProvider";
import TenantCsvAuditPanel from "@/components/TenantCsvAuditPanel";
import ExecutiveDecisionBriefPanel from "@/components/ExecutiveDecisionBriefPanel";
import AddonEligibilityMatrix from "@/components/AddonEligibilityMatrix";
import { useTabs } from "@/lib/use-tabs";

interface MatrixSectionGroup {
  id: string;
  title: { tr: string; en: string };
  capabilityIds: string[];
}

const MATRIX_SECTIONS: MatrixSectionGroup[] = [
  {
    id: "sec-foundation",
    title: {
      tr: "1. Temel Ofis Uygulamaları, E-Posta & Toplantı",
      en: "1. Core Office Apps, Email & Collaboration",
    },
    capabilityIds: [
      "core-office-desktop-apps",
      "core-exchange-mailbox",
      "collab-chat-meetings-webinars",
    ],
  },
  {
    id: "sec-voice-bi-backup",
    title: {
      tr: "2. Bulut Santral (Telefon), İş Zekası (BI) & Yedekleme",
      en: "2. Cloud Voice (PBX), Business Intelligence & SaaS Backup",
    },
    capabilityIds: [
      "voice-cloud-pbx",
      "bi-enterprise-analytics",
      "backup-immutable-pitr",
    ],
  },
  {
    id: "sec-device-uem",
    title: {
      tr: "3. Cihaz Yönetimi (MDM), Apple & Uzak Masaüstü Destek",
      en: "3. Device Management (MDM), Apple & Remote Helpdesk",
    },
    capabilityIds: ["core-intune-mdm", "uem-mdm-remote-apple"],
  },
  {
    id: "sec-dlp-ai",
    title: {
      tr: "4. Veri Güvenliği (Purview DLP), Etiketleme & Copilot AI",
      en: "4. Data Security (Purview DLP), Auto-Labeling & Copilot AI",
    },
    capabilityIds: [
      "dlp-teams-endpoint",
      "dlp-copilot-mip-dspm",
      "dlp-onprem-network-ocr",
    ],
  },
  {
    id: "sec-cyber-identity",
    title: {
      tr: "5. Siber Güvenlik (EDR/XDR, E-Posta Koruma) & Kimlik (SSO / ZTNA)",
      en: "5. Cybersecurity (EDR/XDR, Email Security) & Identity (SSO / ZTNA)",
    },
    capabilityIds: [
      "core-entra-sso-mfa",
      "sec-edr-xdr",
      "sec-email-phish-sandbox",
      "iam-ztna-sse-governance",
    ],
  },
];

// Explicit mapping of all enterprise software competitors (Gartner MQ & Forrester Wave N-3 rolling window) to the exact capability rows where users select them
const ROW_COMPETITOR_MAP: Record<string, string[]> = {
  "core-office-desktop-apps": [
    "google-workspace-ent",
  ],
  "core-exchange-mailbox": [
    "google-workspace-ent",
    "box-enterprise",
    "dropbox-enterprise",
    "opentext-content-cloud",
  ],
  "collab-chat-meetings-webinars": [
    "slack-pro",
    "zoom-workplace-phone",
    "cisco-webex-suite",
    "google-workspace-ent",
    "notion-enterprise",
    "miro-enterprise",
    "atlassian-confluence-jira",
    "box-enterprise",
    "dropbox-enterprise",
    "opentext-content-cloud",
    "hyland-content-cloud",
    "m-files-platform",
    "wrike-work-mgmt",
    "clickup-enterprise",
  ],
  "voice-cloud-pbx": [
    "zoom-workplace-phone",
    "cisco-webex-suite",
    "ringcentral-ex",
    "eight-by-eight-voice",
    "genesys-cloud-cx",
    "dialpad-connect",
    "goto-connect",
    "vonage-business-comms",
    "wildix-ucaas",
    "nice-cxone",
    "five9-intelligent-cx",
    "talkdesk-cx-cloud",
  ],
  "bi-enterprise-analytics": [
    "tableau-cloud",
    "qlik-sense-enterprise",
    "google-looker",
    "thoughtspot-analytics",
    "docusign-esign",
    "adobe-acrobat-sign",
    "uipath-automation",
    "asana-enterprise",
    "monday-work-os",
    "smartsheet-enterprise",
    "aws-quicksight",
    "databricks-ai-bi",
    "sigma-computing-bi",
    "automation-anywhere-360",
    "ssc-blue-prism",
    "outsystems-odc",
    "mendix-lowcode",
    "appian-platform",
    "servicenow-now-assist",
    "wrike-work-mgmt",
    "clickup-enterprise",
    "planview-adaptivework",
    "airtable-enterprise",
    "ironclad-clm",
    "icertis-contract-intel",
  ],
  "backup-immutable-pitr": [
    "veeam-m365",
    "rubrik-m365-backup",
    "avepoint-cloud-backup",
    "druva-m365-backup",
    "commvault-cloud-m365",
    "cohesity-dataprotect-m365",
    "acronis-cyber-protect",
    "barracuda-email-protection",
    "hornetsecurity-365",
    "hycu-rcloud-m365",
    "keepit-m365-backup",
  ],
  "core-intune-mdm": [
    "google-workspace-ent",
    "manageengine-endpoint-central",
    "ivanti-neurons-uem",
    "omnissa-ws1",
    "jamf-pro",
    "ninjaone-rmm",
    "tanium-aem",
    "hcl-bigfix-workspace",
    "adaptiva-onesite",
    "absolute-secure-endpoint",
    "soti-mobicontrol",
    "hexnode-uem",
    "kaseya-vsa",
    "nable-uem",
  ],
  "uem-mdm-remote-apple": [
    "teamviewer-tensor",
    "anydesk-enterprise",
    "beyondtrust-epm-pra",
    "manageengine-endpoint-central",
    "ivanti-neurons-uem",
    "jamf-pro",
    "ninjaone-rmm",
    "tanium-aem",
    "hcl-bigfix-workspace",
    "adaptiva-onesite",
    "omnissa-ws1",
    "citrix-daas",
    "absolute-secure-endpoint",
    "soti-mobicontrol",
    "hexnode-uem",
    "kaseya-vsa",
    "nable-uem",
    "nexthink-infinity",
    "aws-workspaces",
    "parallels-ras",
  ],
  "dlp-teams-endpoint": [
    "google-workspace-ent",
    "gtb-dlp",
    "forcepoint-dlp",
    "symantec-dlp",
    "trellix-dlp",
    "digital-guardian-dlp",
    "netwrix-endpoint-protector",
    "safetica-dlp",
    "netskope-one-sse",
    "cyberhaven-ddr",
  ],
  "dlp-copilot-mip-dspm": [
    "google-workspace-ent",
    "openai-chatgpt-ent",
    "anthropic-claude-ent",
    "glean-work-ai",
    "spirion-data-classification",
    "gtb-dlp",
    "forcepoint-dlp",
    "symantec-dlp",
    "trellix-dlp",
    "digital-guardian-dlp",
    "safetica-dlp",
    "cyera-dspm",
    "varonis-dspm",
    "netskope-one-sse",
    "paloalto-prisma-access",
    "bigid-dspm",
    "thales-ciphertrust-dsp",
    "ibm-guardium-dsp",
    "cyberhaven-ddr",
    "servicenow-now-assist",
    "coveo-ai-search",
    "opentext-content-cloud",
  ],
  "dlp-onprem-network-ocr": [
    "spirion-data-classification",
    "gtb-dlp",
    "forcepoint-dlp",
    "symantec-dlp",
    "trellix-dlp",
    "varonis-dspm",
    "bigid-dspm",
    "thales-ciphertrust-dsp",
    "ibm-guardium-dsp",
  ],
  "core-entra-sso-mfa": [
    "google-workspace-ent",
    "okta-zscaler-stack",
    "cisco-duo-umbrella",
    "ping-identity-workforce",
    "one-identity-manager",
    "rsa-id-plus",
    "ibm-verify-identity",
  ],
  "sec-edr-xdr": [
    "crowdstrike-falcon",
    "sentinelone-singularity",
    "paloalto-cortex-xdr",
    "sophos-intercept-x",
    "trendmicro-vision-one-edr",
    "cisco-secure-endpoint",
    "trellix-endpoint-edr",
    "kaspersky-next-edr",
    "bitdefender-gravityzone",
    "fortinet-fortiedr",
    "eset-protect-enterprise",
    "checkpoint-harmony-endpoint",
    "broadcom-symantec-endpoint",
    "cybereason-edr",
    "withsecure-elements",
    "elastic-security-xdr",
  ],
  "sec-email-phish-sandbox": [
    "trendmicro-email",
    "proofpoint-core-email",
    "mimecast-email-sec",
    "abnormal-email-security",
    "checkpoint-harmony-email",
    "darktrace-email",
    "ironscales-email",
    "sublime-email-security",
    "sophos-email-security",
    "cloudflare-email-security",
    "fortinet-fortimail",
    "cisco-secure-email",
    "barracuda-email-protection",
    "libracyber-email-security",
    "fortra-cloud-email",
    "rpost-rmail",
    "varonis-interceptor-email",
    "retarus-email-security",
    "checkpoint-harmony-endpoint",
    "knowbe4-security-awareness",
    "hornetsecurity-365",
    "perception-point-email",
  ],
  "iam-ztna-sse-governance": [
    "okta-zscaler-stack",
    "paloalto-prisma-access",
    "netskope-one-sse",
    "cisco-duo-umbrella",
    "cloudflare-zero-trust",
    "sailpoint-iga",
    "saviynt-identity-cloud",
    "ping-identity-workforce",
    "cyberark-pam",
    "delinea-secret-server",
    "iboss-zero-trust-sse",
    "cato-sase-cloud",
    "one-identity-manager",
    "rsa-id-plus",
    "ibm-verify-identity",
    "keeper-pam",
  ],
};

const EVIDENCE_COMPETITORS_BY_ROW = new Map<string, Set<string>>();
const CAPABILITY_BY_ONTOLOGY_ID = new Map(
  ALL_SUB_FEATURES.map((feature) => [feature.ontologyId, feature.parentCapabilityId]),
);
for (const product of COMPETITOR_PRODUCTS) {
  for (const nodeId of getProductEvidenceNodes(product.id)) {
    const row = CAPABILITY_BY_ONTOLOGY_ID.get(nodeId);
    if (!row) continue;
    const products = EVIDENCE_COMPETITORS_BY_ROW.get(row) ?? new Set<string>();
    products.add(product.id);
    EVIDENCE_COMPETITORS_BY_ROW.set(row, products);
  }
}

const CORE_DEFAULT_CHECKED = [
  "core-office-desktop-apps",
  "core-exchange-mailbox",
  "collab-chat-meetings-webinars",
  "core-intune-mdm",
  "core-entra-sso-mfa",
];

type CurrencyCode = "USD" | "EUR" | "TRY";

const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  USD: "$",
  EUR: "€",
  TRY: "₺",
};

function formatMoney(val: number, cur: CurrencyCode = "USD"): string {
  return `${CURRENCY_SYMBOL[cur]}${Math.round(val).toLocaleString("en-US")}`;
}

function buildSimplePersonas(
  officeSeats: number,
  frontlineSeats: number,
  copilotSeats: number,
  needsDesktopOffice: boolean,
  needsMailbox: boolean
): WorkforcePersona[] {
  const safeOffice = Math.max(0, Math.round(officeSeats));
  const safeFrontline = Math.max(0, Math.round(frontlineSeats));
  const safeCopilot = Math.max(
    0,
    Math.min(safeOffice + safeFrontline, Math.round(copilotSeats))
  );

  const list: WorkforcePersona[] = [];
  const officeWithCopilot = Math.min(safeOffice, safeCopilot);
  const officeStandard = Math.max(0, safeOffice - officeWithCopilot);
  const flwWithCopilot = Math.max(0, safeCopilot - officeWithCopilot);
  const flwStandard = Math.max(0, safeFrontline - flwWithCopilot);

  if (officeWithCopilot > 0) {
    list.push({
      id: "p-office-ai",
      name: {
        tr: "Ofis Çalışanları (Copilot + Veri Koruma)",
        en: "Office Staff (with Copilot)",
      },
      seats: officeWithCopilot,
      currentSkuHint: "m365-e3",
      needsDesktopOffice,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox,
      needsCopilot: true,
      needsAdvancedDlp: true,
    });
  }

  if (officeStandard > 0) {
    list.push({
      id: "p-office-std",
      name: {
        tr: "Standart Ofis Çalışanları",
        en: "Standard Office Staff",
      },
      seats: officeStandard,
      currentSkuHint: "m365-bp",
      needsDesktopOffice,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox,
      needsCopilot: false,
      needsAdvancedDlp: false,
    });
  }

  if (flwWithCopilot > 0) {
    list.push({
      id: "p-flw-ai",
      name: {
        tr: "Saha / Mobil Ekip (Copilot Dahil)",
        en: "Frontline Staff (with Copilot)",
      },
      seats: flwWithCopilot,
      currentSkuHint: "m365-f3",
      needsDesktopOffice: false,
      usesOnPremOffice: false,
      mobileOrWebOnly: true,
      needsMailbox: false,
      needsCopilot: true,
      needsAdvancedDlp: true,
    });
  }

  if (flwStandard > 0) {
    list.push({
      id: "p-flw-std",
      name: {
        tr: "Saha / Mobil Ekip",
        en: "Frontline Staff",
      },
      seats: flwStandard,
      currentSkuHint: "m365-f1",
      needsDesktopOffice: false,
      usesOnPremOffice: false,
      mobileOrWebOnly: true,
      needsMailbox: false,
      needsCopilot: false,
      needsAdvancedDlp: false,
    });
  }

  if (list.length === 0) {
    list.push({
      id: "p-unit",
      name: { tr: "1 Kullanıcı (Birim Fiyat)", en: "1 User (Unit Price)" },
      seats: 1,
      currentSkuHint: "m365-bp",
      needsDesktopOffice: true,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox: true,
      needsCopilot: false,
      needsAdvancedDlp: false,
    });
  }

  return list;
}

interface CellDisplayInfo {
  badgeKind: "included" | "addon" | "partial" | "missing";
  label: string;
  microHint: string;
  detailNote: string;
  citationUrl: string;
}

function getPlanCellDisplay(
  cap: Capability,
  planId: string,
  locale: Locale
): CellDisplayInfo {
  const baseSupport = cap.skuSupport[planId];
  const level = baseSupport?.level ?? "none";
  const detailNote =
    baseSupport?.note[locale] ??
    (locale === "tr" ? "Bu pakette dahil değildir." : "Not included in this plan.");
  const citationUrl = baseSupport?.citationUrl ?? "https://learn.microsoft.com/";

  if (cap.id === "core-office-desktop-apps") {
    if (planId === "m365-f1") {
      return {
        badgeKind: "missing",
        label: locale === "tr" ? "Salt Okunur" : "Read-Only",
        microHint: "Web",
        detailNote,
        citationUrl,
      };
    }
    if (planId === "m365-f3" || planId === "o365-e1") {
      return {
        badgeKind: "partial",
        label: locale === "tr" ? "Sadece Web" : "Web Only",
        microHint: locale === "tr" ? "Masaüstü yok" : "No desktop",
        detailNote,
        citationUrl,
      };
    }
    return {
      badgeKind: "included",
      label: locale === "tr" ? "✓ Tam Ofis" : "✓ Desktop",
      microHint: planId === "m365-e7" ? "+ Copilot" : locale === "tr" ? "5 Cihaz" : "5 Devices",
      detailNote,
      citationUrl,
    };
  }

  if (cap.id === "core-exchange-mailbox") {
    if (planId === "m365-f1") {
      return {
        badgeKind: "missing",
        label: "—",
        microHint: locale === "tr" ? "Kutu yok" : "No mailbox",
        detailNote,
        citationUrl,
      };
    }
    if (planId === "m365-f3") {
      return {
        badgeKind: "partial",
        label: "2 GB",
        microHint: "Kiosk",
        detailNote,
        citationUrl,
      };
    }
    if (planId === "o365-e1" || planId === "m365-bp") {
      return {
        badgeKind: "included",
        label: "✓ 50 GB",
        microHint:
          planId === "m365-bp"
            ? locale === "tr"
              ? "+ Arşiv"
              : "+ Archive"
            : "1 TB OneDrive",
        detailNote,
        citationUrl,
      };
    }
    return {
      badgeKind: "included",
      label: "✓ 100 GB",
      microHint: locale === "tr" ? "Sınırsız Arşiv" : "Unlim. Archive",
      detailNote,
      citationUrl,
    };
  }

  if (level === "full") {
    return {
      badgeKind: "included",
      label: locale === "tr" ? "✓ Dahil" : "✓ Included",
      microHint: "",
      detailNote,
      citationUrl,
    };
  }

  const addonChecks: { addonId: string; shortTag: string }[] = [
    { addonId: "purview-suite", shortTag: "+ Purview" },
    { addonId: "purview-suite-bp", shortTag: "+ Purview" },
    { addonId: "purview-suite-flw", shortTag: "+ Purview" },
    { addonId: "defender-suite", shortTag: "+ Defender" },
    { addonId: "entra-suite", shortTag: "+ Entra" },
    { addonId: "intune-suite", shortTag: "+ Intune" },
    { addonId: "teams-phone", shortTag: "+ Phone" },
    { addonId: "power-bi-pro", shortTag: "+ PBI Pro" },
  ];

  for (const cand of addonChecks) {
    const addonSup = cap.skuSupport[cand.addonId];
    if (!addonSup || addonSup.level !== "full") continue;
    const addonSku = M365_SKUS.find((s) => s.id === cand.addonId);
    if (addonSku?.eligibleBaseSkus?.includes(planId)) {
      return {
        badgeKind: "addon",
        label: cand.shortTag,
        microHint:
          level === "partial"
            ? locale === "tr"
              ? "Temeli dahil"
              : "Base partial"
            : locale === "tr"
            ? "Eklenti"
            : "Add-on",
        detailNote: `${detailNote} (${addonSku.shortName})`,
        citationUrl: addonSup.citationUrl || citationUrl,
      };
    }
  }

  if (level === "partial") {
    return {
      badgeKind: "partial",
      label: locale === "tr" ? "◐ Kısmi" : "◐ Partial",
      microHint: "",
      detailNote,
      citationUrl,
    };
  }

  if (cap.id === "backup-immutable-pitr") {
    return {
      badgeKind: "missing",
      label: "—",
      microHint: locale === "tr" ? "Harici / PAYG" : "External/PAYG",
      detailNote,
      citationUrl,
    };
  }

  return {
    badgeKind: "missing",
    label: "—",
    microHint: "",
    detailNote,
    citationUrl,
  };
}

type MatrixLens = "all" | "needed" | "e3_e5_diff" | "gaps";

function getSubFeaturePlanBadge(
  sub: SubFeatureItem,
  planId: string,
  locale: Locale,
  priceOverrides?: Record<string, number>,
  showCostMode?: boolean,
  currency: CurrencyCode = "USD"
): { kind: "included" | "addon" | "partial" | "missing"; text: string; tooltip?: string } {
  const baseLvl: SupportLevel = sub.basePlanSupport[planId] ?? "none";
  const matchedCode = sub.matchedServicePlans?.[planId];

  if (sub.kind === "rule") {
    if (baseLvl === "full") {
      return {
        kind: "partial",
        text: locale === "tr" ? "⚖ Kural Geçerli" : "⚖ Rule Applies",
        tooltip: sub.ruleNote?.[locale],
      };
    }
    return {
      kind: "missing",
      text: locale === "tr" ? "— Kısıt Yok" : "— No Cap",
    };
  }

  if (baseLvl === "full") {
    return {
      kind: "included",
      text: locale === "tr" ? "✓ Dahil" : "✓ Included",
      tooltip: matchedCode
        ? `${locale === "tr" ? "Resmi CSV Plan Kodu" : "Official CSV Plan"}: ${matchedCode}`
        : undefined,
    };
  }

  for (const addonId of sub.unlockedByAddons) {
    const addonSku = M365_SKUS.find((s) => s.id === addonId);
    if (addonSku?.eligibleBaseSkus?.includes(planId)) {
      const effPrice = priceOverrides?.[addonSku.id] ?? addonSku.listPriceUsd;
      const shortAddon = addonSku.shortName.split(" ")[0];
      return {
        kind: "addon",
        text: showCostMode
          ? `+${CURRENCY_SYMBOL[currency]}${effPrice} ${shortAddon}`
          : `+ ${shortAddon}`,
        tooltip: addonSku.name,
      };
    }
  }

  if (baseLvl === "partial") {
    return {
      kind: "partial",
      text: locale === "tr" ? "◐ Kısmi" : "◐ Partial",
      tooltip: sub.ruleNote?.[locale] || matchedCode,
    };
  }

  if (sub.provenance === "separate_sku") {
    return {
      kind: "missing",
      text: locale === "tr" ? "Ayrı SKU" : "Sep. SKU",
      tooltip: sub.separateSku?.[locale],
    };
  }

  if (sub.provenance === "third_party") {
    return {
      kind: "missing",
      text: locale === "tr" ? "— 3. Parti" : "— 3rd Party",
      tooltip:
        sub.ruleNote?.[locale] ||
        (locale === "tr"
          ? "Standart Microsoft 365 paketlerinde yer almaz; ekosistem ürünü gerektirir."
          : "Not included in standard Microsoft 365 suites; requires ecosystem product."),
    };
  }

  return { kind: "missing", text: "—" };
}

export default function LicensingWorkbench({
  mode = "reference",
}: {
  mode?: "reference" | "planner";
}) {
  const isPlanner = mode === "planner";
  const { dataLocale: locale, t } = useLocale();

  const [officeSeats, setOfficeSeats] = useState<number>(250);
  const [frontlineSeats, setFrontlineSeats] = useState<number>(0);
  const [copilotSeats, setCopilotSeats] = useState<number>(0);
  const [activePresetTag, setActivePresetTag] = useState<string>("ent-250");
  const [customPersonasOverride, setCustomPersonasOverride] = useState<
    WorkforcePersona[] | null
  >(null);

  // Capability-First Default: Cost Simulation is opt-in (off by default)
  const [showPersonaProfiler, setShowPersonaProfiler] = useState<boolean>(false);
  const [showCostMode, setShowCostMode] = useState<boolean>(false);
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [privatePriceOverrides, setPrivatePriceOverrides] = useState<
    Record<string, number>
  >({});

  // Default to pure Enterprise (E3/E5/F3) so SMB Business Premium is never pushed unless explicitly chosen
  const [agreementMode, setAgreementMode] =
    useState<AgreementMode>("ea_enterprise");
  const [requiredCapabilities, setRequiredCapabilities] = useState<string[]>(
    isPlanner ? CORE_DEFAULT_CHECKED : []
  );
  const [competitorSelections, setCompetitorSelections] = useState<
    Record<string, CompetitorAction>
  >({});

  // Start clean & collapsed on Reference Matrix so all 15 groups fit calmly on one screen
  const [referenceCompetitors, setReferenceCompetitors] = useState<Record<string, string>>({});
  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [matrixQuery, setMatrixQuery] = useState<string>("");
  const [matrixLens, setMatrixLens] = useState<MatrixLens>("all");
  const [regime, setRegime] = useState<LicensingRegime>("commercial");
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>("all");
  const [focusedPlanInRow, setFocusedPlanInRow] = useState<string>("m365-e3");

  const [showTenantAudit, setShowTenantAudit] = useState<boolean>(false);
  const [reviewProductId, setReviewProductId] = useState<string>();
  const [showDecisionBrief, setShowDecisionBrief] = useState<boolean>(false);
  const [activeMatrixView, setActiveMatrixView] = useState<"capabilities" | "addons">(
    "capabilities"
  );
  function selectMatrix(next: LicensingRegime, view: typeof activeMatrixView) {
    const url = new URL(window.location.href);
    url.searchParams.set("regime", next);
    url.searchParams.set("view", view);
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    setRegime(next);
    setActiveMatrixView(view);
  }
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(window.location.search);
      const value = params.get("regime");
      setRegime(value === "education" || value === "edu" ? "education" : value === "eea" ? "eea" : "commercial");
      setActiveMatrixView(params.get("view") === "addons" ? "addons" : "capabilities");
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const matrixTabs = useTabs(activeMatrixView, view => selectMatrix(regime, view));
  const [matrixContainerRef, matrixPillRef] = useSlidingPill(`${activeMatrixView}-${locale}`);
  const [regimeContainerRef, regimePillRef] = useSlidingPill(`${regime}-${locale}`);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [showAssistant, setShowAssistant] = useState<boolean>(false);
  const [magicPrompt, setMagicPrompt] = useState<string>("");
  const [magicLoading, setMagicLoading] = useState<boolean>(false);
  const [magicStatus, setMagicStatus] = useState<string>("");
  const [copiedShareUrl, setCopiedShareUrl] = useState<boolean>(false);
  const [printDateStr, setPrintDateStr] = useState<string>("");
  const [showOutOfScopeByRow, setShowOutOfScopeByRow] = useState<Record<string, boolean>>({});

  const activePlanColumns = useMemo(
    () => getMatrixColumnsForRegime(regime),
    [regime]
  );

  function toggleExpandedRow(capId: string) {
    setExpandedRowIds((prev) =>
      prev.includes(capId) ? prev.filter((x) => x !== capId) : [...prev, capId]
    );
  }

  const [priceReset, setPriceReset] = useState(0);
  const reviewCandidate = COMPETITOR_PRODUCTS.find(product => product.id === reviewProductId);

  function applyDiscountPercent(pct: number) {
    if (pct <= 0) {
      setPrivatePriceOverrides({});
      setPriceReset(value => value + 1);
      return;
    }
    const next: Record<string, number> = {};
    for (const s of M365_SKUS) {
      next[s.id] = Number((s.listPriceUsd * (1 - pct / 100)).toFixed(2));
    }
    setPrivatePriceOverrides(next);
  }

  const activePersonas = useMemo(() => {
    if (customPersonasOverride && customPersonasOverride.length > 0) {
      return customPersonasOverride;
    }
    const effectiveReqs =
      requiredCapabilities.length > 0 ? requiredCapabilities : CORE_DEFAULT_CHECKED;
    const wantsDesktop = effectiveReqs.includes("core-office-desktop-apps");
    const wantsMailbox = effectiveReqs.includes("core-exchange-mailbox");
    return buildSimplePersonas(
      officeSeats,
      frontlineSeats,
      copilotSeats,
      wantsDesktop,
      wantsMailbox
    );
  }, [
    customPersonasOverride,
    officeSeats,
    frontlineSeats,
    copilotSeats,
    requiredCapabilities,
  ]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setPrintDateStr(new Date().toISOString().slice(0, 10));
      const params = new URLSearchParams(window.location.search);
      const focusComp = params.get("focus");
      const reviewParam = params.get("review");
      if (isPlanner && reviewParam && COMPETITOR_PRODUCTS.some(product => product.id === reviewParam)) {
        setReviewProductId(reviewParam);
      }
      const encodedScenario = params.get("scenario");
      const capsParam = params.get("caps");
      const toolParam = params.get("tool");
      const viewParam = params.get("view");
      const regimeParam = params.get("regime");

      if (viewParam === "addons") {
        setActiveMatrixView("addons");
      }
      if (regimeParam === "edu" || regimeParam === "education") {
        setRegime("education");
      } else if (regimeParam === "eea") {
        setRegime("eea");
      }
      if (isPlanner && toolParam) {
        if (toolParam === "tco") setShowCostMode(true);
        else if (toolParam === "csv") setShowTenantAudit(true);
        else if (toolParam === "brief") setShowDecisionBrief(true);
      }

      if (capsParam) {
        const validCaps = capsParam
          .split(",")
          .filter((id) => CAPABILITIES.some((c) => c.id === id));
        if (validCaps.length > 0) {
          setRequiredCapabilities(
            isPlanner
              ? Array.from(new Set([...CORE_DEFAULT_CHECKED, ...validCaps]))
              : validCaps
          );
        }
      }

      const seats = Number(params.get("seats"));
      if (isPlanner && !encodedScenario && params.has("keep") && Number.isSafeInteger(seats) && seats > 0) {
        const ids = new Set(params.get("keep")?.split(","));
        setOfficeSeats(seats);
        setActivePresetTag("stack");
        setCompetitorSelections(Object.fromEntries(
          COMPETITOR_PRODUCTS.filter(product => ids.has(product.id)).map(product => [product.id, "keep" as const])
        ));
      }

      if (encodedScenario) {
        try {
          const payload = decodeScenario(encodedScenario);
          setOfficeSeats(payload.p.filter(p => !p.mobileOrWebOnly).reduce((n, p) => n + p.seats, 0));
          setFrontlineSeats(payload.p.filter(p => p.mobileOrWebOnly).reduce((n, p) => n + p.seats, 0));
          setCopilotSeats(payload.p.filter(p => p.needsCopilot).reduce((n, p) => n + p.seats, 0));
          setActivePresetTag("shared");
          setCustomPersonasOverride(payload.p);
          setShowPersonaProfiler(true);
          setCompetitorSelections(payload.c);
          setRequiredCapabilities(payload.r);
          setAgreementMode(payload.m);
          const url = new URL(window.location.href);
          url.searchParams.set("scenario", encodeScenario(payload));
          window.history.replaceState(null, "", url);
        } catch {
          const url = new URL(window.location.href);
          url.searchParams.delete("scenario");
          window.history.replaceState(null, "", url);
          showToast("Geçersiz senaryo / Invalid scenario", "info");
        }
      } else if (focusComp && COMPETITOR_PRODUCTS.some((c) => c.id === focusComp)) {
        const comp = COMPETITOR_PRODUCTS.find((c) => c.id === focusComp)!;
        const defaultAction: CompetitorAction =
          comp.relationship === "fills_native_gap" ||
          comp.relationship === "integrates_enhances"
            ? "keep"
            : "migrate";
        setActivePresetTag("focused");
        setCompetitorSelections({ [focusComp]: defaultAction });
        const matchingRow = Object.entries(ROW_COMPETITOR_MAP).find(([, ids]) =>
          ids.includes(focusComp)
        );
        if (matchingRow) {
          setExpandedRowIds([matchingRow[0]]);
        }
      }
    });
  }, [isPlanner]);

  const result = useMemo(
    () =>
      runDeterministicOptimizer({
        personas: activePersonas,
        competitorSelections,
        requiredCapabilities:
          requiredCapabilities.length > 0 ? requiredCapabilities : CORE_DEFAULT_CHECKED,
        agreementMode,
        privatePriceOverrides,
      }),
    [
      activePersonas,
      competitorSelections,
      requiredCapabilities,
      agreementMode,
      privatePriceOverrides,
    ]
  );

  // On Reference Matrix (/), NEVER highlight any plan column as 'Recommended' — 100% neutral!
  const recommendedBaseSkuIds = useMemo(() => {
    const ids = new Set<string>();
    if (!isPlanner) return ids;
    for (const p of result.prescriptions) {
      for (const sl of p.slices) {
        ids.add(sl.baseSku.id);
      }
    }
    return ids;
  }, [result, isPlanner]);

  const recommendedAddonIds = useMemo(() => {
    const ids = new Set<string>();
    if (!isPlanner) return ids;
    for (const p of result.prescriptions) {
      for (const sl of p.slices) {
        for (const a of sl.addons) {
          ids.add(a.id);
        }
      }
    }
    return ids;
  }, [result, isPlanner]);

  const aggregatedBundles = useMemo(() => {
    const map = new Map<
      string,
      {
        seats: number;
        baseName: string;
        addons: M365Sku[];
        title: string;
        unitUsd: number;
        subtotalUsd: number;
        rationale: string;
      }
    >();
    for (const p of result.prescriptions) {
      for (const sl of p.slices) {
        const addonStr = sl.addons.map((a) => a.shortName).join(" + ");
        const fullTitle = addonStr
          ? `${sl.baseSku.shortName} + ${addonStr}`
          : sl.baseSku.shortName;
        const existing = map.get(fullTitle);
        if (existing) {
          existing.seats += sl.seats;
          existing.subtotalUsd += sl.subtotalMonthlyUsd;
        } else {
          map.set(fullTitle, {
            seats: sl.seats,
            baseName: sl.baseSku.shortName,
            addons: sl.addons,
            title: fullTitle,
            unitUsd: sl.unitMonthlyUsd,
            subtotalUsd: sl.subtotalMonthlyUsd,
            rationale: sl.rationale[locale],
          });
        }
      }
    }
    return Array.from(map.values());
  }, [result, locale]);

  function applyCleanBaseline(
    seats: number,
    modeOverride: AgreementMode = "ea_enterprise",
    tag = "ent-250"
  ) {
    setActivePresetTag(tag);
    setAgreementMode(modeOverride);
    setCustomPersonasOverride(null);
    setShowPersonaProfiler(false);
    setOfficeSeats(seats);
    setFrontlineSeats(0);
    setCopilotSeats(0);
    setCompetitorSelections({});
    setRequiredCapabilities(CORE_DEFAULT_CHECKED);
    setMagicStatus("");
  }

  function applySamplePreset(presetId: string) {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetTag(found.id);
    setAgreementMode("milp_global_optimal");
    setCustomPersonasOverride(
      found.personas.map((p) => ({ ...p, name: { ...p.name } }))
    );
    setShowPersonaProfiler(true);
    const offSum = found.personas
      .filter((p) => !p.mobileOrWebOnly)
      .reduce((s, p) => s + p.seats, 0);
    const flwSum = found.personas
      .filter((p) => p.mobileOrWebOnly)
      .reduce((s, p) => s + p.seats, 0);
    const copSum = found.personas
      .filter((p) => p.needsCopilot)
      .reduce((s, p) => s + p.seats, 0);
    setOfficeSeats(offSum);
    setFrontlineSeats(flwSum);
    setCopilotSeats(copSum);
    setCompetitorSelections({ ...found.competitorSelections });
    setRequiredCapabilities(
      Array.from(new Set([...CORE_DEFAULT_CHECKED, ...found.requiredCapabilities]))
    );
    if (presetId === "gtb-copilot-enterprise") {
      setExpandedRowIds(["dlp-teams-endpoint"]);
    } else {
      setExpandedRowIds(["uem-mdm-remote-apple"]);
    }
    setMagicStatus("");
  }

  function onSeatInputChange(
    field: "office" | "frontline" | "copilot",
    val: number
  ) {
    setActivePresetTag("custom");
    setCustomPersonasOverride(null);
    const clean = Math.max(0, Math.min(250000, Math.round(val || 0)));
    if (field === "office") setOfficeSeats(clean);
    if (field === "frontline") setFrontlineSeats(clean);
    if (field === "copilot") setCopilotSeats(clean);
  }

  function openOrTogglePersonaEditor() {
    if (!showPersonaProfiler && !customPersonasOverride) {
      setCustomPersonasOverride(
        activePersonas.map((p) => ({ ...p, name: { ...p.name } }))
      );
    }
    setShowPersonaProfiler((prev) => !prev);
  }

  function updateCustomPersona(idx: number, patch: Partial<WorkforcePersona>) {
    setActivePresetTag("custom");
    const baseList = customPersonasOverride ?? activePersonas;
    const updated = baseList.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    setCustomPersonasOverride(updated);
  }

  function addCustomPersonaGroup() {
    setActivePresetTag("custom");
    const baseList = customPersonasOverride ?? activePersonas;
    setCustomPersonasOverride([
      ...baseList,
      {
        id: `p-grp-${baseList.length + 1}`,
        name: {
          tr: `Departman / Grup ${baseList.length + 1}`,
          en: `Department / Group ${baseList.length + 1}`,
        },
        seats: 50,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: false,
        needsCloudVoice: false,
        needsPowerBi: false,
      },
    ]);
  }

  function removeCustomPersonaGroup(idx: number) {
    const baseList = customPersonasOverride ?? activePersonas;
    if (baseList.length <= 1) return;
    setActivePresetTag("custom");
    setCustomPersonasOverride(baseList.filter((_, i) => i !== idx));
  }

  function toggleFeatureCheckbox(capId: string) {
    setActivePresetTag("custom");
    setRequiredCapabilities((prev) =>
      prev.includes(capId) ? prev.filter((id) => id !== capId) : [...prev, capId]
    );
  }

  function getRowCompetitorIds(capId: string): string[] {
    const modeled = ROW_COMPETITOR_MAP[capId] ?? [];
    if (isPlanner) return modeled;
    return [...new Set([...modeled, ...(EVIDENCE_COMPETITORS_BY_ROW.get(capId) ?? [])])];
  }

  function getSelectedCompetitorForRow(capId: string): CompetitorProduct | null {
    if (!isPlanner && referenceCompetitors[capId]) {
      return COMPETITOR_PRODUCTS.find((product) => product.id === referenceCompetitors[capId]) ?? null;
    }
    const candidateIds = getRowCompetitorIds(capId);
    for (const cid of candidateIds) {
      const act = competitorSelections[cid];
      if (act === "keep" || act === "migrate") {
        return COMPETITOR_PRODUCTS.find((c) => c.id === cid) || null;
      }
    }
    return null;
  }

  function handleRowCompetitorSelect(capId: string, newCompId: string) {
    if (!isPlanner) {
      setReferenceCompetitors((previous) => ({ ...previous, [capId]: newCompId }));
      if (newCompId !== "none" && !expandedRowIds.includes(capId)) toggleExpandedRow(capId);
      return;
    }
    setActivePresetTag("custom");
    const candidateIds = ROW_COMPETITOR_MAP[capId] || [];

    setCompetitorSelections((prev) => {
      const next = { ...prev };
      for (const cid of candidateIds) {
        if (next[cid]) next[cid] = "none";
      }
      if (newCompId !== "none") {
        const prod = COMPETITOR_PRODUCTS.find((c) => c.id === newCompId);
        const defaultAct: CompetitorAction =
          prod?.relationship === "replaces" ? "migrate" : "keep";
        next[newCompId] = defaultAct;
      }
      return next;
    });

    if (newCompId !== "none") {
      setExpandedRowIds((prev) => (prev.includes(capId) ? prev : [...prev, capId]));
    }
  }

  function setCompetitorActionInline(compId: string, action: CompetitorAction) {
    setActivePresetTag("custom");
    setCompetitorSelections((prev) => ({ ...prev, [compId]: action }));
  }

  async function runMagicSetup(e: React.FormEvent) {
    e.preventDefault();
    const text = magicPrompt.trim();
    if (!text) return;
    setMagicLoading(true);
    setMagicStatus("");
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, locale }),
      });
      const data = await res.json();
      if (res.ok && data?.extractedScenario) {
        setActivePresetTag("magic");
        const pList: WorkforcePersona[] = data.extractedScenario.personas;
        setCustomPersonasOverride(pList);
        setShowPersonaProfiler(true);
        setOfficeSeats(
          pList.filter((p) => !p.mobileOrWebOnly).reduce((s, p) => s + p.seats, 0)
        );
        setFrontlineSeats(
          pList.filter((p) => p.mobileOrWebOnly).reduce((s, p) => s + p.seats, 0)
        );
        setCopilotSeats(
          pList.filter((p) => p.needsCopilot).reduce((s, p) => s + p.seats, 0)
        );
        setCompetitorSelections(data.extractedScenario.competitorSelections);
        setRequiredCapabilities(
          Array.from(
            new Set([
              ...CORE_DEFAULT_CHECKED,
              ...data.extractedScenario.requiredCapabilities,
            ])
          )
        );
        setMagicStatus(
          locale === "tr"
            ? "Profil grupları ve tablo yazdığınız senaryoya göre kuruldu ✓"
            : "Persona profiles and matrix updated ✓"
        );
      }
    } catch {
      setMagicStatus(
        locale === "tr" ? "Bağlantı hatası oluştu." : "Connection error."
      );
    } finally {
      setMagicLoading(false);
    }
  }

  async function copyShareLink() {
    if (!window.confirm(locale === "tr"
      ? "Kişi sayıları, ürün kararları, anlaşma türü ve gereksinimler bağlantıyı alan herkese görünür. Profil adları ve fiyatlar paylaşılmaz. Devam edilsin mi?"
      : "Anyone with the link can see seat counts, product choices, agreement mode and requirements. Profile names and prices are excluded. Continue?")) return;
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("scenario", encodeScenario({
      m: agreementMode, p: activePersonas, c: competitorSelections, r: requiredCapabilities,
    }));
    url.searchParams.set("regime", regime);
    url.searchParams.set("view", activeMatrixView);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopiedShareUrl(true);
      showToast(locale === "tr" ? "Fiyatsız bağlantı kopyalandı" : "Price-free link copied");
      setTimeout(() => setCopiedShareUrl(false), 2400);
    } catch {
      setCopiedShareUrl(false);
      window.prompt(locale === "tr" ? "Bağlantıyı kopyalayın" : "Copy the link", url.href);
    }
  }

  const perUserAvg =
    result.totalSeats > 0
      ? (result.optimalM365MonthlyUsd / result.totalSeats).toFixed(2)
      : "0.00";

  const totalCompetitorsCount = COMPETITOR_PRODUCTS.length;
  const totalAtomicCount = ALL_SUB_FEATURES.length;
  const normalizedQuery = matrixQuery.trim().toLocaleLowerCase("tr");

  function filterAtomicSubFeaturesForCap(capId: string): SubFeatureItem[] {
    const baseList = ALL_SUB_FEATURES.filter((sf) => sf.parentCapabilityId === capId);
    return baseList.filter((sf) => {
      if (matrixLens === "e3_e5_diff") {
        const e3 = sf.basePlanSupport["m365-e3"] ?? "none";
        const e5 = sf.basePlanSupport["m365-e5"] ?? "none";
        if (e3 === e5 && sf.unlockedByAddons.length === 0) return false;
      } else if (matrixLens === "gaps") {
        if (
          sf.provenance !== "third_party" &&
          sf.provenance !== "separate_sku"
        ) {
          return false;
        }
      }
      if (!normalizedQuery) return true;
      const hay = subFeatureSearchText(sf);
      if (hay.includes(normalizedQuery)) return true;
      const rowComps = getRowCompetitorIds(capId);
      return rowComps.some((cid) => {
        const c = COMPETITOR_PRODUCTS.find((x) => x.id === cid);
        return (
          c &&
          `${c.vendor} ${c.productName}`
            .toLocaleLowerCase("tr")
            .includes(normalizedQuery)
        );
      });
    });
  }

  const sections = MATRIX_SECTIONS.filter(
    (sec) => activeSectionFilter === "all" || sec.id === activeSectionFilter
  ).map((section) => {
    const visibleCapIds = section.capabilityIds.filter((cid) => {
      if (matrixLens === "needed" && !requiredCapabilities.includes(cid)) {
        return false;
      }
      const capObj = CAPABILITIES.find((c) => c.id === cid);
      if (!capObj) return false;
      const matchingSubs = filterAtomicSubFeaturesForCap(cid);
      if (normalizedQuery) {
        const parentMatch = `${capObj.name.tr} ${capObj.name.en} ${capObj.description.tr}`
          .toLocaleLowerCase("tr")
          .includes(normalizedQuery);
        return parentMatch || matchingSubs.length > 0;
      }
      if (matrixLens === "e3_e5_diff" || matrixLens === "gaps") {
        return matchingSubs.length > 0;
      }
      return true;
    });

    return { section, visibleCapIds };
  }).filter(group => group.visibleCapIds.length > 0);

  function matrixCell(cap: Capability, col: (typeof activePlanColumns)[number]) {
    const rawCell = getPlanCellDisplay(
      cap,
      col.basePlanId,
      locale
    );
    const eeaOverride =
      regime === "eea" &&
      isTeamsDependentCapability(cap.id) &&
      rawCell.badgeKind === "included"
        ? getEeaTeamsAddonBadge(locale)
        : null;
    const eduOverride =
      regime === "education"
        ? getEducationCapabilityOverride(
            cap.id,
            col.basePlanId,
            locale
          )
        : null;
    const activeOverride = eeaOverride ?? eduOverride;
    const badgeKind = activeOverride
      ? activeOverride.kind
      : rawCell.badgeKind;
    const badgeLabel = activeOverride
      ? activeOverride.label
      : rawCell.label;
    const microHint = activeOverride
      ? activeOverride.microHint
      : rawCell.microHint;
    return { badgeKind, badgeLabel, microHint, detail: activeOverride?.microHint || rawCell.detailNote };
  }

  function exportMatrix(pdf: boolean) {
    const tr = locale === "tr";
    const headers = [tr ? "Yetenek" : "Capability", tr ? "Seçili ürün" : "Selected product",
      ...activePlanColumns.map(col => col.shortName)];
    const rows = sections.flatMap(({ visibleCapIds }) => visibleCapIds.map(id => {
      const cap = CAPABILITIES.find(item => item.id === id)!;
      return [cap.name[locale], getSelectedCompetitorForRow(id)?.productName ?? "—",
        ...activePlanColumns.map(col => {
          const cell = matrixCell(cap, col);
          return [cell.badgeLabel, cell.microHint].filter(Boolean).join(" · ");
        })];
    }));
    const title = REGIME_LABELS[regime][locale];
    if (pdf) openPrintableExecutiveBrief({
      title, subtitle: tr ? "Görünen ana yetenekler" : "Visible capabilities", locale,
      kpis: [], tables: [{ title, headers, rows }],
    });
    else downloadCsvReport("capagraph-matrix-" + regime + ".csv", headers, rows);
  }

  return (
    <div>
      <SiteNav active={isPlanner ? "planner" : "matrix"} />

      <main className="matrix-workbench-shell">
        <div className="print-only-header">
          <strong>Capagraph — Microsoft 365 Paket, Eklenti & Ekosistem Raporu</strong>
          {isPlanner && (
            <div>
              {printDateStr ? `Tarih: ${printDateStr} · ` : ""}Toplam Kullanıcı:{" "}
              {result.totalSeats}
            </div>
          )}
        </div>

        {/* Compact, Low-Prose Top Bar */}
        <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
          <div>
            <h1 style={{ marginBottom: isPlanner ? 0 : "0.25rem" }}>
              {isPlanner
                ? locale === "tr"
                  ? "Paket, Departman Profili & Lisans Reçetesi Planlayıcı"
                  : "Plan, Workforce Persona & License BoM Builder"
                : locale === "tr"
                ? "Kurumsal Güvenlik & Microsoft 365 Yetenek Karşılaştırma Matrisi"
                : "Enterprise Security & Microsoft 365 Capability Matrix"}
            </h1>
            {!isPlanner && (
              <p
                style={{
                  margin: 0,
                  fontSize: "0.84rem",
                  color: "var(--ink-secondary)",
                  maxWidth: "74ch",
                  lineHeight: 1.45,
                }}
              >
                {locale === "tr"
                  ? "Kurumsal güvenlik ürünlerini, üreticilerin resmî belgelerine dayanarak karşılaştırın. Hangi yeteneğin hangi pakette ve hangi koşullarda sunulduğunu görün."
                  : "Compare enterprise security products against official vendor documentation. See which package includes each capability, under what conditions, and how to validate it in a PoC."}
              </p>
            )}
          </div>

          <div className="v3-action-group">
            {!isPlanner ? (
              <>
                {requiredCapabilities.length > 0 ? (
                  <Link
                    href={`/planner?caps=${requiredCapabilities.join(",")}`}
                    className="btn-primary"
                    style={{ textDecoration: "none", fontSize: "0.8rem", padding: "0.42rem 0.85rem" }}
                  >
                    {locale === "tr"
                      ? `Seçilen ${requiredCapabilities.length} Yetenekle Paket Planla →`
                      : `Plan Bundle for ${requiredCapabilities.length} Selected →`}
                  </Link>
                ) : (
                  <Link
                    href="/planner"
                    className="v3-pill"
                    style={{ textDecoration: "none" }}
                  >
                    {locale === "tr"
                      ? "Paket & Profil Planlayıcı →"
                      : "Plan & Persona Builder →"}
                  </Link>
                )}
              </>
            ) : (
              <>
                <button
                  id="toggle-csv-audit-btn"
                  type="button"
                  className={`v3-pill ${showTenantAudit ? "active" : ""}`}
                  onClick={() => setShowTenantAudit((prev) => !prev)}
                >
                  {locale === "tr" ? "CSV Lisans Yükle" : "Import Tenant CSV"}
                </button>
                <button
                  id="toggle-profiler-btn"
                  type="button"
                  className={`v3-pill ${showPersonaProfiler ? "active" : ""}`}
                  onClick={openOrTogglePersonaEditor}
                >
                  {locale === "tr"
                    ? `Profiller (${activePersonas.length})`
                    : `Personas (${activePersonas.length})`}
                </button>
                <button
                  id="toggle-cost-mode-btn"
                  type="button"
                  className={`v3-pill ${showCostMode ? "active" : ""}`}
                  onClick={() => setShowCostMode((prev) => !prev)}
                >
                  {locale === "tr"
                    ? showCostMode
                      ? `Maliyet (${CURRENCY_SYMBOL[currency]}) ✓`
                      : "Maliyet Simülatörü"
                    : showCostMode
                    ? `Cost (${CURRENCY_SYMBOL[currency]}) ✓`
                    : "Cost Simulator"}
                </button>
                <button
                  id="toggle-brief-btn"
                  type="button"
                  className={`v3-pill ${showDecisionBrief ? "active" : ""}`}
                  onClick={() => setShowDecisionBrief((prev) => !prev)}
                >
                  {locale === "tr" ? "Karar Özeti (Brief)" : "Decision Brief"}
                </button>
                <button
                  id="toggle-assistant-btn"
                  type="button"
                  className={`v3-pill ${showAssistant ? "active" : ""}`}
                  onClick={() => setShowAssistant((prev) => !prev)}
                >
                  {locale === "tr" ? "Yazarak Kur" : "Describe"}
                </button>
                <button
                  id="share-scenario-btn"
                  type="button"
                  className="v3-pill"
                  onClick={copyShareLink}
                >
                  {copiedShareUrl
                    ? locale === "tr"
                      ? "Kopyalandı ✓"
                      : "Copied ✓"
                    : locale === "tr"
                    ? "Paylaş"
                    : "Share"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4-Vertical PoC Evaluation Kit Showcase Strip (Homepage Only) */}
        {!isPlanner && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.45rem",
              marginBottom: "0.85rem",
              fontSize: "0.75rem",
              color: "var(--ink-muted)",
            }}
          >
            <span style={{ fontWeight: 600, color: "var(--ink-secondary)" }}>
              {locale === "tr" ? "Hazır PoC & Şartname Setleri:" : "Ready PoC & RFP Kits:"}
            </span>
            <Link href="/vs?a=netskope-one-sse&b=forcepoint-dlp&m365=m365-e5" className="v3-pill" style={{ textDecoration: "none" }}>
              {locale === "tr" ? "Endpoint DLP (Purview · Netskope · Forcepoint)" : "Endpoint DLP (Purview · Netskope · Forcepoint)"}
            </Link>
            <Link href="/rfp?template=rfp-edr" className="v3-pill" style={{ textDecoration: "none" }}>
              {locale === "tr" ? "EDR / XDR PoC" : "EDR / XDR PoC"}
            </Link>
            <Link href="/rfp?template=rfp-email" className="v3-pill" style={{ textDecoration: "none" }}>
              {locale === "tr" ? "Email & BEC PoC" : "Email & BEC PoC"}
            </Link>
            <Link href="/rfp?template=rfp-backup" className="v3-pill" style={{ textDecoration: "none" }}>
              {locale === "tr" ? "M365 Backup PoC" : "M365 Backup PoC"}
            </Link>
          </div>
        )}

        {/* PLANNER-ONLY PANELS: CSV Tenant Audit, Decision Brief, Cost Drawer */}
        {isPlanner && showTenantAudit && (
          <div className="v12-panel-unfold">
            <TenantCsvAuditPanel
              locale={locale}
              competitorSelections={competitorSelections}
              onApplyAudit={(personas, inferredCaps) => {
                setActivePresetTag("tenant-csv");
                setCustomPersonasOverride(personas);
                setShowPersonaProfiler(true);
                if (inferredCaps.length > 0) {
                  setRequiredCapabilities(
                    Array.from(new Set([...CORE_DEFAULT_CHECKED, ...inferredCaps]))
                  );
                }
              }}
              onClose={() => setShowTenantAudit(false)}
            />
          </div>
        )}

        {isPlanner && showDecisionBrief && (
          <div className="v12-panel-unfold">
            {reviewCandidate && <section className="v3-control-strip">
              <strong>{reviewCandidate.productName}</strong>
              <p>{locale === "tr" ? "Ürünü incelemek senaryoyu değiştirmez. Maliyet hesabı için bir karar seçin." : "Reviewing a product leaves your scenario unchanged. Choose a decision to model costs."}</p>
              <div className="v3-preset-pills">
                {(["keep", "migrate", "none"] as const).map(action =>
                  <button key={action} type="button" className="v3-pill"
                    aria-pressed={(competitorSelections[reviewCandidate.id] ?? "none") === action}
                    onClick={() => {
                      setCompetitorActionInline(reviewCandidate.id, action);
                      if (action !== "none") setShowCostMode(true);
                    }}>
                    {(locale === "tr" ? { keep: "Koru ve maliyeti gör", migrate: "Geçiş maliyetini gör", none: "Kararı kaldır" }
                      : { keep: "Keep and view cost", migrate: "Model migration cost", none: "Clear decision" })[action]}
                  </button>)}
              </div>
            </section>}
            <ExecutiveDecisionBriefPanel
              reviewProductId={reviewProductId}
              locale={locale}
              result={result}
              competitorSelections={competitorSelections}
              requiredCapabilities={
                requiredCapabilities.length > 0
                  ? requiredCapabilities
                  : CORE_DEFAULT_CHECKED
              }
              dateStr={printDateStr}
              onClose={() => setShowDecisionBrief(false)}
            />
          </div>
        )}

        {isPlanner && showCostMode && (
          <section
            className="v4-profile-panel v12-panel-unfold"
            aria-label="İsteğe Bağlı Maliyet ve Kurumsal Teklif Simülatörü"
          >
            <div className="v4-profile-header">
              <div>
                <h2>
                  {locale === "tr"
                    ? "Teklif Birim Fiyat & İskonto Simülatörü"
                    : "Partner Quote & Discount Simulator"}
                </h2>
              </div>
              <div className="v3-preset-pills">
                <small>{locale === "tr" ? "Para birimi seçimi kur dönüşümü yapmaz. Liste bazlı değerler USD’dir." : "Currency selection does not convert rates. List values are in USD."}</small>
                {(["USD", "EUR", "TRY"] as CurrencyCode[]).map((curCode) => (
                  <button
                    key={curCode}
                    type="button"
                    className={`v3-pill ${currency === curCode ? "active" : ""}`}
                    onClick={() => setCurrency(curCode)}
                  >
                    {curCode} ({CURRENCY_SYMBOL[curCode]})
                  </button>
                ))}
                <button
                  type="button"
                  className="v3-pill"
                  onClick={() => applyDiscountPercent(10)}
                >
                  -10% EA/CSP
                </button>
                <button
                  type="button"
                  className="v3-pill"
                  onClick={() => applyDiscountPercent(18)}
                >
                  {locale === "tr" ? "-18% Kurumsal" : "-18% Enterprise"}
                </button>
                <button
                  type="button"
                  className="v3-pill"
                  onClick={() => applyDiscountPercent(0)}
                >
                  {locale === "tr" ? "Tüm özel fiyatları ve indirimleri sil" : "Clear all private prices and discounts"}
                </button>
                <button
                  type="button"
                  className="v3-pill"
                  onClick={() => setShowCostMode(false)}
                >
                  ✕
                </button>
              </div>
            </div>

            <p>{locale === "tr" ? "Özel fiyatlar paylaşım bağlantısına eklenmez. Paneli kapatmak Microsoft fiyatlarını silmez." : "Shared links exclude quotes. Closing this panel retains Microsoft prices in memory."}</p>
            <div className="v5-price-grid">
              {M365_SKUS.map((sku) => {
                const val = privatePriceOverrides[sku.id] ?? sku.listPriceUsd;
                return (
                  <label
                    key={sku.id}
                    className="v5-price-item"
                    title={`${sku.shortName} · ${sku.officialStringId}`}
                  >
                    <span className="v5-price-label">
                      <strong>{sku.shortName}</strong>
                    </span>
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={100000}
                      autoComplete="off"
                      value={val}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        setPrivatePriceOverrides((prev) => ({
                          ...prev,
                          [sku.id]: Number.isFinite(num) && num >= 0 ? num : sku.listPriceUsd,
                        }));
                      }}
                    />
                  </label>
                );
              })}
            </div>

            <TcoConsolidationPanel
              key={priceReset}
              hasPrivatePrices={Object.keys(privatePriceOverrides).length > 0}
              locale={locale}
              result={result}
              competitorSelections={competitorSelections}
              currencySymbol={CURRENCY_SYMBOL[currency]}
              currencyCode={currency}
            />
          </section>
        )}

        {isPlanner && (
          <section
            className="v3-control-strip"
            aria-label="Kullanıcı Sayıları ve Ölçek Seçimi"
          >
            <div className="v3-control-row">
              <div className="v3-seat-inputs">
                <div className="v3-seat-field">
                  <label htmlFor="seats-office-input">
                    {locale === "tr" ? "Ofis:" : "Office:"}
                  </label>
                  <input
                    id="seats-office-input"
                    type="number"
                    min={0}
                    max={250000}
                    value={officeSeats}
                    onChange={(e) =>
                      onSeatInputChange("office", Number(e.target.value))
                    }
                  />
                </div>

                <div className="v3-seat-field">
                  <label htmlFor="seats-flw-input">
                    {locale === "tr" ? "Saha:" : "Frontline:"}
                  </label>
                  <input
                    id="seats-flw-input"
                    type="number"
                    min={0}
                    max={250000}
                    value={frontlineSeats}
                    onChange={(e) =>
                      onSeatInputChange("frontline", Number(e.target.value))
                    }
                  />
                </div>

                <div className="v3-seat-field">
                  <label htmlFor="seats-copilot-input">Copilot:</label>
                  <input
                    id="seats-copilot-input"
                    type="number"
                    min={0}
                    max={250000}
                    value={copilotSeats}
                    onChange={(e) =>
                      onSeatInputChange("copilot", Number(e.target.value))
                    }
                  />
                </div>
              </div>

              <div className="v3-preset-pills">
                <span className="v3-preset-label">
                  {locale === "tr" ? "Lisans Ölçeği:" : "Scale:"}
                </span>
                <button
                  id="preset-ent-250"
                  type="button"
                  className={`v3-pill ${activePresetTag === "ent-250" ? "active" : ""}`}
                  onClick={() => applyCleanBaseline(250, "ea_enterprise", "ent-250")}
                >
                  {locale === "tr" ? "Kurumsal Standart (E3 / E5)" : "Enterprise (E3 / E5)"}
                </button>
                <button
                  id="preset-smb-100"
                  type="button"
                  className={`v3-pill ${activePresetTag === "smb-100" ? "active" : ""}`}
                  onClick={() =>
                    applyCleanBaseline(100, "milp_global_optimal", "smb-100")
                  }
                >
                  {locale === "tr"
                    ? "KOBİ ≤300 Havuzu (Business)"
                    : "SMB ≤300 Pool (Business)"}
                </button>
                <button
                  id="preset-gtb-demo"
                  type="button"
                  className={`v3-pill ${
                    activePresetTag === "gtb-copilot-enterprise" ? "active" : ""
                  }`}
                  onClick={() => applySamplePreset("gtb-copilot-enterprise")}
                >
                  {locale === "tr"
                    ? "Vaka: 1.250 Kişi + CrowdStrike"
                    : "Case: 1,250 + CrowdStrike"}
                </button>
                <button
                  id="preset-smb-demo"
                  type="button"
                  className={`v3-pill ${
                    activePresetTag === "partner-coexistence-pitch" ? "active" : ""
                  }`}
                  onClick={() => applySamplePreset("partner-coexistence-pitch")}
                >
                  {locale === "tr"
                    ? "Vaka: 380 Kişi Karma"
                    : "Case: 380 Hybrid"}
                </button>
              </div>
            </div>

            {showAssistant && (
              <form
                onSubmit={runMagicSetup}
                className="quick-magic-bar"
                style={{ marginTop: "0.2rem" }}
              >
                <input
                  id="v3-magic-input"
                  type="text"
                  className="quick-magic-input"
                  value={magicPrompt}
                  onChange={(e) => setMagicPrompt(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? "Örn: 450 ofis, 200 saha çalışanımız var; CrowdStrike kalacak, 100 kişiye Copilot..."
                      : "e.g., 450 office, 200 frontline; keep CrowdStrike, 100 Copilot..."
                  }
                />
                <button
                  id="v3-magic-submit"
                  type="submit"
                  className="btn-primary"
                  disabled={magicLoading}
                >
                  {magicLoading ? "..." : locale === "tr" ? "Uygula" : "Apply"}
                </button>
              </form>
            )}
            {magicStatus && (
              <div
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--emerald-ink)",
                }}
              >
                {magicStatus}
              </div>
            )}
          </section>
        )}

        {isPlanner && showPersonaProfiler && (
          <section
            className="v4-profile-panel"
            aria-label="Departman Profilleme Matrisi"
          >
            <div className="v4-profile-header">
              <div>
                <h2>
                  {locale === "tr"
                    ? "Departman Profilleme & Modüler Eklenti Ataması"
                    : "Department Persona & Add-on Assignment"}
                </h2>
              </div>
              <button
                id="add-persona-group-btn"
                type="button"
                className="btn-secondary"
                onClick={addCustomPersonaGroup}
              >
                {locale === "tr" ? "+ Departman Ekle" : "+ Add Group"}
              </button>
            </div>

            <div className="v3-matrix-scroll">
              <table className="v4-persona-table">
                <thead>
                  <tr>
                    <th>{locale === "tr" ? "Departman" : "Group"}</th>
                    <th>{locale === "tr" ? "Kişi" : "Seats"}</th>
                    <th>{locale === "tr" ? "İhtiyaçlar" : "Workloads"}</th>
                    <th>{locale === "tr" ? "Atanan Paket + Eklenti" : "Assigned Bundle"}</th>
                    <th>
                      {showCostMode
                        ? locale === "tr"
                          ? "Aylık"
                          : "Monthly"
                        : locale === "tr"
                        ? "Aile"
                        : "Family"}
                    </th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {activePersonas.map((pers, idx) => {
                    const presc = result.prescriptions.find(
                      (pr) => pr.personaId === pers.id
                    );
                    return (
                      <tr key={pers.id}>
                        <td>
                          <input
                            type="text"
                            className="v4-persona-name-input"
                            value={pers.name[locale]}
                            onChange={(e) =>
                              updateCustomPersona(idx, {
                                name: {
                                  ...pers.name,
                                  [locale]: e.target.value,
                                },
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={250000}
                            className="v4-persona-seat-input"
                            value={pers.seats}
                            onChange={(e) =>
                              updateCustomPersona(idx, {
                                seats: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="v4-need-pills">
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsDesktopOffice && !pers.mobileOrWebOnly
                                  ? "on"
                                  : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsDesktopOffice: !pers.needsDesktopOffice,
                                  mobileOrWebOnly: pers.needsDesktopOffice,
                                })
                              }
                            >
                              {locale === "tr" ? "Masaüstü Office" : "Desktop Office"}
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.mobileOrWebOnly ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  mobileOrWebOnly: !pers.mobileOrWebOnly,
                                  needsDesktopOffice: pers.mobileOrWebOnly,
                                })
                              }
                            >
                              {locale === "tr" ? "Saha (Web/Mobil)" : "Frontline"}
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsMailbox ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsMailbox: !pers.needsMailbox,
                                })
                              }
                            >
                              {locale === "tr" ? "E-Posta" : "Mailbox"}
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsAdvancedDlp ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsAdvancedDlp: !pers.needsAdvancedDlp,
                                })
                              }
                            >
                              Purview DLP
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsCloudVoice ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsCloudVoice: !pers.needsCloudVoice,
                                })
                              }
                            >
                              Teams Phone
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsPowerBi ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsPowerBi: !pers.needsPowerBi,
                                })
                              }
                            >
                              Power BI Pro
                            </button>
                            <button
                              type="button"
                              className={`v4-need-chip ${
                                pers.needsCopilot ? "on" : ""
                              }`}
                              onClick={() =>
                                updateCustomPersona(idx, {
                                  needsCopilot: !pers.needsCopilot,
                                })
                              }
                            >
                              M365 Copilot
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="v3-rec-packages">
                            {presc?.slices.map((sl, sIdx) => (
                              <span key={sIdx} className="v3-pkg-badge">
                                {sl.seats}× {sl.baseSku.shortName}
                                {sl.addons.length > 0 &&
                                  ` + ${sl.addons.map((a) => a.shortName).join(" + ")}`}
                                {showCostMode && (
                                  <small>
                                    {" "}
                                    ({CURRENCY_SYMBOL[currency]}
                                    {sl.unitMonthlyUsd.toFixed(2)})
                                  </small>
                                )}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          {showCostMode ? (
                            <strong>
                              {presc
                                ? formatMoney(presc.totalMonthlyUsd, currency)
                                : `${CURRENCY_SYMBOL[currency]}0`}
                              /{locale === "tr" ? "ay" : "mo"}
                            </strong>
                          ) : (
                            <span className="v4-guid-pill" style={{ marginLeft: 0 }}>
                              {pers.mobileOrWebOnly
                                ? locale === "tr"
                                  ? "Saha (F)"
                                  : "Frontline"
                                : presc?.slices[0]?.baseSku.id === "m365-bp"
                                ? "Business ≤300"
                                : "Enterprise"}
                            </span>
                          )}
                        </td>
                        <td>
                          {activePersonas.length > 1 && (
                            <button
                              type="button"
                              className="v3-compare-trigger"
                              onClick={() => removeCustomPersonaGroup(idx)}
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isPlanner && (
          <section className="v3-rec-banner" aria-label="Optimal Lisans Reçetesi">
            <div>
              <span className="v3-rec-kicker">
                {locale === "tr"
                  ? `Optimal Lisans Reçetesi (${result.totalSeats.toLocaleString(
                      "en-US"
                    )} Kullanıcı)`
                  : `Optimal License Prescription (${result.totalSeats.toLocaleString(
                      "en-US"
                    )} Users)`}
              </span>
              <div className="v3-rec-packages">
                {aggregatedBundles.map((b) => (
                  <span key={b.title} className="v3-pkg-badge">
                    {b.seats}× {b.title}
                    {showCostMode && (
                      <small>
                        {" "}
                        ({CURRENCY_SYMBOL[currency]}
                        {b.unitUsd.toFixed(2)}/{locale === "tr" ? "kişi" : "u"})
                      </small>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="v3-rec-price-block">
              {showCostMode ? (
                <>
                  <span className="v3-rec-kicker">
                    {locale === "tr" ? "Simüle Aylık Toplam" : "Simulated Monthly"}
                  </span>
                  <div className="v3-rec-total">
                    {formatMoney(result.optimalM365MonthlyUsd, currency)}
                    <span>/{locale === "tr" ? "ay" : "mo"}</span>
                  </div>
                  <span className="v3-rec-sub">
                    {locale === "tr"
                      ? `Ort. ${CURRENCY_SYMBOL[currency]}${perUserAvg}/kişi`
                      : `Avg ${CURRENCY_SYMBOL[currency]}${perUserAvg}/u`}
                  </span>
                </>
              ) : (
                <>
                  <span className="v3-rec-kicker">
                    {locale === "tr" ? "Atanan Mimari" : "Architecture"}
                  </span>
                  <div className="v3-rec-total" style={{ fontSize: "1.14rem" }}>
                    {locale === "tr"
                      ? `${recommendedBaseSkuIds.size} Ana Paket · ${recommendedAddonIds.size} Eklenti`
                      : `${recommendedBaseSkuIds.size} Base · ${recommendedAddonIds.size} Add-on`}
                  </div>
                  <span className="v3-rec-sub">
                    <button
                      type="button"
                      className="doc-link"
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontSize: "inherit",
                      }}
                      onClick={() => setShowCostMode(true)}
                    >
                      {locale === "tr"
                        ? "Teklif fiyatıyla bütçe simüle et →"
                        : "Simulate with partner quote →"}
                    </button>
                  </span>
                </>
              )}
            </div>

            <div>
              <span className="v3-rec-kicker">
                {locale === "tr" ? "Atama Gerekçesi" : "Rationale"}
              </span>
              <p className="v3-rec-why">{aggregatedBundles[0]?.rationale}</p>
            </div>
          </section>
        )}

        {/* v8.0 ULTRA-CLEAN 2-TAB MATRIX SWITCH: CAPABILITIES (196) | ADD-ON MATRIX (54) */}
        <div className="v8-view-switch-bar">
          <div
            ref={matrixContainerRef}
            className="v8-segmented-tabs"
            role="tablist"
            aria-label={t.accessibility.matrixView}
            {...matrixTabs.tabListProps}
          >
            <span
              ref={matrixPillRef}
              className="v12-seg-pill"
              aria-hidden="true"
              style={{ opacity: 0 }}
            />
            <button
              type="button"
              {...matrixTabs.tabProps("capabilities")}
              className={`v8-seg-tab ${
                activeMatrixView === "capabilities" ? "active" : ""
              }`}
            >
              {locale === "tr"
                ? `Yetenek Matrisi (${totalAtomicCount})`
                : `Capability Matrix (${totalAtomicCount})`}
            </button>
            <button
              type="button"
              {...matrixTabs.tabProps("addons")}
              className={`v8-seg-tab ${activeMatrixView === "addons" ? "active" : ""}`}
            >
              {locale === "tr"
                ? "Eklenti (Add-on) Matrisi (54 SKU)"
                : "Add-on Eligibility Matrix (54 SKUs)"}
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
            <div
              ref={regimeContainerRef}
              className="v8-regime-seg"
              role="group"
              aria-label={t.accessibility.licensingRegime}
            >
              <span
                ref={regimePillRef}
                className="v12-seg-pill"
                aria-hidden="true"
                style={{ opacity: 0 }}
              />
              {(["commercial", "eea", "education"] as LicensingRegime[]).map((regKey) => (
                <button
                  key={regKey}
                  type="button"
                  className={`v8-regime-btn ${regime === regKey ? "active" : ""}`}
                  aria-pressed={regime === regKey}
                  onClick={() => selectMatrix(regKey, activeMatrixView)}
                >
                  {REGIME_LABELS[regKey][locale]}
                </button>
              ))}
            </div>
            {activeMatrixView === "capabilities" && <>
              <button type="button" className="v3-pill" disabled={!sections.length} onClick={() => exportMatrix(false)}>CSV</button>
              <button type="button" className="v3-pill" disabled={!sections.length} onClick={() => exportMatrix(true)}>PDF</button>
            </>}
          </div>
        </div>

        {/* Academic Licensing Context Strip (shown only in Education A1/A3/A5 regime) */}
        {regime === "education" && (
          <div
            role="note"
            style={{
              marginBottom: "0.85rem",
              padding: "0.7rem 0.95rem",
              borderRadius: "10px",
              border: "1px solid var(--border-subtle)",
              background: "var(--accent-soft)",
              color: "var(--ink-primary)",
              fontSize: "0.81rem",
              lineHeight: 1.5,
              display: "flex",
              flexDirection: "column",
              gap: "0.2rem",
            }}
          >
            <div>
              <strong style={{ color: "var(--accent-ink)" }}>
                {locale === "tr"
                  ? "Eğitim (A1 / A3 / A5) Lisans Kapsamı:"
                  : "Education (A1 / A3 / A5) Licensing Scope:"}
              </strong>{" "}
              {locale === "tr"
                ? "Çekirdek güvenlik, kimlik ve ofis servis planları E1/E3/E5 ile paraleldir. Office 365 A1 kiracı başına 100 TB havuz depolama (100 GB OneDrive/kullanıcı) kuralına tabidir; M365 A3/A5 ise Intune for Education ve 1:40 Student Use Benefit haklarını içerir."
                : "Core security, identity, and Office service plans mirror E1/E3/E5. Office 365 A1 is subject to Microsoft's 100 TB pooled tenant storage (100 GB OneDrive/user); M365 A3/A5 include Intune for Education and 1:40 Student Use Benefit."}
            </div>
            <div style={{ color: "var(--ink-secondary)", fontSize: "0.77rem" }}>
              {locale === "tr"
                ? `Rakip kıyaslama sütunundaki ${totalCompetitorsCount} ürün, üniversite/okul IT ve siber güvenlik altyapısı (EDR, E-Posta, DLP, Yedekleme, Kimlik, UEM) açısından karşılaştırılır; akademik LMS araçları (Canvas/Moodle) kapsam dışıdır.`
                : `The ${totalCompetitorsCount} tracked vendors are compared from a campus IT & cybersecurity infrastructure perspective (EDR, Email Security, DLP, Backup, Identity, UEM); academic LMS tools (Canvas/Moodle) are out of scope.`}
            </div>
          </div>
        )}

        {/* MAIN INTERACTIVE MATRIX WITH FULL ATOMIC DRILLDOWN */}
        {activeMatrixView === "capabilities" ? (
        <section
          className="v3-matrix-card v8-enter-card"
          {...matrixTabs.panelProps("capabilities")}
        >
          {/* v8.0 Single-Row Calm Toolbar + Collapsible Filters Drawer */}
          <div className="v5-matrix-toolbar">
            <div className="v8-calm-bar">
              <div className="v5-search-wrap" style={{ flex: "1 1 320px", marginBottom: 0 }}>
                <input
                  id="v5-matrix-search"
                  type="search"
                  className="v5-search-input"
                  value={matrixQuery}
                  onChange={(e) => setMatrixQuery(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? `${totalAtomicCount} yetenek, Service Plan veya ${totalCompetitorsCount} rakip ara (BitLocker, LAPS, DLP, Symantec...)`
                      : `Search ${totalAtomicCount} capabilities, Service Plans, or ${totalCompetitorsCount} tools...`
                  }
                />
                {matrixQuery && (
                  <button
                    type="button"
                    className="v5-search-clear"
                    onClick={() => setMatrixQuery("")}
                  aria-label={locale === "tr" ? "Aramayı temizle" : "Clear search"}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="v8-calm-actions">
                <button
                  type="button"
                  className={`v8-filter-toggle ${
                    showAdvancedFilters ||
                    matrixLens !== "all" ||
                    activeSectionFilter !== "all"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => setShowAdvancedFilters((v) => !v)}
                  aria-expanded={showAdvancedFilters}
                >
                  {locale === "tr" ? "Filtreler" : "Filters"}
                  {(matrixLens !== "all" || activeSectionFilter !== "all") && (
                    <span className="v8-filter-badge">
                      {(matrixLens !== "all" ? 1 : 0) +
                        (activeSectionFilter !== "all" ? 1 : 0)}
                    </span>
                  )}
                  <span style={{ fontSize: "0.68rem", opacity: 0.7 }}>
                    {showAdvancedFilters ? "▴" : "▾"}
                  </span>
                </button>

                <button
                  type="button"
                  className="v8-filter-toggle"
                  onClick={() =>
                    setExpandedRowIds(
                      expandedRowIds.length === CAPABILITIES.length
                        ? []
                        : CAPABILITIES.map((c) => c.id)
                    )
                  }
                >
                  {expandedRowIds.length === CAPABILITIES.length
                    ? locale === "tr"
                      ? "▲ Daralt"
                      : "▲ Collapse"
                    : locale === "tr"
                    ? "▼ Tümünü Aç"
                    : "▼ Expand All"}
                </button>
              </div>
            </div>

            {showAdvancedFilters && (
              <div className="v8-filter-drawer">
                <div className="v5-lens-group" role="group" aria-label="Görünüm Filtresi">
                  <button
                    type="button"
                    className={`v5-lens-chip ${matrixLens === "all" ? "active" : ""}`}
                    onClick={() => setMatrixLens("all")}
                  >
                    {locale === "tr"
                      ? `Tam Kapasite (${totalAtomicCount})`
                      : `Full Capacity (${totalAtomicCount})`}
                  </button>
                  <button
                    type="button"
                    className={`v5-lens-chip ${matrixLens === "needed" ? "active" : ""}`}
                    onClick={() => setMatrixLens("needed")}
                  >
                    {locale === "tr"
                      ? `Seçili İhtiyaçlarım (${requiredCapabilities.length})`
                      : `Selected Needs (${requiredCapabilities.length})`}
                  </button>
                  <button
                    type="button"
                    className={`v5-lens-chip ${
                      matrixLens === "e3_e5_diff" ? "active" : ""
                    }`}
                    onClick={() => setMatrixLens("e3_e5_diff")}
                  >
                    {locale === "tr"
                      ? "E3 vs E5 / Eklenti Farkları"
                      : "E3 vs E5 / Add-on Deltas"}
                  </button>
                  <button
                    type="button"
                    className={`v5-lens-chip ${matrixLens === "gaps" ? "active" : ""}`}
                    onClick={() => setMatrixLens("gaps")}
                  >
                    {locale === "tr"
                      ? "M365 Dışı Boşluk & Ayrı SKU"
                      : "3rd-Party Gaps & Separate SKUs"}
                  </button>
                </div>

                <div className="v5-section-jump">
                  <button
                    type="button"
                    className={`v5-jump-chip ${
                      activeSectionFilter === "all" ? "active" : ""
                    }`}
                    onClick={() => setActiveSectionFilter("all")}
                  >
                    {locale === "tr" ? "Tüm Bölümler (5)" : "All Sections (5)"}
                  </button>
                  {MATRIX_SECTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`v5-jump-chip ${
                        activeSectionFilter === s.id ? "active" : ""
                      }`}
                      onClick={() =>
                        setActiveSectionFilter((prev) =>
                          prev === s.id ? "all" : s.id
                        )
                      }
                    >
                      {s.title[locale]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="v3-matrix-legend-bar">
            <div className="v3-legend-items">
              <span className="v3-legend-dot">
                <span className="v3-badge included">
                  {locale === "tr" ? "✓ Dahil" : "✓ Included"}
                </span>
                {locale === "tr" ? "Pakette" : "In Suite"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge addon">
                  {locale === "tr" ? "+ Eklenti" : "+ Add-on"}
                </span>
                {locale === "tr" ? "Add-on ile" : "Via add-on"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge partial">
                  {locale === "tr" ? "◐ Kısmi / ⚖ Kural" : "◐ Partial / ⚖ Rule"}
                </span>
                {locale === "tr" ? "Temel / Kural" : "Baseline / Rule"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge missing">
                  {locale === "tr" ? "— / Ayrı / 3. Parti" : "— / Separate / 3rd-Party"}
                </span>
                {locale === "tr" ? "Hariç" : "Excluded"}
              </span>
            </div>

            {regime === "eea" && (
              <div style={{ fontSize: "0.74rem", fontWeight: 600, color: "var(--accent-ink)" }}>
                {locale === "tr"
                  ? "Avrupa EEA: Paketler Teams içermez; Microsoft Teams EEA ayrı lisanslanır."
                  : "Europe EEA: Suites exclude Teams; Microsoft Teams EEA is licensed separately."}
              </div>
            )}
          </div>

          <div className="v3-matrix-scroll" role="region" aria-label={t.nav.matrix} tabIndex={0}>
            <table className="v3-unified-table">
              <thead>
                <tr>
                  <th className="col-feature">
                    {locale === "tr"
                      ? `Yetenek Alanı (${totalAtomicCount} Alt Özellik)`
                      : `Capability Domain (${totalAtomicCount} Items)`}
                  </th>
                  <th className="col-competitor">
                    {isPlanner
                      ? locale === "tr"
                        ? `Mevcut Ürün (${totalCompetitorsCount})`
                        : `Current Tool (${totalCompetitorsCount})`
                      : locale === "tr"
                      ? `Rakip Kıyasla (${totalCompetitorsCount})`
                      : `Compare Vendor (${totalCompetitorsCount})`}
                  </th>
                  {activePlanColumns.map((col) => {
                    const sku = M365_SKUS.find((s) => s.id === col.basePlanId)!;
                    const effPrice =
                      privatePriceOverrides[col.basePlanId] ?? sku.listPriceUsd;
                    const isRec =
                      regime === "commercial" &&
                      recommendedBaseSkuIds.has(col.basePlanId);
                    return (
                      <th
                        key={col.officialCode}
                        className={`col-plan ${isRec ? "recommended" : ""}`}
                      >
                        {isRec && (
                          <span className="v3-plan-rec-tag">
                            {locale === "tr" ? "Reçetede" : "Assigned"}
                          </span>
                        )}
                        <span className="v3-plan-title">{col.shortName}</span>
                        {showCostMode && regime === "commercial" && (
                          <span className="v3-plan-price">
                            {CURRENCY_SYMBOL[currency]}
                            {effPrice}
                          </span>
                        )}
                        <span className="v3-plan-cap">
                          {col.subLabel ? col.subLabel[locale] : col.officialCode}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {!sections.length && <tr><td colSpan={activePlanColumns.length + 2}>
                  <span role="status">{locale === "tr" ? "Eşleşme bulunamadı." : "No matching capabilities."}</span>{" "}
                  <button type="button" className="v3-pill" onClick={() => {
                    setMatrixQuery(""); setMatrixLens("all"); setActiveSectionFilter("all");
                  }}>{locale === "tr" ? "Filtreleri temizle" : "Clear filters"}</button>
                </td></tr>}
                {sections.map(({ section, visibleCapIds }) => {

                  return (
                    <React.Fragment key={section.id}>
                      <tr className="v3-group-row">
                        <td colSpan={2 + activePlanColumns.length}>
                          {section.title[locale]}
                        </td>
                      </tr>

                      {visibleCapIds.map((capId) => {
                        const cap = CAPABILITIES.find((c) => c.id === capId);
                        if (!cap) return null;

                        const totalRowSubCount = ALL_SUB_FEATURES.filter(
                          (sf) => sf.parentCapabilityId === cap.id
                        ).length;
                        const rowSubFeatures = filterAtomicSubFeaturesForCap(cap.id);
                        const groupedSubcategories = groupSubFeaturesBySubcategory(
                          rowSubFeatures,
                          locale
                        );

                        const isChecked = requiredCapabilities.includes(cap.id);
                        const getCandidateCoverage = (productId: string) => {
                          let inScopeCount = 0;
                          let verifiedCount = 0;
                          for (const sf of rowSubFeatures) {
                            const ev = getProductFeatureEvidence(productId, sf.ontologyId);
                            const inScope =
                              isProductFeatureInScope(productId, sf.ontologyId) ||
                              ev.level !== "unverified";
                            if (inScope) {
                              inScopeCount += 1;
                              if (ev.level !== "unverified") {
                                verifiedCount += 1;
                              }
                            }
                          }
                          return {
                            verifiedCount,
                            inScopeCount: inScopeCount || rowSubFeatures.length,
                          };
                        };
                        const rowCandidates = getRowCompetitorIds(cap.id)
                          .map((cid) => COMPETITOR_PRODUCTS.find((c) => c.id === cid))
                          .filter((c): c is CompetitorProduct => Boolean(c))
                          .map((cand) => ({
                            cand,
                            ...getCandidateCoverage(cand.id),
                            sourceStatus: getProductSourceStatus(cand.id),
                          }))
                          .sort(
                            (a, b) =>
                              b.verifiedCount / Math.max(1, b.inScopeCount) -
                                a.verifiedCount / Math.max(1, a.inScopeCount) ||
                              b.verifiedCount - a.verifiedCount
                          );

                        const selectedComp = getSelectedCompetitorForRow(cap.id);
                        const selectedCov = selectedComp
                          ? getCandidateCoverage(selectedComp.id)
                          : { verifiedCount: 0, inScopeCount: rowSubFeatures.length };
                        const selectedVerifiedCount = selectedCov.verifiedCount;
                        const selectedInScopeCount = selectedCov.inScopeCount;
                        const selectedSourceStatus = selectedComp
                          ? getProductSourceStatus(selectedComp.id)
                          : null;
                        const selectedAction = selectedComp
                          ? competitorSelections[selectedComp.id] || "none"
                          : "none";
                        const autoExpandFromFilter =
                          Boolean(normalizedQuery) ||
                          matrixLens === "e3_e5_diff" ||
                          matrixLens === "gaps";
                        const isExpanded =
                          autoExpandFromFilter || expandedRowIds.includes(cap.id);

                        const focusedSku =
                          M365_SKUS.find((s) => s.id === focusedPlanInRow) ||
                          M365_SKUS.find((s) => s.id === "m365-e5")!;
                        const focusedPlanInfo = getPlanCellDisplay(
                          cap,
                          focusedSku.id,
                          locale
                        );

                        return (
                          <React.Fragment key={cap.id}>
                            <tr
                              className={`v3-feature-row ${
                                isChecked ? "row-needed" : ""
                              }`}
                            >
                              {/* Column 1: Concise Title + Expandable Count */}
                              <td className="v3-feature-cell">
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.45rem", flexWrap: "wrap" }}>
                                  <label className="v3-feature-label" style={{ marginBottom: 0 }}>
                                    <input
                                      id={`chk-${cap.id}`}
                                      type="checkbox"
                                      className="v3-feature-checkbox"
                                      checked={isChecked}
                                      onChange={() => toggleFeatureCheckbox(cap.id)}
                                    />
                                    <span className="v3-feature-name">
                                      {cap.name[locale]}
                                    </span>
                                  </label>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                                    <button
                                      type="button"
                                      className="v4-drill-btn"
                                      style={{ marginTop: 0 }}
                                      onClick={() => toggleExpandedRow(cap.id)}
                                    >
                                      {isExpanded
                                        ? locale === "tr"
                                          ? `▲ Gizle (${rowSubFeatures.length})`
                                          : `▲ Hide (${rowSubFeatures.length})`
                                        : locale === "tr"
                                        ? `▼ ${totalRowSubCount} Alt Özellik`
                                        : `▼ ${totalRowSubCount} Sub-Features`}
                                    </button>
                                  </div>
                                </div>
                              </td>

                              {/* Column 2: Animated Color-Coded Competitor Picker (+ Keep/Migrate only in Planner) */}
                              <td className="v3-comp-cell">
                                <CompetitorPicker
                                  id={`sel-${cap.id}`}
                                  ariaLabel={`${cap.name[locale]} ${locale === "tr" ? "rakip seçimi" : "competitor comparison"}`}
                                  locale={locale}
                                  options={rowCandidates}
                                  selected={selectedComp}
                                  onSelect={(val) =>
                                    handleRowCompetitorSelect(cap.id, val)
                                  }
                                />

                                {selectedComp && isPlanner && (
                                  <div className="v3-comp-actions">
                                    <div
                                      className="v3-action-toggle"
                                      role="group"
                                      aria-label="Koru veya M365'e Geç"
                                    >
                                      <button
                                        type="button"
                                        className={
                                          selectedAction === "keep"
                                            ? "active-keep"
                                            : ""
                                        }
                                        onClick={() =>
                                          setCompetitorActionInline(
                                            selectedComp.id,
                                            "keep"
                                          )
                                        }
                                      >
                                        {locale === "tr" ? "Koru" : "Keep"}
                                      </button>
                                      <button
                                        type="button"
                                        className={
                                          selectedAction === "migrate"
                                            ? "active-migrate"
                                            : ""
                                        }
                                        onClick={() =>
                                          setCompetitorActionInline(
                                            selectedComp.id,
                                            "migrate"
                                          )
                                        }
                                      >
                                        {locale === "tr" ? "M365'e Geç" : "Migrate"}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </td>

                              {/* Dynamic Regime Plan Columns */}
                              {activePlanColumns.map((col) => {
                                const { badgeKind, badgeLabel, microHint, detail } = matrixCell(cap, col);

                                const isRecCol =
                                  regime === "commercial" &&
                                  recommendedBaseSkuIds.has(col.basePlanId);
                                return (
                                  <td
                                    key={col.officialCode}
                                    className={`v3-plan-cell ${
                                      isRecCol ? "recommended" : ""
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      className="v3-cell-btn"
                                      onClick={() => {
                                        setFocusedPlanInRow(col.basePlanId);
                                        if (!expandedRowIds.includes(cap.id)) {
                                          setExpandedRowIds((prev) => [
                                            ...prev,
                                            cap.id,
                                          ]);
                                        }
                                      }}
                                      title={detail}
                                    >
                                      <span className={`v3-badge ${badgeKind}`}>
                                        {badgeLabel}
                                      </span>
                                      {microHint && (
                                        <span className="v3-cell-micro">
                                          {microHint}
                                        </span>
                                      )}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>

                            {/* DEEP FULL-CAPACITY SUBCATEGORY-GROUPED SUB-FEATURE & ROADMAP DRILLDOWN */}
                            {isExpanded && (
                              <tr className="v3-expand-row">
                                <td colSpan={2 + activePlanColumns.length}>
                                  {rowSubFeatures.length > 0 && (
                                    <div className="v4-subfeature-panel">
                                      <div className="v4-subfeature-bar">
                                        <strong>
                                          {locale === "tr"
                                            ? `${cap.name.tr} — ${rowSubFeatures.length} Atomik Yetenek (${REGIME_LABELS[regime].tr})`
                                            : `${cap.name.en} — ${rowSubFeatures.length} Atomic Items (${REGIME_LABELS[regime].en})`}
                                        </strong>
                                        {!autoExpandFromFilter && (
                                          <button
                                            type="button"
                                            className="v3-compare-trigger"
                                            onClick={() => toggleExpandedRow(cap.id)}
                                          >
                                            {locale === "tr" ? "Kapat ✕" : "Close ✕"}
                                          </button>
                                        )}
                                      </div>

                                      {selectedComp && selectedVerifiedCount === 0 && (
                                        <div
                                          style={{
                                            padding: "0.55rem 0.8rem",
                                            marginBottom: "0.5rem",
                                            borderRadius: "8px",
                                            background: "hsl(39, 70%, 96%)",
                                            border: "1px solid hsl(39, 55%, 82%)",
                                            fontSize: "0.78rem",
                                            color: "hsl(30, 35%, 28%)",
                                            lineHeight: 1.45,
                                          }}
                                        >
                                          {selectedSourceStatus?.isPublisherRestricted ? (
                                            <>
                                              <strong>
                                                {locale === "tr"
                                                  ? "Üretici bot erişimini kısıtlıyor"
                                                  : "Publisher restricts bot access"}
                                              </strong>{" "}
                                              ({selectedSourceStatus.accessStatus}):{" "}
                                              {locale === "tr"
                                                ? `${selectedComp.vendor} resmi sitesi otomatik doğrulama botlarına kapalı olduğu için Capagraph tahmin üretmez. Resmi sayfayı doğrudan inceleyebilirsiniz:`
                                                : `${selectedComp.vendor} restricts automated crawlers on its official site, so Capagraph never guesses claims. Inspect official page directly:`}{" "}
                                              <a
                                                href={selectedComp.officialUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="doc-link"
                                              >
                                                {selectedComp.vendor} ↗
                                              </a>
                                            </>
                                          ) : locale === "tr" ? (
                                            `${selectedComp.vendor} için bu görünümde karar vermeye yetecek doğrulanmış özellik kanıtı henüz bulunmuyor. Capagraph doğrulanmamış hiçbir yeteneği tahminle "Dahil/Yok" olarak işaretlemez.`
                                          ) : (
                                            `No feature in this view has verified official evidence for ${selectedComp.vendor} yet. Capagraph never guesses unverified capabilities.`
                                          )}
                                        </div>
                                      )}

                                      <div className="v3-matrix-scroll">
                                        <table className="v4-subfeature-table">
                                          <thead>
                                            <tr>
                                              <th>
                                                {locale === "tr"
                                                  ? "Atomik Yetenek & Service Plan Kodu"
                                                  : "Atomic Capability & Service Plan ID"}
                                              </th>
                                              {selectedComp && (
                                                <th
                                                  style={{
                                                    background: "hsl(39, 55%, 94%)",
                                                    minWidth: "155px",
                                                  }}
                                                >
                                                  <div>{selectedComp.vendor}</div>
                                                  <div
                                                    style={{
                                                      fontSize: "0.68rem",
                                                      fontWeight: 500,
                                                      opacity: 0.78,
                                                      marginTop: "0.1rem",
                                                    }}
                                                  >
                                                    {selectedVerifiedCount}/{selectedInScopeCount}{" "}
                                                    {locale === "tr" ? "Doğrulandı" : "Verified"}
                                                  </div>
                                                  {groupedSubcategories.reduce((acc, g) => acc + g.items.length, 0) >
                                                    selectedInScopeCount && (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setShowOutOfScopeByRow((prev) => ({
                                                          ...prev,
                                                          [cap.id]: !prev[cap.id],
                                                        }))
                                                      }
                                                      style={{
                                                        marginTop: "0.25rem",
                                                        fontSize: "0.66rem",
                                                        padding: "0.12rem 0.4rem",
                                                        borderRadius: "4px",
                                                        border: "1px solid var(--border-subtle)",
                                                        background: "#ffffff",
                                                        color: "var(--ink-secondary)",
                                                        cursor: "pointer",
                                                      }}
                                                    >
                                                      {showOutOfScopeByRow[cap.id]
                                                        ? locale === "tr"
                                                          ? "Kapsam dışını gizle"
                                                          : "Hide out-of-scope"
                                                        : locale === "tr"
                                                          ? `+${groupedSubcategories.reduce((acc, g) => acc + g.items.length, 0) - selectedInScopeCount} kapsam dışı`
                                                          : `+${groupedSubcategories.reduce((acc, g) => acc + g.items.length, 0) - selectedInScopeCount} out-of-scope`}
                                                    </button>
                                                  )}
                                                </th>
                                              )}
                                              {activePlanColumns.map((col) => (
                                                <th key={col.officialCode}>
                                                  {col.shortName}
                                                </th>
                                              ))}
                                              <th>
                                                {locale === "tr" ? "Kanıt" : "Doc"}
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {groupedSubcategories.map((grp) => {
                                              const visibleGrpItems =
                                                selectedComp && !showOutOfScopeByRow[cap.id]
                                                  ? grp.items.filter((sf) => {
                                                      const ev = getProductFeatureEvidence(
                                                        selectedComp.id,
                                                        sf.ontologyId
                                                      );
                                                      return (
                                                        isProductFeatureInScope(
                                                          selectedComp.id,
                                                          sf.ontologyId
                                                        ) || ev.level !== "unverified"
                                                      );
                                                    })
                                                  : grp.items;
                                              if (visibleGrpItems.length === 0) return null;
                                              return (
                                              <React.Fragment key={grp.label}>
                                                <tr className="v5-subcat-row">
                                                  <td
                                                    colSpan={
                                                      2 +
                                                      activePlanColumns.length +
                                                      (selectedComp ? 1 : 0)
                                                    }
                                                  >
                                                    {grp.label} ({visibleGrpItems.length})
                                                  </td>
                                                </tr>
                                                {visibleGrpItems.map((sf) => {
                                                  const compEval = selectedComp
                                                    ? getProductFeatureEvidence(selectedComp.id, sf.ontologyId)
                                                    : null;
                                                  const compInScope = selectedComp
                                                    ? isProductFeatureInScope(selectedComp.id, sf.ontologyId) ||
                                                      (compEval ? compEval.level !== "unverified" : false)
                                                    : true;
                                                  const isTeamsSf =
                                                    regime === "eea" &&
                                                    isTeamsDependentSubFeature(
                                                      sf.servicePlanCode,
                                                      sf.ontologyId
                                                    );
                                                  return (
                                                    <tr key={sf.id}>
                                                      <td>
                                                        <div
                                                          title={
                                                            sf.servicePlanCode
                                                              ? locale === "tr"
                                                                ? `Microsoft Service Plan Kodu: ${sf.servicePlanCode}`
                                                                : `Microsoft Service Plan Code: ${sf.servicePlanCode}`
                                                              : undefined
                                                          }
                                                        >
                                                          {sf.name[locale]}
                                                        </div>
                                                        {sf.separateSku && (
                                                          <div className="v5-sub-micro">
                                                            {locale === "tr"
                                                              ? `Ayrı Lisans: ${sf.separateSku.tr}`
                                                              : `Separate SKU: ${sf.separateSku.en}`}
                                                          </div>
                                                        )}
                                                        {sf.ruleNote && (
                                                          <details className="v9-disclosure">
                                                            <summary className="v9-disclosure-summary is-muted">
                                                              {locale === "tr" ? "Kural Notu" : "Rule Note"}
                                                            </summary>
                                                            <div className="v9-disclosure-body">
                                                              <div>{sf.ruleNote[locale]}</div>
                                                              {sf.servicePlanCode && (
                                                                <div style={{ marginTop: "0.35rem", fontSize: "0.74rem", opacity: 0.8 }}>
                                                                  Microsoft Service Plan: <code>{sf.servicePlanCode}</code>
                                                                </div>
                                                              )}
                                                            </div>
                                                          </details>
                                                        )}
                                                      </td>
                                                      {selectedComp && compEval && (
                                                        <td
                                                          style={{
                                                            background:
                                                              "hsla(39, 55%, 96%, 0.65)",
                                                          }}
                                                        >
                                                          {!compInScope ? (
                                                            <span
                                                              className="status-tag none"
                                                              style={{ opacity: 0.62 }}
                                                              title={
                                                                locale === "tr"
                                                                  ? `Bu alt özellik ${selectedComp.productName} ürününün kendi yazılım kategorisi kapsamı dışındadır.`
                                                                  : `This atomic capability belongs to an adjacent M365 subcategory outside ${selectedComp.productName}'s product scope.`
                                                              }
                                                            >
                                                              {locale === "tr" ? "Kapsam Dışı" : "Out of Scope"}
                                                            </span>
                                                          ) : (() => {
                                                            const unverifiedMeta =
                                                              compEval.level === "unverified"
                                                                ? getUnverifiedReason(selectedComp.id)
                                                                : null;
                                                            return (
                                                              <>
                                                                <span
                                                                  className={"status-tag " + compEval.level}
                                                                  title={
                                                                    unverifiedMeta
                                                                      ? locale === "tr"
                                                                        ? unverifiedMeta.detailTr
                                                                        : unverifiedMeta.detailEn
                                                                      : undefined
                                                                  }
                                                                >
                                                                  {unverifiedMeta
                                                                    ? locale === "tr"
                                                                      ? unverifiedMeta.badgeTr
                                                                      : unverifiedMeta.badgeEn
                                                                    : compEval.level === "full"
                                                                      ? t.common.included
                                                                      : compEval.level === "partial"
                                                                        ? t.common.partial
                                                                        : t.common.missing}
                                                                </span>
                                                                {!compEval.fact && unverifiedMeta && (
                                                                  <details className="v9-disclosure">
                                                                    <summary className="v9-disclosure-summary is-muted">
                                                                      {locale === "tr" ? "Neden?" : "Why?"}
                                                                    </summary>
                                                                    <div className="v9-disclosure-body">
                                                                      {locale === "tr"
                                                                        ? unverifiedMeta.detailTr
                                                                        : unverifiedMeta.detailEn}
                                                                    </div>
                                                                  </details>
                                                                )}
                                                              </>
                                                            );
                                                          })()}
                                                          <EvidenceNotice conflict={compEval.conflict} candidateUrl={compEval.candidateUrl} reviewed={!!compEval.fact} tr={locale === "tr"} />
                                                          {compEval.fact && (
                                                            <details className="v9-disclosure">
                                                              <summary className="v9-disclosure-summary">
                                                                {locale === "tr" ? "Kanıt & Kaynak" : "Evidence"}
                                                              </summary>
                                                              <div className="v9-disclosure-body">
                                                                {locale === "tr" ? compEval.fact.factSummaryTr : compEval.fact.factSummaryEn}
                                                                {" "}
                                                                <a
                                                                  href={compEval.fact.officialSourceUrl}
                                                                  target="_blank"
                                                                  rel="noopener noreferrer"
                                                                  className="doc-link"
                                                                >
                                                                  {t.compare.evidenceSource} ↗
                                                                </a>
                                                                {" "}
                                                                <time dateTime={compEval.fact.verifiedAt}>
                                                                  {compEval.fact.verifiedAt.slice(0, 10)}
                                                                </time>
                                                              </div>
                                                            </details>
                                                          )}
                                                        </td>
                                                      )}
                                                      {activePlanColumns.map((col) => {
                                                        const b =
                                                          getSubFeaturePlanBadge(
                                                            sf,
                                                            col.basePlanId,
                                                            locale,
                                                            privatePriceOverrides,
                                                            showCostMode &&
                                                              regime === "commercial",
                                                            currency
                                                          );
                                                        const showEeaTeams =
                                                          isTeamsSf &&
                                                          b.kind === "included";
                                                        return (
                                                          <td
                                                            key={col.officialCode}
                                                            title={
                                                              showEeaTeams
                                                                ? "Microsoft Teams EEA (ayrı lisans)"
                                                                : b.tooltip
                                                            }
                                                          >
                                                            <span
                                                              className={`v3-badge ${
                                                                showEeaTeams
                                                                  ? "addon"
                                                                  : b.kind
                                                              }`}
                                                            >
                                                              {showEeaTeams
                                                                ? "+ Teams EEA"
                                                                : b.text}
                                                            </span>
                                                          </td>
                                                        );
                                                      })}
                                                      <td>
                                                        <a
                                                          href={sf.microsoftDocUrl}
                                                          target="_blank"
                                                          rel="noopener noreferrer"
                                                          className="doc-link"
                                                        >
                                                          Learn ↗
                                                        </a>
                                                      </td>
                                                    </tr>
                                                  );
                                                })}
                                              </React.Fragment>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  )}

                                {/* 2. Side-by-Side Architectural Summary & Official Vendor Source Links */}
                                <div className="v3-expand-grid">
                                  {selectedComp && (
                                    <div className="v3-expand-box competitor-side">
                                      <div className="v3-expand-head">
                                        <strong>
                                          {selectedComp.vendor} —{" "}
                                          {selectedComp.productName}
                                        </strong>
                                        <span className="v3-badge partial">
                                          {
                                            RELATIONSHIP_LABELS[
                                              selectedComp.relationship
                                            ][locale]
                                          }
                                        </span>
                                      </div>
                                      <p className="v3-expand-note">{t.compare.evidenceExplanation}</p>
                                      <div className="v3-expand-links">
                                        <Link
                                          href={`/compare/${getComparisonSlug(
                                            selectedComp
                                          )}`}
                                          className="doc-link"
                                        >
                                          {locale === "tr"
                                            ? "Tam Ürün Kıyaslama Rehberi →"
                                            : "Full Comparison Guide →"}
                                        </Link>
                                      </div>
                                    </div>
                                  )}

                                  <div className="v3-expand-box microsoft-side">
                                    <div className="v3-expand-head">
                                      <strong>
                                        Microsoft 365 ({focusedSku.name} ·{" "}
                                        {focusedSku.officialStringId}
                                        {showCostMode
                                          ? ` · ${CURRENCY_SYMBOL[currency]}${
                                              privatePriceOverrides[focusedSku.id] ??
                                              focusedSku.listPriceUsd
                                            }`
                                          : ""}
                                        )
                                      </strong>
                                      <span
                                        className={`v3-badge ${focusedPlanInfo.badgeKind}`}
                                      >
                                        {focusedPlanInfo.label}
                                      </span>
                                    </div>
                                    <p className="v3-expand-note">
                                      {focusedPlanInfo.detailNote}
                                    </p>
                                    <div className="v3-expand-links">
                                      <a
                                        href={focusedPlanInfo.citationUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="doc-link"
                                      >
                                        Microsoft Learn{" "}
                                        {locale === "tr"
                                          ? "Hizmet Açıklaması ↗"
                                          : "Service Description ↗"}
                                      </a>
                                      <a
                                        href={focusedSku.officialDocUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="doc-link"
                                      >
                                        {focusedSku.shortName}{" "}
                                        {locale === "tr"
                                          ? "Resmi Paket Sayfası ↗"
                                          : "Official Plan Page ↗"}
                                      </a>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        ) : (
          <div {...matrixTabs.panelProps("capabilities")} />
        )}

        {/* FULL 54-SKU OFFICIAL MICROSOFT 365 ADD-ON ELIGIBILITY & PREREQUISITE MATRIX */}
        {activeMatrixView === "addons" ? (
          <div className="v8-enter-card" {...matrixTabs.panelProps("addons")}>
            <AddonEligibilityMatrix
              locale={locale}
              licensingRegime={regime}
              showCostMode={showCostMode}
              currencySymbol={CURRENCY_SYMBOL[currency]}
              privatePriceOverrides={privatePriceOverrides}
              recommendedAddonIds={recommendedAddonIds}
            />
          </div>
        ) : (
          <div {...matrixTabs.panelProps("addons")} />
        )}
      </main>
    </div>
  );
}
