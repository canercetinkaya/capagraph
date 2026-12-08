import { getPublishedMigrationReview } from "@/lib/migration-differences";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  type CompetitorProduct,
  type LocalizedText,
  M365_SKUS,
  RELATIONSHIP_LABELS,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  getProductEvidenceNodes,
  getProductFeatureEvidence,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";

export type ComparisonPageModel = NonNullable<ReturnType<typeof buildComparisonModelBySlug>>;

export function getComparisonSlug(comp: CompetitorProduct): string {
  return comp.id + "-vs-microsoft-365";
}

export function getAllComparisonSlugs(): { slug: string }[] {
  return COMPETITOR_PRODUCTS.map((comp) => ({ slug: getComparisonSlug(comp) }));
}

export function getComparisonScope(comp: CompetitorProduct) {
  const evidenceNodes = getProductEvidenceNodes(comp.id);
  const evidencedParents = new Set(ALL_SUB_FEATURES
    .filter((row) => row.ontologyId && evidenceNodes.has(row.ontologyId))
    .map((row) => row.parentCapabilityId));
  const hasMappedCapabilities = Object.keys(comp.capabilities).length > 0;
  const relevantCapObjs = CAPABILITIES.filter((cap) =>
    Boolean(comp.capabilities[cap.id])
    || (!hasMappedCapabilities && cap.category === comp.category)
    || evidencedParents.has(cap.id)
  );
  const relevantCapIds = new Set(relevantCapObjs.map((cap) => cap.id));
  const subFeatures = ALL_SUB_FEATURES.filter(
    (row) =>
      relevantCapIds.has(row.parentCapabilityId) &&
      (isProductFeatureInScope(comp.id, row.ontologyId) ||
        Boolean(row.ontologyId && evidenceNodes.has(row.ontologyId)))
  );
  return { capabilities: relevantCapObjs, subFeatures };
}

