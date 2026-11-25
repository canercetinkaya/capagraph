"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  Capability,
  CompetitorAction,
  CompetitorProduct,
  Locale,
  M365_SKUS,
  RELATIONSHIP_LABELS,
  SCENARIO_PRESETS,
  WorkforcePersona,
} from "@/data/catalog";
import { AgreementMode, runDeterministicOptimizer } from "@/lib/optimizer";
import { getComparisonSlug } from "@/lib/seo-comparisons";

const BASE_PLAN_IDS = [
  "m365-f1",
  "m365-f3",
  "o365-e1",
  "m365-bp",
  "m365-e3",
  "m365-e5",
  "m365-e7",
] as const;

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

// Explicit mapping of which 3rd-party products appear in each row's inline "Mevcut Ürününüz" dropdown
const ROW_COMPETITOR_MAP: Record<string, string[]> = {
  "core-office-desktop-apps": ["google-workspace-ent", "adobe-acrobat-sign"],
  "core-exchange-mailbox": ["google-workspace-ent", "dropbox-enterprise"],
  "collab-chat-meetings-webinars": [
    "slack-pro",
    "zoom-workplace-phone",
    "google-workspace-ent",
    "atlassian-confluence-jira",
    "dropbox-enterprise",
  ],
  "voice-cloud-pbx": ["zoom-workplace-phone", "ringcentral-ex"],
  "bi-enterprise-analytics": [
    "tableau-cloud",
    "docusign-esign",
    "adobe-acrobat-sign",
    "uipath-automation",
  ],
  "backup-immutable-pitr": [
    "veeam-m365",
    "rubrik-m365-backup",
    "avepoint-cloud-backup",
  ],
  "core-intune-mdm": ["omnissa-ws1", "jamf-pro", "ninjaone-rmm", "citrix-daas"],
  "uem-mdm-remote-apple": [
    "teamviewer-tensor",
    "jamf-pro",
    "ninjaone-rmm",
    "omnissa-ws1",
    "citrix-daas",
  ],
  "dlp-teams-endpoint": [
    "gtb-dlp",
    "forcepoint-dlp",
    "netskope-one-sse",
    "varonis-dspm",
  ],
  "dlp-copilot-mip-dspm": [
    "openai-chatgpt-ent",
    "gtb-dlp",
    "forcepoint-dlp",
    "varonis-dspm",
  ],
  "dlp-onprem-network-ocr": ["gtb-dlp", "forcepoint-dlp", "varonis-dspm"],
  "core-entra-sso-mfa": ["okta-zscaler-stack", "cyberark-pam"],
  "sec-edr-xdr": [
    "crowdstrike-falcon",
    "sentinelone-singularity",
    "paloalto-cortex-xdr",
    "sophos-intercept-x",
  ],
  "sec-email-phish-sandbox": [
    "trendmicro-email",
    "proofpoint-core-email",
    "mimecast-email-sec",
  ],
  "iam-ztna-sse-governance": [
    "okta-zscaler-stack",
    "netskope-one-sse",
    "cloudflare-zero-trust",
    "sailpoint-iga",
    "cyberark-pam",
  ],
};

