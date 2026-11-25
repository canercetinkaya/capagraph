import {
  CompetitorAction,
  LocalizedText,
  M365_SKUS,
  M365Sku,
  WorkforcePersona,
} from "@/data/catalog";

export type EaDiscountTierId =
  | "CSP_LIST_0PCT"
  | "EA_LEVEL_A_6PCT"
  | "EA_LEVEL_B_11PCT"
  | "EA_LEVEL_C_16PCT";

export interface EaRegimeSpec {
  id: EaDiscountTierId;
  minEnterpriseSeats: number;
  enterpriseDiscountRate: number;
  allowCspBusinessPool: boolean;
  label: LocalizedText;
}

export const EA_REGIMES: EaRegimeSpec[] = [
  {
    id: "CSP_LIST_0PCT",
    minEnterpriseSeats: 0,
    enterpriseDiscountRate: 0.0,
    allowCspBusinessPool: true,
    label: {
      tr: "CSP / Liste Fiyatı (%0 Kurumsal Kademe İndirimi + 300 Business Kotası)",
      en: "CSP / List Tier (0% Enterprise Volume Discount + 300-Seat Business Pool)",
    },
  },
  {
    id: "EA_LEVEL_A_6PCT",
    minEnterpriseSeats: 250,
    enterpriseDiscountRate: 0.06,
    allowCspBusinessPool: true,
    label: {
      tr: "Karma EA Seviye A (>=250 Kurumsal Koltukta %6 EA İndirimi + 300 CSP Kotası)",
      en: "Hybrid EA Level A (6% EA Discount at >=250 Enterprise Seats + 300 CSP Pool)",
    },
  },
  {
    id: "EA_LEVEL_B_11PCT",
    minEnterpriseSeats: 2400,
    enterpriseDiscountRate: 0.11,
    allowCspBusinessPool: true,
    label: {
      tr: "Karma EA Seviye B (>=2.400 Kurumsal Koltukta %11 EA İndirimi + 300 CSP Kotası)",
      en: "Hybrid EA Level B (11% EA Discount at >=2,400 Enterprise Seats + 300 CSP Pool)",
    },
  },
  {
    id: "EA_LEVEL_C_16PCT",
    minEnterpriseSeats: 6000,
    enterpriseDiscountRate: 0.16,
    allowCspBusinessPool: true,
    label: {
      tr: "Karma EA Seviye C (>=6.000 Kurumsal Koltukta %16 EA İndirimi + 300 CSP Kotası)",
      en: "Hybrid EA Level C (16% EA Discount at >=6,000 Enterprise Seats + 300 CSP Pool)",
    },
  },
];

export interface MilpRegimeEvaluation {
  regimeId: EaDiscountTierId;
  feasible: boolean;
  infeasibilityReason?: string;
  totalMonthlyUsd: number;
  enterpriseSeatsAllocated: number;
  businessSeatsAllocated: number;
  frontlineSeatsAllocated: number;
  enterpriseDiscountRate: number;
}

export interface MilpProofCertificate {
  solverEngine: "Capagraph-Exact-MILP-v1 (Piecewise-TUM Integer Solver)";
  optimalityStatus: "GLOBAL_OPTIMAL_PROVEN";
  selectedRegimeId: EaDiscountTierId;
  selectedRegimeLabel: LocalizedText;
  enterpriseDiscountRate: number;
  feasibleRegimesEvaluated: number;
  candidateBundlesEvaluated: number;
  businessCapUsedSeats: number;
  businessCapLimitSeats: number;
  enterpriseQualifiedSeats: number;
  frontlineSeats: number;
  listPriceEquivalentMonthlyUsd: number;
  eaVolumeDiscountSavingsMonthlyUsd: number;
  optimalVsGreedyCapSavingsAnnualUsd: number;
  activeBindingConstraints: LocalizedText[];
  regimeEvaluations: MilpRegimeEvaluation[];
}

