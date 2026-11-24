import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  Locale,
  M365_SKUS,
  WorkforcePersona,
} from "@/data/catalog";
import {
  AgreementMode,
  OptimizationResult,
  runDeterministicOptimizer,
} from "./optimizer";

export interface GroundedCitationItem {
  id: string;
  label: string;
  officialStringId?: string;
  url: string;
  verifiedDate: string;
  sourceType: "microsoft_official" | "ecosystem_vendor_official";
}

export interface ExtractedScenarioSummary {
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
  recommendedAgreementMode: AgreementMode;
  detectedQuestionTopics: string[];
  extractionConfidence: "high" | "medium";
  extractionLog: { tr: string[]; en: string[] };
}

export interface AdvisorComparisonSnapshot {
  pureEaMonthlyUsd: number;
  cspHybridMonthlyUsd: number;
  milpGlobalOptimalMonthlyUsd: number;
}

export interface GroundedAdvisorResponse {
  prompt: string;
  locale: Locale;
  extractedScenario: ExtractedScenarioSummary;
  milpResult: OptimizationResult;
  modeComparison: AdvisorComparisonSnapshot;
  executiveHeadline: { tr: string; en: string };
  groundedSections: Array<{
    title: { tr: string; en: string };
    bullets: { tr: string[]; en: string[] };
  }>;
  citations: GroundedCitationItem[];
}

interface VendorAliasRule {
  competitorId: string;
  aliases: string[];
}

const VENDOR_ALIASES: VendorAliasRule[] = [
  { competitorId: "gtb-dlp", aliases: ["gtb", "gtb dlp", "gtb technologies"] },
  { competitorId: "forcepoint-dlp", aliases: ["forcepoint", "forcepoint one"] },
  { competitorId: "crowdstrike-falcon", aliases: ["crowdstrike", "falcon"] },
  { competitorId: "sentinelone-singularity", aliases: ["sentinelone", "singularity"] },
  { competitorId: "paloalto-cortex-xdr", aliases: ["palo alto", "cortex xdr", "prisma"] },
  { competitorId: "trendmicro-email", aliases: ["trend micro", "trendmicro", "vision one"] },
  { competitorId: "proofpoint-core-email", aliases: ["proofpoint"] },
  { competitorId: "okta-zscaler-stack", aliases: ["okta", "zscaler"] },
  { competitorId: "slack-pro", aliases: ["slack"] },
  { competitorId: "zoom-workplace-phone", aliases: ["zoom", "zoom phone", "zoom workplace"] },
  { competitorId: "ringcentral-ex", aliases: ["ringcentral"] },
  { competitorId: "cisco-webex-calling", aliases: ["webex", "cisco webex"] },
  { competitorId: "jamf-pro", aliases: ["jamf", "jamf pro"] },
  { competitorId: "omnissa-ws1", aliases: ["omnissa", "workspace one", "airwatch"] },
  { competitorId: "teamviewer-tensor", aliases: ["teamviewer", "team viewer"] },
  { competitorId: "veeam-m365", aliases: ["veeam"] },
  { competitorId: "avepoint-cloud-backup", aliases: ["avepoint"] },
  { competitorId: "druva-data-security", aliases: ["druva"] },
  { competitorId: "docusign-esign", aliases: ["docusign"] },
  { competitorId: "adobe-acrobat-sign", aliases: ["adobe sign", "acrobat sign"] },
  { competitorId: "tableau-cloud", aliases: ["tableau"] },
  { competitorId: "qlik-cloud-analytics", aliases: ["qlik"] },
  { competitorId: "servicenow-itsm", aliases: ["servicenow", "service now"] },
  { competitorId: "dropbox-enterprise", aliases: ["dropbox", "box enterprise"] },
  { competitorId: "netskope-one-sse", aliases: ["netskope"] },
  { competitorId: "mimecast-email-sec", aliases: ["mimecast"] },
  { competitorId: "cyberark-pam", aliases: ["cyberark"] },
  { competitorId: "rubrik-m365-backup", aliases: ["rubrik"] },
  { competitorId: "sailpoint-iga", aliases: ["sailpoint"] },
  { competitorId: "sophos-intercept-x", aliases: ["sophos", "intercept x"] },
  { competitorId: "cloudflare-zero-trust", aliases: ["cloudflare", "cloudflare one"] },
  { competitorId: "ninjaone-rmm", aliases: ["ninjaone", "ninja rmm"] },
  { competitorId: "citrix-daas", aliases: ["citrix", "citrix daas"] },
  { competitorId: "atlassian-confluence-jira", aliases: ["atlassian", "jira", "confluence"] },
];