const CORE_DEFAULT_CHECKED = [
  "core-office-desktop-apps",
  "core-exchange-mailbox",
  "collab-chat-meetings-webinars",
  "core-intune-mdm",
  "core-entra-sso-mfa",
];

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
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
  const safeCopilot = Math.max(0, Math.min(safeOffice + safeFrontline, Math.round(copilotSeats)));

  const list: WorkforcePersona[] = [];
  const officeWithCopilot = Math.min(safeOffice, safeCopilot);
  const officeStandard = Math.max(0, safeOffice - officeWithCopilot);
  const flwWithCopilot = Math.max(0, safeCopilot - officeWithCopilot);
  const flwStandard = Math.max(0, safeFrontline - flwWithCopilot);

  if (officeWithCopilot > 0) {
    list.push({
      id: "p-office-ai",
      name: {
        tr: "Ofis Çalışanları (Copilot Dahil)",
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
        tr: "Ofis Çalışanları",
        en: "Office Staff",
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

  // Short contextual micro hints for foundational rows so users immediately see 2 GB vs 50 GB vs 100 GB, Web vs Desktop, etc.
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
      microHint: planId === "m365-e7" ? "+ Copilot" : "PC/Mac/Mobil",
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
        microHint: planId === "m365-bp" ? "+ Arşiv" : "1 TB OneDrive",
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

  // Check if an official add-on unlocks FULL support on this exact base plan!
  const addonChecks: { addonId: string; shortTagTr: string; shortTagEn: string }[] = [
    { addonId: "purview-suite", shortTagTr: "+$12 Purview", shortTagEn: "+$12 Purview" },
    { addonId: "purview-suite-bp", shortTagTr: "+$10 Purview", shortTagEn: "+$10 Purview" },
    { addonId: "purview-suite-flw", shortTagTr: "+$5.5 Purview", shortTagEn: "+$5.5 Purview" },
    { addonId: "defender-suite", shortTagTr: "+$12 Defender", shortTagEn: "+$12 Defender" },
    { addonId: "entra-suite", shortTagTr: "+$12 Entra", shortTagEn: "+$12 Entra" },
    { addonId: "intune-suite", shortTagTr: "+$10 Intune", shortTagEn: "+$10 Intune" },
    { addonId: "teams-phone", shortTagTr: "+$10 Phone", shortTagEn: "+$10 Phone" },
    { addonId: "power-bi-pro", shortTagTr: "+$10 PBI Pro", shortTagEn: "+$10 PBI Pro" },
  ];

  for (const cand of addonChecks) {
    const addonSup = cap.skuSupport[cand.addonId];
    if (!addonSup || addonSup.level !== "full") continue;
    const addonSku = M365_SKUS.find((s) => s.id === cand.addonId);
    if (addonSku?.eligibleBaseSkus?.includes(planId)) {
      return {
        badgeKind: "addon",
        label: locale === "tr" ? cand.shortTagTr : cand.shortTagEn,
        microHint:
          level === "partial"
            ? locale === "tr"
              ? "Temeli dahil"
              : "Base partial"
            : locale === "tr"
            ? "Ek paketle"
            : "Add-on",
        detailNote: `${detailNote} (${addonSku.shortName}: +$${addonSku.listPriceUsd})`,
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

export default function LicensingWorkbench() {
  const [locale, setLocale] = useState<Locale>("tr");

  // Clean, transparent starting numbers (100 Office, 0 Frontline, 0 Copilot -> $2,200/mo Business Premium!)
  const [officeSeats, setOfficeSeats] = useState<number>(100);
  const [frontlineSeats, setFrontlineSeats] = useState<number>(0);
  const [copilotSeats, setCopilotSeats] = useState<number>(0);
  const [activePresetTag, setActivePresetTag] = useState<string>("clean-100");
  const [customPersonasOverride, setCustomPersonasOverride] = useState<
    WorkforcePersona[] | null
  >(null);

  const [agreementMode, setAgreementMode] =
    useState<AgreementMode>("milp_global_optimal");
  const [requiredCapabilities, setRequiredCapabilities] =
    useState<string[]>(CORE_DEFAULT_CHECKED);
  const [competitorSelections, setCompetitorSelections] = useState<
    Record<string, CompetitorAction>
  >({});

  // Which row's inline comparison panel is currently expanded
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [focusedPlanInRow, setFocusedPlanInRow] = useState<string>("m365-e5");

  // Optional 1-line natural language assistant
  const [showAssistant, setShowAssistant] = useState<boolean>(false);
  const [magicPrompt, setMagicPrompt] = useState<string>("");
  const [magicLoading, setMagicLoading] = useState<boolean>(false);
  const [magicStatus, setMagicStatus] = useState<string>("");
  const [copiedShareUrl, setCopiedShareUrl] = useState<boolean>(false);
  const [printDateStr, setPrintDateStr] = useState<string>("");

  // Derive active personas either from preset/magic override or from the 3 clean top-bar numbers
  const activePersonas = useMemo(() => {
    if (customPersonasOverride) return customPersonasOverride;
    const wantsDesktop = requiredCapabilities.includes("core-office-desktop-apps");
    const wantsMailbox = requiredCapabilities.includes("core-exchange-mailbox");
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
      const encodedScenario = params.get("scenario");

      if (encodedScenario) {
        try {
          const jsonStr = decodeURIComponent(escape(window.atob(encodedScenario)));
          const payload = JSON.parse(jsonStr);
          if (Array.isArray(payload.p) && payload.c && Array.isArray(payload.r)) {
            setActivePresetTag("shared");
            setCustomPersonasOverride(payload.p);
            setCompetitorSelections(payload.c);
            setRequiredCapabilities(payload.r);
            if (
              payload.m === "csp_hybrid_cap" ||
              payload.m === "ea_enterprise" ||
              payload.m === "milp_global_optimal"
            ) {
              setAgreementMode(payload.m);
            }
          }
        } catch {}
      } else if (focusComp && COMPETITOR_PRODUCTS.some((c) => c.id === focusComp)) {
        const comp = COMPETITOR_PRODUCTS.find((c) => c.id === focusComp)!;
        const defaultAction: CompetitorAction =
          comp.relationship === "fills_native_gap" ||
          comp.relationship === "integrates_enhances"
            ? "keep"
            : "migrate";
        setActivePresetTag("focused");
        setCompetitorSelections({ [focusComp]: defaultAction });
        // Find the first matrix row containing this competitor and expand it automatically!
        const matchingRow = Object.entries(ROW_COMPETITOR_MAP).find(([, ids]) =>
          ids.includes(focusComp)
        );
        if (matchingRow) {
          setExpandedRowId(matchingRow[0]);
        }
      }
    });
  }, []);

  const result = useMemo(
    () =>
      runDeterministicOptimizer({
        personas: activePersonas,
        competitorSelections,
        requiredCapabilities,
        agreementMode,
      }),
    [activePersonas, competitorSelections, requiredCapabilities, agreementMode]
  );

  // Set of base plan IDs currently recommended in the live solution (highlights column headers!)
  const recommendedBaseSkuIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of result.prescriptions) {
      for (const sl of p.slices) {
        ids.add(sl.baseSku.id);
      }
    }
    return ids;
  }, [result]);

  // Aggregate identical Base SKU + Addon combinations across personas for a super clean 1-line summary
  const aggregatedBundles = useMemo(() => {
    const map = new Map<
      string,
      {
        seats: number;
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

  function applyCleanBaseline(seats: number) {
    setActivePresetTag(seats === 1 ? "unit-1" : "clean-100");
    setCustomPersonasOverride(null);
    setOfficeSeats(seats);
    setFrontlineSeats(0);
    setCopilotSeats(0);
    setCompetitorSelections({});
    setRequiredCapabilities(CORE_DEFAULT_CHECKED);
    setExpandedRowId(null);
    setMagicStatus("");
  }

  function applySamplePreset(presetId: string) {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetTag(found.id);
    setCustomPersonasOverride(
      found.personas.map((p) => ({ ...p, name: { ...p.name } }))
    );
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
      setExpandedRowId("dlp-teams-endpoint");
    } else {
      setExpandedRowId("uem-mdm-remote-apple");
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

  function toggleFeatureCheckbox(capId: string) {
    setActivePresetTag("custom");
    setRequiredCapabilities((prev) =>
      prev.includes(capId) ? prev.filter((id) => id !== capId) : [...prev, capId]
    );
  }

  function getSelectedCompetitorForRow(capId: string): CompetitorProduct | null {
    const candidateIds = ROW_COMPETITOR_MAP[capId] || [];
    for (const cid of candidateIds) {
      const act = competitorSelections[cid];
      if (act === "keep" || act === "migrate") {
        return COMPETITOR_PRODUCTS.find((c) => c.id === cid) || null;
      }
    }
    return null;
  }

  function handleRowCompetitorSelect(capId: string, newCompId: string) {
    setActivePresetTag("custom");
    const candidateIds = ROW_COMPETITOR_MAP[capId] || [];

    setCompetitorSelections((prev) => {
      const next = { ...prev };
      // Clear any previous selection among this row's dropdown candidates
      for (const cid of candidateIds) {
        if (next[cid]) next[cid] = "none";
      }
      if (newCompId !== "none") {
        const prod = COMPETITOR_PRODUCTS.find((c) => c.id === newCompId);
        // Smart default: gap-fillers & integrations default to "keep", overlapping tools default to "keep" so user sees no double-pay first and can toggle "M365'e Geç"!
        const defaultAct: CompetitorAction =
          prod?.relationship === "replaces" ? "migrate" : "keep";
        next[newCompId] = defaultAct;
      }
      return next;
    });

    if (newCompId !== "none") {
      setExpandedRowId(capId);
    } else if (expandedRowId === capId) {
      setExpandedRowId(null);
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
            ? "Tablo yazdığınız senaryoya göre güncellendi ✓"
            : "Matrix updated from your description ✓"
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

  function copyShareLink() {
    const compact = {
      m: agreementMode,
      p: activePersonas,
      c: Object.fromEntries(
        Object.entries(competitorSelections).filter(([, v]) => v !== "none")
      ),
      r: requiredCapabilities,
    };
    const encoded = window.btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    const url = `${window.location.origin}${window.location.pathname}?scenario=${encoded}`;
    navigator.clipboard?.writeText(url);
    setCopiedShareUrl(true);
    setTimeout(() => setCopiedShareUrl(false), 2400);
  }

  const perUserAvg =
    result.totalSeats > 0
      ? (result.optimalM365MonthlyUsd / result.totalSeats).toFixed(2)
      : "0.00";

  const activeKeptOrMigratedCount = Object.values(competitorSelections).filter(
    (v) => v === "keep" || v === "migrate"
  ).length;

  return (
    <div>
      {/* Clean, Minimal Header — Zero Developer Jargon */}
      <header className="site-header">
        <div className="header-inner" style={{ maxWidth: "1460px" }}>
          <div className="brand-group">
            <span className="brand-mark">
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </span>
            <span className="brand-edition">
              {locale === "tr"
                ? "Microsoft 365 & Kurumsal Yazılım Karşılaştırma Matrisi"
                : "Microsoft 365 & Enterprise Software Matrix"}
            </span>
          </div>

          <div className="header-controls">
            <nav className="nav-tabs" aria-label="Ana Menü">
              <span className="nav-tab active">
                {locale === "tr" ? "Özellik & Paket Matrisi" : "Feature & Plan Matrix"}
              </span>
              <Link
                href="/compare"
                className="nav-tab"
                style={{ textDecoration: "none" }}
              >
                {locale === "tr"
                  ? "Ürün Karşılaştırma Rehberi (34)"
                  : "Product Directory (34)"}
              </Link>
            </nav>

            <div className="lang-switch" role="group" aria-label="Language">
              <button
                id="lang-tr-btn"
                type="button"
                className={`lang-btn ${locale === "tr" ? "active" : ""}`}
                onClick={() => setLocale("tr")}
              >
                TR
              </button>
              <button
                id="lang-en-btn"
                type="button"
                className={`lang-btn ${locale === "en" ? "active" : ""}`}
                onClick={() => setLocale("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="matrix-workbench-shell">
        {/* Print Header */}
        <div className="print-only-header">
          <strong>Capagraph — Microsoft 365 & Kurumsal Yazılım Lisanslama Özeti</strong>
          <div>
            {printDateStr ? `Tarih: ${printDateStr} · ` : ""}Toplam Kullanıcı:{" "}
            {result.totalSeats}
          </div>
        </div>

        {/* Concise 1-Line Page Heading + Export Actions */}
        <div className="v3-top-intro">
          <div>
            <h1>
              {locale === "tr"
                ? "Microsoft 365 Paketleri & Mevcut Ürün Karşılaştırma Tablosu"
                : "Microsoft 365 Plans & Existing Product Comparison Matrix"}
            </h1>
            <p>
              {locale === "tr"
                ? "İhtiyacınız olan özellikleri işaretleyin, varsa kullandığınız 3. parti ürünü satırdan seçin; en doğru paket ve resmi kaynaklı karşılaştırma anında güncellensin."
                : "Check required features and select any existing 3rd-party tools inline to compare official capabilities and see your optimal M365 plan."}
            </p>
          </div>

          <div className="v3-action-group">
            <button
              id="toggle-assistant-btn"
              type="button"
              className={`v3-pill ${showAssistant ? "active" : ""}`}
              onClick={() => setShowAssistant((prev) => !prev)}
            >
              {locale === "tr" ? "Yazarak Doldur" : "Describe Scenario"}
            </button>
            <button
              id="share-scenario-btn"
              type="button"
              className="v3-pill"
              onClick={copyShareLink}
            >
              {copiedShareUrl
                ? locale === "tr"
                  ? "Link Kopyalandı ✓"
                  : "Link Copied ✓"
                : locale === "tr"
                ? "Link Paylaş"
                : "Share Link"}
            </button>
            <button
              id="print-pdf-btn"
              type="button"
              className="v3-pill"
              onClick={() => window.print()}
            >
              {locale === "tr" ? "PDF İndir" : "Export PDF"}
            </button>
          </div>
        </div>

        {/* Single-Row Transparent Control Bar */}
        <section className="v3-control-strip" aria-label="Kullanıcı Sayıları ve Hazır Senaryolar">
          <div className="v3-control-row">
            <div className="v3-seat-inputs">
              <div className="v3-seat-field">
                <label htmlFor="seats-office-input">
                  {locale === "tr" ? "Ofis Çalışanı:" : "Office Users:"}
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
                  {locale === "tr" ? "Saha / Mobil:" : "Frontline:"}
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
                <label htmlFor="seats-copilot-input">
                  {locale === "tr" ? "Copilot AI:" : "Copilot AI:"}
                </label>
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
                {locale === "tr" ? "Hızlı Görünüm:" : "Quick View:"}
              </span>
              <button
                id="preset-unit-1"
                type="button"
                className={`v3-pill ${activePresetTag === "unit-1" ? "active" : ""}`}
                onClick={() => applyCleanBaseline(1)}
              >
                {locale === "tr" ? "1 Kişi (Birim Fiyat)" : "1 User (Unit Price)"}
              </button>
              <button
                id="preset-clean-100"
                type="button"
                className={`v3-pill ${activePresetTag === "clean-100" ? "active" : ""}`}
                onClick={() => applyCleanBaseline(100)}
              >
                {locale === "tr" ? "100 Kişi Temiz Başlangıç" : "100 Users Clean"}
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
                  ? "Örnek: CrowdStrike + GTB DLP Geçişi"
                  : "Sample: CrowdStrike + GTB DLP"}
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
                  ? "Örnek: 380 Kişi (300 Kotası + Veeam)"
                  : "Sample: 380 Users (300-Cap + Veeam)"}
              </button>
            </div>
          </div>

          {showAssistant && (
            <form onSubmit={runMagicSetup} className="quick-magic-bar" style={{ marginTop: "0.2rem" }}>
              <input
                id="v3-magic-input"
                type="text"
                className="quick-magic-input"
                value={magicPrompt}
                onChange={(e) => setMagicPrompt(e.target.value)}
                placeholder={
                  locale === "tr"
                    ? "Örn: 450 ofis, 200 saha çalışanımız var; CrowdStrike kalacak, GTB DLP'den çıkıp 100 kişiye Copilot alacağız..."
                    : "e.g., 450 office and 200 frontline staff; keep CrowdStrike, migrate off GTB DLP, add 100 Copilot seats..."
                }
              />
              <button
                id="v3-magic-submit"
                type="submit"
                className="btn-primary"
                disabled={magicLoading}
              >
                {magicLoading
                  ? locale === "tr"
                    ? "Uygulanıyor..."
                    : "Applying..."
                  : locale === "tr"
                  ? "Tabloya Uygula"
                  : "Apply to Matrix"}
              </button>
            </form>
          )}
          {magicStatus && (
            <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--emerald-ink)" }}>
              {magicStatus}
            </div>
          )}
        </section>

        {/* Live Recommendation Strip — Always Visible, Plain Language */}
        <section className="v3-rec-banner" aria-label="Önerilen Paket Özeti">
          <div>
            <span className="v3-rec-kicker">
              {locale === "tr"
                ? `Önerilen Lisans Dağılımı (${result.totalSeats.toLocaleString("en-US")} Kullanıcı)`
                : `Recommended License Mix (${result.totalSeats.toLocaleString("en-US")} Users)`}
            </span>
            <div className="v3-rec-packages">
              {aggregatedBundles.map((b) => (
                <span key={b.title} className="v3-pkg-badge">
                  {b.seats}× {b.title}{" "}
                  <small>(${b.unitUsd.toFixed(2)}/{locale === "tr" ? "kişi" : "u"})</small>
                </span>
              ))}
            </div>
          </div>

          <div className="v3-rec-price-block">
            <span className="v3-rec-kicker">
              {locale === "tr" ? "Tahmini Aylık M365 Maliyeti" : "Est. Monthly M365 Cost"}
            </span>
            <div className="v3-rec-total">
              {formatUsd(result.optimalM365MonthlyUsd)}
              <span>/{locale === "tr" ? "ay" : "mo"}</span>
            </div>
            <span className="v3-rec-sub">
              {locale === "tr"
                ? `Ortalama $${perUserAvg} / kişi · Herkese E5'e göre yılda ${formatUsd(
                    Math.max(0, result.savingsVsBlanketE5AnnualUsd)
                  )} daha ekonomik`
                : `Avg $${perUserAvg} / user · Saves ${formatUsd(
                    Math.max(0, result.savingsVsBlanketE5AnnualUsd)
                  )}/yr vs all-E5`}
            </span>
          </div>

          <div>
            <span className="v3-rec-kicker">
              {locale === "tr" ? "Neden Bu Paket Seçildi?" : "Why This Recommendation?"}
            </span>
            <p className="v3-rec-why">
              {aggregatedBundles[0]?.rationale}
              {result.retiredThirdPartySavingsMonthlyUsd > 0 &&
                (locale === "tr"
                  ? ` Ayrıca M365'e taşınan mevcut ürünlerden tahmini ~${formatUsd(
                      result.retiredThirdPartySavingsMonthlyUsd
                    )}/ay 3. parti lisans tasarrufu sağlanır.`
                  : ` Also retires ~${formatUsd(
                      result.retiredThirdPartySavingsMonthlyUsd
                    )}/mo in overlapping 3rd-party tools.`)}
            </p>
          </div>
        </section>

        {/* THE CENTERPIECE: Full-Width Unified Feature, Plan & Competitor Matrix */}
        <section className="v3-matrix-card" aria-label="Microsoft 365 Özellik ve Paket Matrisi">
          <div className="v3-matrix-legend-bar">
            <div className="v3-legend-items">
              <span className="v3-legend-dot">
                <span className="v3-badge included">✓ Dahil</span>
                {locale === "tr" ? "Paketin içinde gelir" : "Included in plan"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge addon">+ Eklenti</span>
                {locale === "tr" ? "Üst pakete geçmeden eklenebilir" : "Available via add-on"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge partial">◐ Kısmi</span>
                {locale === "tr" ? "Temel düzeyde içerir" : "Baseline / partial"}
              </span>
              <span className="v3-legend-dot">
                <span className="v3-badge missing">—</span>
                {locale === "tr" ? "İçermez" : "Not included"}
              </span>
            </div>

            <div>
              {activeKeptOrMigratedCount > 0 ? (
                <strong>
                  {locale === "tr"
                    ? `${activeKeptOrMigratedCount} mevcut ürün seçili — karşılaştırma için satıra tıklayın`
                    : `${activeKeptOrMigratedCount} existing tool(s) active — click any cell for official sources`}
                </strong>
              ) : (
                <span>
                  {locale === "tr"
                    ? "İpucu: Resmi doküman ve detay için herhangi bir hücreye tıklayın veya satırdan mevcut ürününüzü seçin."
                    : "Tip: Click any cell for official docs, or pick your current 3rd-party product in Column 2."}
                </span>
              )}
            </div>
          </div>

          <div className="v3-matrix-scroll">
            <table className="v3-unified-table">
              <thead>
                <tr>
                  <th className="col-feature">
                    {locale === "tr"
                      ? "İhtiyacım Var & Özellik"
                      : "Required & Capability"}
                  </th>
                  <th className="col-competitor">
                    {locale === "tr"
                      ? "Bende Bu Var (Mevcut Ürün)"
                      : "I Have This (Current Tool)"}
                  </th>
                  {BASE_PLAN_IDS.map((planId) => {
                    const sku = M365_SKUS.find((s) => s.id === planId)!;
                    const isRec = recommendedBaseSkuIds.has(planId);
                    return (
                      <th
                        key={planId}
                        className={`col-plan ${isRec ? "recommended" : ""}`}
                      >
                        {isRec && (
                          <span className="v3-plan-rec-tag">
                            {locale === "tr" ? "Önerilen" : "Recommended"}
                          </span>
                        )}
                        <span className="v3-plan-title">{sku.shortName}</span>
                        <span className="v3-plan-price">${sku.listPriceUsd}</span>
                        {sku.maxOrgSeats ? (
                          <span className="v3-plan-cap">≤{sku.maxOrgSeats} kişi</span>
                        ) : sku.includesCopilot ? (
                          <span className="v3-plan-cap">Copilot dahil</span>
                        ) : (
                          <span className="v3-plan-cap">Sınırsız</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {MATRIX_SECTIONS.map((section) => (
                  <React.Fragment key={section.id}>
                    <tr className="v3-group-row">
                      <td colSpan={2 + BASE_PLAN_IDS.length}>
                        {section.title[locale]}
                      </td>
                    </tr>

                    {section.capabilityIds.map((capId) => {
                      const cap = CAPABILITIES.find((c) => c.id === capId);
                      if (!cap) return null;

                      const isChecked = requiredCapabilities.includes(cap.id);
                      const rowCandidates = (ROW_COMPETITOR_MAP[cap.id] || [])
                        .map((cid) => COMPETITOR_PRODUCTS.find((c) => c.id === cid))
                        .filter((c): c is CompetitorProduct => Boolean(c));

                      const selectedComp = getSelectedCompetitorForRow(cap.id);
                      const selectedAction = selectedComp
                        ? competitorSelections[selectedComp.id] || "none"
                        : "none";
                      const isExpanded = expandedRowId === cap.id;

                      const focusedSku =
                        M365_SKUS.find((s) => s.id === focusedPlanInRow) ||
                        M365_SKUS.find((s) => s.id === "m365-e5")!;
                      const focusedPlanInfo = getPlanCellDisplay(
                        cap,
                        focusedSku.id,
                        locale
                      );

                      const compCapDetail = selectedComp
                        ? selectedComp.capabilities[cap.id]
                        : undefined;

                      return (
                        <React.Fragment key={cap.id}>
                          <tr
                            className={`v3-feature-row ${
                              isChecked ? "row-needed" : ""
                            }`}
                          >
                            {/* Column 1: Checkbox + Feature Name */}
                            <td className="v3-feature-cell">
                              <label className="v3-feature-label">
                                <input
                                  id={`chk-${cap.id}`}
                                  type="checkbox"
                                  className="v3-feature-checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleFeatureCheckbox(cap.id)}
                                />
                                <span>
                                  <span className="v3-feature-name">
                                    {cap.name[locale]}
                                  </span>
                                  <span className="v3-feature-sub">
                                    {cap.description[locale]}
                                  </span>
                                </span>
                              </label>
                            </td>

                            {/* Column 2: Inline "Bende Bu Var" Competitor Dropdown + Keep/Migrate Toggle */}
                            <td className="v3-comp-cell">
                              <select
                                id={`sel-${cap.id}`}
                                aria-label={`${cap.name[locale]} mevcut ürün seçimi`}
                                className={`v3-comp-select ${
                                  selectedComp ? "has-value" : ""
                                }`}
                                value={selectedComp ? selectedComp.id : "none"}
                                onChange={(e) =>
                                  handleRowCompetitorSelect(cap.id, e.target.value)
                                }
                              >
                                <option value="none">
                                  {locale === "tr"
                                    ? "— Mevcut Ürün Yok —"
                                    : "— None Selected —"}
                                </option>
                                {rowCandidates.map((cand) => (
                                  <option key={cand.id} value={cand.id}>
                                    {cand.vendor} ({cand.productName.split(" ")[0]})
                                  </option>
                                ))}
                              </select>

                              {selectedComp && (
                                <div className="v3-comp-actions">
                                  <div
                                    className="v3-action-toggle"
                                    role="group"
                                    aria-label="Koru veya M365'e Geç"
                                  >
                                    <button
                                      type="button"
                                      className={
                                        selectedAction === "keep" ? "active-keep" : ""
                                      }
                                      onClick={() =>
                                        setCompetitorActionInline(
                                          selectedComp.id,
                                          "keep"
                                        )
                                      }
                                      title={
                                        locale === "tr"
                                          ? "Ürünü koru, M365'te çift ödeme yapma"
                                          : "Keep product, avoid double-paying in M365"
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
                                      title={
                                        locale === "tr"
                                          ? "Bu üründen çıkıp M365 karşılığına geç"
                                          : "Consolidate this tool into M365"
                                      }
                                    >
                                      {locale === "tr" ? "M365'e Geç" : "Move to M365"}
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    className="v3-compare-trigger"
                                    onClick={() =>
                                      setExpandedRowId(isExpanded ? null : cap.id)
                                    }
                                  >
                                    {isExpanded
                                      ? locale === "tr"
                                        ? "Gizle ▲"
                                        : "Hide ▲"
                                      : locale === "tr"
                                      ? "Kıyasla ▼"
                                      : "Compare ▼"}
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* Columns 3..9: 7 Microsoft 365 Base Plans */}
                            {BASE_PLAN_IDS.map((planId) => {
                              const cell = getPlanCellDisplay(cap, planId, locale);
                              const isRecCol = recommendedBaseSkuIds.has(planId);
                              return (
                                <td
                                  key={planId}
                                  className={`v3-plan-cell ${
                                    isRecCol ? "recommended" : ""
                                  }`}
                                >
                                  <button
                                    type="button"
                                    className="v3-cell-btn"
                                    onClick={() => {
                                      setFocusedPlanInRow(planId);
                                      setExpandedRowId(
                                        isExpanded && focusedPlanInRow === planId
                                          ? null
                                          : cap.id
                                      );
                                    }}
                                    title={cell.detailNote}
                                  >
                                    <span className={`v3-badge ${cell.badgeKind}`}>
                                      {cell.label}
                                    </span>
                                    {cell.microHint && (
                                      <span className="v3-cell-micro">
                                        {cell.microHint}
                                      </span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>

                          {/* Inline Side-by-Side Comparison Expansion Row */}
                          {isExpanded && (
                            <tr className="v3-expand-row">
                              <td colSpan={2 + BASE_PLAN_IDS.length}>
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
                                      <p className="v3-expand-note">
                                        {compCapDetail
                                          ? compCapDetail.architectureNote[locale]
                                          : selectedComp.partnerPitchBrief[locale]}
                                      </p>
                                      <div className="v3-expand-links">
                                        <a
                                          href={
                                            compCapDetail?.citationUrl ||
                                            selectedComp.officialUrl
                                          }
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="doc-link"
                                        >
                                          {selectedComp.vendor}{" "}
                                          {locale === "tr"
                                            ? "Resmi Doküman ↗"
                                            : "Official Docs ↗"}
                                        </a>
                                        <Link
                                          href={`/compare/${getComparisonSlug(
                                            selectedComp
                                          )}`}
                                          className="doc-link"
                                        >
                                          {locale === "tr"
                                            ? "Tam Ürün Karşılaştırma Sayfası →"
                                            : "Full Comparison Page →"}
                                        </Link>
                                      </div>
                                    </div>
                                  )}

                                  <div className="v3-expand-box microsoft-side">
                                    <div className="v3-expand-head">
                                      <strong>
                                        Microsoft 365 ({focusedSku.name} — $
                                        {focusedSku.listPriceUsd})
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
                                          ? "Resmi Kaynak ↗"
                                          : "Official Source ↗"}
                                      </a>
                                      <a
                                        href={focusedSku.officialDocUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="doc-link"
                                      >
                                        {focusedSku.shortName}{" "}
                                        {locale === "tr"
                                          ? "Paket Sayfası ↗"
                                          : "Plan Page ↗"}
                                      </a>
                                      <button
                                        type="button"
                                        className="v3-compare-trigger"
                                        onClick={() => setExpandedRowId(null)}
                                      >
                                        {locale === "tr" ? "Kapat ✕" : "Close ✕"}
                                      </button>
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
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer
          style={{
            marginTop: "2rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
            fontSize: "0.77rem",
            color: "var(--ink-muted)",
          }}
        >
          <span>
            {locale === "tr"
              ? "Capagraph bağımsız bir karar destek matrisidir. Gösterilen tutarlar ABD ticari liste fiyatlarıdır (USD/kullanıcı/ay)."
              : "Capagraph is an independent licensing matrix. Prices reflect US commercial list pricing (USD/user/month)."}
          </span>
          <Link href="/compare" className="doc-link">
            {locale === "tr"
              ? "34+ Kurumsal Yazılım vs Microsoft 365 Rehberi →"
              : "34+ Enterprise Software vs Microsoft 365 Directory →"}
          </Link>
        </footer>
      </main>
    </div>
  );
}