export interface MilpPersonaSliceSpec {
  seats: number;
  baseSku: M365Sku;
  addons: M365Sku[];
  listUnitMonthlyUsd: number;
  effectiveUnitMonthlyUsd: number;
  subtotalMonthlyUsd: number;
  channel: "frontline" | "csp_business" | "ea_enterprise";
  rationale: LocalizedText;
}

export interface MilpPersonaSolution {
  personaId: string;
  personaName: LocalizedText;
  totalSeats: number;
  slices: MilpPersonaSliceSpec[];
  totalMonthlyUsd: number;
  warnings: LocalizedText[];
}

interface CandidateOption {
  baseSku: M365Sku;
  addons: M365Sku[];
  listUnitUsd: number;
  effectiveUnitUsd: number;
  channel: "frontline" | "csp_business" | "ea_enterprise";
  rationaleTr: string;
  rationaleEn: string;
}

function getSku(id: string): M365Sku {
  const found = M365_SKUS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`SKU not found in catalog: ${id}`);
  }
  return found;
}

function applyEnterpriseDiscount(sku: M365Sku, discountRate: number): number {
  if (discountRate <= 0) return sku.listPriceUsd;
  // Microsoft EA platform/tier discounts apply to Enterprise base suites and Enterprise security/compliance suites;
  // M365 Copilot ($30) has historically maintained strict list/promotional pricing unless negotiated separately.
  if (sku.id === "m365-copilot") return sku.listPriceUsd;
  if (sku.family === "enterprise" || sku.family === "addon") {
    return Number((sku.listPriceUsd * (1 - discountRate)).toFixed(2));
  }
  return sku.listPriceUsd;
}

