import {
  CompetitorAction,
  LocalizedText,
  WorkforcePersona,
} from "@/data/catalog";
import { OptimizationResult, runDeterministicOptimizer } from "./optimizer";

export interface OfficialSkuCatalogEntry {
  productName: string;
  stringId: string;
  guid: string;
  servicePlans?: Array<{
    id: string;
    code: string;
    friendlyName: string;
  }>;
}

export interface NormalizedSubscribedSkuInput {
  skuId?: string;
  skuPartNumber: string;
  capabilityStatus?: string;
  enabledUnits: number;
  consumedUnits: number;
  disabledServicePlans?: string[];
}

export interface AuditedTenantSkuLine {
  skuPartNumber: string;
  resolvedGuid: string;
  officialProductName: string;
  enabledUnits: number;
  consumedUnits: number;
  unassignedUnits: number;
  estimatedUnitListUsd: number;
  currentMonthlySpendUsd: number;
  shelfwareMonthlyUsd: number;
  servicePlansCount: number;
  disabledPlansDetected: string[];
  auditNotes: LocalizedText[];
}

export interface TenantWasteAndOverlapFinding {
  severity: "critical_waste" | "optimization_win" | "governance_gap";
  title: LocalizedText;
  detail: LocalizedText;
  estimatedAnnualImpactUsd: number;
}

export interface GraphTenantAuditReport {
  totalSubscribedUnits: number;
  totalConsumedUnits: number;
  totalUnassignedUnits: number;
  currentEstimatedMonthlyUsd: number;
  shelfwareMonthlyUsd: number;
  shelfwareAnnualUsd: number;
  redundantAddonMonthlyUsd: number;
  auditedLines: AuditedTenantSkuLine[];
  findings: TenantWasteAndOverlapFinding[];
  reconstructedPersonas: WorkforcePersona[];
  inferredRequiredCapabilities: string[];
  milpOptimization: OptimizationResult;
  netAnnualRenewalSavingsUsd: number;
}

const KNOWN_UNIT_LIST_PRICES_USD: Record<string, number> = {
  SPE_E5: 60.0,
  SPE_E7: 99.0,
  SPE_E3: 39.0,
  ENTERPRISEPACK: 23.0, // Office 365 E3
  STANDARDPACK: 10.0, // Office 365 E1
  SPB: 22.0, // M365 Business Premium
  O365_BUSINESS_PREMIUM: 12.5, // M365 Business Standard
  SMB_BUSINESS_ESSENTIALS: 6.0, // M365 Business Basic
  SPE_F1: 8.0, // Historical Microsoft quirk: SPE_F1 is actually Microsoft 365 F3!
  M365_F1_COMM: 2.25, // Microsoft 365 F1
  DESKLESSPACK: 4.0, // Office 365 F3
  EMS: 10.6, // Enterprise Mobility + Security E3
  EMSPREMIUM: 16.4, // Enterprise Mobility + Security E5
  INFORMATION_PROTECTION_COMPLIANCE: 12.0, // Purview Suite / E5 Compliance
  M365_F5_COMP: 5.5, // Purview Suite FLW
  IDENTITY_THREAT_PROTECTION: 12.0, // Defender Suite / E5 Security
  ENTRA_SUITE: 12.0,
  INTUNE_SUITE: 10.0,
  MCOEV: 10.0, // Teams Phone Standard
  POWER_BI_PRO: 10.0,
  BI_AZURE_P2: 10.0,
  MICROSOFT_365_COPILOT: 30.0,
  M365_COPILOT: 30.0,
  AGENT_365: 15.0,
};

