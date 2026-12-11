"use client";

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
import { getProcurementEvidence, getShortlistCandidates, getShortlistVsHref, procurementExportCell, procurementStatus, procurementDescription, summarizeProcurement } from "@/lib/procurement-evidence";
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
  const initialTemplate =
    RFP_TEMPLATES.find((tpl) => tpl.id === urlTemplateId) ?? RFP_TEMPLATES[0];

  const [selectedIds, setSelectedIds] = useState<string[]>(initialTemplate.ontologyIds);
  const [search, setSearch] = useState<string>("");
  const [catScope, setCatScope] = useState<"all" | CapabilityCategory>(initialTemplate.category);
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
    setSelectedIds((prev) =>
      prev.includes(oid) ? prev.filter((x) => x !== oid) : [...prev, oid]
    );
  };

  const applyTemplate = (tpl: RfpTemplate) => {
    setSelectedIds(tpl.ontologyIds);
    setCatScope(tpl.category);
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
      const score = total > 0 ? Math.round(((full + partial * 0.5) / total) * 100) : 0;
      return { full, partial, total, score };
    };
    return { e3: calc("m365-e3"), e5: calc("m365-e5") };
  }, [selectedFeatures]);

  const rankedVendors = useMemo(() => {
    const pool =
      catScope === "all"
        ? COMPETITOR_PRODUCTS
        : COMPETITOR_PRODUCTS.filter((c) => c.category === catScope);

    return pool
      .map((comp) => {
        const criteria = selectedFeatures.map((feature) => ({
          feature, evidence: getProcurementEvidence(comp.id, feature.ontologyId),
        }));
        const summary = summarizeProcurement(criteria.map((item) => item.evidence));
        const { score } = summary;
        const tier: "high" | "mid" | "low" | "restricted" =
          score >= 75 ? "high" : score >= 40 ? "mid" : score > 0 ? "low" : "restricted";
        return {
          comp,
          ...summary,
          criteria,
          tier,
        };
      })
      .sort((a, b) => b.full - a.full || b.score - a.score || b.reviewed - a.reviewed || a.unverified - b.unverified);
  }, [catScope, selectedFeatures]);

  const shortlist = getShortlistCandidates(rankedVendors);
  const top3VsHref = getShortlistVsHref(shortlist);
  const ranks = new Map(shortlist.map((vendor, idx) => [vendor.comp.id, idx + 1]));
  const insufficientEvidence = isTr
    ? "Yan yana kıyas için en az iki aday hakkında destek gösteren resmî belge gerekiyor."
    : "Side-by-side comparison needs at least two candidates with official documentation showing support.";

  const scoreText = (v: (typeof rankedVendors)[number]) =>
    v.full + v.partial + v.missing > 0 ? `${v.score}%` : (isTr ? "Puanlanmadı" : "Not scored");

  const criteriaText = (v: (typeof rankedVendors)[number]) => v.criteria
    .map(({ feature, evidence }) => `${feature.name[dataLocale]}: ${procurementExportCell(evidence, dataLocale)}`)
    .join("\n");

  const handleExportCsv = () => {
    const top10 = rankedVendors.slice(0, 10);
    const headers = [
      isTr ? "Sıra" : "Rank",
      isTr ? "Ürün / Üretici" : "Product / Vendor",
      isTr ? "Belgeye Dayalı Ön Skor (%)" : "Document-Based Screening Score (%)",
      isTr ? "Tam (✓)" : "Full (✓)",
      isTr ? "Kısmi (◐)" : "Partial (◐)",
      isTr ? "Doğrulanmadı" : "Unverified",
      isTr ? "İlişki" : "Relationship",
      isTr ? "Ürün bağlantısı" : "Product link",
      isTr ? "Zorunlu kriter: kapsamıyla belgelenen / toplam" : "Mandatory criteria: documented within scope / total",
      isTr ? "Kriter bazında kapsam ve kaynak" : "Criterion scope and source",
    ];
    const rows = [
      [
        "—",
        isTr ? "Microsoft 365 E5 (Referans)" : "Microsoft 365 E5 (Baseline)",
        `${m365Scores.e5.score}%`,
        m365Scores.e5.full,
        m365Scores.e5.partial,
        0,
        isTr ? "Referans" : "Baseline",
        "https://learn.microsoft.com/en-us/office365/servicedescriptions/",
        "—",
        "—",
      ],
      [
        "—",
        isTr ? "Microsoft 365 E3 (Referans)" : "Microsoft 365 E3 (Baseline)",
        `${m365Scores.e3.score}%`,
        m365Scores.e3.full,
        m365Scores.e3.partial,
        0,
        "Baseline",
        "https://learn.microsoft.com/en-us/office365/servicedescriptions/",
        "—",
        "—",
      ],
      ...top10.map((v) => [
        ranks.get(v.comp.id) ?? "—",
        shortTitle(v.comp),
        scoreText(v),
        v.full,
        v.partial,
        v.unverified,
        RELATIONSHIP_LABELS[v.comp.relationship][dataLocale],
        v.comp.officialUrl,
        `${v.full}/${v.total}`,
        criteriaText(v),
      ]),
    ];
    downloadCsvReport("capagraph-rfp-scorecard.csv", headers, rows);
  };

  const handleExportPocKit = () => {
    const netskope = COMPETITOR_PRODUCTS.find((c) => c.id === "netskope-one-sse");
    const forcepoint = COMPETITOR_PRODUCTS.find((c) => c.id === "forcepoint-dlp");
    const compareVendors: CompetitorProduct[] =
      catScope === "purview_data_security" && netskope && forcepoint
        ? [netskope, forcepoint]
        : shortlist.slice(0, 2).map((v) => v.comp);

    const fmtStatus = (
      comp: CompetitorProduct | undefined,
      ontologyId: string | undefined
    ): string => comp && ontologyId
      ? procurementExportCell(getProcurementEvidence(comp.id, ontologyId), dataLocale)
      : (isTr ? "İncelenmedi" : "Not reviewed");

    const headers = isTr
      ? [
          "Kriter / Atomik Yetenek",
          "M365 Paket & Eklenti Önkoşulu",
          "Kapsam & Koşul (OS / Kanal / Mod)",
          "PoC Test Senaryosu",
          "Kabul Ölçütü (Pass / Fail)",
          "Microsoft 365 E5 (Resmi Kaynak)",
          ...compareVendors.map((v) => `${shortTitle(v)} (Durum & Resmi Kaynak)`),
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
          ...compareVendors.map((v) => `${shortTitle(v)} (Status & Official Source)`),
          "Org Priority (Must / Optional)",
          "PoC Result (Pass / Fail)",
          "Internal PoC Notes (Local)",
        ];

    const rows = selectedFeatures.map((sf) => {
      const poc = sf.ontologyId ? POC_CRITERIA_BY_ONTOLOGY[sf.ontologyId] : undefined;
      const e3Status = sf.basePlanSupport["m365-e3"] ?? "none";
      const e5Status = sf.basePlanSupport["m365-e5"] ?? "none";
      const m365Pkg =
        e3Status === "full"
          ? "M365 E3 / E5"
          : e5Status === "full"
          ? sf.unlockedByAddons?.length
            ? `M365 E5 (${isTr ? "veya eklenti" : "or add-on"}: ${sf.unlockedByAddons.join(", ")})`
            : "M365 E5"
          : isTr
          ? "3. Parti / Özel Modül"
          : "3rd-Party / Add-on";

      return [
        sf.name[dataLocale],
        poc ? poc.packageCheck[dataLocale] : m365Pkg,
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
        `${e5Status === "full" ? (isTr ? "Dahil" : "Included") : e5Status === "partial" ? (isTr ? "Kısmi" : "Partial") : (isTr ? "Hariç" : "Excluded")} — ${sf.microsoftDocUrl || "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about"}`,
        ...compareVendors.map((v) => fmtStatus(v, sf.ontologyId)),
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
      subtitle: isTr
        ? `${selectedFeatures.length} zorunlu teknik kriter üzerinden belgeye dayalı ön değerlendirme`
        : `Document-based screening across ${selectedFeatures.length} mandatory technical criteria`,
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
        ...(shortlist[0] ? [{
          label: isTr ? "En çok belgelenen aday" : "Leading documented candidate",
          value: `${shortTitle(shortlist[0].comp)} (${scoreText(shortlist[0])})`,
        }] : [{
          label: isTr ? "Aday değerlendirmesi" : "Candidate screening",
          value: isTr ? "Destek belgelenmedi" : "No documented support",
        }]),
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
            sf.basePlanSupport["m365-e5"] ?? "none",
          ]),
        },
        {
          title: isTr ? "Aday Ürün Skor Tablosu (İlk 10)" : "Candidate Vendor Scorecard (Top 10)",
          headers: [
            "#",
            isTr ? "Ürün" : "Product",
            isTr ? "Skor" : "Score",
            isTr ? "Kapsamıyla belgelenen / toplam" : "Documented within scope / total",
            isTr ? "Kısmi" : "Partial",
            isTr ? "Doğrulanmadı" : "Unverified",
          ],
          rows: top10.map((v) => [
            String(ranks.get(v.comp.id) ?? "—"),
            shortTitle(v.comp),
            scoreText(v),
            `${v.full}/${v.total}`,
            String(v.partial),
            String(v.unverified),
          ]),
        },
        {
          title: isTr ? "Kriter bazında kapsam ve resmî kaynak" : "Criterion scope and official source",
          headers: isTr ? ["Ürün", "Kriter", "Durum, kapsam ve kaynak"] : ["Product", "Criterion", "Status, scope and source"],
          rows: top10.flatMap((v) => v.criteria.map(({ feature, evidence }) => [
            shortTitle(v.comp), feature.name[dataLocale], procurementExportCell(evidence, dataLocale),
          ])),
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
          {top3VsHref ? (
            <Link href={top3VsHref} className="v3-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
              {isTr ? "Adayların tüm ürün kapsamını VS’de kıyasla →" : "Compare candidates’ full product scope in VS →"}
            </Link>
          ) : (
            <span className="muted" role="status" style={{ fontSize: "0.82rem" }}>{insufficientEvidence}</span>
          )}
          <button
            type="button"
            className="btn-primary"
            onClick={handleExportPocKit}
            style={{ cursor: "pointer", padding: "0.42rem 0.85rem", fontSize: "0.8rem" }}
          >
            {isTr ? "PoC Değerlendirme Seti (Excel)" : "PoC Evaluation Kit (Excel)"}
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={handleExportCsv}
            style={{ cursor: "pointer" }}
          >
            {isTr ? "Skor CSV İndir" : "Export Score CSV"}
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={handleExportPdf}
            style={{ cursor: "pointer" }}
          >
            {isTr ? "RFP Raporu (PDF)" : "RFP Brief (PDF)"}
          </button>
        </div>
      </div>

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
              className={`v5-jump-chip ${catScope === tpl.category ? "active" : ""}`}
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
            onChange={(e) => setCatScope(e.target.value as "all" | CapabilityCategory)}
          >
            <option value="all">{isTr ? "Tüm 80 Ürünü Puanla" : "Score All 80 Products"}</option>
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
              onClick={() => setSelectedIds([])}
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
            {filteredCatalog.slice(0, 80).map((sf) => {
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

          <p className="muted" style={{ fontSize: "0.82rem", marginBottom: "0.85rem" }}>
            {isTr
              ? "Ön skor, resmî belgelerin kapsadığı kısmı gösterir; PoC sonucu değildir. Belgelenen kriterler yalnızca belirtilen paket ve koşullar için geçerlidir. Kısmi destek ön skora yarım puan ekler."
              : "Screening scores reflect the scope of official documentation, not PoC results. Documented criteria apply only within the stated edition and conditions. Partial support adds half credit to the screening score."}
          </p>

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
                  ...shortlist.slice(0, 5).map((v) => ({
                    name: shortTitle(v.comp),
                    full: v.full,
                    partial: v.partial,
                    pct: v.score,
                  })),
                ]}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {rankedVendors.slice(0, 15).map((v) => (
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
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                      <span style={{ color: "var(--ink-muted)", marginRight: "0.4rem" }}>
                        {ranks.has(v.comp.id) ? `#${ranks.get(v.comp.id)}` : "—"}
                      </span>
                      <Link
                        href={`/compare/${getComparisonSlug(v.comp)}`}
                        style={{ textDecoration: "none", color: "var(--ink-primary)" }}
                      >
                        {shortTitle(v.comp)}
                      </Link>
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "var(--ink-secondary)", marginTop: "0.15rem" }}>
                      ✓ {v.full}/{v.total} {isTr ? "zorunlu kriter kapsamıyla belgelendi" : "mandatory criteria documented within scope"} · ◐ {v.partial}{" "}
                      {isTr ? "Kısmi" : "Partial"} · ? {v.unverified}{" "}
                      {isTr ? "Doğrulanmadı" : "Unverified"}
                    </div>
                    <details style={{ fontSize: "0.78rem", marginTop: "0.35rem" }}>
                      <summary>{isTr ? "Kriter kapsamı ve kaynaklar" : "Criterion scope and sources"}</summary>
                      <ul>
                        {v.criteria.map(({ feature, evidence }) => (
                          <li key={feature.id} style={{ marginTop: "0.3rem" }}>
                            <strong>{feature.name[dataLocale]}: {procurementStatus(evidence, dataLocale)}</strong>
                            {evidence.editorial && (
                              <div>
                                {procurementDescription(evidence, dataLocale)}{" "}
                                <a className="doc-link" href={evidence.editorial.vendor.url} target="_blank" rel="noopener noreferrer">
                                  {isTr ? "Üretici belgesi" : "Vendor documentation"}
                                </a>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className={`v9-comp-pct tier-${v.tier}`}>
                      {scoreText(v)}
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