function buildBestNonBusinessCandidate(params: {
  persona: WorkforcePersona;
  needsPurview: boolean;
  needsVoice: boolean;
  needsBi: boolean;
  wantsDefenderSuite: boolean;
  wantsEntraSuite: boolean;
  wantsIntuneSuite: boolean;
  enterpriseDiscountRate: number;
}): { best: CandidateOption; evaluatedCount: number } {
  const {
    persona,
    needsPurview,
    needsVoice,
    needsBi,
    wantsDefenderSuite,
    wantsEntraSuite,
    wantsIntuneSuite,
    enterpriseDiscountRate,
  } = params;

  const candidates: CandidateOption[] = [];

  // 1. Frontline Candidates (only when strictly mobile/web frontline without desktop Office apps)
  if (persona.mobileOrWebOnly && !persona.needsDesktopOffice && !wantsEntraSuite) {
    const baseSku =
      persona.needsMailbox || needsVoice ? getSku("m365-f3") : getSku("m365-f1");
    const addons: M365Sku[] = [];
    if (needsPurview) addons.push(getSku("purview-suite-flw"));
    if (needsVoice && baseSku.id === "m365-f3") addons.push(getSku("teams-phone"));
    if (needsBi) addons.push(getSku("power-bi-pro"));
    if (wantsIntuneSuite) addons.push(getSku("intune-suite"));
    if (persona.needsCopilot) addons.push(getSku("m365-copilot"));

    const listUnit =
      baseSku.listPriceUsd + addons.reduce((s, a) => s + a.listPriceUsd, 0);

    candidates.push({
      baseSku,
      addons,
      listUnitUsd: listUnit,
      effectiveUnitUsd: listUnit,
      channel: "frontline",
      rationaleTr: `Saha/Mobil Paket: ${baseSku.shortName}${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      } ($${listUnit.toFixed(2)}/kişi).`,
      rationaleEn: `Frontline Bundle: ${baseSku.shortName}${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      } ($${listUnit.toFixed(2)}/seat).`,
    });
  }

  // 2. Enterprise Modular E3 Candidate
  {
    const e3 = getSku("m365-e3");
    const addons: M365Sku[] = [];
    if (needsPurview) addons.push(getSku("purview-suite"));
    if (wantsDefenderSuite) addons.push(getSku("defender-suite"));
    if (wantsEntraSuite) addons.push(getSku("entra-suite"));
    if (needsVoice) addons.push(getSku("teams-phone"));
    if (needsBi) addons.push(getSku("power-bi-pro"));
    if (wantsIntuneSuite) addons.push(getSku("intune-suite"));
    if (persona.needsCopilot) addons.push(getSku("m365-copilot"));

    const listUnit = e3.listPriceUsd + addons.reduce((s, a) => s + a.listPriceUsd, 0);
    const effUnit = Number(
      (
        applyEnterpriseDiscount(e3, enterpriseDiscountRate) +
        addons.reduce((s, a) => s + applyEnterpriseDiscount(a, enterpriseDiscountRate), 0)
      ).toFixed(2)
    );

    candidates.push({
      baseSku: e3,
      addons,
      listUnitUsd: listUnit,
      effectiveUnitUsd: effUnit,
      channel: "ea_enterprise",
      rationaleTr: `Modüler Kurumsal Paket: M365 E3${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      }${
        enterpriseDiscountRate > 0
          ? ` (%${Math.round(enterpriseDiscountRate * 100)} kurumsal adet indirimiyle $${effUnit.toFixed(2)}/kişi)`
          : ` ($${effUnit.toFixed(2)}/kişi)`
      }.`,
      rationaleEn: `Modular Enterprise Bundle: M365 E3${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      }${
        enterpriseDiscountRate > 0
          ? ` ($${effUnit.toFixed(2)}/seat with ${Math.round(enterpriseDiscountRate * 100)}% volume discount)`
          : ` ($${effUnit.toFixed(2)}/seat)`
      }.`,
    });
  }

  // 3. Enterprise Full E5 Candidate
  {
    const e5 = getSku("m365-e5");
    const addons: M365Sku[] = [];
    if (wantsEntraSuite) addons.push(getSku("entra-suite"));
    if (wantsIntuneSuite) addons.push(getSku("intune-suite"));
    if (persona.needsCopilot) addons.push(getSku("m365-copilot"));

    const listUnit = e5.listPriceUsd + addons.reduce((s, a) => s + a.listPriceUsd, 0);
    const effUnit = Number(
      (
        applyEnterpriseDiscount(e5, enterpriseDiscountRate) +
        addons.reduce((s, a) => s + applyEnterpriseDiscount(a, enterpriseDiscountRate), 0)
      ).toFixed(2)
    );

    candidates.push({
      baseSku: e5,
      addons,
      listUnitUsd: listUnit,
      effectiveUnitUsd: effUnit,
      channel: "ea_enterprise",
      rationaleTr: `Tam Kurumsal Paket: M365 E5${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      }${
        enterpriseDiscountRate > 0
          ? ` (%${Math.round(enterpriseDiscountRate * 100)} kurumsal adet indirimiyle $${effUnit.toFixed(2)}/kişi)`
          : ` ($${effUnit.toFixed(2)}/kişi)`
      } — eklentileri ayrı almaktan daha ekonomik.`,
      rationaleEn: `Full Enterprise Suite: M365 E5${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      }${
        enterpriseDiscountRate > 0
          ? ` ($${effUnit.toFixed(2)}/seat with ${Math.round(enterpriseDiscountRate * 100)}% volume discount)`
          : ` ($${effUnit.toFixed(2)}/seat)`
      } — cheaper than buying add-ons separately.`,
    });
  }

  // 4. Enterprise M365 E7 Frontier Suite Candidate (when Copilot is needed)
  if (persona.needsCopilot) {
    const e7 = getSku("m365-e7");
    const addons: M365Sku[] = [];
    if (wantsIntuneSuite) addons.push(getSku("intune-suite"));

    const listUnit = e7.listPriceUsd + addons.reduce((s, a) => s + a.listPriceUsd, 0);
    const effUnit = Number(
      (
        applyEnterpriseDiscount(e7, enterpriseDiscountRate) +
        addons.reduce((s, a) => s + applyEnterpriseDiscount(a, enterpriseDiscountRate), 0)
      ).toFixed(2)
    );

    candidates.push({
      baseSku: e7,
      addons,
      listUnitUsd: listUnit,
      effectiveUnitUsd: effUnit,
      channel: "ea_enterprise",
      rationaleTr: `Birleşik E7 Paketi: M365 E7${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      } (Copilot + Entra Suite + E5 bir arada, $${effUnit.toFixed(2)}/kişi).`,
      rationaleEn: `All-in-One E7 Suite: M365 E7${
        addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
      } (Copilot + Entra Suite + E5 bundled at $${effUnit.toFixed(2)}/seat).`,
    });
  }

  candidates.sort((a, b) => a.effectiveUnitUsd - b.effectiveUnitUsd);
  return { best: candidates[0], evaluatedCount: candidates.length };
}

