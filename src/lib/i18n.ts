import type { Locale as DataLocale } from "@/data/catalog";

export type UiLocale = "en" | "tr" | "de" | "fr" | "es" | "pt";

export interface UiLocaleMeta {
  code: UiLocale;
  shortLabel: string;
  nativeName: string;
}

export const SUPPORTED_UI_LOCALES: UiLocaleMeta[] = [
  { code: "en", shortLabel: "EN", nativeName: "English" },
  { code: "tr", shortLabel: "TR", nativeName: "Türkçe" },
  { code: "de", shortLabel: "DE", nativeName: "Deutsch" },
  { code: "fr", shortLabel: "FR", nativeName: "Français" },
  { code: "es", shortLabel: "ES", nativeName: "Español" },
  { code: "pt", shortLabel: "PT", nativeName: "Português" },
];

export const LOCALE_STORAGE_KEY = "capagraph_ui_locale";
export const LOCALE_COOKIE_NAME = "capagraph_locale";

export function isValidUiLocale(value: unknown): value is UiLocale {
  return (
    value === "en" ||
    value === "tr" ||
    value === "de" ||
    value === "fr" ||
    value === "es" ||
    value === "pt"
  );
}

/**
 * Resolves a browser language tag list (e.g. ["de-DE", "en-US"]) to a supported UiLocale.
 * Falls back to "en" globally so non-Turkish visitors never land on Turkish by default.
 */
export function resolveBrowserLocale(
  languages?: readonly string[] | null,
  fallbackLang?: string | null
): UiLocale {
  const candidates: string[] = [];
  if (languages && languages.length > 0) {
    for (const l of languages) {
      if (l) candidates.push(l);
    }
  }
  if (fallbackLang) candidates.push(fallbackLang);

  for (const raw of candidates) {
    const base = raw.toLowerCase().split("-")[0];
    if (isValidUiLocale(base)) {
      return base;
    }
  }
  return "en";
}

/**
 * Low-maintenance 2-layer data fallback:
 * Technical Microsoft SKU/Service Plan notes & 67-vendor architectures are authored in TR + EN.
 * UI chrome translates into all 6 global languages while technical facts fall back cleanly to EN.
 */
export function toDataLocale(uiLocale: UiLocale): DataLocale {
  return uiLocale === "tr" ? "tr" : "en";
}

export interface UiDictionary {
  nav: {
    matrix: string;
    planner: string;
    compare: string;
    updates: string;
    verified: string;
    mainMenuAria: string;
    languageAria: string;
    autoBadge: string;
    openMenu: string;
    closeMenu: string;
    contactNewsletter: string;
  };
  accessibility: {
    matrixView: string;
    licensingRegime: string;
    addonCategories: string;
    addonFilters: string;
    addonEligibility: string;
    addonSearch: string;
  };
  common: {
    backToMatrix: string;
    reset: string;
    search: string;
    all: string;
    included: string;
    addon: string;
    partial: string;
    missing: string;
    bundled: string;
    eligible: string;
    stepUp: string;
    ineligible: string;
  };
  compare: {
    pageTitleSuffix: string;
    searchPlaceholder: string;
    relAll: string;
    relReplaces: string;
    relHybrid: string;
    relGap: string;
    relEnhances: string;
    allCategories: string;
    openDetail: string;
    noResults: string;
    showingCount: string;
    demandTitle: string;
    demandSubtitle: string;
    demandNamePlaceholder: string;
    demandUrlPlaceholder: string;
    demandSubmit: string;
    demandVote: string;
    demandVoted: string;
    detailBreadcrumb: string;
    detailOpenMatrix: string;
    detailRelationship: string;
    detailCounterpart: string;
    detailVerified: string;
    detailFeatureTable: string;
    detailFaq: string;
    evidenceUnverified: string;
    coverageLabel: string;
    coverageEmpty: string;
    coveragePartial: string;
    evidenceExplanation: string;
    evidenceSource: string;
    noCounterpart: string;
    separateLicense: string;
  };
  updates: {
    pageTitle: string;
    lastCheck: string;
    dailyAuto: string;
    officialCatalog: string;
    csvRecords: string;
    roadmapTitle: string;
    roadmapSub: string;
    accuracyAudit: string;
    verifiedOk: string;
    checking: string;
    tabRoadmap: string;
    tabRoadmapSub: string;
    tabSkus: string;
    tabSkusSub: string;
    tabSources: string;
    tabSourcesSub: string;
    statusLaunched: string;
    statusRolling: string;
    statusDeveloping: string;
    roadmapSearch: string;
    allStatuses: string;
    allProducts: string;
    loadMore: string;
    skuSearchPlaceholder: string;
    skuCompareTitle: string;
    skuOnlyA: string;
    skuOnlyB: string;
    skuShared: string;
    sourcesSearch: string;
    onlyChanged: string;
    changedBadge: string;
    noChangeBadge: string;
  };
}

