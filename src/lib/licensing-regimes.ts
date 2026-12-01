import { Locale } from "@/data/catalog";

export type LicensingRegime = "commercial" | "eea" | "education";

export interface MatrixPlanColumn {
  /** Underlying base plan ID in catalog.ts used for capability & CSV lookups */
  basePlanId: string;
  shortName: string;
  officialCode: string;
  subLabel?: { tr: string; en: string };
}

export const REGIME_LABELS: Record<LicensingRegime, { tr: string; en: string }> = {
  commercial: { tr: "Ticari (Global)", en: "Commercial (Global)" },
  eea: { tr: "Avrupa EEA (Teams Ayrı)", en: "Europe EEA (No Teams)" },
  education: { tr: "Eğitim (A1 / A3 / A5)", en: "Education (A1 / A3 / A5)" },
};

export function getMatrixColumnsForRegime(regime: LicensingRegime): MatrixPlanColumn[] {
  if (regime === "education") {
    return [
      {
        basePlanId: "o365-e1",
        shortName: "Office 365 A1",
        officialCode: "STANDARDWOFFPACK_FACULTY",
        subLabel: { tr: "Akademik Temel (Web)", en: "Academic Base (Web)" },
      },
      {
        basePlanId: "m365-e3",
        shortName: "Microsoft 365 A3",
        officialCode: "M365EDU_A3_FACULTY",
        subLabel: { tr: "+ Öğrenci Hakları", en: "+ Student Use Benefit" },
      },
      {
        basePlanId: "m365-e5",
        shortName: "Microsoft 365 A5",
        officialCode: "M365EDU_A5_FACULTY",
        subLabel: { tr: "Tam Güvenlik & Ses", en: "Full Security & Voice" },
      },
    ];
  }

  if (regime === "eea") {
    return [
      {
        basePlanId: "m365-f1",
        shortName: "M365 F1 EEA",
        officialCode: "Microsoft_365_F1_EEA_(no_Teams)",
        subLabel: { tr: "Teams hariç", en: "No Teams" },
      },
      {
        basePlanId: "m365-f3",
        shortName: "M365 F3 EEA",
        officialCode: "Microsoft_365_F3_EEA_(no_Teams)",
        subLabel: { tr: "Teams hariç", en: "No Teams" },
      },
      {
        basePlanId: "o365-e1",
        shortName: "O365 E1 EEA",
        officialCode: "Office_365_w/o_Teams_Bundle_E1",
        subLabel: { tr: "Teams hariç", en: "No Teams" },
      },
      {
        basePlanId: "m365-bp",
        shortName: "Bus. Prem EEA",
        officialCode: "Office_365_w/o_Teams_Bundle_Business_Premium",
        subLabel: { tr: "≤300 · Teams hariç", en: "≤300 · No Teams" },
      },
      {
        basePlanId: "m365-e3",
        shortName: "M365 E3 EEA",
        officialCode: "O365_w/o_Teams_Bundle_M3",
        subLabel: { tr: "Teams hariç", en: "No Teams" },
      },
      {
        basePlanId: "m365-e5",
        shortName: "M365 E5 EEA",
        officialCode: "O365_w/o_Teams_Bundle_M5",
        subLabel: { tr: "Teams hariç", en: "No Teams" },
      },
      {
        basePlanId: "m365-e7",
        shortName: "M365 E7 EEA",
        officialCode: "MICROSOFT_365_E7_EEA",
        subLabel: { tr: "Copilot dahil · Teams ayrı", en: "Copilot incl. · Teams sep." },
      },
    ];
  }

  return [
    { basePlanId: "m365-f1", shortName: "M365 F1", officialCode: "M365_F1_COMM" },
    { basePlanId: "m365-f3", shortName: "M365 F3", officialCode: "SPE_F1" },
    { basePlanId: "o365-e1", shortName: "O365 E1", officialCode: "STANDARDPACK" },
    {
      basePlanId: "m365-bp",
      shortName: "Business Prem",
      officialCode: "SPB",
      subLabel: { tr: "≤300 kişi", en: "≤300 seats" },
    },
    { basePlanId: "m365-e3", shortName: "M365 E3", officialCode: "SPE_E3" },
    { basePlanId: "m365-e5", shortName: "M365 E5", officialCode: "SPE_E5" },
    {
      basePlanId: "m365-e7",
      shortName: "M365 E7",
      officialCode: "MICROSOFT_365_E7",
      subLabel: { tr: "Copilot dahil", en: "Copilot incl." },
    },
  ];
}

export function isTeamsDependentCapability(capId: string): boolean {
  return capId === "collab-chat-meetings-webinars" || capId === "voice-cloud-pbx";
}

export function isTeamsDependentSubFeature(servicePlanCode?: string, ontologyId?: string): boolean {
  if (servicePlanCode && ["TEAMS1", "MCOEV", "MCOMEETADV", "TEAMS_PREMIUM", "MTR_PRO"].includes(servicePlanCode)) {
    return true;
  }
  if (ontologyId && (ontologyId.includes("messaging_channels") || ontologyId.includes("video_events") || ontologyId.startsWith("voice_contact_center"))) {
    // Exclude Exchange mailbox row inside messaging_channels
    if (!ontologyId.endsWith("enterprise_mailbox_50_100gb")) return true;
  }
  return false;
}

export function getEeaTeamsAddonBadge(locale: Locale): {
  kind: "addon";
  label: string;
  microHint: string;
} {
  return {
    kind: "addon",
    label: locale === "tr" ? "+ Teams EEA" : "+ Teams EEA",
    microHint: locale === "tr" ? "Ayrı lisans" : "Separate SKU",
  };
}

export function getEducationCapabilityOverride(
  capId: string,
  basePlanId: string,
  locale: Locale
): { kind: "included" | "partial"; label: string; microHint: string } | null {
  // Official Microsoft 365 Education pooled storage policy (Aug 2024+):
  // Office 365 A1 provides 100 GB OneDrive per user inside a 100 TB tenant pool (not 1 TB).
  if (capId === "core-exchange-mailbox" && basePlanId === "o365-e1") {
    return {
      kind: "included",
      label: "✓ 50 GB",
      microHint:
        locale === "tr"
          ? "100 GB OneDrive · 100 TB havuz"
          : "100 GB OneDrive · 100 TB pool",
    };
  }
  if (capId === "device-mdm-intune-autopilot" && basePlanId === "m365-e3") {
    return {
      kind: "included",
      label: locale === "tr" ? "✓ Dahil" : "✓ Included",
      microHint: "Intune for Edu",
    };
  }
  return null;
}