export const SAMPLE_GRAPH_TENANTS = [
  {
    id: "holding-890-mixed-waste",
    title: {
      tr: "890 Koltuklu Holding Tenantı (Atıl Lisans + SPE_F1 Tuzağı + Mükerrer EMS/PBI)",
      en: "890-Seat Enterprise Holding (Shelfware + SPE_F1 Quirk + Redundant EMS/PBI)",
    },
    payload: {
      "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#subscribedSkus",
      value: [
        {
          skuId: "06ebc4ee-1bb5-47dd-8120-11324bc54e06",
          skuPartNumber: "SPE_E5",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 140, suspended: 0, warning: 0 },
          consumedUnits: 115,
          servicePlans: [
            { servicePlanName: "MICROSOFTENDPOINTDLP", provisioningStatus: "PendingActivation" },
          ],
        },
        {
          skuId: "05e9a617-0261-4cee-bb44-138d3ef5d965",
          skuPartNumber: "SPE_E3",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 420, suspended: 0, warning: 0 },
          consumedUnits: 380,
          servicePlans: [],
        },
        {
          skuId: "18181a46-0d4e-45cd-891e-60aabd171b4e",
          skuPartNumber: "STANDARDPACK",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 150, suspended: 0, warning: 0 },
          consumedUnits: 135,
          servicePlans: [],
        },
        {
          skuId: "66b55226-6b4f-492c-910c-a3b7a3c9d993",
          skuPartNumber: "SPE_F1",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 280, suspended: 0, warning: 0 },
          consumedUnits: 260,
          servicePlans: [],
        },
        {
          skuId: "efccb6f7-5641-4e0e-bd10-b4976e1bf68e",
          skuPartNumber: "EMS",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 135, suspended: 0, warning: 0 },
          consumedUnits: 135,
          servicePlans: [],
        },
        {
          skuId: "f8a1db68-be16-40ed-86d5-cb42ce701560",
          skuPartNumber: "POWER_BI_PRO",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 95, suspended: 0, warning: 0 },
          consumedUnits: 70,
          servicePlans: [],
        },
        {
          skuId: "639dec6b-bb19-468b-871c-c5c441c4b0cb",
          skuPartNumber: "Microsoft_365_Copilot",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 100, suspended: 0, warning: 0 },
          consumedUnits: 78,
          servicePlans: [],
        },
      ],
    },
  },
  {
    id: "enterprise-2520-ea-cliff",
    title: {
      tr: "2.520 Koltuklu Kurumsal Tenant (EA Seviye B Uçurumu + Teams Phone Konsolidasyonu)",
      en: "2,520-Seat Global Enterprise (EA Level B Cliff + Teams Phone Overlap)",
    },
    payload: {
      value: [
        {
          skuId: "05e9a617-0261-4cee-bb44-138d3ef5d965",
          skuPartNumber: "SPE_E3",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 2650, suspended: 0, warning: 0 },
          consumedUnits: 2520,
          servicePlans: [],
        },
        {
          skuId: "184efa21-98c3-4e5d-95ab-d07053a96e67",
          skuPartNumber: "INFORMATION_PROTECTION_COMPLIANCE",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 2650, suspended: 0, warning: 0 },
          consumedUnits: 2520,
          servicePlans: [],
        },
        {
          skuId: "e43b5b99-8dfb-405f-9987-dc307f34bcbd",
          skuPartNumber: "MCOEV",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 2520, suspended: 0, warning: 0 },
          consumedUnits: 2520,
          servicePlans: [],
        },
        {
          skuId: "f8a1db68-be16-40ed-86d5-cb42ce701560",
          skuPartNumber: "POWER_BI_PRO",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 2520, suspended: 0, warning: 0 },
          consumedUnits: 2520,
          servicePlans: [],
        },
      ],
    },
  },
  {
    id: "midmarket-340-bp-cap",
    title: {
      tr: "340 Koltuklu Orta Ölçekli Tenant (300 Business Premium Sınırı + Saha F1)",
      en: "340-Seat Mid-Market Tenant (300 Business Premium Cap + Frontline F1)",
    },
    payload: {
      value: [
        {
          skuId: "cbdc14ab-d96c-4c30-b9f4-6ada7cdc1d46",
          skuPartNumber: "SPB",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 300, suspended: 0, warning: 0 },
          consumedUnits: 285,
          servicePlans: [],
        },
        {
          skuId: "06ebc4ee-1bb5-47dd-8120-11324bc54e06",
          skuPartNumber: "SPE_E5",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 65, suspended: 0, warning: 0 },
          consumedUnits: 55,
          servicePlans: [],
        },
        {
          skuId: "50f60901-3181-4b75-8a2c-4c8e4c1d5a72",
          skuPartNumber: "M365_F1_COMM",
          capabilityStatus: "Enabled",
          prepaidUnits: { enabled: 120, suspended: 0, warning: 0 },
          consumedUnits: 110,
          servicePlans: [],
        },
      ],
    },
  },
];

