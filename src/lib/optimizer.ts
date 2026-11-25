import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  EcosystemRelationship,
  LocalizedText,
  M365_SKUS,
  M365Sku,
  WorkforcePersona,
} from "@/data/catalog";
import { MilpProofCertificate, solveMilpLicenseMix } from "./milp-solver";

export type AgreementMode =
  | "ea_enterprise"
  | "csp_hybrid_cap"
  | "milp_global_optimal";

export interface PersonaAllocationSlice {
  seats: number;
  baseSku: M365Sku;
  addons: M365Sku[];
  unitMonthlyUsd: number;
  subtotalMonthlyUsd: number;
  rationale: LocalizedText;
}

export interface PersonaPrescription {
  personaId: string;
  personaName: LocalizedText;
  totalSeats: number;
  slices: PersonaAllocationSlice[];
  totalMonthlyUsd: number;
  warnings: LocalizedText[];
}

export interface OverlapFinding {
  competitorId: string;
  vendorAndProduct: string;
  relationship: EcosystemRelationship;
  action: CompetitorAction;
  overlappingM365Component: string;
  estimatedThirdPartyMonthlyUsd: number;
  advisory: LocalizedText;
  partnerPitchBrief: LocalizedText;
  officialUrl: string;
}

export interface MigrationDeltaItem {
  capabilityId: string;
  capabilityName: LocalizedText;
  competitorName: string;
  deltaType: "ecosystem_gain" | "direct_parity" | "watchout_gap";
  summary: LocalizedText;
  microsoftDocUrl: string;
  competitorDocUrl: string;
}

export interface OptimizationResult {
  totalSeats: number;
  prescriptions: PersonaPrescription[];
  optimalM365MonthlyUsd: number;
  retainedThirdPartyMonthlyUsd: number;
  retiredThirdPartySavingsMonthlyUsd: number;
  retiredThirdPartySavingsAnnualUsd: number;
  combinedOptimalMonthlyUsd: number;
  naiveAllE5MonthlyUsd: number;
  naiveAllE7MonthlyUsd: number;
  savingsVsBlanketE5MonthlyUsd: number;
  savingsVsBlanketE5AnnualUsd: number;
  savingsVsBlanketE7AnnualUsd: number;
  overlapFindings: OverlapFinding[];
  migrationDeltas: MigrationDeltaItem[];
  architecturalInsights: LocalizedText[];
  milpCertificate?: MilpProofCertificate;
}

function getSku(id: string): M365Sku {
  const found = M365_SKUS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`SKU not found: ${id}`);
  }
  return found;
}