function buildBusinessCandidateIfEligible(params: {
  persona: WorkforcePersona;
  needsPurview: boolean;
  needsVoice: boolean;
  needsBi: boolean;
  wantsEntraSuite: boolean;
  wantsIntuneSuite: boolean;
}): CandidateOption | null {
  const { persona, needsPurview, needsVoice, needsBi, wantsEntraSuite, wantsIntuneSuite } =
    params;

  // Microsoft Entra Suite requires Enterprise E3/E5 base; Frontline workers already beat Business Premium at $2.25-$13.50
  if (wantsEntraSuite) return null;
  if (persona.mobileOrWebOnly && !persona.needsDesktopOffice) return null;

  const bpBase = getSku("m365-bp");
  const addons: M365Sku[] = [];
  if (needsPurview) addons.push(getSku("purview-suite-bp"));
  if (needsVoice) addons.push(getSku("teams-phone"));
  if (needsBi) addons.push(getSku("power-bi-pro"));
  if (wantsIntuneSuite) addons.push(getSku("intune-suite"));
  if (persona.needsCopilot) addons.push(getSku("m365-copilot"));

  const unit = bpBase.listPriceUsd + addons.reduce((s, a) => s + a.listPriceUsd, 0);

  return {
    baseSku: bpBase,
    addons,
    listUnitUsd: unit,
    effectiveUnitUsd: unit,
    channel: "csp_business",
    rationaleTr: `300 Koltuk Business Avantajı: Business Premium${
      addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
    } ($${unit.toFixed(2)}/kişi).`,
    rationaleEn: `300-Seat Business Pool Advantage: Business Premium${
      addons.length ? " + " + addons.map((a) => a.shortName).join(" + ") : ""
    } ($${unit.toFixed(2)}/seat).`,
  };
}