export function buildComparisonModelBySlug(slug: string) {
  const comp = COMPETITOR_PRODUCTS.find((c) => getComparisonSlug(c) === slug);
  if (!comp) return null;

  const counterpart = M365_SKUS.find((sku) => sku.id === comp.overlapsM365Suite);
  const counterpartSkuName = counterpart ? counterpart.name + " [" + counterpart.officialStringId + "]" : null;
  const { capabilities: relevantCapObjs, subFeatures } = getComparisonScope(comp);

  const relevantCapabilities = relevantCapObjs.map((cap) => {
    const entry = comp.capabilities[cap.id];
    const e3 = cap.skuSupport["m365-e3"];
    const e5 = cap.skuSupport["m365-e5"];
    const suiteId = [comp.overlapsM365Suite, "purview-suite", "intune-suite", "m365-e5"]
      .find((id) => cap.skuSupport[id]);
    const suite = suiteId ? cap.skuSupport[suiteId] : undefined;
    return {
      id: cap.id,
      name: cap.name,
      competitorLevel: entry?.level ?? ("unverified" as const),
      competitorNote: entry?.architectureNote ?? null,
      competitorCitationUrl: entry?.citationUrl ?? null,
      e3Level: e3?.level ?? ("unverified" as const),
      e3Note: e3?.note ?? null,
      e3CitationUrl: e3?.citationUrl ?? null,
      addonOrSuiteLevel: suite?.level ?? ("unverified" as const),
      addonOrSuiteNote: suite?.note ?? null,
      addonOrSuiteName: M365_SKUS.find((sku) => sku.id === suiteId)?.name ?? null,
      microsoftCitationUrl: suite?.citationUrl ?? e5?.citationUrl ?? null,
    };
  });

  const relevantSubFeatures = subFeatures
    .map((row) => {
      const evidence = getProductFeatureEvidence(comp.id, row.ontologyId);
      const addons = row.unlockedByAddons.map((id) => M365_SKUS.find((sku) => sku.id === id)?.shortName)
        .filter(Boolean);
      return {
        id: row.id,
        nameTr: row.name.tr,
        nameEn: row.name.en,
        servicePlanCode: row.servicePlanCode,
        subcategoryTr: row.subcategory?.tr ?? "Lisans Karar Noktaları",
        subcategoryEn: row.subcategory?.en ?? "Licensing Decision Points",
        competitorLevel: evidence.level,
        competitorFact: evidence.fact,
        bpLevel: row.basePlanSupport["m365-bp"] ?? ("none" as const),
        e3Level: row.basePlanSupport["m365-e3"] ?? ("none" as const),
        e5Level: row.basePlanSupport["m365-e5"] ?? ("none" as const),
        addonNames: [...new Set(addons)].join(" / "),
        separateSku: row.separateSku,
        microsoftDocUrl: row.microsoftDocUrl,
        microsoftRuleNote: row.ruleNote,
      };
    });

  const featured = relevantSubFeatures.find((row) => row.competitorFact && row.competitorLevel !== "unverified")
    ?? relevantSubFeatures.find((row) => row.competitorFact);
  const fact = featured?.competitorFact;
  const spCodes = [
    ...new Set(
      relevantSubFeatures
        .map((sf) => sf.servicePlanCode)
        .filter((c): c is string => Boolean(c))
    ),
  ].slice(0, 6);

  const faqItems: { question: LocalizedText; answer: LocalizedText; source?: string }[] = [
    {
      question: {
        en: fact && featured ? "What does the source say about " + comp.productName + " and " + featured.nameEn + "?"
          : "What does this comparison cover for " + comp.productName + "?",
        tr: fact && featured ? comp.productName + " ve " + featured.nameTr + " için kaynak neyi belgeliyor?"
          : comp.productName + " karşılaştırması neyi kapsıyor?",
      },
      answer: fact && featured ? {
        en: fact.factSummaryEn + (featured.competitorLevel === "unverified" ? " Support for this exact feature remains unverified." : ""),
        tr: fact.factSummaryTr + (featured.competitorLevel === "unverified" ? " Bu özelliğe özgü destek doğrulanmış değil." : ""),
      } : comp.summary,
      source: fact?.officialSourceUrl ?? comp.officialUrl,
    },
    {
      question: {
        en: "Which Microsoft 365 SKU is mapped for " + comp.productName + "?",
        tr: comp.productName + " için hangi Microsoft 365 SKU’su eşleniyor?",
      },
      answer: counterpartSkuName ? {
        en: "The catalog maps " + comp.productName + " to " + counterpartSkuName + ". Use the feature rows to verify overlap.",
        tr: "Katalog, " + comp.productName + " için " + counterpartSkuName + " eşlemesini gösterir. Örtüşmeyi özellik satırlarından doğrulayın.",
      } : {
        en: "The catalog has no direct Microsoft 365 SKU mapping for " + comp.productName + ". Review the relevant features and prerequisites individually.",
        tr: "Katalogda " + comp.productName + " için doğrudan Microsoft 365 SKU eşlemesi yok. Özellikleri ve önkoşulları ayrı ayrı inceleyin.",
      },
      source: counterpart?.officialDocUrl,
    },
    {
      question: {
        en: "Does " + comp.productName + " replace Microsoft 365 or work alongside it?",
        tr: comp.productName + " Microsoft 365’in yerini mi alır yoksa birlikte mi çalışır?",
      },
      answer: {
        en: comp.productName + " is classified as " + RELATIONSHIP_LABELS[comp.relationship].en + " in " + CATEGORY_LABELS[comp.category].en + ". " + comp.summary.en,
        tr: comp.productName + ", " + CATEGORY_LABELS[comp.category].tr + " kategorisinde \"" + RELATIONSHIP_LABELS[comp.relationship].tr + "\" olarak sınıflandırılır. " + comp.summary.tr,
      },
      source: comp.officialUrl,
    },
    ...(spCodes.length > 0
      ? [
          {
            question: {
              en: "Which Microsoft 365 Service Plan codes overlap with " + comp.productName + "?",
              tr: comp.productName + " ile çakışan Microsoft 365 Service Plan kodları hangileridir?",
            },
            answer: {
              en: "Mapped official Microsoft Service Plan string IDs for this comparison include: " + spCodes.join(", ") + ".",
              tr: "Bu karşılaştırmada eşlenen resmi Microsoft Service Plan kodları: " + spCodes.join(", ") + ".",
            },
            source: counterpart?.officialDocUrl,
          },
        ]
      : []),
  ];

  return {
    slug,
    competitor: comp,
    migrationReview: getPublishedMigrationReview(comp),
    categoryLabelEn: CATEGORY_LABELS[comp.category].en,
    categoryLabelTr: CATEGORY_LABELS[comp.category].tr,
    relationshipLabelEn: RELATIONSHIP_LABELS[comp.relationship].en,
    relationshipLabelTr: RELATIONSHIP_LABELS[comp.relationship].tr,
    counterpartSkuName,
    relevantCapabilities,
    relevantSubFeatures,
    faqItems,
    metadataTitle: comp.productName + " vs " + (counterpart?.name ?? "Microsoft 365"),
    metadataDescription: comp.summary.en + " Compare " + (featured?.nameEn ?? CATEGORY_LABELS[comp.category].en) +
      " with " + (counterpart?.name ?? "Microsoft 365") + " and review the supporting sources.",
  };
}