const MIGRATE_KEYWORDS = [
  "geç",
  "gec",
  "çık",
  "cik",
  "bırak",
  "birak",
  "kapat",
  "konsolide",
  "değiştir",
  "degistir",
  "yerine",
  "taşı",
  "tasi",
  "migrate",
  "replace",
  "retire",
  "consolidat",
  "move off",
  "switch from",
  "drop",
];

const KEEP_KEYWORDS = [
  "koru",
  "kalsın",
  "kalsin",
  "kalacak",
  "devam",
  "yatırım",
  "yatirim",
  "tut",
  "keep",
  "retain",
  "stay",
  "coexist",
  "keeping",
];

function parseSeatNumber(rawNum: string): number {
  const cleaned = rawNum.replace(/[.,\s]/g, "");
  const val = parseInt(cleaned, 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function analyzeNaturalLanguageAdvisory(
  rawPrompt: string,
  locale: Locale = "tr"
): GroundedAdvisorResponse {
  const prompt = rawPrompt.trim();
  const norm = prompt.toLowerCase();

  const extractionLogTr: string[] = [];
  const extractionLogEn: string[] = [];

  // 1. Detect ecosystem vendor mentions & keep/migrate intent via local clause analysis
  const competitorSelections: Record<string, CompetitorAction> = {};
  const clauses = norm.split(/[.;\n]+|(?:\bama\b|\bfakat\b|\bancak\b|\bwhile\b|\bwhereas\b)/g);

  for (const rule of VENDOR_ALIASES) {
    const matchedAlias = rule.aliases.find((al) => norm.includes(al));
    if (!matchedAlias) continue;

    const comp = COMPETITOR_PRODUCTS.find((c) => c.id === rule.competitorId);
    if (!comp) continue;

    // Inspect the specific clause(s) mentioning this alias first
    const relevantClauses = clauses.filter((cl) =>
      rule.aliases.some((al) => cl.includes(al))
    );
    const localContext = relevantClauses.join(" ") || norm;

    // Further narrow to +-55 chars around alias occurrence to handle comma-joined clauses
    const idx = localContext.indexOf(matchedAlias);
    const microWindow =
      idx >= 0
        ? localContext.slice(Math.max(0, idx - 45), Math.min(localContext.length, idx + 75))
        : localContext;

    const hasMigrateSignal = MIGRATE_KEYWORDS.some((kw) => microWindow.includes(kw));
    const hasKeepSignal = KEEP_KEYWORDS.some((kw) => microWindow.includes(kw));

    let action: CompetitorAction;
    if (hasMigrateSignal && !hasKeepSignal) {
      action = "migrate";
    } else if (hasKeepSignal && !hasMigrateSignal) {
      action = "keep";
    } else if (
      comp.relationship === "fills_native_gap" ||
      comp.relationship === "integrates_enhances"
    ) {
      action = "keep";
    } else {
      // If user mentions "konsolidasyon / consolidate" globally without keep signal, migrate replaceable tool; otherwise keep
      action = MIGRATE_KEYWORDS.some((kw) => localContext.includes(kw)) ? "migrate" : "keep";
    }

    competitorSelections[comp.id] = action;
    extractionLogTr.push(
      `Ekosistem Ürünü Tespit Edildi: ${comp.vendor} ${comp.productName} -> ${
        action === "migrate" ? "M365'e Konsolide Edilecek (Migrate)" : "Korunacak / Birlikte Yaşayacak (Keep)"
      }`
    );
    extractionLogEn.push(
      `Detected Ecosystem Tool: ${comp.vendor} ${comp.productName} -> ${
        action === "migrate" ? "Migrate / Consolidate to M365" : "Keep / Co-Exist"
      }`
    );
  }

  // 2. Detect required capabilities & question topics
  const requiredCapabilities = new Set<string>();
  const detectedQuestionTopics: string[] = [];

  const mentionsCopilot =
    norm.includes("copilot") || norm.includes("agent 365") || norm.includes("yapay zeka");
  const mentionsPurviewOrDlp =
    norm.includes("purview") ||
    norm.includes("dlp") ||
    norm.includes("etiket") ||
    norm.includes("veri güven") ||
    norm.includes("data loss");
  const mentionsVoice =
    norm.includes("santral") ||
    norm.includes("teams phone") ||
    norm.includes("pstn") ||
    norm.includes("pbx") ||
    norm.includes("zoom phone") ||
    norm.includes("ses");
  const mentionsBi =
    norm.includes("power bi") || norm.includes("tableau") || norm.includes("iş zekası");
  const mentionsBackup =
    norm.includes("backup") ||
    norm.includes("yedek") ||
    norm.includes("veeam") ||
    norm.includes("fidye") ||
    norm.includes("ransomware");
  const mentionsIntuneSuite =
    norm.includes("intune suite") ||
    norm.includes("remote help") ||
    norm.includes("uzak destek") ||
    norm.includes("epm") ||
    norm.includes("teamviewer");
  const mentionsE7 = norm.includes("e7") || norm.includes("frontier");
  const mentionsEntra =
    norm.includes("entra suite") || norm.includes("ztna") || norm.includes("zero trust");

  if (mentionsPurviewOrDlp || competitorSelections["gtb-dlp"] === "migrate") {
    requiredCapabilities.add("dlp-teams-endpoint");
    detectedQuestionTopics.push("purview_dlp");
  }
  if (mentionsCopilot) {
    requiredCapabilities.add("dlp-copilot-mip-dspm");
    detectedQuestionTopics.push("copilot_governance");
  }
  if (mentionsVoice || competitorSelections["zoom-workplace-phone"] === "migrate") {
    requiredCapabilities.add("voice-cloud-pbx-pstn");
    detectedQuestionTopics.push("cloud_voice");
  }
  if (mentionsBi || competitorSelections["tableau-cloud"] === "migrate") {
    requiredCapabilities.add("bi-enterprise-analytics");
    detectedQuestionTopics.push("bi_analytics");
  }
  if (mentionsBackup) {
    requiredCapabilities.add("backup-immutable-pitr");
    detectedQuestionTopics.push("saas_backup");
  }
  if (mentionsIntuneSuite) {
    requiredCapabilities.add("uem-remote-help-epm");
    detectedQuestionTopics.push("intune_suite");
  }
  if (mentionsE7) {
    detectedQuestionTopics.push("m365_e7_frontier");
  }
  if (mentionsEntra) {
    requiredCapabilities.add("iam-ztna-sse-governance");
    detectedQuestionTopics.push("entra_suite");
  }

  // 3. Extract Workforce Personas & Seat Counts
  const personas: WorkforcePersona[] = [];

  // Look for patterns like "450 merkez ofis", "300 saha", "180 eski şube / on-prem", "120 yönetici / copilot"
  const cohortRegex =
    /(\d[\d.,]*)\s*(?:kişi|kisi|kullanıcı|kullanici|koltuk|çalışan|calisan|personel|adet|users?|seats?|workers?|employees?|staff)?\s*([^,.;\n]{3,65})/gi;

  let match: RegExpExecArray | null;
  let explicitCopilotOverrideSeats = 0;

  while ((match = cohortRegex.exec(prompt)) !== null) {
    const count = parseSeatNumber(match[1]);
    if (count <= 0 || count > 250000) continue;
    // Skip year numbers like "2026 Mayıs" or "365"
    const tail = match[2].toLowerCase();
    if (
      (count === 365 && tail.startsWith("e")) ||
      (count >= 2024 && count <= 2030 && (tail.includes("mayıs") || tail.includes("yıl"))) ||
      (count === 300 && (tail.includes("kota") || tail.includes("business") || tail.includes("cap")))
    ) {
      continue;
    }

    const isCopilotAddonCohort =
      (tail.includes("copilot") || tail.includes("yönetici") || tail.includes("executive") || tail.includes("pilot")) &&
      !tail.includes("ofis") &&
      !tail.includes("saha");

    const isFrontline =
      tail.includes("saha") ||
      tail.includes("f1") ||
      tail.includes("f3") ||
      tail.includes("mağaza") ||
      tail.includes("magaza") ||
      tail.includes("depo") ||
      tail.includes("mobil") ||
      tail.includes("üretim") ||
      tail.includes("frontline") ||
      tail.includes("warehouse") ||
      tail.includes("retail") ||
      tail.includes("field");

    const isOnPrem =
      tail.includes("on-prem") ||
      tail.includes("onprem") ||
      tail.includes("ltsc") ||
      tail.includes("e1") ||
      tail.includes("eski şube");

    const isOfficeOrGeneral =
      tail.includes("ofis") ||
      tail.includes("merkez") ||
      tail.includes("bilgi") ||
      tail.includes("kurumsal") ||
      tail.includes("e3") ||
      tail.includes("e5") ||
      tail.includes("corporate") ||
      tail.includes("office") ||
      tail.includes("knowledge") ||
      tail.includes("kullanıcı") ||
      tail.includes("kullanici") ||
      tail.includes("çalışan") ||
      tail.includes("calisan") ||
      tail.includes("users") ||
      tail.includes("seats");

    if (isCopilotAddonCohort && personas.length > 0 && !tail.includes("ek ")) {
      // E.g. "450 ofis çalışanımız var ... 120 yöneticide Copilot açacağız" -> split or add dedicated Copilot cohort!
      explicitCopilotOverrideSeats = count;
      personas.push({
        id: `adv-copilot-${personas.length + 1}`,
        name: {
          tr: "Copilot & AI Öncelikli Yönetici / Uzman Grubu",
          en: "Copilot & AI Priority Executive / Specialist Cohort",
        },
        seats: count,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: true,
        needsAdvancedDlp: true,
        needsCloudVoice: mentionsVoice,
        needsPowerBi: mentionsBi,
      });
    } else if (isFrontline) {
      const wantsF3Mailbox = !tail.includes("f1") || tail.includes("posta") || tail.includes("mailbox");
      personas.push({
        id: `adv-flw-${personas.length + 1}`,
        name: {
          tr: "Saha / Mağaza / Mobil Çalışanlar (Frontline)",
          en: "Frontline / Field / Warehouse Workers",
        },
        seats: count,
        currentSkuHint: tail.includes("f1") ? "m365-f1" : "m365-f3",
        needsDesktopOffice: false,
        usesOnPremOffice: false,
        mobileOrWebOnly: true,
        needsMailbox: tail.includes("f1") ? false : wantsF3Mailbox,
        needsCopilot: false,
        needsAdvancedDlp: mentionsPurviewOrDlp,
        needsCloudVoice: false,
        needsPowerBi: false,
      });
    } else if (isOnPrem) {
      personas.push({
        id: `adv-onprem-${personas.length + 1}`,
        name: {
          tr: "O365 E1 + On-Prem Office (LTSC) Geçiş Grubu",
          en: "Legacy O365 E1 + On-Prem Office LTSC Cohort",
        },
        seats: count,
        currentSkuHint: "o365-e1",
        needsDesktopOffice: true,
        usesOnPremOffice: true,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: mentionsPurviewOrDlp,
        needsCloudVoice: mentionsVoice,
        needsPowerBi: false,
      });
    } else if (isOfficeOrGeneral) {
      // Avoid duplicating total seat summary like "380 seats total: 220 corporate..."
      if (tail.includes("total") || tail.includes("toplam")) continue;
      personas.push({
        id: `adv-corp-${personas.length + 1}`,
        name: {
          tr: "Merkez Ofis & Bilgi Çalışanları",
          en: "Corporate Office & Knowledge Workers",
        },
        seats: count,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: mentionsCopilot && !norm.includes("yönetici") && !norm.includes("pilot"),
        needsAdvancedDlp: mentionsPurviewOrDlp || mentionsCopilot,
        needsCloudVoice: mentionsVoice,
        needsPowerBi: mentionsBi,
      });
    }
  }

  // If explicitCopilotOverrideSeats was carved out of an existing office persona (e.g. "450 ofis ... 120 yöneticide Copilot"),
  // check if user phrased it as a subset ("içinden / bunların 120'sinde"); if so adjust office seats cleanly
  if (
    explicitCopilotOverrideSeats > 0 &&
    personas.length >= 2 &&
    (norm.includes("içinden") || norm.includes("bunların") || norm.includes("of them"))
  ) {
    const corp = personas.find((p) => p.id.startsWith("adv-corp-"));
    if (corp && corp.seats > explicitCopilotOverrideSeats) {
      corp.seats -= explicitCopilotOverrideSeats;
    }
  }

  const extractionConfidence: "high" | "medium" = personas.length > 0 ? "high" : "medium";

  if (personas.length === 0) {
    // Fallback representative enterprise baseline when user asks a pure capability/SKU question without seat numbers
    personas.push(
      {
        id: "adv-default-corp",
        name: {
          tr: "Referans Bilgi Çalışanı Profili (Varsayılan 300 Koltuk)",
          en: "Reference Knowledge Worker Cohort (Default 300 Seats)",
        },
        seats: 300,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: mentionsCopilot || mentionsE7,
        needsAdvancedDlp: mentionsPurviewOrDlp || mentionsCopilot,
        needsCloudVoice: mentionsVoice,
        needsPowerBi: mentionsBi,
      },
      {
        id: "adv-default-flw",
        name: {
          tr: "Referans Saha Çalışanı Profili (Varsayılan 150 Koltuk)",
          en: "Reference Frontline Cohort (Default 150 Seats)",
        },
        seats: 150,
        currentSkuHint: "m365-f3",
        needsDesktopOffice: false,
        usesOnPremOffice: false,
        mobileOrWebOnly: true,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: mentionsPurviewOrDlp,
      }
    );
    extractionLogTr.push(
      "Not: Soruda açık koltuk adedi belirtilmediği için referans 450 koltuklu (300 Ofis + 150 Saha) model üzerinden MILP kanıtı üretildi."
    );
    extractionLogEn.push(
      "Note: No explicit seat counts detected in prompt; evaluated on a 450-seat reference model (300 Office + 150 Frontline)."
    );
  } else {
    for (const p of personas) {
      extractionLogTr.push(`Çalışan Profili: ${p.seats} koltuk — ${p.name.tr}`);
      extractionLogEn.push(`Workforce Cohort: ${p.seats} seats — ${p.name.en}`);
    }
  }

  const reqCapArray = Array.from(requiredCapabilities);

  // 4. Execute all 3 deterministic / MILP engines to prove exact savings
  const pureEa = runDeterministicOptimizer({
    personas,
    competitorSelections,
    requiredCapabilities: reqCapArray,
    agreementMode: "ea_enterprise",
  });
  const cspHybrid = runDeterministicOptimizer({
    personas,
    competitorSelections,
    requiredCapabilities: reqCapArray,
    agreementMode: "csp_hybrid_cap",
  });
  const milpResult = runDeterministicOptimizer({
    personas,
    competitorSelections,
    requiredCapabilities: reqCapArray,
    agreementMode: "milp_global_optimal",
  });

  // 5. Build citation-locked answer sections
  const citationsMap = new Map<string, GroundedCitationItem>();
  const addSkuCitation = (skuId: string) => {
    const sku = M365_SKUS.find((s) => s.id === skuId);
    if (!sku) return;
    citationsMap.set(`sku-${sku.id}`, {
      id: `sku-${sku.id}`,
      label: `${sku.name} ($${sku.listPriceUsd}/u/mo)`,
      officialStringId: sku.officialStringId,
      url: sku.officialDocUrl,
      verifiedDate: sku.lastVerified,
      sourceType: "microsoft_official",
    });
  };

  for (const p of milpResult.prescriptions) {
    for (const sl of p.slices) {
      addSkuCitation(sl.baseSku.id);
      for (const ad of sl.addons) addSkuCitation(ad.id);
    }
  }

  for (const compId of Object.keys(competitorSelections)) {
    const comp = COMPETITOR_PRODUCTS.find((c) => c.id === compId);
    if (!comp) continue;
    citationsMap.set(`vendor-${comp.id}`, {
      id: `vendor-${comp.id}`,
      label: `${comp.vendor} — ${comp.productName}`,
      url: comp.officialUrl,
      verifiedDate: comp.lastVerified,
      sourceType: "ecosystem_vendor_official",
    });
  }

  if (mentionsE7) {
    addSkuCitation("m365-e7");
    addSkuCitation("intune-suite");
  }

  const groundedSections: GroundedAdvisorResponse["groundedSections"] = [];

  // Section 1: MILP Prescription & Contract Regime Proof
  groundedSections.push({
    title: {
      tr: "1. Matematiksel Eniyileme (MILP) Lisans Reçetesi & Sözleşme Karşılaştırması",
      en: "1. Mathematical MILP License Prescription & Contract Regime Proof",
    },
    bullets: {
      tr: [
        `Seçilen En Uygun Rejim: ${milpResult.milpCertificate?.selectedRegimeLabel.tr} — Aylık M365 Toplamı: $${milpResult.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/ay (Standart Liste EA: $${pureEa.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/ay · Sıralı CSP Hibrit: $${cspHybrid.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/ay).`,
        ...milpResult.prescriptions.map(
          (p) =>
            `${p.personaName.tr} (${p.totalSeats} koltuk): ` +
            p.slices
              .map(
                (s) =>
                  `${s.seats}x ${s.baseSku.shortName} [${s.baseSku.officialStringId}]${
                    s.addons.length
                      ? " + " +
                        s.addons
                          .map((a) => `${a.shortName} [${a.officialStringId}]`)
                          .join(" + ")
                      : ""
                  } ($${s.unitMonthlyUsd.toFixed(2)}/koltuk)`
              )
              .join(" | ")
        ),
        `Herkese Tek Tip E5 ($${milpResult.naiveAllE5MonthlyUsd.toLocaleString(
          "en-US"
        )}/ay) yerine yıllık $${Math.max(
          0,
          Math.round(milpResult.savingsVsBlanketE5AnnualUsd)
        ).toLocaleString("en-US")}/yıl aşırı lisanslama maliyeti önlendi.`,
      ],
      en: [
        `Selected Global Regime: ${milpResult.milpCertificate?.selectedRegimeLabel.en} — Optimal M365 Spend: $${milpResult.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/mo (vs Pure EA List: $${pureEa.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/mo · Sequential CSP Hybrid: $${cspHybrid.optimalM365MonthlyUsd.toLocaleString(
          "en-US"
        )}/mo).`,
        ...milpResult.prescriptions.map(
          (p) =>
            `${p.personaName.en} (${p.totalSeats} seats): ` +
            p.slices
              .map(
                (s) =>
                  `${s.seats}x ${s.baseSku.shortName} [${s.baseSku.officialStringId}]${
                    s.addons.length
                      ? " + " +
                        s.addons
                          .map((a) => `${a.shortName} [${a.officialStringId}]`)
                          .join(" + ")
                      : ""
                  } ($${s.unitMonthlyUsd.toFixed(2)}/seat)`
              )
              .join(" | ")
        ),
        `Avoids $${Math.max(
          0,
          Math.round(milpResult.savingsVsBlanketE5AnnualUsd)
        ).toLocaleString("en-US")}/yr in over-licensing vs blanket M365 E5 ($${milpResult.naiveAllE5MonthlyUsd.toLocaleString(
          "en-US"
        )}/mo).`,
      ],
    },
  });

  // Section 2: Direct Verification of Specific Architectural Topics (E7, Backup, Intune, Purview/Copilot)
  const factTr: string[] = [];
  const factEn: string[] = [];

  if (mentionsE7 || mentionsIntuneSuite || mentionsBackup) {
    factTr.push(
      "Mayıs 2026 Microsoft 365 E7 Frontier Suite [SPE_E7, $99/kullanıcı/ay]: M365 E5 + Microsoft 365 Copilot + Agent 365 + Microsoft Entra Suite içerir; ANCAK Microsoft Intune Suite [INTUNE_SUITE, $10] ve izole SaaS Yedekleme (Veeam / AvePoint / M365 Backup PAYG) E7 paketine DAHİL DEĞİLDİR."
    );
    factEn.push(
      "May 2026 Microsoft 365 E7 Frontier Suite [SPE_E7, $99/user/mo]: Bundles M365 E5 + Microsoft 365 Copilot + Agent 365 + Microsoft Entra Suite, but DOES NOT include Microsoft Intune Suite [INTUNE_SUITE, $10] or immutable SaaS Backup (Veeam / AvePoint / M365 Backup PAYG)."
    );
  }

  if (mentionsCopilot || mentionsPurviewOrDlp) {
    factTr.push(
      "Copilot & Purview Mimari Kuralı: Harici ağ/uç nokta DLP ajanları (ör. GTB DLP, Forcepoint) Microsoft Graph ve Copilot istem içi duyarlılık etiketlerini yerel olarak denetleyemez. CrowdStrike/Trend Micro korunuyorsa tüm şirkete E5 almak yerine M365 E3 + Purview Suite [INFORMATION_PROTECTION_COMPLIANCE, $12] ve saha çalışanlarında F1/F3 + Purview Suite FLW [M365_F5_COMP, $5.50] en düşük maliyetli resmi yoldur."
    );
    factEn.push(
      "Copilot & Purview Governance Rule: External network/endpoint DLP agents (e.g., GTB DLP, Forcepoint) cannot natively enforce sensitivity labels inside Microsoft Graph & Copilot prompts. When retaining CrowdStrike/Trend Micro, M365 E3 + Purview Suite [INFORMATION_PROTECTION_COMPLIANCE, $12] and F1/F3 + Purview Suite FLW [M365_F5_COMP, $5.50] beats blanket E5."
    );
  }

  for (const f of milpResult.overlapFindings) {
    factTr.push(`${f.vendorAndProduct}: ${f.advisory.tr}`);
    factEn.push(`${f.vendorAndProduct}: ${f.advisory.en}`);
  }

  for (const capId of reqCapArray) {
    const cap = CAPABILITIES.find((c) => c.id === capId);
    if (cap) {
      const refUrl =
        cap.skuSupport["m365-e5"]?.citationUrl ||
        cap.skuSupport["purview-suite"]?.citationUrl ||
        "https://learn.microsoft.com/";
      citationsMap.set(`cap-${cap.id}`, {
        id: `cap-${cap.id}`,
        label: cap.name[locale],
        url: refUrl,
        verifiedDate: "2026-11-18",
        sourceType: "microsoft_official",
      });
    }
  }

  if (factTr.length > 0) {
    groundedSections.push({
      title: {
        tr: "2. Resmi Kaynak Doğrulamalı Mimari & Ekosistem Bulguları",
        en: "2. Source-Verified Architectural & Ecosystem Findings",
      },
      bullets: {
        tr: factTr,
        en: factEn,
      },
    });
  }

  return {
    prompt,
    locale,
    extractedScenario: {
      personas,
      competitorSelections,
      requiredCapabilities: reqCapArray,
      recommendedAgreementMode: "milp_global_optimal",
      detectedQuestionTopics,
      extractionConfidence,
      extractionLog: { tr: extractionLogTr, en: extractionLogEn },
    },
    milpResult,
    modeComparison: {
      pureEaMonthlyUsd: pureEa.optimalM365MonthlyUsd,
      cspHybridMonthlyUsd: cspHybrid.optimalM365MonthlyUsd,
      milpGlobalOptimalMonthlyUsd: milpResult.optimalM365MonthlyUsd,
    },
    executiveHeadline: {
      tr: `${milpResult.totalSeats} Kullanıcı İçin Kanıtlı MILP Optimumu: $${milpResult.optimalM365MonthlyUsd.toLocaleString(
        "en-US"
      )}/ay (${milpResult.milpCertificate?.selectedRegimeLabel.tr})`,
      en: `Proven MILP Optimum for ${milpResult.totalSeats} Seats: $${milpResult.optimalM365MonthlyUsd.toLocaleString(
        "en-US"
      )}/mo (${milpResult.milpCertificate?.selectedRegimeLabel.en})`,
    },
    groundedSections,
    citations: Array.from(citationsMap.values()),
  };
}
