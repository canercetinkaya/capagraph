"use client";

import { competitionRank, matchScore, hasSupportDecision, pocCandidates } from "@/lib/decision-flow";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

const RfpScoreChart = dynamic(() => import("@/components/RfpScoreChart"), {
  ssr: false,
});
import {
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  RELATIONSHIP_LABELS,
  type CapabilityCategory,
  type CompetitorProduct,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  ENDPOINT_DLP_POC_ONTOLOGY_IDS,
  POC_CRITERIA_BY_ONTOLOGY,
} from "@/data/poc-criteria";
import {
  getProductFeatureEvidence,
  getProductSourceStatus,
} from "@/lib/product-feature-evidence";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";
import { useLocale } from "@/components/LocaleProvider";

interface RfpTemplate {
  id: string;
  labelTr: string;
  labelEn: string;
  category: CapabilityCategory;
  ontologyIds: string[];
}

const RFP_TEMPLATES: RfpTemplate[] = [
  {
    id: "rfp-endpoint-dlp-poc",
    labelTr: "Endpoint DLP PoC Seti (Purview · Netskope · Forcepoint)",
    labelEn: "Endpoint DLP PoC Kit (Purview · Netskope · Forcepoint)",
    category: "purview_data_security",
    ontologyIds: ENDPOINT_DLP_POC_ONTOLOGY_IDS,
  },
  {
    id: "rfp-edr",
    labelTr: "Kurumsal EDR / XDR İhalesi",
    labelEn: "Enterprise EDR / XDR RFP",
    category: "endpoint_security",
    ontologyIds: [
      "endpoint_security.epp_prevention.ngav_malware_prevention",
      "endpoint_security.edr_xdr_hunting.behavioral_edr_timeline",
      "endpoint_security.edr_xdr_hunting.device_network_isolation",
      "endpoint_security.edr_xdr_hunting.server_edr",
      "endpoint_security.edr_xdr_hunting.managed_mdr_overwatch",
      "endpoint_security.vulnerability_exposure.realtime_cve_inventory",
    ],
  },
  {
    id: "rfp-email",
    labelTr: "E-Posta Güvenliği & BEC İhalesi",
    labelEn: "Email Security & BEC RFP",
    category: "email_collab_security",
    ontologyIds: [
      "email_collab_security.inbound_phish_malware.attachment_sandbox_detonation",
      "email_collab_security.inbound_phish_malware.time_of_click_url_protection",
      "email_collab_security.inbound_phish_malware.bec_behavioral_impersonation",
      "email_collab_security.inbound_phish_malware.qr_code_quishing_detection",
      "email_collab_security.email_secops_training.dmarc_dkim_enforcement",
      "email_collab_security.email_secops_training.automated_email_remediation",
    ],
  },
  {
    id: "rfp-dlp",
    labelTr: "DLP, Veri Sınıflandırma & DSPM İhalesi",
    labelEn: "DLP, Data Classification & DSPM RFP",
    category: "purview_data_security",
    ontologyIds: [
      "data_security.cloud_dlp.email_dlp",
      "data_security.cloud_dlp.exact_data_match_edm",
      "data_security.endpoint_dlp.usb_removable_block",
      "data_security.endpoint_dlp.browser_upload_restriction",
      "data_security.information_protection_mpip.manual_sensitivity_labels",
      "data_security.insider_risk_dspm.multicloud_dspm_discovery",
    ],
  },
  {
    id: "rfp-backup",
    labelTr: "M365 Değişmez (Immutable) Yedekleme İhalesi",
    labelEn: "M365 Immutable Backup RFP",
    category: "backup_continuity",
    ontologyIds: [
      "backup_archiving_ediscovery.immutable_saas_backup.airgapped_immutable_copy",
      "backup_archiving_ediscovery.immutable_saas_backup.fast_bulk_pitr_restore",
      "backup_archiving_ediscovery.immutable_saas_backup.granular_item_permission_restore",
      "backup_archiving_ediscovery.immutable_saas_backup.entra_id_intune_config_backup",
      "backup_archiving_ediscovery.immutable_saas_backup.byo_storage_azure_aws",
    ],
  },
];

function shortTitle(comp: CompetitorProduct): string {
  const shortProduct = comp.productName.split("(")[0].trim();
  const vendor = comp.vendor.split("(")[0].trim();
  if (shortProduct.toLowerCase().startsWith(vendor.toLowerCase())) {
    return shortProduct;
  }
  return `${vendor} ${shortProduct}`;
}