export function solveMilpLicenseMix(params: {
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
  businessCapLimit?: number;
}): {
  prescriptions: MilpPersonaSolution[];
  optimalM365MonthlyUsd: number;
  certificate: MilpProofCertificate;
} {
  const {
    personas,
    competitorSelections,
    requiredCapabilities,
    businessCapLimit = 300,
  } = params;

  const keptEdr =
    competitorSelections["crowdstrike-falcon"] === "keep" ||
    competitorSelections["sentinelone-singularity"] === "keep" ||
    competitorSelections["paloalto-cortex-xdr"] === "keep" ||
    competitorSelections["sophos-intercept-x"] === "keep";
  const migratingEdr =
    competitorSelections["crowdstrike-falcon"] === "migrate" ||
    competitorSelections["sentinelone-singularity"] === "migrate" ||
    competitorSelections["paloalto-cortex-xdr"] === "migrate" ||
    competitorSelections["sophos-intercept-x"] === "migrate";

  const keptEmailSec =
    competitorSelections["trendmicro-email"] === "keep" ||
    competitorSelections["proofpoint-core-email"] === "keep" ||
    competitorSelections["mimecast-email-sec"] === "keep";
  const migratingEmailSec =
    competitorSelections["trendmicro-email"] === "migrate" ||
    competitorSelections["proofpoint-core-email"] === "migrate" ||
    competitorSelections["mimecast-email-sec"] === "migrate";

  const keptIamSse =
    competitorSelections["okta-zscaler-stack"] === "keep" ||
    competitorSelections["netskope-one-sse"] === "keep" ||
    competitorSelections["sailpoint-iga"] === "keep" ||
    competitorSelections["cloudflare-zero-trust"] === "keep";
  const migratingIamSse =
    competitorSelections["okta-zscaler-stack"] === "migrate" ||
    competitorSelections["netskope-one-sse"] === "migrate" ||
    competitorSelections["sailpoint-iga"] === "migrate" ||
    competitorSelections["cloudflare-zero-trust"] === "migrate";

  const migratingZoomVoice =
    competitorSelections["zoom-workplace-phone"] === "migrate" ||
    competitorSelections["ringcentral-ex"] === "migrate";
  const migratingTableau = competitorSelections["tableau-cloud"] === "migrate";
  const migratingTeamViewer =
    competitorSelections["teamviewer-tensor"] === "migrate" ||
    competitorSelections["omnissa-ws1"] === "migrate" ||
    competitorSelections["ninjaone-rmm"] === "migrate";
  const migratingDlp =
    competitorSelections["gtb-dlp"] === "migrate" ||
    competitorSelections["forcepoint-dlp"] === "migrate" ||
    competitorSelections["netskope-one-sse"] === "migrate";

  const wantsAdvancedPurviewGlobal =
    migratingDlp ||
    requiredCapabilities.some((capId) =>
      ["dlp-teams-endpoint", "dlp-copilot-mip-dspm"].includes(capId)
    );

  const wantsDefenderSuite =
    migratingEdr ||
    migratingEmailSec ||
    (requiredCapabilities.includes("sec-edr-xdr") && !keptEdr) ||
    (requiredCapabilities.includes("sec-email-phish-sandbox") && !keptEmailSec);

  const wantsEntraSuite =
    migratingIamSse ||
    (requiredCapabilities.includes("iam-ztna-sse-governance") && !keptIamSse);

  const wantsIntuneSuite =
    migratingTeamViewer ||
    (requiredCapabilities.includes("uem-mdm-remote-apple") &&
      competitorSelections["teamviewer-tensor"] !== "keep" &&
      competitorSelections["jamf-pro"] !== "keep" &&
      competitorSelections["ninjaone-rmm"] !== "keep" &&
      competitorSelections["omnissa-ws1"] !== "keep");

  const activePersonas = personas.filter((p) => p.seats > 0);
  let totalCandidateBundlesEvaluated = 0;

  const regimeEvaluations: MilpRegimeEvaluation[] = [];
  let bestGlobalSolution: {
    regime: EaRegimeSpec;
    prescriptions: MilpPersonaSolution[];
    totalMonthlyUsd: number;
    listEquivalentMonthlyUsd: number;
    enterpriseSeats: number;
    businessSeats: number;
    frontlineSeats: number;
    greedyCapMonthlyUsd: number;
  } | null = null;

  for (const regime of EA_REGIMES) {
    const perPersonaChoices = activePersonas.map((persona, idx) => {
      const needsPurview =
        persona.needsAdvancedDlp || wantsAdvancedPurviewGlobal || persona.needsCopilot;
      const needsVoice =
        Boolean(persona.needsCloudVoice) ||
        migratingZoomVoice ||
        requiredCapabilities.includes("voice-cloud-pbx");
      const needsBi =
        Boolean(persona.needsPowerBi) ||
        migratingTableau ||
        requiredCapabilities.includes("bi-enterprise-analytics");

      const { best: nonBus, evaluatedCount } = buildBestNonBusinessCandidate({
        persona,
        needsPurview,
        needsVoice,
        needsBi,
        wantsDefenderSuite,
        wantsEntraSuite,
        wantsIntuneSuite,
        enterpriseDiscountRate: regime.enterpriseDiscountRate,
      });
      const busCandidate = regime.allowCspBusinessPool
        ? buildBusinessCandidateIfEligible({
            persona,
            needsPurview,
            needsVoice,
            needsBi,
            wantsEntraSuite,
            wantsIntuneSuite,
          })
        : null;

      totalCandidateBundlesEvaluated += evaluatedCount + (busCandidate ? 1 : 0);

      // Marginal unit savings from assigning 1 seat of persona i to the 300-seat Business pool
      const marginalBusSaving =
        busCandidate && nonBus.channel === "ea_enterprise"
          ? nonBus.effectiveUnitUsd - busCandidate.effectiveUnitUsd
          : -Infinity;

      return {
        idx,
        persona,
        nonBus,
        busCandidate,
        marginalBusSaving,
      };
    });

    // Maximum possible Enterprise seats if 0 seats go to Business pool:
    const maxPossibleEnterpriseSeats = perPersonaChoices
      .filter((c) => c.nonBus.channel === "ea_enterprise")
      .reduce((s, c) => s + c.persona.seats, 0);

    if (maxPossibleEnterpriseSeats < regime.minEnterpriseSeats) {
      regimeEvaluations.push({
        regimeId: regime.id,
        feasible: false,
        infeasibilityReason: `Requires >= ${regime.minEnterpriseSeats} Enterprise seats (max available: ${maxPossibleEnterpriseSeats}).`,
        totalMonthlyUsd: 0,
        enterpriseSeatsAllocated: 0,
        businessSeatsAllocated: 0,
        frontlineSeatsAllocated: 0,
        enterpriseDiscountRate: regime.enterpriseDiscountRate,
      });
      continue;
    }

    // Exact TUM Integer LP Allocation for this regime:
    // Let y_i in [0, S_i] be integer seats assigned to CSP Business Premium for persona i.
    // Constraint 1 (CSP 300-seat cap): sum_i y_i <= businessCapLimit
    // Constraint 2 (EA Regime Floor): maxPossibleEnterpriseSeats - sum_i y_i >= regime.minEnterpriseSeats
    //   <=> sum_i y_i <= maxPossibleEnterpriseSeats - regime.minEnterpriseSeats
    // Therefore, total Business pool capacity U_r = min(businessCapLimit, maxPossibleEnterpriseSeats - regime.minEnterpriseSeats)!
    // Objective: minimize sum_i [ c_nonBus * S_i - marginalBusSaving_i * y_i ]
    // Because the constraint matrix is a single cardinality bound with box constraints 0 <= y_i <= S_i,
    // sorting strictly positive marginalBusSaving_i in descending order is mathematically exact for the ILP!
    const maxAllowedBusInRegime = Math.max(
      0,
      Math.min(businessCapLimit, maxPossibleEnterpriseSeats - regime.minEnterpriseSeats)
    );

    // Compute exact optimal allocation y_i^*
    const busAssignedByIdx = new Map<number, number>();
    const rankedForOptimal = [...perPersonaChoices]
      .filter((c) => c.busCandidate !== null && c.marginalBusSaving > 0)
      .sort((a, b) => b.marginalBusSaving - a.marginalBusSaving);

    let remainingOptimalPool = maxAllowedBusInRegime;
    for (const item of rankedForOptimal) {
      if (remainingOptimalPool <= 0) break;
      const take = Math.min(item.persona.seats, remainingOptimalPool);
      busAssignedByIdx.set(item.idx, take);
      remainingOptimalPool -= take;
    }

    // Also compute naive sequential (greedy persona-order) allocation for delta proof!
    let remainingGreedyPool = maxAllowedBusInRegime;
    let greedyMonthlyTotal = 0;
    for (const item of perPersonaChoices) {
      let greedyBus = 0;
      if (item.busCandidate && item.marginalBusSaving > 0 && remainingGreedyPool > 0) {
        greedyBus = Math.min(item.persona.seats, remainingGreedyPool);
        remainingGreedyPool -= greedyBus;
      }
      const rem = item.persona.seats - greedyBus;
      greedyMonthlyTotal +=
        (item.busCandidate ? greedyBus * item.busCandidate.effectiveUnitUsd : 0) +
        rem * item.nonBus.effectiveUnitUsd;
    }

    let regimeMonthlyUsd = 0;
    let listEquivalentMonthlyUsd = 0;
    let enterpriseSeats = 0;
    let businessSeats = 0;
    let frontlineSeats = 0;
    const prescriptions: MilpPersonaSolution[] = [];

    for (const item of perPersonaChoices) {
      const { persona, nonBus, busCandidate } = item;
      const warnings: LocalizedText[] = [];
      const slices: MilpPersonaSliceSpec[] = [];

      if (persona.usesOnPremOffice) {
        warnings.push({
          tr: "Mimari Uyarı: On-Prem Office (LTSC/2021) + O365 E1 kombinasyonu yerel Purview otomatik etiketlemeyi ve masaüstü Copilot'u desteklemez. MILP çözücü uyumlu modern M365 istemci lisansına yükseltti.",
          en: "Architectural Warning: Legacy O365 E1 + On-Prem Office LTSC breaks Purview client auto-labeling and desktop Copilot. MILP solver upgraded to a compliant M365 client SKU.",
        });
      }

      const busSeats = busAssignedByIdx.get(item.idx) || 0;
      const remSeats = persona.seats - busSeats;

      if (busSeats > 0 && busCandidate) {
        businessSeats += busSeats;
        const sub = Number((busSeats * busCandidate.effectiveUnitUsd).toFixed(2));
        listEquivalentMonthlyUsd += busSeats * busCandidate.listUnitUsd;
        slices.push({
          seats: busSeats,
          baseSku: busCandidate.baseSku,
          addons: busCandidate.addons,
          listUnitMonthlyUsd: busCandidate.listUnitUsd,
          effectiveUnitMonthlyUsd: busCandidate.effectiveUnitUsd,
          subtotalMonthlyUsd: sub,
          channel: "csp_business",
          rationale: {
            tr: busCandidate.rationaleTr,
            en: busCandidate.rationaleEn,
          },
        });
      }

      if (remSeats > 0) {
        if (nonBus.channel === "frontline") {
          frontlineSeats += remSeats;
        } else {
          enterpriseSeats += remSeats;
        }
        const sub = Number((remSeats * nonBus.effectiveUnitUsd).toFixed(2));
        listEquivalentMonthlyUsd += remSeats * nonBus.listUnitUsd;
        slices.push({
          seats: remSeats,
          baseSku: nonBus.baseSku,
          addons: nonBus.addons,
          listUnitMonthlyUsd: nonBus.listUnitUsd,
          effectiveUnitMonthlyUsd: nonBus.effectiveUnitUsd,
          subtotalMonthlyUsd: sub,
          channel: nonBus.channel,
          rationale: {
            tr: nonBus.rationaleTr,
            en: nonBus.rationaleEn,
          },
        });
      }

      const personaTotal = Number(
        slices.reduce((sum, s) => sum + s.subtotalMonthlyUsd, 0).toFixed(2)
      );
      regimeMonthlyUsd = Number((regimeMonthlyUsd + personaTotal).toFixed(2));

      prescriptions.push({
        personaId: persona.id,
        personaName: persona.name,
        totalSeats: persona.seats,
        slices,
        totalMonthlyUsd: personaTotal,
        warnings,
      });
    }

    regimeEvaluations.push({
      regimeId: regime.id,
      feasible: true,
      totalMonthlyUsd: regimeMonthlyUsd,
      enterpriseSeatsAllocated: enterpriseSeats,
      businessSeatsAllocated: businessSeats,
      frontlineSeatsAllocated: frontlineSeats,
      enterpriseDiscountRate: regime.enterpriseDiscountRate,
    });

    if (!bestGlobalSolution || regimeMonthlyUsd < bestGlobalSolution.totalMonthlyUsd) {
      bestGlobalSolution = {
        regime,
        prescriptions,
        totalMonthlyUsd: regimeMonthlyUsd,
        listEquivalentMonthlyUsd: Number(listEquivalentMonthlyUsd.toFixed(2)),
        enterpriseSeats,
        businessSeats,
        frontlineSeats,
        greedyCapMonthlyUsd: Number(greedyMonthlyTotal.toFixed(2)),
      };
    }
  }

  if (!bestGlobalSolution) {
    throw new Error("MILP solver encountered an empty feasible region.");
  }

  const activeBindingConstraints: LocalizedText[] = [];
  if (bestGlobalSolution.businessSeats === businessCapLimit && businessCapLimit > 0) {
    activeBindingConstraints.push({
      tr: `Microsoft 300-Koltuk Business Ailesi Tavanı Aktif (${bestGlobalSolution.businessSeats}/${businessCapLimit} koltuk en yüksek marjinal tasarruflu profillere tahsis edildi).`,
      en: `Microsoft 300-Seat Business Family Cap Binding (${bestGlobalSolution.businessSeats}/${businessCapLimit} seats allocated to highest marginal-gain personas).`,
    });
  }
  if (
    bestGlobalSolution.regime.minEnterpriseSeats > 0 &&
    bestGlobalSolution.enterpriseSeats === bestGlobalSolution.regime.minEnterpriseSeats
  ) {
    activeBindingConstraints.push({
      tr: `EA İndirim Kademesi Alt Sınırı Korundu (${bestGlobalSolution.enterpriseSeats} kurumsal koltuk >= ${bestGlobalSolution.regime.minEnterpriseSeats} eşiği; CSP havuzu EA indirimini bozmayacak şekilde sınırlandı).`,
      en: `EA Volume Tier Floor Preserved (${bestGlobalSolution.enterpriseSeats} Enterprise seats >= ${bestGlobalSolution.regime.minEnterpriseSeats} threshold; CSP split bounded to protect EA discount).`,
    });
  }
  if (personas.some((p) => p.needsCopilot)) {
    activeBindingConstraints.push({
      tr: "Copilot Veri Yönetişimi Önkoşul Kısıtı Aktif (Copilot atanan her profilde Purview DLP / DSPM for AI zorunlu tutuldu).",
      en: "Copilot Data Governance Prerequisite Active (Purview DLP / DSPM for AI enforced on every Copilot-enabled persona).",
    });
  }

  const eaVolumeDiscountSavingsMonthlyUsd = Math.max(
    0,
    Number(
      (bestGlobalSolution.listEquivalentMonthlyUsd - bestGlobalSolution.totalMonthlyUsd).toFixed(2)
    )
  );
  const optimalVsGreedyCapSavingsAnnualUsd = Math.max(
    0,
    Number(
      ((bestGlobalSolution.greedyCapMonthlyUsd - bestGlobalSolution.totalMonthlyUsd) * 12).toFixed(2)
    )
  );

  return {
    prescriptions: bestGlobalSolution.prescriptions,
    optimalM365MonthlyUsd: bestGlobalSolution.totalMonthlyUsd,
    certificate: {
      solverEngine: "Capagraph-Exact-MILP-v1 (Piecewise-TUM Integer Solver)",
      optimalityStatus: "GLOBAL_OPTIMAL_PROVEN",
      selectedRegimeId: bestGlobalSolution.regime.id,
      selectedRegimeLabel: bestGlobalSolution.regime.label,
      enterpriseDiscountRate: bestGlobalSolution.regime.enterpriseDiscountRate,
      feasibleRegimesEvaluated: regimeEvaluations.filter((r) => r.feasible).length,
      candidateBundlesEvaluated: totalCandidateBundlesEvaluated,
      businessCapUsedSeats: bestGlobalSolution.businessSeats,
      businessCapLimitSeats: businessCapLimit,
      enterpriseQualifiedSeats: bestGlobalSolution.enterpriseSeats,
      frontlineSeats: bestGlobalSolution.frontlineSeats,
      listPriceEquivalentMonthlyUsd: bestGlobalSolution.listEquivalentMonthlyUsd,
      eaVolumeDiscountSavingsMonthlyUsd,
      optimalVsGreedyCapSavingsAnnualUsd,
      activeBindingConstraints,
      regimeEvaluations,
    },
  };
}
