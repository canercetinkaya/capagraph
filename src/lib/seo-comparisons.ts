import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CompetitorProduct,
  M365_SKUS,
  RELATIONSHIP_LABELS,
  SupportLevel,
} from "@/data/catalog";
import {
  ALL_SUB_FEATURES,
  evaluateCompetitorOnSubFeature,
} from "@/data/subfeatures";

export interface ComparisonSubFeatureRow {
  id: string;
  nameTr: string;
  nameEn: string;
  servicePlanCode?: string;
  subcategoryTr: string;
  subcategoryEn: string;
  provenance: string;
  competitorLevel: SupportLevel;
  competitorNoteTr: string;
  competitorNoteEn: string;
  bpLevel: SupportLevel;
  e3Level: SupportLevel;
  e5Level: SupportLevel;
  addonUnlockText: string;
  microsoftDocUrl: string;
}

export interface ComparisonPageModel {
  slug: string;
  competitor: CompetitorProduct;
  categoryLabelEn: string;
  categoryLabelTr: string;
  relationshipLabelEn: string;
  relationshipLabelTr: string;
  counterpartSkuName: string;
  counterpartPriceUsd: number | null;
  relevantCapabilities: {
    id: string;
    nameEn: string;
    nameTr: string;
    descriptionEn: string;
    competitorLevel: SupportLevel;
    competitorNoteEn: string;
    competitorNoteTr: string;
    competitorCitationUrl: string;
    e3Level: SupportLevel;
    e3NoteEn: string;
    e3NoteTr: string;
    e5Level: SupportLevel;
    e5NoteEn: string;
    e5NoteTr: string;
    addonOrSuiteLevel: SupportLevel;
    microsoftCitationUrl: string;
  }[];
  relevantSubFeatures: ComparisonSubFeatureRow[];
  faqItems: { question: string; answer: string }[];
}

export function getComparisonSlug(comp: CompetitorProduct): string {
  return `${comp.id}-vs-microsoft-365`;
}

export function getAllComparisonSlugs(): { slug: string }[] {
  return COMPETITOR_PRODUCTS.map((comp) => ({
    slug: getComparisonSlug(comp),
  }));
}

export function buildComparisonModelBySlug(slug: string): ComparisonPageModel | null {
  const comp = COMPETITOR_PRODUCTS.find((c) => getComparisonSlug(c) === slug);
  if (!comp) return null;

  const counterpartSku = M365_SKUS.find((s) => s.id === comp.overlapsM365Suite) || null;

  const relevantCapObjs = CAPABILITIES.filter(
    (cap) => Boolean(comp.capabilities[cap.id]) || cap.category === comp.category
  );

  const relevantCaps = relevantCapObjs.map((cap) => {
    const cEntry = comp.capabilities[cap.id];
    const e3 = cap.skuSupport["m365-e3"];
    const e5 = cap.skuSupport["m365-e5"];
    const suite =
      (comp.overlapsM365Suite && cap.skuSupport[comp.overlapsM365Suite]) ||
      cap.skuSupport["purview-suite"] ||
      cap.skuSupport["intune-suite"] ||
      e5;

    return {
      id: cap.id,
      nameEn: cap.name.en,
      nameTr: cap.name.tr,
      descriptionEn: cap.description.en,
      competitorLevel: cEntry?.level || "none",
      competitorNoteEn:
        cEntry?.architectureNote.en || "Outside primary scope of this product.",
      competitorNoteTr:
        cEntry?.architectureNote.tr || "Bu ürünün birincil kapsam alanı dışındadır.",
      competitorCitationUrl: cEntry?.citationUrl || comp.officialUrl,
      e3Level: e3?.level || "none",
      e3NoteEn: e3?.note.en || "Not included in M365 E3.",
      e3NoteTr: e3?.note.tr || "M365 E3 paketinde dahil değildir.",
      e5Level: e5?.level || "none",
      e5NoteEn: e5?.note.en || "Not included in M365 E5.",
      e5NoteTr: e5?.note.tr || "M365 E5 paketinde dahil değildir.",
      addonOrSuiteLevel: suite?.level || "none",
      microsoftCitationUrl:
        suite?.citationUrl || e5?.citationUrl || "https://learn.microsoft.com/",
    };
  });

  const relevantCapIds = new Set(relevantCapObjs.map((c) => c.id));
  const relevantSubFeatures: ComparisonSubFeatureRow[] = ALL_SUB_FEATURES.filter((sf) =>
    relevantCapIds.has(sf.parentCapabilityId)
  ).map((sf) => {
    const compEvalTr = evaluateCompetitorOnSubFeature(sf, comp.id, "tr");
    const compEvalEn = evaluateCompetitorOnSubFeature(sf, comp.id, "en");
    const addonNames = Array.from(
      new Set(
        sf.unlockedByAddons
          .map((aid) => M365_SKUS.find((s) => s.id === aid)?.shortName)
          .filter(Boolean)
      )
    ).join(" / ");

    return {
      id: sf.id,
      nameTr: sf.name.tr,
      nameEn: sf.name.en,
      servicePlanCode: sf.servicePlanCode,
      subcategoryTr: sf.subcategory?.tr ?? "Lisans Karar Noktaları",
      subcategoryEn: sf.subcategory?.en ?? "Licensing Decision Points",
      provenance: sf.provenance ?? "curated",
      competitorLevel: compEvalTr.level,
      competitorNoteTr: compEvalTr.note,
      competitorNoteEn: compEvalEn.note,
      bpLevel: sf.basePlanSupport["m365-bp"] ?? "none",
      e3Level: sf.basePlanSupport["m365-e3"] ?? "none",
      e5Level: sf.basePlanSupport["m365-e5"] ?? "none",
      addonUnlockText:
        addonNames || (sf.separateSku ? `Ayrı Lisans: ${sf.separateSku.tr}` : "—"),
      microsoftDocUrl: sf.microsoftDocUrl,
    };
  });

  const faqItems = [
    {
      question: `Does Microsoft 365 E3 or E5 replace ${comp.vendor} ${comp.productName}?`,
      answer: `${comp.productName} is classified as "${
        RELATIONSHIP_LABELS[comp.relationship].en
      }". ${comp.partnerPitchBrief.en}`,
    },
    {
      question: `Which Microsoft 365 license or add-on overlaps with ${comp.productName}?`,
      answer: counterpartSku
        ? `The primary Microsoft licensing counterpart is ${counterpartSku.name} [${counterpartSku.officialStringId}]. Organizations retaining ${comp.productName} should align per-persona base and add-on assignments to avoid duplicate capability licensing.`
        : `${comp.productName} addresses capabilities not bundled inside standard M365 E3/E5/E7 per-user licenses, acting as a complementary ecosystem integration rather than a duplicate SKU.`,
    },
  ];

  return {
    slug,
    competitor: comp,
    categoryLabelEn: CATEGORY_LABELS[comp.category].en,
    categoryLabelTr: CATEGORY_LABELS[comp.category].tr,
    relationshipLabelEn: RELATIONSHIP_LABELS[comp.relationship].en,
    relationshipLabelTr: RELATIONSHIP_LABELS[comp.relationship].tr,
    counterpartSkuName: counterpartSku
      ? `${counterpartSku.name} [${counterpartSku.officialStringId}]`
      : "Tamamlayıcı Ürün (Doğrudan Çakışan M365 Paketi Yok)",
    counterpartPriceUsd: null,
    relevantCapabilities: relevantCaps,
    relevantSubFeatures,
    faqItems,
  };
}