export function parseGraphOrCsvTenantInput(rawInput: unknown): NormalizedSubscribedSkuInput[] {
  if (typeof rawInput === "string") {
    const trimmed = rawInput.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return parseGraphOrCsvTenantInput(JSON.parse(trimmed));
    }
    // Parse Admin Center CSV: SkuPartNumber,Enabled,Consumed
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error("CSV input must contain a header row and at least one license row.");
    }
    const items: NormalizedSubscribedSkuInput[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      if (cols.length < 3) continue;
      const part = cols[0];
      const enabled = Math.max(0, parseInt(cols[1], 10) || 0);
      const consumed = Math.max(0, parseInt(cols[2], 10) || 0);
      if (part && (enabled > 0 || consumed > 0)) {
        items.push({
          skuPartNumber: part,
          enabledUnits: enabled,
          consumedUnits: Math.min(enabled || consumed, consumed),
        });
      }
    }
    return items;
  }

  if (rawInput && typeof rawInput === "object") {
    const arr = Array.isArray(rawInput)
      ? rawInput
      : Array.isArray((rawInput as { value?: unknown[] }).value)
        ? (rawInput as { value: unknown[] }).value
        : [];

    const out: NormalizedSubscribedSkuInput[] = [];
    for (const row of arr) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      const skuId = typeof r.skuId === "string" ? r.skuId : undefined;
      const skuPartNumber = String(r.skuPartNumber || "").trim();
      const prepaid = (r.prepaidUnits || {}) as Record<string, unknown>;
      const enabledUnits = Math.max(
        0,
        Number(prepaid.enabled ?? r.enabledUnits ?? r.totalLicenses ?? 0) || 0
      );
      const consumedUnits = Math.max(
        0,
        Number(r.consumedUnits ?? r.assignedLicenses ?? 0) || 0
      );
      const rawPlans = Array.isArray(r.servicePlans) ? r.servicePlans : [];
      const disabledServicePlans = rawPlans
        .filter(
          (sp): sp is Record<string, unknown> =>
            Boolean(sp && typeof sp === "object") &&
            String((sp as Record<string, unknown>).provisioningStatus || "Success") !==
              "Success"
        )
        .map((sp) => String(sp.servicePlanName || sp.code || ""));

      if (skuPartNumber || skuId) {
        out.push({
          skuId,
          skuPartNumber: skuPartNumber || skuId || "UNKNOWN_SKU",
          capabilityStatus: String(r.capabilityStatus || "Enabled"),
          enabledUnits,
          consumedUnits,
          disabledServicePlans,
        });
      }
    }
    return out;
  }

  return [];
}