export default function RfpBuilderClient() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";
  const searchParams = useSearchParams();
  const urlTemplateId = searchParams.get("template")?.trim() ?? "";
  const template = RFP_TEMPLATES.find(t => t.id === (urlTemplateId || RFP_TEMPLATES[0].id));
  const [search, setSearch] = useState("");
  const requested = searchParams.get("products");
  const candidates = useMemo(() => {
    const ids = new Set(requested?.split(",").slice(0, 3));
    return COMPETITOR_PRODUCTS.filter(c => ids.has(c.id));
  }, [requested]);
  const category = searchParams.get("category");
  const catScope = category && Object.hasOwn(CATEGORY_LABELS, category)
    ? category as CapabilityCategory : category === "all" ? "all" : template?.category ?? "all";
  const selection = searchParams.get("criteria");
  const selectedIds = useMemo(() => {
    if (selection === null) return template?.ontologyIds ?? [];
    const allowed = new Set(ALL_SUB_FEATURES.map(sf => sf.ontologyId));
    return [...new Set(selection.split(",").filter(id => id && allowed.has(id)))];
  }, [selection, template]);

  function changeSelection(changes: Record<string, string | null>, push = false) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (push) window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }

  const [preparedFor, setPreparedFor] = useState<string>("");
  const [preparedBy, setPreparedBy] = useState<string>("");

  const ontologyFeatures = useMemo(
    () => ALL_SUB_FEATURES.filter((sf) => Boolean(sf.ontologyId)),
    []
  );

  const selectedFeatures = useMemo(() => {
    const set = new Set(selectedIds);
    return ontologyFeatures.filter((sf) => sf.ontologyId && set.has(sf.ontologyId));
  }, [ontologyFeatures, selectedIds]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ontologyFeatures.filter((sf) => {
      if (!q) return true;
      const hay = `${sf.name.tr} ${sf.name.en} ${sf.servicePlanCode ?? ""} ${sf.subcategory?.tr ?? ""} ${sf.subcategory?.en ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [ontologyFeatures, search]);

  const toggleFeature = (oid: string) => {
    const next = selectedIds.includes(oid) ? selectedIds.filter(id => id !== oid) : [...selectedIds, oid];
    changeSelection({ criteria: next.join(",") });
  };

  const applyTemplate = (tpl: RfpTemplate) => {
    changeSelection({ template: tpl.id, criteria: null, category: null, products: null }, true);
    setSearch("");
  };

  // Score Microsoft 365 E3 / E5 + all in-scope competitors against the chosen RFP requirements
  const m365Scores = useMemo(() => {
    const calc = (planId: "m365-e3" | "m365-e5") => {
      let full = 0;
      let partial = 0;
      for (const sf of selectedFeatures) {
        const lvl = sf.basePlanSupport[planId] ?? "none";
        if (lvl === "full") full++;
        else if (lvl === "partial") partial++;
      }
      const total = selectedFeatures.length;
      const score = matchScore(full, partial, total);
      return { full, partial, total, score };
    };
    return { e3: calc("m365-e3"), e5: calc("m365-e5") };
  }, [selectedFeatures]);

  const rankedVendors = useMemo(() => {
    const pool = requested !== null ? candidates :
      catScope === "all"
        ? COMPETITOR_PRODUCTS
        : COMPETITOR_PRODUCTS.filter((c) => c.category === catScope);

    return pool
      .map((comp) => {
        let full = 0;
        let partial = 0;
        let missing = 0;
        let unverified = 0;
        const gaps: string[] = [];
        const conflicts: string[] = [];
        const pending: string[] = [];
        for (const sf of selectedFeatures) {
          const ev = getProductFeatureEvidence(comp.id, sf.ontologyId);
          if (ev.conflict) conflicts.push(sf.name[dataLocale]);
          if (ev.level === "none") gaps.push(sf.name[dataLocale]);
          if (ev.level === "unverified") pending.push(sf.name[dataLocale]);
          if (ev.level === "full") full++;
          else if (ev.level === "partial") partial++;
          else if (ev.level === "none") missing++;
          else unverified++;
        }
        const total = selectedFeatures.length;
        const score = matchScore(full, partial, total);
        const tier: "high" | "mid" | "low" | "restricted" =
          score >= 75 ? "high" : score >= 40 ? "mid" : score > 0 ? "low" : "restricted";
        const status = getProductSourceStatus(comp.id);
        return {
          comp,
          full,
          partial,
          missing, gaps, conflicts, pending,
          unverified,
          total,
          score,
          tier,
          isRestricted: Boolean(status?.isPublisherRestricted),
        };
      })
      .sort((a, b) => Number(hasSupportDecision(b)) - Number(hasSupportDecision(a)) || b.score - a.score || b.full - a.full || a.unverified - b.unverified);
  }, [catScope, selectedFeatures, candidates, requested, dataLocale]);

  const top3VsHref = useMemo(() => {
    const top = rankedVendors.filter(hasSupportDecision).slice(0, 3);
    if (top.length < 2) return "/vs";
    const params = new URLSearchParams();
    params.set("a", top[0].comp.id);
    params.set("b", top[1].comp.id);
    if (top[2]) params.set("c", top[2].comp.id);
    params.set("m365", "m365-e5");
    return `/vs?${params.toString()}`;
  }, [rankedVendors]);

  const statusHeaders = isTr
    ? ["Açık eksik", "Kanıt uyuşmazlığı", "Destek kararı", "İncelenecek kriterler"]
    : ["Missing", "Evidence conflict", "Resolved support", "Pending criteria"];
  const statusCells = (v: (typeof rankedVendors)[number]) => [
    [v.missing, ...v.gaps].join(" · "), [v.conflicts.length, ...v.conflicts].join(" · "),
    (v.total - v.unverified) + "/" + v.total, v.pending.join(" · ") || "—",
  ];
  const scoreLabel = (v: (typeof rankedVendors)[number]) =>
    v.unverified === v.total ? (isTr ? "Kanıt bekliyor" : "Pending evidence") : v.unverified
      ? (isTr ? "Kapsam " : "Coverage ") + (v.total - v.unverified) + "/" + v.total
      : v.score + "%";
  const scoringNote = isTr
    ? "Yalnız tüm kriterleri karara bağlanan ürünler sıralanır. Eşit puanlar aynı sırayı paylaşır. Kapsam, karara bağlanan kriter sayısıdır. Puan = (tam + 0,5 × kısmi) / zorunlu kriter sayısı × 100. Ürünler için editoryal kararlar kullanılır. Otomatik öneriler ve bilinmeyenler puan kazandırmaz. Uyuşmazlık ayrıca işaretlenir. Microsoft referansı katalogdaki temel planı kullanır. PoC sonucu ayrıdır."
    : "Only products with decisions for every criterion are ranked. Tied scores share a rank. Coverage counts resolved criteria. Score = (full + 0.5 × partial) / required criteria × 100. Vendor ratings use editorial decisions. Automated suggestions and unknowns earn no points. Conflicts are flagged separately. Microsoft uses base plan catalog data. PoC results are separate.";

  const handleExportCsv = () => {
    const top10 = rankedVendors.slice(0, 10);
    const headers = [
      isTr ? "Sıra" : "Rank",
      isTr ? "Ürün / Üretici" : "Product / Vendor",
      isTr ? "Uyum Skoru (%)" : "Match Score (%)",
      isTr ? "Tam (✓)" : "Full (✓)",
      isTr ? "Kısmi (◐)" : "Partial (◐)",
      isTr ? "Doğrulanmadı" : "Unverified",
      ...statusHeaders,
      isTr ? "İlişki" : "Relationship",
      isTr ? "Resmi Kaynak" : "Official Source",
    ];
    const rows = [
      [
        "—",
        isTr ? "Microsoft 365 E5 (Referans)" : "Microsoft 365 E5 (Baseline)",
        `${m365Scores.e5.score}%`,
        m365Scores.e5.full,
        m365Scores.e5.partial,
        0,
        m365Scores.e5.total - m365Scores.e5.full - m365Scores.e5.partial, "—", "—", "—",
        isTr ? "Referans" : "Baseline",
        "https://learn.microsoft.com/en-us/office365/servicedescriptions/",
      ],
      [
        "—",
        isTr ? "Microsoft 365 E3 (Referans)" : "Microsoft 365 E3 (Baseline)",
        `${m365Scores.e3.score}%`,
        m365Scores.e3.full,
        m365Scores.e3.partial,
        0,
        m365Scores.e3.total - m365Scores.e3.full - m365Scores.e3.partial, "—", "—", "—",
        "Baseline",
        "https://learn.microsoft.com/en-us/office365/servicedescriptions/",
      ],
      ...top10.map(v => [
        competitionRank(rankedVendors, v) ?? "—",
        shortTitle(v.comp),
        scoreLabel(v),
        v.full,
        v.partial,
        v.unverified,
        ...statusCells(v),
        RELATIONSHIP_LABELS[v.comp.relationship][dataLocale],
        v.comp.officialUrl,
      ]),
    ];
    downloadCsvReport("capagraph-rfp-scorecard.csv", headers, rows);
  };

  const fixedPair = template?.id === "rfp-endpoint-dlp-poc" && selection === null && !category
    ? COMPETITOR_PRODUCTS.filter(c => c.id === "netskope-one-sse" || c.id === "forcepoint-dlp")
    : null;
  const compareVendors = pocCandidates(rankedVendors, requested !== null ? candidates : fixedPair);

  const handleExportPocKit = () => {
    const fmtStatus = (
      comp: CompetitorProduct | undefined,
      ontologyId: string | undefined
    ): string => {
      if (!comp || !ontologyId) return isTr ? "Doğrulanamadı" : "Unverified";
      const ev = getProductFeatureEvidence(comp.id, ontologyId);
      const level = {
        full: isTr ? "Tam" : "Full", partial: isTr ? "Kısmi" : "Partial",
        none: isTr ? "Açık eksik" : "Missing", unverified: isTr ? "Doğrulanmadı" : "Unverified",
      }[ev.level];
      return [level, ev.conflict ? (isTr ? "Kanıt uyuşmazlığı" : "Evidence conflict") : "",
        ev.fact?.verifiedAt, ev.fact?.officialSourceUrl].filter(Boolean).join(" · ");
    };

    const headers = isTr
      ? [
          "Kriter / Atomik Yetenek",
          "M365 Paket & Eklenti Önkoşulu",
          "Kapsam & Koşul (OS / Kanal / Mod)",
          "PoC Test Senaryosu",
          "Kabul Ölçütü (Pass / Fail)",
          "Microsoft 365 E5 (Resmi Kaynak)",
          ...compareVendors.map(comp => shortTitle(comp) + " (Durum ve kaynak)"),
          "Kurum Önceliği (Zorunlu / Opsiyonel)",
          "PoC Test Sonucu (Geçti / Kaldı)",
          "Kurum İçi PoC Notu (Yerel)",
        ]
      : [
          "Requirement / Atomic Capability",
          "M365 Edition & Add-on Prereq",
          "Scope & Conditions (OS / Channel / Mode)",
          "PoC Test Scenario",
          "Acceptance Criterion (Pass / Fail)",
          "Microsoft 365 E5 (Official Source)",
          ...compareVendors.map(comp => shortTitle(comp) + " (Status and source)"),
          "Org Priority (Must / Optional)",
          "PoC Result (Pass / Fail)",
          "Internal PoC Notes (Local)",
        ];

    const rows = selectedFeatures.map((sf) => {
      const poc = sf.ontologyId ? POC_CRITERIA_BY_ONTOLOGY[sf.ontologyId] : undefined;
      const e3Status = sf.basePlanSupport["m365-e3"] ?? "none";
      const e5Status = sf.basePlanSupport["m365-e5"] ?? "none";
      const labels = isTr ? { full: "Tam", partial: "Kısmi", none: "Temel planda yok" }
        : { full: "Full", partial: "Partial", none: "Outside base plan" };
      const m365Pkg = [`E3 · ${labels[e3Status]} / E5 · ${labels[e5Status]}`,
        sf.licenseReview?.[dataLocale], sf.licenseReview?.url, sf.separateSku?.[dataLocale],
        sf.unlockedByAddons.join(", "), poc?.packageCheck[dataLocale]].filter(Boolean).join(" · ");

      return [
        sf.name[dataLocale],
        m365Pkg,
        poc ? poc.scopeAxes[dataLocale] : sf.servicePlanCode || "—",
        poc
          ? poc.pocTest[dataLocale]
          : isTr
          ? "Resmi dokümandaki işlevselliği pilot cihazda doğrulayın."
          : "Validate documented capability on a pilot device.",
        poc
          ? poc.acceptanceMetric[dataLocale]
          : isTr
          ? "Kriter politika moduna göre hatasız çalışmalı ve log üretmelidir."
          : "Control enforces per policy and emits audit telemetry.",
        `${e5Status === "full" ? (isTr ? "Dahil" : "Included") : e5Status === "partial" ? (isTr ? "Kısmi" : "Partial") : (isTr ? "Hariç" : "Excluded")} — ${sf.microsoftDocUrl || "—"}`,
        ...compareVendors.map(comp => fmtStatus(comp, sf.ontologyId)),
        "",
        "",
        "",
      ];
    });

    downloadCsvReport("capagraph-poc-evaluation-kit.csv", headers, rows);
  };

  const handleExportPdf = () => {
    const top10 = rankedVendors.slice(0, 10);
    openPrintableExecutiveBrief({
      title: isTr
        ? "RFP / POC İhale Şartname & Aday Skorlama Raporu"
        : "RFP / POC Requirements & Vendor Scorecard Brief",
      subtitle: scoringNote,
      locale: dataLocale,
      preparedFor: preparedFor.trim() || undefined,
      preparedBy: preparedBy.trim() || undefined,
      kpis: [
        {
          label: isTr ? "Zorunlu Şart" : "Mandatory Criteria",
          value: String(selectedFeatures.length),
        },
        {
          label: "Microsoft 365 E5",
          value: `${m365Scores.e5.score}%`,
          sub: `✓ ${m365Scores.e5.full} · ◐ ${m365Scores.e5.partial}`,
        },
        {
          label: "Microsoft 365 E3",
          value: `${m365Scores.e3.score}%`,
          sub: `✓ ${m365Scores.e3.full} · ◐ ${m365Scores.e3.partial}`,
        },
        {
          label: isTr ? "1. Sıra Aday" : "Top Ranked Vendor",
          value: rankedVendors.filter(v => competitionRank(rankedVendors, v) === 1)
            .map(v => `${shortTitle(v.comp)} (${v.score}%)`).join(" · ") || "—",
        },
      ],
      tables: [
        {
          title: isTr
            ? `Şartname Kriter Listesi (${selectedFeatures.length})`
            : `Selected RFP Requirements (${selectedFeatures.length})`,
          headers: [
            isTr ? "Kriter / Atomik Yetenek" : "Requirement / Atomic Capability",
            "Service Plan",
            "M365 E3",
            "M365 E5",
          ],
          rows: selectedFeatures.map((sf) => [
            sf.name[dataLocale],
            sf.servicePlanCode ?? (sf.provenance === "third_party" ? "3rd-Party" : "—"),
            sf.basePlanSupport["m365-e3"] ?? "none",
            [sf.basePlanSupport["m365-e5"], sf.licenseReview?.[dataLocale], sf.licenseReview?.url].filter(Boolean).join(" · "),
          ]),
        },
        {
          title: isTr ? "Aday Ürün Skor Tablosu (İlk 10)" : "Candidate Vendor Scorecard (Top 10)",
          headers: [
            "#",
            isTr ? "Ürün" : "Product",
            isTr ? "Skor" : "Score",
            isTr ? "Tam" : "Full",
            isTr ? "Kısmi" : "Partial",
            isTr ? "Doğrulanmadı" : "Unverified",
            ...statusHeaders,
          ],
          rows: top10.map(v => [
            String(competitionRank(rankedVendors, v) ?? "—"),
            shortTitle(v.comp),
            scoreLabel(v),
            String(v.full),
            String(v.partial),
            String(v.unverified),
            ...statusCells(v),
          ]),
        },
      ],
    });
  };

  return (
    <main className="main-shell">
      <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
        <div>
          <h1 style={{ marginBottom: "0.2rem" }}>
            {isTr
              ? "RFP / POC İhale Şartname & Otomatik Skorlama Aracı"
              : "RFP / POC Requirements Builder & Vendor Scorecard"}
          </h1>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
            {isTr
              ? `${ALL_SUB_FEATURES.length} atomik yetenekten kurumunuzun zorunlu şartlarını seçin; ${COMPETITOR_PRODUCTS.length} ürün ve Microsoft 365 E3/E5 anında resmi kanıtlarla puanlansın.`
              : `Select your mandatory technical requirements from ${ALL_SUB_FEATURES.length} atomic capabilities to automatically score ${COMPETITOR_PRODUCTS.length} enterprise products and Microsoft 365 E3/E5.`}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {top3VsHref !== "/vs" && <Link
            href={top3VsHref}
            className="v3-pill"
            style={{ textDecoration: "none", fontWeight: 600 }}
          >
            {isTr ? "Sıralanan ürünleri karşılaştır →" : "Compare ranked products →"}
          </Link>}
          {selectedFeatures.length > 0 && !compareVendors.length && (
            <small role="status">{isTr
              ? "Otomatik PoC adayı yok. Bir ürünü incelemek için karşılaştırma sayfasından RFP’ye ekleyin."
              : "No automatic PoC candidates. Start an RFP from a product comparison to review it manually."}</small>
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={!selectedFeatures.length || !compareVendors.length}
            onClick={handleExportPocKit}
            style={{ cursor: "pointer", padding: "0.42rem 0.85rem", fontSize: "0.8rem" }}
          >
            {isTr ? "PoC Değerlendirme Seti (CSV)" : "PoC Evaluation Kit (CSV)"}
          </button>
          <button
            type="button"
            className="v3-pill"
            disabled={!selectedFeatures.length || !rankedVendors.length}
            onClick={handleExportCsv}
            style={{ cursor: "pointer" }}
          >
            {isTr ? "Skor CSV İndir" : "Export Score CSV"}
          </button>
          <button
            type="button"
            className="v3-pill"
            disabled={!selectedFeatures.length || !rankedVendors.length}
            onClick={handleExportPdf}
            style={{ cursor: "pointer" }}
          >
            {isTr ? "RFP Raporu (PDF)" : "RFP Brief (PDF)"}
          </button>
        </div>
      </div>

      <p>{scoringNote}</p>
      {requested !== null && <p role="status">
        {isTr ? "VS adayları" : "VS shortlist"} · {candidates.map(shortTitle).join(", ")}{" "}
        <button className="v3-pill" type="button" onClick={() => changeSelection({ products: null }, true)}>
          {isTr ? "Aday sınırını kaldır" : "Remove shortlist"}
        </button>
      </p>}
      {(!template || (requested && requested.split(",").length !== candidates.length)) &&
        <p role="status">{isTr ? "Ürünleri ve kriterleri kontrol edin. Eşleşmeyen seçimler otomatik tamamlanmadı." : "Check products and criteria. Unmatched choices were not filled automatically."}</p>}
      {/* 1-Click RFP Templates */}
      <section
        className="v5-matrix-toolbar"
        style={{
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          marginBottom: "1rem",
        }}
      >
        <div className="v5-section-jump" style={{ marginBottom: "0.65rem" }}>
          {RFP_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={`v5-jump-chip ${template?.id === tpl.id && selection === null ? "active" : ""}`}
              onClick={() => applyTemplate(tpl)}
            >
              {isTr ? tpl.labelTr : tpl.labelEn}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="search"
            className="v5-search-input"
            style={{ flex: "1 1 260px" }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isTr
                ? "Şartname kriteri ara (örn. air-gapped, USB DLP, DMARC, PST export, MDR)..."
                : "Search requirements (e.g. air-gapped, USB DLP, DMARC, PST export, MDR)..."
            }
          />
          <select
            className="v5-search-input"
            style={{ width: "auto", minWidth: "210px", padding: "0.45rem 0.65rem" }}
            value={catScope}
            onChange={(e) => changeSelection({ category: e.target.value, products: null }, true)}
          >
            <option value="all">{isTr ? "Tüm Ürünleri Puanla" : "Score All Products"}</option>
            {(Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat][dataLocale]}
              </option>
            ))}
          </select>
          {selectedIds.length > 0 && (
            <button
              type="button"
              className="v3-pill"
              onClick={() => changeSelection({ criteria: "" }, true)}
              style={{ cursor: "pointer" }}
            >
              {isTr ? `Seçimi Temizle (${selectedIds.length})` : `Clear (${selectedIds.length})`}
            </button>
          )}
        </div>
        <div
          style={{
            display: "flex",
            gap: "0.55rem",
            flexWrap: "wrap",
            marginTop: "0.6rem",
          }}
        >
          <input
            type="text"
            value={preparedFor}
            onChange={(e) => setPreparedFor(e.target.value)}
            placeholder={isTr ? "RFP PDF: Hazırlanan Kurum (opsiyonel)" : "RFP PDF: Prepared For (optional)"}
            className="v5-search-input"
            style={{ flex: "1 1 210px", padding: "0.32rem 0.6rem" }}
            aria-label={isTr ? "Hazırlanan kurum adı" : "Prepared for organization"}
          />
          <input
            type="text"
            value={preparedBy}
            onChange={(e) => setPreparedBy(e.target.value)}
            placeholder={isTr ? "RFP PDF: Hazırlayan MSP / Ekip (opsiyonel)" : "RFP PDF: Prepared By MSP / Team (optional)"}
            className="v5-search-input"
            style={{ flex: "1 1 210px", padding: "0.32rem 0.6rem" }}
            aria-label={isTr ? "Hazırlayan MSP veya ekip" : "Prepared by MSP or team"}
          />
          <span style={{ flex: "1 0 100%", fontSize: "0.71rem", color: "var(--ink-muted)" }}>
            {isTr
              ? "Yalnızca tarayıcınızda işlenir; kurum/MSP adları sunucuya gönderilmez ve saklanmaz."
              : "Processed locally in your browser only — client/MSP names are never sent to or stored on our servers."}
          </span>
        </div>
      </section>

      {/* 2-Column Layout: Left = Requirement Picker, Right = Live Ranked Scorecard */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "1rem",
          alignItems: "start",
        }}
      >
        {/* Left: Requirements Checklist */}
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr
                ? `1. Zorunlu Kriterleri Seç (${selectedIds.length} Seçili)`
                : `1. Select Mandatory Criteria (${selectedIds.length} Selected)`}
            </h2>
          </div>

          <div
            style={{
              maxHeight: "560px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "0.35rem",
              paddingRight: "0.25rem",
            }}
          >
            {filteredCatalog.map((sf) => {
              const oid = sf.ontologyId!;
              const checked = selectedIds.includes(oid);
              return (
                <label
                  key={sf.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.55rem",
                    padding: "0.5rem 0.65rem",
                    borderRadius: "8px",
                    border: checked
                      ? "1px solid var(--accent-primary)"
                      : "1px solid var(--border-subtle)",
                    background: checked ? "var(--accent-soft)" : "var(--bg-surface)",
                    cursor: "pointer",
                    fontSize: "0.82rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFeature(oid)}
                    style={{ marginTop: "0.18rem" }}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{sf.name[dataLocale]}</div>
                    <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                      {sf.subcategory?.[dataLocale]}
                      {sf.provenance === "third_party"
                        ? isTr
                          ? " · ★ 3. Parti Farkı"
                          : " · ★ 3P Unique"
                        : ""}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* Right: Live Ranked Scorecard */}
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr
                ? `2. Canlı Aday Skor Tablosu (${rankedVendors.length} Ürün)`
                : `2. Live Candidate Scorecard (${rankedVendors.length} Products)`}
            </h2>
          </div>

          {selectedFeatures.length > 0 && <details>
            <summary>{isTr ? "E3, E5 ve ek lisans koşulları" : "E3, E5 and additional licensing"}</summary>
            {selectedFeatures.map(sf => <p key={sf.id} style={{ overflowWrap: "anywhere" }}>
              <strong>{sf.name[dataLocale]}</strong>{" · "}
              {(["m365-e3", "m365-e5"] as const).map(plan => {
                const level = sf.basePlanSupport[plan];
                const label = isTr ? { full: "Tam", partial: "Kısmi", none: "Temel planda yok" } :
                  { full: "Full", partial: "Partial", none: "Outside base plan" };
                return <span key={plan}>{plan.slice(-2).toUpperCase()} {label[level] ?? "?"} · </span>;
              })}
              {sf.licenseReview?.[dataLocale] ?? (isTr ? "Katalog kaydı" : "Catalog entry")}{" "}
              {sf.separateSku?.[dataLocale]} {sf.unlockedByAddons.join(", ")}{" "}
              <a className="doc-link" href={sf.licenseReview?.url || sf.microsoftDocUrl} target="_blank" rel="noopener noreferrer">
                Microsoft Learn {sf.licenseReview?.date} ↗
              </a>
            </p>)}
          </details>}
          {/* M365 Baseline Reference Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.55rem",
              marginBottom: "0.85rem",
            }}
          >
            <div
              style={{
                padding: "0.65rem 0.8rem",
                borderRadius: "8px",
                background: "var(--bg-subtle)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--ink-secondary)" }}>
                {isTr ? "Microsoft 365 E5 (Referans)" : "Microsoft 365 E5 (Baseline)"}
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: "0.15rem" }}>
                {m365Scores.e5.score}%
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                ✓ {m365Scores.e5.full} {isTr ? "Tam" : "Full"} · ◐ {m365Scores.e5.partial}{" "}
                {isTr ? "Kısmi" : "Partial"}
              </div>
            </div>
            <div
              style={{
                padding: "0.65rem 0.8rem",
                borderRadius: "8px",
                background: "var(--bg-subtle)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--ink-secondary)" }}>
                {isTr ? "Microsoft 365 E3 (Referans)" : "Microsoft 365 E3 (Baseline)"}
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: "0.15rem" }}>
                {m365Scores.e3.score}%
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                ✓ {m365Scores.e3.full} {isTr ? "Tam" : "Full"} · ◐ {m365Scores.e3.partial}{" "}
                {isTr ? "Kısmi" : "Partial"}
              </div>
            </div>
          </div>

          {selectedFeatures.length === 0 ? (
            <div style={{ textAlign: "center", padding: "1.5rem", color: "var(--ink-secondary)" }}>
              {isTr
                ? "Skorlamayı görmek için soldan en az 1 zorunlu kriter seçin veya yukarıdan hazır bir RFP şablonuna tıklayın."
                : "Select at least 1 requirement on the left or pick an RFP template above to score vendors."}
            </div>
          ) : (
            <>
              <RfpScoreChart
                isTr={isTr}
                data={[
                  {
                    name: "Microsoft 365 E5",
                    full: m365Scores.e5.full,
                    partial: m365Scores.e5.partial,
                    pct: m365Scores.e5.score,
                  },
                  ...rankedVendors.filter(hasSupportDecision).slice(0, 5).map((v) => ({
                    name: shortTitle(v.comp),
                    full: v.full,
                    partial: v.partial,
                    pct: v.score,
                  })),
                ]}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {rankedVendors.slice(0, 15).map(v => (
                <div
                  key={v.comp.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.65rem",
                    padding: "0.6rem 0.75rem",
                    borderRadius: "8px",
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-surface)",
                  }}
                >
                  <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                      <span style={{ color: "var(--ink-muted)", marginRight: "0.4rem" }}>
                        {hasSupportDecision(v) ? `#${competitionRank(rankedVendors, v)}` : "—"}
                      </span>
                      <Link
                        href={`/compare/${getComparisonSlug(v.comp)}`}
                        style={{ textDecoration: "none", color: "var(--ink-primary)" }}
                      >
                        {shortTitle(v.comp)}
                      </Link>
                      <p><Link className="doc-link" href={`/planner?review=${encodeURIComponent(v.comp.id)}&tool=brief`}>
                        {isTr ? "Kararı ve maliyeti incele →" : "Review decision and cost →"}
                      </Link></p>
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "var(--ink-secondary)", marginTop: "0.15rem" }}>
                      ✓ {v.full} {isTr ? "Tam" : "Full"} · ◐ {v.partial}{" "}
                      {isTr ? "Kısmi" : "Partial"} · ? {v.unverified}{" "}
                      {isTr ? "Doğrulanmadı" : "Unverified"}
                      <details>
                        <summary>{isTr ? "Açık eksik" : "Missing"} {v.missing} · {statusHeaders[1]} {v.conflicts.length}</summary>
                        {statusCells(v).map((cell, index) => <p key={index}>{statusHeaders[index]} · {cell}</p>)}
                      </details>
                      <details>
                        <summary>{isTr ? "Puan gerekçesi ve kaynaklar" : "Score breakdown and sources"}</summary>
                        {selectedFeatures.map(sf => {
                          const { review, level, conflict } = getProductFeatureEvidence(v.comp.id, sf.ontologyId);
                          const verdict = isTr
                            ? { full: "Tam", partial: "Kısmi", none: "Desteklenmiyor", unverified: "Doğrulanmadı" }
                            : { full: "Full", partial: "Partial", none: "Unsupported", unverified: "Unverified" };
                          return <details key={sf.ontologyId} style={{ marginBlock: "0.6rem" }}>
                            <summary>{sf.name[dataLocale]} · {verdict[level]}{conflict && " ⚠"}</summary>
                            {review ? <>
                              <p>{review.reviewedOn} · {review.scope[dataLocale]}</p>
                              {[review.vendor, review.microsoft].map((source, i) => (
                                <p key={i}>
                                  <a className="doc-link" href={source.url} target="_blank" rel="noopener noreferrer">
                                    {i ? "Microsoft" : v.comp.vendor} · {source.locator} ↗
                                  </a>{" "}{source.note?.[dataLocale]}
                                </p>
                              ))}
                              {review.vendor.related && <a className="doc-link" href={review.vendor.related.url} target="_blank" rel="noopener noreferrer">
                                {review.vendor.related.locator} ↗
                              </a>}
                            </> : <p>{isTr ? "Editoryal inceleme bekliyor." : "Awaiting editorial review."}</p>}
                          </details>;
                        })}
                      </details>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className={`v9-comp-pct tier-${v.unverified ? "restricted" : v.tier}`}>
                      {scoreLabel(v)}
                    </span>
                  </div>
                </div>
              ))}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
