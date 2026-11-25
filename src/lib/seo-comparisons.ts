import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CompetitorProduct,
  M365_SKUS,
  RELATIONSHIP_LABELS,
  SupportLevel,
} from "@/data/catalog";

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

  const relevantCaps = CAPABILITIES.filter(
    (cap) => Boolean(comp.capabilities[cap.id]) || cap.category === comp.category
  ).map((cap) => {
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

  const faqItems = [
    {
      question: `Does Microsoft 365 E3 or E5 replace ${comp.vendor} ${comp.productName}?`,
      answer: `${comp.productName} is classified as "${
        RELATIONSHIP_LABELS[comp.relationship].en
      }". ${comp.partnerPitchBrief.en}`,
    },
    {
      question: `Which Microsoft 365 license overlaps with ${comp.productName}?`,
      answer: counterpartSku
        ? `The primary Microsoft licensing counterpart is ${counterpartSku.name} [${counterpartSku.officialStringId}] (US commercial list price $${counterpartSku.listPriceUsd}/user/month). Organizations retaining ${comp.productName} should avoid paying twice for overlapping add-on suites.`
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
      ? `${counterpartSku.name} ($${counterpartSku.listPriceUsd}/kişi)`
      : "Tamamlayıcı Ürün (Doğrudan Çakışan M365 Paketi Yok)",
    counterpartPriceUsd: counterpartSku ? counterpartSku.listPriceUsd : null,
    relevantCapabilities: relevantCaps,
    faqItems,
  };
}