export function auditGraphTenantPayload(params: {
  normalizedSkus: NormalizedSubscribedSkuInput[];
  officialCatalog: OfficialSkuCatalogEntry[];
  competitorSelections?: Record<string, CompetitorAction>;
}): GraphTenantAuditReport {
  const { normalizedSkus, officialCatalog, competitorSelections = {} } = params;

  const byGuid = new Map<string, OfficialSkuCatalogEntry>();
  const byStringId = new Map<string, OfficialSkuCatalogEntry>();
  for (const entry of officialCatalog) {
    if (entry.guid) byGuid.set(entry.guid.toLowerCase(), entry);
    if (entry.stringId) byStringId.set(entry.stringId.toUpperCase(), entry);
  }

  const auditedLines: AuditedTenantSkuLine[] = [];
  const findings: TenantWasteAndOverlapFinding[] = [];

  let totalSubscribedUnits = 0;
  let totalConsumedUnits = 0;
  let totalUnassignedUnits = 0;
  let currentEstimatedMonthlyUsd = 0;
  let shelfwareMonthlyUsd = 0;
  let redundantAddonMonthlyUsd = 0;

  // Counters for persona reconstruction
  let e5Consumed = 0;
  let e3Consumed = 0;
  let e1Consumed = 0;
  let bpConsumed = 0;
  let f3Consumed = 0;
  let f1Consumed = 0;
  let copilotConsumed = 0;
  let purviewAddonConsumed = 0;
  let voiceAddonConsumed = 0;
  let biAddonConsumed = 0;
  let emsStandaloneConsumed = 0;

  for (const item of normalizedSkus) {
    const upperCode = item.skuPartNumber.toUpperCase();
    const matched =
      (item.skuId ? byGuid.get(item.skuId.toLowerCase()) : undefined) ||
      byStringId.get(upperCode);

    const officialProductName = matched?.productName || item.skuPartNumber;
    const resolvedGuid = matched?.guid || item.skuId || "unmapped-custom-sku";
    const servicePlansCount = Array.isArray(matched?.servicePlans)
      ? matched!.servicePlans!.length
      : 0;

    const unitUsd = KNOWN_UNIT_LIST_PRICES_USD[upperCode] ?? 12.0;
    const unassigned = Math.max(0, item.enabledUnits - item.consumedUnits);
    const lineSpend = Number((item.enabledUnits * unitUsd).toFixed(2));
    const lineShelfware = Number((unassigned * unitUsd).toFixed(2));

    const isBaseUserSuite = [
      "SPE_E5",
      "SPE_E7",
      "SPE_E3",
      "ENTERPRISEPACK",
      "STANDARDPACK",
      "SPB",
      "O365_BUSINESS_PREMIUM",
      "SMB_BUSINESS_ESSENTIALS",
      "SPE_F1",
      "M365_F1_COMM",
      "DESKLESSPACK",
    ].includes(upperCode);

    if (isBaseUserSuite) {
      totalSubscribedUnits += item.enabledUnits;
      totalConsumedUnits += item.consumedUnits;
      totalUnassignedUnits += unassigned;
    }

    currentEstimatedMonthlyUsd = Number((currentEstimatedMonthlyUsd + lineSpend).toFixed(2));
    shelfwareMonthlyUsd = Number((shelfwareMonthlyUsd + lineShelfware).toFixed(2));

    const auditNotes: LocalizedText[] = [];

    // Famous Microsoft Graph SPE_F1 = Microsoft 365 F3 trap!
    if (upperCode === "SPE_F1") {
      auditNotes.push({
        tr: "Resmi Graph Katalog Uyarısı: 'SPE_F1' kodu Microsoft 365 F1 ($2.25) DEĞİL, Microsoft 365 F3 ($8.00) paketidir! E-posta kutusu gerekmeyen saha çalışanlarında 'M365_F1_COMM' ($2.25) geçişiyle koltuk başına $5.75 tasarruf edilir.",
        en: "Official Graph Quirk Alert: 'SPE_F1' is Microsoft 365 F3 ($8.00), NOT M365 F1 ($2.25)! Frontline users without mailbox needs save $5.75/seat on 'M365_F1_COMM'.",
      });
    }

    if (unassigned > 0) {
      auditNotes.push({
        tr: `${unassigned} adet atanmamış (atıl/shelfware) lisans tespit edildi: ayda $${lineShelfware.toLocaleString("en-US")} ($${(lineShelfware * 12).toLocaleString("en-US")}/yıl) doğrudan yenilemede düşülebilir.`,
        en: `${unassigned} unassigned shelfware licenses detected: $${lineShelfware.toLocaleString("en-US")}/mo ($${(lineShelfware * 12).toLocaleString("en-US")}/yr) immediate renewal reduction.`,
      });
    }

    if (item.disabledServicePlans && item.disabledServicePlans.length > 0) {
      auditNotes.push({
        tr: `Etkinleştirilmemiş Servis Planı: ${item.disabledServicePlans.join(", ")} henüz aktif değil (satın alınmış güvenlik yeteneği atıl durumda).`,
        en: `Unprovisioned Service Plan: ${item.disabledServicePlans.join(", ")} is not yet active despite paid entitlement.`,
      });
      findings.push({
        severity: "governance_gap",
        title: {
          tr: `${officialProductName} İçinde Devreye Alınmamış Güvenlik/Uyumluluk Planı`,
          en: `Paid But Unprovisioned Security/Compliance Plan in ${officialProductName}`,
        },
        detail: {
          tr: `${item.disabledServicePlans.join(", ")} servis planı 'Success' durumunda değil; Copilot veya veri güvenliği öncesi devreye alınmalıdır.`,
          en: `Service plan ${item.disabledServicePlans.join(", ")} is pending activation; enable to realize paid ROI before Copilot rollout.`,
        },
        estimatedAnnualImpactUsd: 0,
      });
    }

    auditedLines.push({
      skuPartNumber: item.skuPartNumber,
      resolvedGuid,
      officialProductName,
      enabledUnits: item.enabledUnits,
      consumedUnits: item.consumedUnits,
      unassignedUnits: unassigned,
      estimatedUnitListUsd: unitUsd,
      currentMonthlySpendUsd: lineSpend,
      shelfwareMonthlyUsd: lineShelfware,
      servicePlansCount,
      disabledPlansDetected: item.disabledServicePlans || [],
      auditNotes,
    });

    if (upperCode === "SPE_E5" || upperCode === "SPE_E7") e5Consumed += item.consumedUnits;
    else if (upperCode === "SPE_E3" || upperCode === "ENTERPRISEPACK")
      e3Consumed += item.consumedUnits;
    else if (upperCode === "STANDARDPACK") e1Consumed += item.consumedUnits;
    else if (upperCode === "SPB" || upperCode === "O365_BUSINESS_PREMIUM")
      bpConsumed += item.consumedUnits;
    else if (upperCode === "SPE_F1" || upperCode === "DESKLESSPACK")
      f3Consumed += item.consumedUnits;
    else if (upperCode === "M365_F1_COMM") f1Consumed += item.consumedUnits;
    else if (upperCode === "MICROSOFT_365_COPILOT" || upperCode === "M365_COPILOT")
      copilotConsumed += item.consumedUnits;
    else if (upperCode === "INFORMATION_PROTECTION_COMPLIANCE")
      purviewAddonConsumed += item.consumedUnits;
    else if (upperCode === "MCOEV") voiceAddonConsumed += item.consumedUnits;
    else if (upperCode === "POWER_BI_PRO" || upperCode === "BI_AZURE_P2")
      biAddonConsumed += item.consumedUnits;
    else if (upperCode === "EMS") emsStandaloneConsumed += item.consumedUnits;
  }

  if (shelfwareMonthlyUsd > 0) {
    findings.unshift({
      severity: "critical_waste",
      title: {
        tr: "Atanmamış (Atıl / Shelfware) Lisans İsrafı Tespit Edildi",
        en: "Unassigned Shelfware License Spend Detected",
      },
      detail: {
        tr: `Tenant genelinde satın alınmış ancak hiçbir kullanıcıya atanmamış koltuklar ayda $${shelfwareMonthlyUsd.toLocaleString("en-US")} ($${(shelfwareMonthlyUsd * 12).toLocaleString("en-US")}/yıl) gereksiz fatura oluşturuyor.`,
        en: `Unassigned paid seats across subscribedSkus cost $${shelfwareMonthlyUsd.toLocaleString("en-US")}/mo ($${(shelfwareMonthlyUsd * 12).toLocaleString("en-US")}/yr) in avoidable renewal spend.`,
      },
      estimatedAnnualImpactUsd: Number((shelfwareMonthlyUsd * 12).toFixed(2)),
    });
  }

  // Detect E3 + Purview + Voice + Power BI stack ($39 + $12 + $10 + $10 = $71 > E5 $60!)
  if (
    e3Consumed > 0 &&
    purviewAddonConsumed >= Math.floor(e3Consumed * 0.7) &&
    voiceAddonConsumed >= Math.floor(e3Consumed * 0.7) &&
    biAddonConsumed >= Math.floor(e3Consumed * 0.7)
  ) {
    const overpaySeats = Math.min(
      e3Consumed,
      purviewAddonConsumed,
      voiceAddonConsumed,
      biAddonConsumed
    );
    const monthlyBundleOverpay = overpaySeats * 11; // $71 vs $60 E5 list (even more with EA tier!)
    redundantAddonMonthlyUsd += monthlyBundleOverpay;
    findings.push({
      severity: "optimization_win",
      title: {
        tr: "E3 + Çoklu Eklenti Yığını ($71) > Doğrudan M365 E5 ($60) Konsolidasyon Fırsatı",
        en: "Stacked E3 + Purview + Teams Phone + Power BI ($71) Exceeds M365 E5 ($60)",
      },
      detail: {
        tr: `${overpaySeats} kullanıcıda SPE_E3 + E5 Compliance + MCOEV + POWER_BI_PRO ayrı ayrı ödeniyor ($71/kişi). Doğrudan SPE_E5 (ve MILP EA indirimi) ile yılda en az $${(monthlyBundleOverpay * 12).toLocaleString("en-US")} tasarruf edilir.`,
        en: `${overpaySeats} seats stack SPE_E3 + Compliance + Teams Phone + Power BI Pro ($71/u). Consolidating into SPE_E5 saves at least $${(monthlyBundleOverpay * 12).toLocaleString("en-US")}/yr before EA tier discounts.`,
      },
      estimatedAnnualImpactUsd: monthlyBundleOverpay * 12,
    });
  }

  // Detect standalone O365 E1 + EMS ($10 + $10.60 = $20.60) without Desktop Office vs Business Premium ($22)
  if (e1Consumed > 0 && emsStandaloneConsumed > 0) {
    findings.push({
      severity: "optimization_win",
      title: {
        tr: "O365 E1 + Tekil EMS E3 Kombinasyonu Tespit Edildi",
        en: "Legacy O365 E1 + Standalone EMS E3 Stack Detected",
      },
      detail: {
        tr: `${Math.min(e1Consumed, emsStandaloneConsumed)} kullanıcıda STANDARDPACK ($10) + EMS ($10.60) = $20.60 ödeniyor; 300-koltuk CSP Business Premium ($22) kotası açıksa sadece +$1.40 farkla tam Masaüstü Office ve Defender for Business kazanılır.`,
        en: `Paying $20.60/u for STANDARDPACK + EMS without Desktop apps; eligible cohorts up to 300 seats gain full Desktop Office + Defender for Business on SPB ($22).`,
      },
      estimatedAnnualImpactUsd: 0,
    });
  }

  // Reconstruct Workforce Personas for MILP Optimization
  const reconstructedPersonas: WorkforcePersona[] = [];
  const inferredCaps = new Set<string>();

  if (e5Consumed > 0 || purviewAddonConsumed > 0 || copilotConsumed > 0) {
    inferredCaps.add("dlp-teams-endpoint");
  }
  if (copilotConsumed > 0) {
    inferredCaps.add("dlp-copilot-mip-dspm");
  }
  if (voiceAddonConsumed > 0) {
    inferredCaps.add("voice-cloud-pbx-pstn");
  }
  if (biAddonConsumed > 0) {
    inferredCaps.add("bi-enterprise-analytics");
  }

  // Carve out Copilot cohort cleanly from knowledge worker pool
  let remainingKnowledgePool = e5Consumed + e3Consumed + bpConsumed;
  const activeCopilot = Math.min(copilotConsumed, remainingKnowledgePool || copilotConsumed);

  if (activeCopilot > 0 && remainingKnowledgePool > activeCopilot) {
    remainingKnowledgePool -= activeCopilot;
    reconstructedPersonas.push({
      id: "graph-copilot-cohort",
      name: {
        tr: "Graph Keşfi: Copilot & İleri Yönetişim Grubu",
        en: "Graph Discovered: Copilot & AI Governance Cohort",
      },
      seats: activeCopilot,
      currentSkuHint: e5Consumed >= activeCopilot ? "m365-e5" : "m365-e3",
      needsDesktopOffice: true,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox: true,
      needsCopilot: true,
      needsAdvancedDlp: true,
      needsCloudVoice: e5Consumed > 0 || voiceAddonConsumed > 0,
      needsPowerBi: e5Consumed > 0 || biAddonConsumed > 0,
    });
  }

  if (remainingKnowledgePool > 0) {
    const heavyVoice = voiceAddonConsumed >= Math.floor(remainingKnowledgePool * 0.5);
    const heavyBi = biAddonConsumed >= Math.floor(remainingKnowledgePool * 0.5);
    const heavyPurview =
      purviewAddonConsumed >= Math.floor(remainingKnowledgePool * 0.5) || e5Consumed > 0;

    reconstructedPersonas.push({
      id: "graph-knowledge-cohort",
      name: {
        tr: "Graph Keşfi: Bilgi & Kurumsal Ofis Çalışanları",
        en: "Graph Discovered: Corporate Knowledge Workers",
      },
      seats: remainingKnowledgePool,
      currentSkuHint: "m365-e3",
      needsDesktopOffice: true,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox: true,
      needsCopilot: activeCopilot > 0 && remainingKnowledgePool === activeCopilot,
      needsAdvancedDlp: heavyPurview,
      needsCloudVoice: heavyVoice,
      needsPowerBi: heavyBi,
    });
  }

  if (e1Consumed > 0) {
    reconstructedPersonas.push({
      id: "graph-e1-cohort",
      name: {
        tr: "Graph Keşfi: O365 E1 (Web / On-Prem Office) Grubu",
        en: "Graph Discovered: O365 E1 Cohort",
      },
      seats: e1Consumed,
      currentSkuHint: "o365-e1",
      needsDesktopOffice: true,
      usesOnPremOffice: true,
      mobileOrWebOnly: false,
      needsMailbox: true,
      needsCopilot: false,
      needsAdvancedDlp: purviewAddonConsumed > 0 || copilotConsumed > 0,
    });
  }

  if (f3Consumed > 0) {
    reconstructedPersonas.push({
      id: "graph-f3-cohort",
      name: {
        tr: "Graph Keşfi: Saha Çalışanları — E-Postalı (M365 F3 / SPE_F1)",
        en: "Graph Discovered: Frontline Workers with Mailbox (M365 F3)",
      },
      seats: f3Consumed,
      currentSkuHint: "m365-f3",
      needsDesktopOffice: false,
      usesOnPremOffice: false,
      mobileOrWebOnly: true,
      needsMailbox: true,
      needsCopilot: false,
      needsAdvancedDlp: purviewAddonConsumed > 0 || e5Consumed > 0,
    });
  }

  if (f1Consumed > 0) {
    reconstructedPersonas.push({
      id: "graph-f1-cohort",
      name: {
        tr: "Graph Keşfi: Saha Çalışanları — Mobil/Teams (M365 F1)",
        en: "Graph Discovered: Frontline Workers — Teams/Web Only (M365 F1)",
      },
      seats: f1Consumed,
      currentSkuHint: "m365-f1",
      needsDesktopOffice: false,
      usesOnPremOffice: false,
      mobileOrWebOnly: true,
      needsMailbox: false,
      needsCopilot: false,
      needsAdvancedDlp: purviewAddonConsumed > 0 || e5Consumed > 0,
    });
  }

  if (reconstructedPersonas.length === 0) {
    reconstructedPersonas.push({
      id: "graph-fallback",
      name: { tr: "Keşfedilen Kullanıcı Grubu", en: "Discovered Tenant Users" },
      seats: Math.max(50, totalConsumedUnits || 100),
      currentSkuHint: "m365-e3",
      needsDesktopOffice: true,
      usesOnPremOffice: false,
      mobileOrWebOnly: false,
      needsMailbox: true,
      needsCopilot: false,
      needsAdvancedDlp: true,
    });
  }

  const reqCapList = Array.from(inferredCaps);
  const milpOptimization = runDeterministicOptimizer({
    personas: reconstructedPersonas,
    competitorSelections,
    requiredCapabilities: reqCapList,
    agreementMode: "milp_global_optimal",
  });

  const netAnnualRenewalSavingsUsd = Math.max(
    0,
    Number(
      ((currentEstimatedMonthlyUsd - milpOptimization.optimalM365MonthlyUsd) * 12).toFixed(2)
    )
  );

  return {
    totalSubscribedUnits,
    totalConsumedUnits,
    totalUnassignedUnits,
    currentEstimatedMonthlyUsd,
    shelfwareMonthlyUsd,
    shelfwareAnnualUsd: Number((shelfwareMonthlyUsd * 12).toFixed(2)),
    redundantAddonMonthlyUsd,
    auditedLines,
    findings,
    reconstructedPersonas,
    inferredRequiredCapabilities: reqCapList,
    milpOptimization,
    netAnnualRenewalSavingsUsd,
  };
}