export const UI_DICTIONARIES: Record<UiLocale, UiDictionary> = {
  en: {
    nav: {
      matrix: "Capability Matrix",
      planner: "Plan & Persona Builder",
      compare: "Competitors",
      updates: "Official Sources & Roadmap",
      verified: "Verified",
      mainMenuAria: "Main menu",
      languageAria: "Select interface language",
      autoBadge: "Auto (Browser)",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      contactNewsletter: "Contact & Newsletter",
    },
    accessibility: {
      matrixView: "Matrix view",
      licensingRegime: "Licensing regime",
      addonCategories: "Add-on categories",
      addonFilters: "Add-on filters",
      addonEligibility: "Add-on eligibility matrix",
      addonSearch: "Search add-ons",
    },
    common: {
      backToMatrix: "← Back to Capability Matrix",
      reset: "Reset",
      search: "Search",
      all: "All",
      included: "✓ Included",
      addon: "+ Add-on",
      partial: "◐ Partial",
      missing: "— Excluded",
      bundled: "✓ Bundled",
      eligible: "+ Eligible",
      stepUp: "↑ Step-Up",
      ineligible: "— Ineligible",
    },
    compare: {
      pageTitleSuffix: "Enterprise Software vs Microsoft 365 Guide",
      searchPlaceholder:
        "Search 67 enterprise tools or categories (CrowdStrike, Symantec DLP, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "All",
      relReplaces: "Direct Replacement",
      relHybrid: "Hybrid Overlap",
      relGap: "Fills Native M365 Gap",
      relEnhances: "Integrates & Enhances",
      allCategories: "All Categories",
      openDetail: "View Service Plan Comparison →",
      noResults: "No matching enterprise software found.",
      showingCount: "products shown",
      demandTitle: "Missing a Vendor? Request a Capability Comparison",
      demandSubtitle:
        "Upvote upcoming enterprise products or submit an official vendor documentation URL.",
      demandNamePlaceholder: "Product name (e.g. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (Official vendor documentation URL)",
      demandSubmit: "Submit Request",
      demandVote: "Upvote",
      demandVoted: "Voted ✓",
      detailBreadcrumb: "All Enterprise Guides",
      detailOpenMatrix: "Open Selected in Matrix & Planner →",
      detailRelationship: "Relationship to Microsoft 365",
      detailCounterpart: "Primary M365 Counterpart Suite / Add-on",
      detailVerified: "Last verified",
      detailFeatureTable: "Atomic Sub-Feature & Service Plan Parity",
      detailFaq: "Architecture & Licensing FAQ",
      evidenceUnverified: "Unverified",
      coverageLabel: "Verified features",
      coverageEmpty: "No feature in this view has enough evidence for a decision.",
      coveragePartial: "Use verified rows for decisions. Evidence is missing for the remaining rows.",
      evidenceExplanation: "Unverified means available sources do not establish support for this exact product and feature.",
      evidenceSource: "Evidence",
      noCounterpart: "No directly mapped Microsoft 365 SKU",
      separateLicense: "Separate license",
    },
    updates: {
      pageTitle: "Official Source Verification & Live Microsoft 365 Roadmap",
      lastCheck: "Last Check",
      dailyAuto: "Daily Automated",
      officialCatalog: "Official Microsoft Catalog",
      csvRecords: "official CSV mappings",
      roadmapTitle: "M365 Roadmap",
      roadmapSub: "Launched · Rolling out · In development",
      accuracyAudit: "Accuracy Audit",
      verifiedOk: "✓ Verified",
      checking: "Checking",
      tabRoadmap: "Live M365 Roadmap",
      tabRoadmapSub: "Search launched, rolling out & in-development features",
      tabSkus: "620 Official SKUs & Diff",
      tabSkusSub: "Inspect Service Plan GUIDs and diff any two Microsoft SKUs",
      tabSources: "Official Watchlist",
      tabSourcesSub: "Daily monitored Microsoft Learn & vendor documentation feeds",
      statusLaunched: "Launched",
      statusRolling: "Rolling out",
      statusDeveloping: "In development",
      roadmapSearch: "Search roadmap ID, feature or product (Copilot, Purview, Teams...)",
      allStatuses: "All Statuses",
      allProducts: "All Products",
      loadMore: "Load More",
      skuSearchPlaceholder: "Search SKU or String ID (SPE_E5, SPB, MICROSOFT_365_E7...)",
      skuCompareTitle: "Compare Two Official Microsoft SKUs",
      skuOnlyA: "Only in SKU A",
      skuOnlyB: "Only in SKU B",
      skuShared: "Shared Service Plans",
      sourcesSearch: "Search vendor or documentation URL...",
      onlyChanged: "Only Changed Sources",
      changedBadge: "Change Detected",
      noChangeBadge: "Up to Date",
    },
  },
  tr: {
    nav: {
      matrix: "Yetenek Matrisi",
      planner: "Paket & Profil Planlayıcı",
      compare: "Rakip Rehberi",
      updates: "Resmi Kaynak & Roadmap",
      verified: "Resmi kaynak",
      mainMenuAria: "Ana Menü",
      languageAria: "Arayüz dilini seçin",
      autoBadge: "Otomatik (Tarayıcı)",
      openMenu: "Menüyü aç",
      closeMenu: "Menüyü kapat",
      contactNewsletter: "İletişim ve Bülten",
    },
    accessibility: {
      matrixView: "Matris görünümü",
      licensingRegime: "Lisans rejimi",
      addonCategories: "Eklenti kategorileri",
      addonFilters: "Eklenti filtreleri",
      addonEligibility: "Eklenti uygunluk matrisi",
      addonSearch: "Eklenti ara",
    },
    common: {
      backToMatrix: "← Yetenek Matrisine Dön",
      reset: "Sıfırla",
      search: "Ara",
      all: "Tümü",
      included: "✓ Dahil",
      addon: "+ Eklenti",
      partial: "◐ Kısmi",
      missing: "— Hariç",
      bundled: "✓ Pakette Var",
      eligible: "+ Eklenebilir",
      stepUp: "↑ Step-Up Ek",
      ineligible: "— Uygun Değil",
    },
    compare: {
      pageTitleSuffix: "Kurumsal Yazılım vs Microsoft 365 Rehberi",
      searchPlaceholder:
        "67 kurumsal yazılım veya kategori ara (örn: CrowdStrike, Symantec DLP, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "Tümü",
      relReplaces: "Konsolidasyon / İkame",
      relHybrid: "Kısmi Çakışma",
      relGap: "M365 Boşluğunu Dolduran",
      relEnhances: "Entegre Güçlendirici",
      allCategories: "Tüm Kategoriler",
      openDetail: "Alt-Özellik Karşılaştırmasını Aç →",
      noResults: "Arama kriterine uyan kurumsal yazılım bulunamadı.",
      showingCount: "ürün listeleniyor",
      demandTitle: "Aradığınız Ürün Listede Yok mu? Karşılaştırma İsteğinizi İletin",
      demandSubtitle:
        "Kullandığınız farklı bir yazılım varsa aşağıdan oy verebilir veya resmi adresini ekleyebilirsiniz.",
      demandNamePlaceholder: "Ürün adı (örn. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (Üretici web veya doküman adresi)",
      demandSubmit: "Öneri Gönder",
      demandVote: "Oy Ver",
      demandVoted: "Oylandı ✓",
      detailBreadcrumb: "Tüm Ürün Rehberi",
      detailOpenMatrix: "Matriste Seçili Olarak Aç & Planla →",
      detailRelationship: "Microsoft 365 İle İlişkisi",
      detailCounterpart: "Karşılık Gelen M365 Ana Paket / Eklenti",
      detailVerified: "Son doğrulama",
      detailFeatureTable: "Alt-Özellik & Service Plan Karşılaştırması",
      detailFaq: "Mimari & Lisanslama SSS",
      evidenceUnverified: "Doğrulanamadı",
      coverageLabel: "Doğrulanan özellikler",
      coverageEmpty: "Bu görünümde karar vermek için yeterli kanıtı olan özellik bulunmuyor.",
      coveragePartial: "Karar için doğrulanan satırları kullanın. Diğer satırlarda kanıt eksik.",
      evidenceExplanation: "Doğrulanamadı etiketi, mevcut kaynakların bu ürün ve özelliğe özel desteği doğrulamadığını gösterir.",
      evidenceSource: "Kanıt",
      noCounterpart: "Doğrudan eşlenen Microsoft 365 SKU’su yok",
      separateLicense: "Ayrı lisans",
    },
    updates: {
      pageTitle: "Resmi Kaynak Doğrulama & Canlı Microsoft 365 Yol Haritası",
      lastCheck: "Son Kontrol",
      dailyAuto: "Günlük Otomatik",
      officialCatalog: "Resmi Microsoft Kataloğu",
      csvRecords: "resmi CSV kaydı",
      roadmapTitle: "M365 Yol Haritası",
      roadmapSub: "Yayında · Dağıtımda · Geliştirmede",
      accuracyAudit: "Doğruluk Denetimi",
      verifiedOk: "✓ Doğrulandı",
      checking: "Kontrol ediliyor",
      tabRoadmap: "Canlı M365 Yol Haritası",
      tabRoadmapSub: "Yayında, dağıtımda ve geliştirme aşamasındaki özellikleri ara",
      tabSkus: "620 Resmi SKU & Fark (Diff)",
      tabSkusSub: "Service Plan GUID sözlüğü ve iki resmi SKU karşılaştırması",
      tabSources: "Resmi Kaynak İzleme",
      tabSourcesSub: "Günlük taranan Microsoft Learn ve üretici dokümantasyon akışı",
      statusLaunched: "Yayında (Launched)",
      statusRolling: "Dağıtımda (Rolling out)",
      statusDeveloping: "Geliştirmede",
      roadmapSearch: "Roadmap ID, özellik veya ürün ara (Copilot, Purview, Teams...)",
      allStatuses: "Tüm Durumlar",
      allProducts: "Tüm Ürünler",
      loadMore: "Daha Fazla Göster",
      skuSearchPlaceholder: "SKU veya String ID ara (SPE_E5, SPB, MICROSOFT_365_E7...)",
      skuCompareTitle: "İki Resmi Microsoft SKU Karşılaştır",
      skuOnlyA: "Sadece SKU A",
      skuOnlyB: "Sadece SKU B",
      skuShared: "Ortak Service Planlar",
      sourcesSearch: "Üretici veya doküman URL ara...",
      onlyChanged: "Sadece Değişen Kaynaklar",
      changedBadge: "Güncelleme Tespit Edildi",
      noChangeBadge: "Güncel",
    },
  },
  de: {
    nav: {
      matrix: "Funktionsmatrix",
      planner: "Lizenz- & Profilplaner",
      compare: "Wettbewerber",
      updates: "Offizielle Quellen & Roadmap",
      verified: "Verifiziert",
      mainMenuAria: "Hauptmenü",
      languageAria: "Sprache wählen",
      autoBadge: "Auto (Browser)",
      openMenu: "Menü öffnen",
      closeMenu: "Menü schließen",
      contactNewsletter: "Kontakt und Newsletter",
    },
    accessibility: {
      matrixView: "Matrixansicht",
      licensingRegime: "Lizenzmodell",
      addonCategories: "Add-on-Kategorien",
      addonFilters: "Add-on-Filter",
      addonEligibility: "Matrix zur Add-on-Berechtigung",
      addonSearch: "Add-ons suchen",
    },
    common: {
      backToMatrix: "← Zurück zur Funktionsmatrix",
      reset: "Zurücksetzen",
      search: "Suchen",
      all: "Alle",
      included: "✓ Enthalten",
      addon: "+ Add-on",
      partial: "◐ Teilweise",
      missing: "— Nicht enthalten",
      bundled: "✓ Im Paket",
      eligible: "+ Zubuchbar",
      stepUp: "↑ Step-Up",
      ineligible: "— Nicht berechtigt",
    },
    compare: {
      pageTitleSuffix: "Enterprise-Software vs. Microsoft 365 Leitfaden",
      searchPlaceholder:
        "67 Enterprise-Tools oder Kategorien suchen (CrowdStrike, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "Alle",
      relReplaces: "Direkter Ersatz",
      relHybrid: "Teilweise Überschneidung",
      relGap: "Schließt M365-Lücke",
      relEnhances: "Integriert & Erweitert",
      allCategories: "Alle Kategorien",
      openDetail: "Detailvergleich öffnen →",
      noResults: "Keine passenden Produkte gefunden.",
      showingCount: "Produkte angezeigt",
      demandTitle: "Anbieter fehlt? Vergleich anfragen",
      demandSubtitle:
        "Stimmen Sie für weitere Enterprise-Produkte ab oder reichen Sie eine offizielle Doku-URL ein.",
      demandNamePlaceholder: "Produktname (z. B. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (Offizielle Hersteller-URL)",
      demandSubmit: "Anfrage senden",
      demandVote: "Abstimmen",
      demandVoted: "Abgestimmt ✓",
      detailBreadcrumb: "Alle Produktvergleiche",
      detailOpenMatrix: "In Matrix & Planer öffnen →",
      detailRelationship: "Beziehung zu Microsoft 365",
      detailCounterpart: "M365-Gegenstück / Add-on",
      detailVerified: "Zuletzt geprüft",
      detailFeatureTable: "Unterfunktionen & Service-Plan-Abgleich",
      detailFaq: "Architektur- & Lizenz-FAQ",
      evidenceUnverified: "Nicht verifiziert",
      coverageLabel: "Verifizierte Funktionen",
      coverageEmpty: "Für keine Funktion in dieser Ansicht liegen ausreichende Nachweise vor.",
      coveragePartial: "Stützen Sie Entscheidungen auf verifizierte Zeilen. Für die übrigen Zeilen fehlen Nachweise.",
      evidenceExplanation: "Die verfügbaren Quellen belegen die Unterstützung für dieses Produkt und diese Funktion nicht eindeutig.",
      evidenceSource: "Nachweis",
      noCounterpart: "Keine direkt zugeordnete Microsoft-365-SKU",
      separateLicense: "Separate Lizenz",
    },
    updates: {
      pageTitle: "Offizielle Quellenprüfung & Live Microsoft 365 Roadmap",
      lastCheck: "Letzte Prüfung",
      dailyAuto: "Täglich automatisch",
      officialCatalog: "Offizieller Microsoft-Katalog",
      csvRecords: "offizielle CSV-Zuordnungen",
      roadmapTitle: "M365 Roadmap",
      roadmapSub: "Verfügbar · Rollout · In Entwicklung",
      accuracyAudit: "Genauigkeitsprüfung",
      verifiedOk: "✓ Bestätigt",
      checking: "Wird geprüft",
      tabRoadmap: "Live M365 Roadmap",
      tabRoadmapSub: "Funktionen im Rollout & in Entwicklung durchsuchen",
      tabSkus: "620 Offizielle SKUs & Diff",
      tabSkusSub: "Service-Plan-GUIDs prüfen und zwei SKUs vergleichen",
      tabSources: "Offizielle Quellenliste",
      tabSourcesSub: "Täglich überwachte Microsoft Learn- & Herstellerquellen",
      statusLaunched: "Verfügbar (Launched)",
      statusRolling: "Rollout läuft",
      statusDeveloping: "In Entwicklung",
      roadmapSearch: "Roadmap-ID, Funktion oder Produkt suchen...",
      allStatuses: "Alle Status",
      allProducts: "Alle Produkte",
      loadMore: "Mehr laden",
      skuSearchPlaceholder: "SKU oder String-ID suchen (SPE_E5, SPB, MICROSOFT_365_E7...)",
      skuCompareTitle: "Zwei offizielle Microsoft-SKUs vergleichen",
      skuOnlyA: "Nur in SKU A",
      skuOnlyB: "Nur in SKU B",
      skuShared: "Gemeinsame Service-Pläne",
      sourcesSearch: "Anbieter oder Dokumentations-URL suchen...",
      onlyChanged: "Nur geänderte Quellen",
      changedBadge: "Änderung erkannt",
      noChangeBadge: "Aktuell",
    },
  },
  fr: {
    nav: {
      matrix: "Matrice des Capacités",
      planner: "Planificateur de Licences",
      compare: "Concurrents",
      updates: "Sources & Feuille de Route",
      verified: "Vérifié",
      mainMenuAria: "Menu principal",
      languageAria: "Choisir la langue",
      autoBadge: "Auto (Navigateur)",
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      contactNewsletter: "Contact et newsletter",
    },
    accessibility: {
      matrixView: "Vue de la matrice",
      licensingRegime: "Régime de licences",
      addonCategories: "Catégories de modules complémentaires",
      addonFilters: "Filtres des modules complémentaires",
      addonEligibility: "Matrice d’éligibilité des modules complémentaires",
      addonSearch: "Rechercher des modules complémentaires",
    },
    common: {
      backToMatrix: "← Retour à la Matrice",
      reset: "Réinitialiser",
      search: "Rechercher",
      all: "Tous",
      included: "✓ Inclus",
      addon: "+ Module",
      partial: "◐ Partiel",
      missing: "— Exclu",
      bundled: "✓ Inclus",
      eligible: "+ Éligible",
      stepUp: "↑ Step-Up",
      ineligible: "— Non éligible",
    },
    compare: {
      pageTitleSuffix: "Logiciels d'Entreprise vs Microsoft 365",
      searchPlaceholder:
        "Rechercher parmi 67 outils ou catégories (CrowdStrike, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "Tous",
      relReplaces: "Remplacement direct",
      relHybrid: "Chevauchement hybride",
      relGap: "Comble un manque M365",
      relEnhances: "Intègre & Renforce",
      allCategories: "Toutes les catégories",
      openDetail: "Voir la comparaison détaillée →",
      noResults: "Aucun logiciel correspondant trouvé.",
      showingCount: "produits affichés",
      demandTitle: "Un éditeur manque ? Demandez une comparaison",
      demandSubtitle:
        "Votez pour les prochains produits ou soumettez une URL de documentation officielle.",
      demandNamePlaceholder: "Nom du produit (ex. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (URL officielle de l'éditeur)",
      demandSubmit: "Envoyer",
      demandVote: "Voter",
      demandVoted: "Voté ✓",
      detailBreadcrumb: "Tous les comparatifs",
      detailOpenMatrix: "Ouvrir dans la Matrice & Planificateur →",
      detailRelationship: "Relation avec Microsoft 365",
      detailCounterpart: "Équivalent Microsoft 365 / Module",
      detailVerified: "Dernière vérification",
      detailFeatureTable: "Comparaison des Sous-Fonctions & Service Plans",
      detailFaq: "FAQ Architecture & Licences",
      evidenceUnverified: "Non vérifié",
      coverageLabel: "Fonctionnalités vérifiées",
      coverageEmpty: "Aucune fonctionnalité de cette vue ne dispose de preuves suffisantes pour prendre une décision.",
      coveragePartial: "Appuyez vos décisions sur les lignes vérifiées. Les autres lignes manquent de preuves.",
      evidenceExplanation: "Les sources disponibles ne permettent pas de confirmer la prise en charge de cette fonctionnalité pour ce produit précis.",
      evidenceSource: "Source probante",
      noCounterpart: "Aucune référence Microsoft 365 directement associée",
      separateLicense: "Licence distincte",
    },
    updates: {
      pageTitle: "Vérification Officielle & Feuille de Route Microsoft 365",
      lastCheck: "Dernière vérification",
      dailyAuto: "Automatique quotidien",
      officialCatalog: "Catalogue Officiel Microsoft",
      csvRecords: "entrées CSV officielles",
      roadmapTitle: "Feuille de route M365",
      roadmapSub: "Lancé · En déploiement · En développement",
      accuracyAudit: "Audit de Précision",
      verifiedOk: "✓ Vérifié",
      checking: "Vérification",
      tabRoadmap: "Feuille de Route M365",
      tabRoadmapSub: "Rechercher les nouveautés en déploiement et développement",
      tabSkus: "620 SKU Officiels & Diff",
      tabSkusSub: "Explorer les GUID Service Plan et comparer deux SKU",
      tabSources: "Veille Officielle",
      tabSourcesSub: "Sources Microsoft Learn et éditeurs vérifiées chaque jour",
      statusLaunched: "Lancé (Launched)",
      statusRolling: "En déploiement",
      statusDeveloping: "En développement",
      roadmapSearch: "Rechercher ID, fonctionnalité ou produit...",
      allStatuses: "Tous les statuts",
      allProducts: "Tous les produits",
      loadMore: "Charger plus",
      skuSearchPlaceholder: "Rechercher SKU ou String ID (SPE_E5, SPB...)",
      skuCompareTitle: "Comparer deux SKU officiels Microsoft",
      skuOnlyA: "Uniquement dans SKU A",
      skuOnlyB: "Uniquement dans SKU B",
      skuShared: "Service Plans communs",
      sourcesSearch: "Rechercher un éditeur ou une URL...",
      onlyChanged: "Sources modifiées uniquement",
      changedBadge: "Mise à jour détectée",
      noChangeBadge: "À jour",
    },
  },
  es: {
    nav: {
      matrix: "Matriz de Capacidades",
      planner: "Planificador de Licencias",
      compare: "Competidores",
      updates: "Fuentes Oficiales y Roadmap",
      verified: "Verificado",
      mainMenuAria: "Menú principal",
      languageAria: "Seleccionar idioma",
      autoBadge: "Auto (Navegador)",
      openMenu: "Abrir el menú",
      closeMenu: "Cerrar el menú",
      contactNewsletter: "Contacto y boletín",
    },
    accessibility: {
      matrixView: "Vista de la matriz",
      licensingRegime: "Régimen de licencias",
      addonCategories: "Categorías de complementos",
      addonFilters: "Filtros de complementos",
      addonEligibility: "Matriz de elegibilidad de complementos",
      addonSearch: "Buscar complementos",
    },
    common: {
      backToMatrix: "← Volver a la Matriz",
      reset: "Restablecer",
      search: "Buscar",
      all: "Todos",
      included: "✓ Incluido",
      addon: "+ Complemento",
      partial: "◐ Parcial",
      missing: "— Excluido",
      bundled: "✓ Incluido",
      eligible: "+ Elegible",
      stepUp: "↑ Step-Up",
      ineligible: "— No elegible",
    },
    compare: {
      pageTitleSuffix: "Software Empresarial vs Microsoft 365",
      searchPlaceholder:
        "Buscar entre 67 herramientas o categorías (CrowdStrike, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "Todos",
      relReplaces: "Reemplazo directo",
      relHybrid: "Solapamiento híbrido",
      relGap: "Cubre brecha de M365",
      relEnhances: "Integra y Mejora",
      allCategories: "Todas las categorías",
      openDetail: "Ver comparación detallada →",
      noResults: "No se encontraron productos coincidentes.",
      showingCount: "productos mostrados",
      demandTitle: "¿Falta un proveedor? Solicita una comparación",
      demandSubtitle:
        "Vota por próximos productos empresariales o envía una URL de documentación oficial.",
      demandNamePlaceholder: "Nombre del producto (ej. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (URL oficial del fabricante)",
      demandSubmit: "Enviar solicitud",
      demandVote: "Votar",
      demandVoted: "Votado ✓",
      detailBreadcrumb: "Todas las comparativas",
      detailOpenMatrix: "Abrir en Matriz y Planificador →",
      detailRelationship: "Relación con Microsoft 365",
      detailCounterpart: "Equivalente M365 / Complemento",
      detailVerified: "Última verificación",
      detailFeatureTable: "Paridad de Subfunciones y Service Plans",
      detailFaq: "Preguntas Frecuentes de Arquitectura",
      evidenceUnverified: "Sin verificar",
      coverageLabel: "Funciones verificadas",
      coverageEmpty: "Ninguna función de esta vista tiene evidencia suficiente para tomar una decisión.",
      coveragePartial: "Use las filas verificadas para decidir. Faltan pruebas en las demás filas.",
      evidenceExplanation: "Las fuentes disponibles no confirman la compatibilidad de este producto con esta función concreta.",
      evidenceSource: "Evidencia",
      noCounterpart: "Sin SKU de Microsoft 365 directamente asociado",
      separateLicense: "Licencia independiente",
    },
    updates: {
      pageTitle: "Verificación Oficial y Roadmap en Vivo de Microsoft 365",
      lastCheck: "Última revisión",
      dailyAuto: "Automático diario",
      officialCatalog: "Catálogo Oficial Microsoft",
      csvRecords: "registros CSV oficiales",
      roadmapTitle: "Roadmap M365",
      roadmapSub: "Lanzado · En despliegue · En desarrollo",
      accuracyAudit: "Auditoría de Precisión",
      verifiedOk: "✓ Verificado",
      checking: "Comprobando",
      tabRoadmap: "Roadmap M365 en Vivo",
      tabRoadmapSub: "Explorar funciones lanzadas, en despliegue y en desarrollo",
      tabSkus: "620 SKUs Oficiales y Diff",
      tabSkusSub: "Inspeccionar GUIDs de Service Plan y comparar dos SKUs",
      tabSources: "Fuentes Monitorizadas",
      tabSourcesSub: "Documentación oficial de Microsoft Learn y proveedores",
      statusLaunched: "Lanzado (Launched)",
      statusRolling: "En despliegue",
      statusDeveloping: "En desarrollo",
      roadmapSearch: "Buscar ID, función o producto...",
      allStatuses: "Todos los estados",
      allProducts: "Todos los productos",
      loadMore: "Cargar más",
      skuSearchPlaceholder: "Buscar SKU o String ID (SPE_E5, SPB...)",
      skuCompareTitle: "Comparar dos SKUs oficiales de Microsoft",
      skuOnlyA: "Solo en SKU A",
      skuOnlyB: "Solo en SKU B",
      skuShared: "Service Plans compartidos",
      sourcesSearch: "Buscar proveedor o URL...",
      onlyChanged: "Solo fuentes con cambios",
      changedBadge: "Cambio detectado",
      noChangeBadge: "Al día",
    },
  },
  pt: {
    nav: {
      matrix: "Matriz de Capacidades",
      planner: "Planejador de Licenças",
      compare: "Concorrentes",
      updates: "Fontes Oficiais e Roadmap",
      verified: "Verificado",
      mainMenuAria: "Menu principal",
      languageAria: "Selecionar idioma",
      autoBadge: "Auto (Navegador)",
      openMenu: "Abrir menu",
      closeMenu: "Fechar menu",
      contactNewsletter: "Contato e boletim",
    },
    accessibility: {
      matrixView: "Visualização da matriz",
      licensingRegime: "Regime de licenciamento",
      addonCategories: "Categorias de complementos",
      addonFilters: "Filtros de complementos",
      addonEligibility: "Matriz de elegibilidade de complementos",
      addonSearch: "Buscar complementos",
    },
    common: {
      backToMatrix: "← Voltar à Matriz",
      reset: "Redefinir",
      search: "Pesquisar",
      all: "Todos",
      included: "✓ Incluído",
      addon: "+ Complemento",
      partial: "◐ Parcial",
      missing: "— Excluído",
      bundled: "✓ No Pacote",
      eligible: "+ Elegível",
      stepUp: "↑ Step-Up",
      ineligible: "— Não elegível",
    },
    compare: {
      pageTitleSuffix: "Software Corporativo vs Microsoft 365",
      searchPlaceholder:
        "Pesquisar entre 67 ferramentas ou categorias (CrowdStrike, Veeam, Zoom, Okta, Zscaler...)",
      relAll: "Todos",
      relReplaces: "Substituição direta",
      relHybrid: "Sobreposição híbrida",
      relGap: "Preenche lacuna do M365",
      relEnhances: "Integra e Aprimora",
      allCategories: "Todas as categorias",
      openDetail: "Ver comparação detalhada →",
      noResults: "Nenhum produto correspondente encontrado.",
      showingCount: "produtos exibidos",
      demandTitle: "Falta algum fornecedor? Solicite uma comparação",
      demandSubtitle:
        "Vote em próximos produtos corporativos ou envie uma URL de documentação oficial.",
      demandNamePlaceholder: "Nome do produto (ex. Fortinet FortiEDR, Trellix DLP...)",
      demandUrlPlaceholder: "https://... (URL oficial do fornecedor)",
      demandSubmit: "Enviar solicitação",
      demandVote: "Votar",
      demandVoted: "Votado ✓",
      detailBreadcrumb: "Todos os comparativos",
      detailOpenMatrix: "Abrir na Matriz e Planejador →",
      detailRelationship: "Relação com Microsoft 365",
      detailCounterpart: "Equivalente M365 / Complemento",
      detailVerified: "Última verificação",
      detailFeatureTable: "Paridade de Subrecursos e Service Plans",
      detailFaq: "Perguntas Frequentes de Arquitetura",
      evidenceUnverified: "Não verificado",
      coverageLabel: "Recursos verificados",
      coverageEmpty: "Nenhum recurso nesta visualização tem evidências suficientes para uma decisão.",
      coveragePartial: "Use as linhas verificadas para decidir. Faltam evidências nas demais linhas.",
      evidenceExplanation: "As fontes disponíveis não confirmam o suporte deste produto a esse recurso específico.",
      evidenceSource: "Fonte de comprovação",
      noCounterpart: "Sem SKU do Microsoft 365 diretamente associado",
      separateLicense: "Licença separada",
    },
    updates: {
      pageTitle: "Verificação Oficial e Roadmap ao Vivo do Microsoft 365",
      lastCheck: "Última verificação",
      dailyAuto: "Automático diário",
      officialCatalog: "Catálogo Oficial Microsoft",
      csvRecords: "registros CSV oficiais",
      roadmapTitle: "Roadmap M365",
      roadmapSub: "Lançado · Em implantação · Em desenvolvimento",
      accuracyAudit: "Auditoria de Precisão",
      verifiedOk: "✓ Verificado",
      checking: "Verificando",
      tabRoadmap: "Roadmap M365 ao Vivo",
      tabRoadmapSub: "Pesquisar recursos lançados, em implantação e em desenvolvimento",
      tabSkus: "620 SKUs Oficiais e Diff",
      tabSkusSub: "Inspecionar GUIDs de Service Plan e comparar dois SKUs",
      tabSources: "Fontes Monitoradas",
      tabSourcesSub: "Documentação oficial Microsoft Learn e fornecedores",
      statusLaunched: "Lançado (Launched)",
      statusRolling: "Em implantação",
      statusDeveloping: "Em desenvolvimento",
      roadmapSearch: "Pesquisar ID, recurso ou produto...",
      allStatuses: "Todos os status",
      allProducts: "Todos os produtos",
      loadMore: "Carregar mais",
      skuSearchPlaceholder: "Pesquisar SKU ou String ID (SPE_E5, SPB...)",
      skuCompareTitle: "Comparar dois SKUs oficiais da Microsoft",
      skuOnlyA: "Apenas no SKU A",
      skuOnlyB: "Apenas no SKU B",
      skuShared: "Service Plans compartilhados",
      sourcesSearch: "Pesquisar fornecedor ou URL...",
      onlyChanged: "Apenas fontes alteradas",
      changedBadge: "Atualização detectada",
      noChangeBadge: "Atualizado",
    },
  },
};