export function runDeterministicOptimizer(params: {
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
  agreementMode: AgreementMode;
  privatePriceOverrides?: Record<string, number>;
}): OptimizationResult {
  const {
    personas,
    competitorSelections,
    requiredCapabilities,
    agreementMode,
    privatePriceOverrides = {},
  } = params;

  const totalSeats = personas.reduce((acc, p) => acc + Math.max(0, p.seats), 0);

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

  let milpCertificate: MilpProofCertificate | undefined;
  const prescriptions: PersonaPrescription[] = [];

  if (agreementMode === "milp_global_optimal") {
    const milpOut = solveMilpLicenseMix({
      personas,
      competitorSelections,
      requiredCapabilities,
      businessCapLimit: 300,
    });
    milpCertificate = milpOut.certificate;
    for (const sol of milpOut.prescriptions) {
      prescriptions.push({
        personaId: sol.personaId,
        personaName: sol.personaName,
        totalSeats: sol.totalSeats,
        slices: sol.slices.map((sl) => ({
          seats: sl.seats,
          baseSku: sl.baseSku,
          addons: sl.addons,
          unitMonthlyUsd: sl.effectiveUnitMonthlyUsd,
          subtotalMonthlyUsd: sl.subtotalMonthlyUsd,
          rationale: sl.rationale,
        })),
        totalMonthlyUsd: sol.totalMonthlyUsd,
        warnings: sol.warnings,
      });
    }
  } else {
    let remainingBusinessCap = agreementMode === "csp_hybrid_cap" ? 300 : 0;

    for (const persona of personas) {
      if (persona.seats <= 0) continue;

    const warnings: LocalizedText[] = [];
    const slices: PersonaAllocationSlice[] = [];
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

    if (persona.usesOnPremOffice) {
      warnings.push({
        tr: "Mimari Uyarı: On-Prem Office (LTSC/2021) + O365 E1 kombinasyonu yerel Purview otomatik duyarlılık etiketlemeyi ve masaüstü Copilot'u desteklemez. Uyumluluk için modern M365 istemcisine yükseltildi.",
        en: "Architectural Warning: Legacy O365 E1 + On-Prem Office LTSC breaks native Purview client auto-labeling and desktop Copilot. Upgraded to modern M365 client SKU.",
      });
    }

    if (persona.mobileOrWebOnly && !persona.needsDesktopOffice) {
      const baseSku =
        persona.needsMailbox || needsVoice ? getSku("m365-f3") : getSku("m365-f1");
      const addons: M365Sku[] = [];
      if (needsPurview) addons.push(getSku("purview-suite-flw"));
      if (needsVoice && baseSku.id === "m365-f3") addons.push(getSku("teams-phone"));
      if (wantsIntuneSuite) addons.push(getSku("intune-suite"));
      if (persona.needsCopilot) addons.push(getSku("m365-copilot"));

      const unitCost =
        baseSku.listPriceUsd + addons.reduce((sum, a) => sum + a.listPriceUsd, 0);

      slices.push({
        seats: persona.seats,
        baseSku,
        addons,
        unitMonthlyUsd: unitCost,
        subtotalMonthlyUsd: unitCost * persona.seats,
        rationale: {
          tr: `Saha/mobil profilde tam E5 (\$60) yerine ${baseSku.shortName} + ${
            addons.map((a) => a.shortName).join(" + ") || "Temel"
          } kurgulanarak koltuk başına \$${unitCost.toFixed(2)} maliyetle tam uyumluluk sağlandı.`,
          en: `Right-sizes frontline workers via ${baseSku.shortName} + ${
            addons.map((a) => a.shortName).join(" + ") || "Base"
          } at \$${unitCost.toFixed(2)}/seat instead of \$60 E5.`,
        },
      });
    } else {
      let seatsLeft = persona.seats;

      if (remainingBusinessCap > 0 && !wantsEntraSuite) {
        const bpSeats = Math.min(seatsLeft, remainingBusinessCap);
        remainingBusinessCap -= bpSeats;
        seatsLeft -= bpSeats;

        const bpBase = getSku("m365-bp");
        const bpAddons: M365Sku[] = [];
        if (needsPurview) bpAddons.push(getSku("purview-suite-bp"));
        if (needsVoice) bpAddons.push(getSku("teams-phone"));
        if (needsBi) bpAddons.push(getSku("power-bi-pro"));
        if (wantsIntuneSuite) bpAddons.push(getSku("intune-suite"));
        if (persona.needsCopilot) bpAddons.push(getSku("m365-copilot"));

        const bpUnit =
          bpBase.listPriceUsd + bpAddons.reduce((s, a) => s + a.listPriceUsd, 0);

        slices.push({
          seats: bpSeats,
          baseSku: bpBase,
          addons: bpAddons,
          unitMonthlyUsd: bpUnit,
          subtotalMonthlyUsd: bpUnit * bpSeats,
          rationale: {
            tr: `300 koltukluk Microsoft Business kotası kullanılarak ilk ${bpSeats} kullanıcı Business Premium + ${
              bpAddons.map((a) => a.shortName).join(" + ") || "Temel"
            } ile optimize edildi.`,
            en: `Applies the 300-seat Business family cap for ${bpSeats} seats via Business Premium + ${
              bpAddons.map((a) => a.shortName).join(" + ") || "Base"
            }.`,
          },
        });
      }

      if (seatsLeft > 0) {
        const e3 = getSku("m365-e3");
        const e5 = getSku("m365-e5");
        const e7 = getSku("m365-e7");

        // Modular E3 path
        const modularAddons: M365Sku[] = [];
        if (needsPurview) modularAddons.push(getSku("purview-suite"));
        if (wantsDefenderSuite) modularAddons.push(getSku("defender-suite"));
        if (wantsEntraSuite) modularAddons.push(getSku("entra-suite"));
        if (needsVoice) modularAddons.push(getSku("teams-phone"));
        if (needsBi) modularAddons.push(getSku("power-bi-pro"));
        if (wantsIntuneSuite) modularAddons.push(getSku("intune-suite"));
        if (persona.needsCopilot) modularAddons.push(getSku("m365-copilot"));

        const modularCost =
          e3.listPriceUsd + modularAddons.reduce((s, a) => s + a.listPriceUsd, 0);

        // E5 path (Remember: E5 ALREADY bundles Purview Suite + Defender Suite + Teams Phone + Power BI Pro!)
        const e5Addons: M365Sku[] = [];
        if (wantsEntraSuite) e5Addons.push(getSku("entra-suite"));
        if (wantsIntuneSuite) e5Addons.push(getSku("intune-suite"));
        if (persona.needsCopilot) e5Addons.push(getSku("m365-copilot"));
        const e5Cost =
          e5.listPriceUsd + e5Addons.reduce((s, a) => s + a.listPriceUsd, 0);

        // E7 path (Bundles E5 + Copilot + Agent 365 + Entra Suite; Intune Suite still separate)
        const e7Addons: M365Sku[] = [];
        if (wantsIntuneSuite) e7Addons.push(getSku("intune-suite"));
        const e7Cost =
          e7.listPriceUsd + e7Addons.reduce((s, a) => s + a.listPriceUsd, 0);

        if (persona.needsCopilot && e7Cost < e5Cost && e7Cost < modularCost) {
          slices.push({
            seats: seatsLeft,
            baseSku: e7,
            addons: e7Addons,
            unitMonthlyUsd: e7Cost,
            subtotalMonthlyUsd: e7Cost * seatsLeft,
            rationale: {
              tr: "Copilot + Entra Suite + Purview + Ses/BI aynı anda istendiği için Mayıs 2026 M365 E7 (\$99) tekil toplamdan daha ekonomiktir.",
              en: "Because Copilot, Entra Suite, Purview, and Voice/BI are simultaneously needed, M365 E7 (\$99) beats separate add-ons.",
            },
          });
        } else if (e5Cost <= modularCost) {
          // Crucial multi-workload insight: Even if CrowdStrike is kept, if a persona needs E3 ($39) + Purview ($12) + Teams Phone ($10) + Power BI Pro ($10) = $71, M365 E5 ($60) is $11/seat CHEAPER!
          slices.push({
            seats: seatsLeft,
            baseSku: e5,
            addons: e5Addons,
            unitMonthlyUsd: e5Cost,
            subtotalMonthlyUsd: e5Cost * seatsLeft,
            rationale: {
              tr:
                needsVoice || needsBi
                  ? `Çoklu İş Yükü Avantajı: Bu profilde Purview + Teams Phone (\$10) + Power BI Pro (\$10) birlikte istendiği için E3 + eklentiler (\$${modularCost}) yerine doğrudan M365 E5 (\$60) seçilerek kişi başı \$${(
                      modularCost - e5Cost
                    ).toFixed(0)} tasarruf edildi!`
                  : `Hem Defender hem Purview gerektiği için E3 + iki eklenti (\$63) yerine doğrudan M365 E5 (\$60) seçildi.`,
              en:
                needsVoice || needsBi
                  ? `Multi-Workload Win: Because Purview + Teams Phone (\$10) + Power BI Pro (\$10) are needed together, M365 E5 (\$60) beats modular E3 + add-ons (\$${modularCost}) by \$${(
                      modularCost - e5Cost
                    ).toFixed(0)}/seat!`
                  : `M365 E5 (\$60) beats E3 + Defender + Purview (\$63).`,
            },
          });
        } else {
          slices.push({
            seats: seatsLeft,
            baseSku: e3,
            addons: modularAddons,
            unitMonthlyUsd: modularCost,
            subtotalMonthlyUsd: modularCost * seatsLeft,
            rationale: {
              tr: `Mevcut yatırımlarınızla çakışmayan modüler kurgu: M365 E3 + ${
                modularAddons.map((a) => a.shortName).join(" + ") || "Temel"
              } (Tam E5'e göre koltuk başına \$${Math.max(
                0,
                e5Cost - modularCost
              ).toFixed(0)} daha ekonomik).`,
              en: `Zero-overlap modular stack: M365 E3 + ${
                modularAddons.map((a) => a.shortName).join(" + ") || "Base"
              } (saves \$${Math.max(0, e5Cost - modularCost).toFixed(0)}/seat vs E5).`,
            },
          });
        }
      }
    }

    const personaMonthly = slices.reduce((sum, s) => sum + s.subtotalMonthlyUsd, 0);
      prescriptions.push({
        personaId: persona.id,
        personaName: persona.name,
        totalSeats: persona.seats,
        slices,
        totalMonthlyUsd: personaMonthly,
        warnings,
      });
    }
  }

  const optimalM365MonthlyUsd = Number(
    prescriptions.reduce((sum, p) => sum + p.totalMonthlyUsd, 0).toFixed(2)
  );

  let retainedThirdPartyMonthlyUsd = 0;
  let retiredThirdPartySavingsMonthlyUsd = 0;
  const overlapFindings: OverlapFinding[] = [];

  for (const comp of COMPETITOR_PRODUCTS) {
    const action = competitorSelections[comp.id] || "none";
    if (action === "none") continue;

    const effectiveUnitPrice =
      typeof privatePriceOverrides[comp.id] === "number" && privatePriceOverrides[comp.id] >= 0
        ? privatePriceOverrides[comp.id]
        : comp.indicativePriceUsd;

    const estMonthly = totalSeats * effectiveUnitPrice;

    if (action === "keep") {
      retainedThirdPartyMonthlyUsd += estMonthly;
      const isComplementary =
        comp.relationship === "fills_native_gap" ||
        comp.relationship === "integrates_enhances";

      overlapFindings.push({
        competitorId: comp.id,
        vendorAndProduct: `${comp.vendor} — ${comp.productName}`,
        relationship: comp.relationship,
        action,
        overlappingM365Component: comp.overlapsM365Suite,
        estimatedThirdPartyMonthlyUsd: estMonthly,
        advisory: isComplementary
          ? {
              tr: `Tamamlayıcı Ekosistem Ürünü (~$${estMonthly.toLocaleString("en-US")}/ay): ${comp.partnerPitchBrief.tr}`,
              en: `Complementary Ecosystem Fit (~$${estMonthly.toLocaleString("en-US")}/mo): ${comp.partnerPitchBrief.en}`,
            }
          : {
              tr: `${comp.productName} korunuyor (~$${estMonthly.toLocaleString("en-US")}/ay). M365 tarafında '${comp.overlapsM365Suite}' mükerrer ödenmeyecek şekilde profil bazlı optimizasyon yapıldı.`,
              en: `Retaining ${comp.productName} (~$${estMonthly.toLocaleString("en-US")}/mo). Optimizer stripped redundant '${comp.overlapsM365Suite}' spend where possible.`,
            },
        partnerPitchBrief: comp.partnerPitchBrief,
        officialUrl: comp.officialUrl,
      });
    } else if (action === "migrate") {
      retiredThirdPartySavingsMonthlyUsd += estMonthly;
      overlapFindings.push({
        competitorId: comp.id,
        vendorAndProduct: `${comp.vendor} — ${comp.productName}`,
        relationship: comp.relationship,
        action,
        overlappingM365Component: comp.overlapsM365Suite,
        estimatedThirdPartyMonthlyUsd: estMonthly,
        advisory: {
          tr: `Konsolidasyon Kazanımı: ${comp.productName} sözleşmesi M365 içine taşınarak tahmini ~$${estMonthly.toLocaleString("en-US")}/ay ($${(
            estMonthly * 12
          ).toLocaleString("en-US")}/yıl) 3. parti yazılım faturası ortadan kaldırılıyor.`,
          en: `Consolidation Win: Retiring ${comp.productName} into M365 eliminates est. ~$${estMonthly.toLocaleString("en-US")}/mo ($${(
            estMonthly * 12
          ).toLocaleString("en-US")}/yr) in 3rd-party licensing.`,
        },
        partnerPitchBrief: comp.partnerPitchBrief,
        officialUrl: comp.officialUrl,
      });
    }
  }

  const copilotSeats = personas
    .filter((p) => p.needsCopilot)
    .reduce((s, p) => s + p.seats, 0);

  const naiveAllE5MonthlyUsd =
    totalSeats * 60 + copilotSeats * 30 + (wantsIntuneSuite ? totalSeats * 10 : 0);
  const naiveAllE7MonthlyUsd =
    totalSeats * 99 + (wantsIntuneSuite ? totalSeats * 10 : 0);

  const combinedOptimalMonthlyUsd = optimalM365MonthlyUsd + retainedThirdPartyMonthlyUsd;
  const savingsVsBlanketE5MonthlyUsd = naiveAllE5MonthlyUsd - optimalM365MonthlyUsd;
  const savingsVsBlanketE5AnnualUsd = savingsVsBlanketE5MonthlyUsd * 12;
  const savingsVsBlanketE7AnnualUsd = (naiveAllE7MonthlyUsd - optimalM365MonthlyUsd) * 12;
  const retiredThirdPartySavingsAnnualUsd = retiredThirdPartySavingsMonthlyUsd * 12;

  const migrationDeltas: MigrationDeltaItem[] = [];
  for (const comp of COMPETITOR_PRODUCTS) {
    const action = competitorSelections[comp.id];
    if (action !== "migrate" && !(action === "keep" && comp.relationship === "fills_native_gap")) {
      continue;
    }

    for (const cap of CAPABILITIES) {
      const compCap = comp.capabilities[cap.id];
      if (!compCap && cap.category !== comp.category) continue;

      const msTargetSupport =
        cap.skuSupport["m365-e5"] ||
        cap.skuSupport["purview-suite"] ||
        cap.skuSupport["intune-suite"];

      const compLevel = compCap?.level || "none";
      const msLevel = msTargetSupport?.level || "none";

      if (comp.relationship === "fills_native_gap" && compLevel === "full" && msLevel === "none") {
        migrationDeltas.push({
          capabilityId: cap.id,
          capabilityName: cap.name,
          competitorName: comp.productName,
          deltaType: "watchout_gap",
          summary: compCap.architectureNote,
          microsoftDocUrl: msTargetSupport?.citationUrl || "https://learn.microsoft.com/",
          competitorDocUrl: compCap.citationUrl,
        });
      } else if (msLevel === "full" && (compLevel === "none" || compLevel === "partial")) {
        migrationDeltas.push({
          capabilityId: cap.id,
          capabilityName: cap.name,
          competitorName: comp.productName,
          deltaType: "ecosystem_gain",
          summary: compCap?.architectureNote || {
            tr: `${comp.productName} geçişiyle bu M365 yeteneği ek ajan olmadan kazanılır.`,
            en: `Unlocked natively in M365 when consolidating ${comp.productName}.`,
          },
          microsoftDocUrl: msTargetSupport?.citationUrl || "https://learn.microsoft.com/",
          competitorDocUrl: compCap?.citationUrl || comp.officialUrl,
        });
      } else if (compLevel === "full" && msLevel === "partial") {
        migrationDeltas.push({
          capabilityId: cap.id,
          capabilityName: cap.name,
          competitorName: comp.productName,
          deltaType: "watchout_gap",
          summary: compCap.architectureNote,
          microsoftDocUrl: msTargetSupport?.citationUrl || "https://learn.microsoft.com/",
          competitorDocUrl: compCap.citationUrl,
        });
      } else if (compLevel === "full" && msLevel === "full") {
        migrationDeltas.push({
          capabilityId: cap.id,
          capabilityName: cap.name,
          competitorName: comp.productName,
          deltaType: "direct_parity",
          summary: compCap.architectureNote,
          microsoftDocUrl: msTargetSupport?.citationUrl || "https://learn.microsoft.com/",
          competitorDocUrl: compCap.citationUrl,
        });
      }
    }
  }

  const architecturalInsights: LocalizedText[] = [];
  if (milpCertificate) {
    architecturalInsights.push({
      tr: `MILP Küresel Eniyileme Kanıtı (${milpCertificate.selectedRegimeLabel.tr}): ${milpCertificate.feasibleRegimesEvaluated} sözleşme rejimi ve ${milpCertificate.candidateBundlesEvaluated} aday paket taranarak küresel minimum kanıtlandı.${
        milpCertificate.eaVolumeDiscountSavingsMonthlyUsd > 0
          ? ` EA kademe indirimiyle ayda ek $${milpCertificate.eaVolumeDiscountSavingsMonthlyUsd.toLocaleString(
              "en-US"
            )} kazanıldı.`
          : ""
      }${
        milpCertificate.optimalVsGreedyCapSavingsAnnualUsd > 0
          ? ` 300-koltuk havuzunun en yüksek marjinal tasarruflu profillere atanması sıralı (greedy) tahsise göre yılda ekstra $${milpCertificate.optimalVsGreedyCapSavingsAnnualUsd.toLocaleString(
              "en-US"
            )} tasarruf sağladı.`
          : ""
      }`,
      en: `MILP Global Optimality Certificate (${milpCertificate.selectedRegimeLabel.en}): Evaluated ${milpCertificate.feasibleRegimesEvaluated} contract regimes and ${milpCertificate.candidateBundlesEvaluated} candidate bundles to prove global minimum.${
        milpCertificate.eaVolumeDiscountSavingsMonthlyUsd > 0
          ? ` EA volume tier saved an extra $${milpCertificate.eaVolumeDiscountSavingsMonthlyUsd.toLocaleString(
              "en-US"
            )}/mo.`
          : ""
      }${
        milpCertificate.optimalVsGreedyCapSavingsAnnualUsd > 0
          ? ` Optimal 300-seat pool allocation beat greedy sequential assignment by $${milpCertificate.optimalVsGreedyCapSavingsAnnualUsd.toLocaleString(
              "en-US"
            )}/yr.`
          : ""
      }`,
    });
  }
  if (retiredThirdPartySavingsAnnualUsd > 0) {
    architecturalInsights.push({
      tr: `Konsolidasyon Etkisi: Seçtiğiniz 3. parti ürünlerin M365 içine taşınmasıyla yıllık tahmini ~$${retiredThirdPartySavingsAnnualUsd.toLocaleString(
        "en-US"
      )} harici lisans bütçesi tasarruf edilmektedir.`,
      en: `Consolidation Impact: Retiring selected overlapping 3rd-party tools into M365 unlocks est. ~$${retiredThirdPartySavingsAnnualUsd.toLocaleString(
        "en-US"
      )}/yr in external SaaS savings.`,
    });
  }
  if (competitorSelections["veeam-m365"] === "keep" || requiredCapabilities.includes("backup-immutable-pitr")) {
    architecturalInsights.push({
      tr: "Resmi Doğrulama Notu: M365 E3/E5/E7 lisansları hukuki saklama (Retention) içerir ancak izole fidye yazılımı yedeklemesi içermez; Veeam veya Microsoft 365 Backup PAYG kullanımı resmi olarak tamamlayıcıdır.",
      en: "Official Verification: M365 E3/E5/E7 includes compliance retention, NOT air-gapped SaaS backup; pairing with Veeam or M365 Backup PAYG is architecturally required.",
    });
  }

  return {
    totalSeats,
    prescriptions,
    optimalM365MonthlyUsd,
    retainedThirdPartyMonthlyUsd,
    retiredThirdPartySavingsMonthlyUsd,
    retiredThirdPartySavingsAnnualUsd,
    combinedOptimalMonthlyUsd,
    naiveAllE5MonthlyUsd,
    naiveAllE7MonthlyUsd,
    savingsVsBlanketE5MonthlyUsd,
    savingsVsBlanketE5AnnualUsd,
    savingsVsBlanketE7AnnualUsd,
    overlapFindings,
    migrationDeltas,
    architecturalInsights,
    milpCertificate,
  };
}
