"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Check, FileText, Plus, Search } from "lucide-react";
import { COMPETITOR_PRODUCTS, CATEGORY_LABELS, M365_SKUS } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { openPrintableExecutiveBrief } from "@/lib/export-reports";
import CopyMarkdownButton from "@/components/CopyMarkdownButton";
import { useLocale } from "@/components/LocaleProvider";

// Use the same indicative USD catalog as Planner.
function listPrice(id: string) {
  const sku = M365_SKUS.find(item => item.id === id);
  if (!sku) throw new Error("Missing Stack SKU: " + id);
  return sku.listPriceUsd;
}
const LIST_M365_BP = listPrice("m365-bp");
const LIST_M365_E3 = listPrice("m365-e3");
const LIST_M365_E5 = listPrice("m365-e5");
const LIST_ADDON_DEFENDER = listPrice("defender-suite");
const LIST_ADDON_PURVIEW = listPrice("purview-suite");
const LIST_ADDON_TEAMS_PHONE = listPrice("teams-phone");
const LIST_ADDON_PBI_PRO = listPrice("power-bi-pro");

const FEATURED_STACK_IDS = [
  "crowdstrike-falcon",
  "sentinelone-singularity",
  "paloalto-cortex-xdr",
  "proofpoint-core-email",
  "mimecast-email-sec",
  "abnormal-email-security",
  "forcepoint-dlp",
  "symantec-dlp",
  "cyera-dspm",
  "okta-zscaler-stack",
  "paloalto-prisma-access",
  "netskope-one-sse",
  "veeam-m365",
  "rubrik-m365-backup",
  "zoom-workplace-phone",
  "slack-pro",
];

type PillarId = "defender" | "purview" | "voice" | "bi";

export default function StackOverlapWizardClient() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const [seats, setSeats] = useState<number>(500);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "crowdstrike-falcon",
    "proofpoint-core-email",
    "veeam-m365",
  ]);
  const [neededPillars, setNeededPillars] = useState<Record<PillarId, boolean>>({
    defender: true,
    purview: true,
    voice: false,
    bi: false,
  });
  const [search, setSearch] = useState("");
  const [clientOrg, setClientOrg] = useState("");

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePillar = (p: PillarId) => {
    setNeededPillars((prev) => ({ ...prev, [p]: !prev[p] }));
  };

  const selectedProducts = useMemo(
    () =>
      selectedIds
        .map((id) => COMPETITOR_PRODUCTS.find((c) => c.id === id))
        .filter((c): c is (typeof COMPETITOR_PRODUCTS)[number] => Boolean(c)),
    [selectedIds]
  );

  const visibleCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return FEATURED_STACK_IDS.map((id) =>
        COMPETITOR_PRODUCTS.find((c) => c.id === id)
      ).filter((c): c is (typeof COMPETITOR_PRODUCTS)[number] => Boolean(c));
    }
    return COMPETITOR_PRODUCTS.filter((c) =>
      `${c.productName} ${c.vendor} ${CATEGORY_LABELS[c.category].en} ${CATEGORY_LABELS[c.category].tr}`
        .toLowerCase()
        .includes(q)
    ).slice(0, 24);
  }, [search]);

  // Determine which M365 E5 pillars are already covered by kept 3rd-party tools
  const analysis = useMemo(() => {
    const overlapDefender = selectedProducts.filter((p) =>
      ["endpoint_security", "email_collab_security", "identity_zero_trust"].includes(p.category)
    );
    const overlapPurview = selectedProducts.filter((p) => p.category === "purview_data_security");
    const overlapVoice = selectedProducts.filter((p) => p.category === "voice_telephony");
    const overlapBi = selectedProducts.filter((p) => p.category === "workflow_esign_bi");
    const complementaryBackup = selectedProducts.filter((p) => p.category === "backup_continuity");

    // Calculate E3 + selective Add-ons needed for UNCOVERED pillars
    const addons: { labelTr: string; labelEn: string; usd: number }[] = [];
    if (neededPillars.defender && overlapDefender.length === 0) {
      addons.push({
        labelTr: "Microsoft Defender Suite Add-on",
        labelEn: "Microsoft Defender Suite Add-on",
        usd: LIST_ADDON_DEFENDER,
      });
    }
    if (neededPillars.purview && overlapPurview.length === 0) {
      addons.push({
        labelTr: "Microsoft Purview Suite Add-on",
        labelEn: "Microsoft Purview Suite Add-on",
        usd: LIST_ADDON_PURVIEW,
      });
    }
    if (neededPillars.voice && overlapVoice.length === 0) {
      addons.push({
        labelTr: "Microsoft Teams Phone Standard",
        labelEn: "Microsoft Teams Phone Standard",
        usd: LIST_ADDON_TEAMS_PHONE,
      });
    }
    if (neededPillars.bi && overlapBi.length === 0) {
      addons.push({
        labelTr: "Power BI Pro",
        labelEn: "Power BI Pro",
        usd: LIST_ADDON_PBI_PRO,
      });
    }

    const e3PlusAddonsPerSeat = LIST_M365_E3 + addons.reduce((s, a) => s + a.usd, 0);
    const isSmbEligible = seats <= 300;
    const bpPerSeat = isSmbEligible
      ? LIST_M365_BP +
        (neededPillars.purview && overlapPurview.length === 0 ? listPrice("purview-suite-bp") : 0) +
        (neededPillars.bi && overlapBi.length === 0 ? LIST_ADDON_PBI_PRO : 0) +
        (neededPillars.voice && overlapVoice.length === 0 ? LIST_ADDON_TEAMS_PHONE : 0)
      : Infinity;

    let recommendedPlanTr = "Microsoft 365 E3";
    let recommendedPlanEn = "Microsoft 365 E3";
    let recommendedPerSeat = e3PlusAddonsPerSeat;

    if (bpPerSeat < e3PlusAddonsPerSeat && bpPerSeat < LIST_M365_E5) {
      recommendedPlanTr = "Microsoft 365 Business Premium (≤300 koltuk)";
      recommendedPlanEn = "Microsoft 365 Business Premium (≤300 seats)";
      recommendedPerSeat = bpPerSeat;
    } else if (e3PlusAddonsPerSeat >= LIST_M365_E5) {
      recommendedPlanTr = "Microsoft 365 E5 (Tam Paket)";
      recommendedPlanEn = "Microsoft 365 E5 (Full Suite)";
      recommendedPerSeat = LIST_M365_E5;
    } else if (addons.length > 0) {
      recommendedPlanTr = `Microsoft 365 E3 + ${addons.map((a) => a.labelTr).join(" + ")}`;
      recommendedPlanEn = `Microsoft 365 E3 + ${addons.map((a) => a.labelEn).join(" + ")}`;
    }

    const annualE5 = seats * LIST_M365_E5 * 12;
    const annualRec = seats * recommendedPerSeat * 12;
    const annualSavingsVsE5 = Math.max(0, annualE5 - annualRec);
    const threeYearSavingsVsE5 = annualSavingsVsE5 * 3;

    return {
      overlapDefender,
      overlapPurview,
      overlapVoice,
      overlapBi,
      complementaryBackup,
      addons,
      recommendedPlanTr,
      recommendedPlanEn,
      recommendedPerSeat,
      annualE5,
      annualRec,
      annualSavingsVsE5,
      threeYearSavingsVsE5,
    };
  }, [selectedProducts, neededPillars, seats]);

  const vsHref =
    selectedIds.length >= 2
      ? `/vs?a=${encodeURIComponent(selectedIds[0])}&b=${encodeURIComponent(selectedIds[1])}${selectedIds[2] ? `&c=${encodeURIComponent(selectedIds[2])}` : ""}&m365=m365-e5`
      : "/vs";

  const fmtUsd = (n: number) => `$${n.toLocaleString("en-US")}`;

  const handlePdf = () => {
    openPrintableExecutiveBrief({
      title: isTr
        ? "Mevcut Güvenlik Stack'i & M365 Çakışma Analizi"
        : "Existing Security Stack & M365 Overlap Analysis",
      subtitle: `${seats.toLocaleString("en-US")} ${isTr ? "kullanıcı" : "seats"} · ${selectedProducts.length} ${isTr ? "seçili 3. parti ürün" : "selected 3rd-party products"}`,
      locale: dataLocale,
      preparedFor: clientOrg.trim() || undefined,
      kpis: [
        {
          label: isTr ? "Önerilen M365 Mimarisi" : "Recommended M365 Architecture",
          value: `${fmtUsd(analysis.recommendedPerSeat)}/u/mo`,
          sub: isTr ? analysis.recommendedPlanTr : analysis.recommendedPlanEn,
        },
        {
          label: isTr ? "1 Yıllık Tasarruf (E5'e kıyasla)" : "1-Year Savings vs Blind E5",
          value: fmtUsd(analysis.annualSavingsVsE5),
        },
        {
          label: isTr ? "3 Yıllık Tahmini Tasarruf" : "3-Year Projected Savings",
          value: fmtUsd(analysis.threeYearSavingsVsE5),
        },
      ],
      tables: [
        {
          title: isTr ? "Seçili 3. Parti Araçlar ve M365 Çakışma Durumu" : "Selected 3rd-Party Stack & M365 Overlap",
          headers: [
            isTr ? "Ürün" : "Product",
            isTr ? "Kategori" : "Category",
            isTr ? "M365 Etkisi" : "M365 Impact",
          ],
          rows: selectedProducts.map((p) => [
            p.productName,
            CATEGORY_LABELS[p.category][dataLocale],
            p.category === "backup_continuity"
              ? isTr
                ? "Tamamlayıcı (M365 E5 kapsamaz)"
                : "Complementary (not covered by M365 E5)"
              : isTr
              ? "M365 E5 sütunuyla çakışır → E3 + seçmeli Add-on önerilir"
              : "Overlaps M365 E5 pillar → E3 + selective Add-on avoids double-spend",
          ]),
        },
      ],
    });
  };

  const savingsPct =
    analysis.annualE5 > 0
      ? Math.max(0, Math.round((analysis.annualSavingsVsE5 / analysis.annualE5) * 100))
      : 0;
  const recBarPct =
    analysis.annualE5 > 0
      ? Math.max(10, Math.min(100, Math.round((analysis.annualRec / analysis.annualE5) * 100)))
      : 100;
  const threeYearE5 = analysis.annualE5 * 3;
  const threeYearRec = analysis.annualRec * 3;
  const fmtCompact = (n: number) =>
    n >= 1_000_000
      ? `$${(n / 1_000_000).toFixed(2)}M`
      : n >= 1000
      ? `$${(n / 1000).toFixed(1)}k`
      : fmtUsd(n);

  return (
    <main className="page-shell" style={{ maxWidth: "1240px", margin: "0 auto", padding: "1.4rem 1rem 3rem" }}>
      {/* Compact Executive Header (Stitch-inspired) */}
      <section
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ maxWidth: "740px" }}>
          <div
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              color: "var(--accent-primary)",
              marginBottom: "0.3rem",
            }}
          >
            {isTr ? "Kurumsal TCO & Lisans Konsolidasyonu" : "Executive TCO & License Consolidation"}
          </div>
          <h1 style={{ margin: "0 0 0.4rem", fontSize: "clamp(1.38rem, 2.2vw, 1.72rem)", letterSpacing: "-0.02em" }}>
            {isTr
              ? "Güvenlik Stack Çakışma & Tasarruf Özeti"
              : "Executive Savings & Stack Overlap Summary"}
          </h1>
          <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: "0.88rem", lineHeight: 1.5 }}>
            {isTr
              ? "Tuttuğunuz 3. parti güvenlik ve yedekleme ürünlerini seçin; çift lisans ödemesi yapmadan 1 yıllık ve 3 yıllık Microsoft 365 konsolidasyon tasarrufunu anında modelleyin."
              : "Select your active third-party security and backup tools to model 1-year and 3-year Microsoft 365 consolidation savings without double-spend."}
          </p>
        </div>

        <div
          className="v12-tabular"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            padding: "0.45rem 0.85rem",
            borderRadius: "999px",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            fontSize: "0.78rem",
            fontWeight: 600,
            color: "var(--ink-primary)",
          }}
        >
          <Building2 size={14} strokeWidth={2} style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
          <span>
            {seats.toLocaleString("en-US")} {isTr ? "Koltuk · Ticari Liste" : "Total Seats · Commercial List"}
          </span>
        </div>
      </section>

      {/* 2-Column Bento Layout (7 cols left / 5 cols sticky CFO scorecard right) */}
      <div className="v12-bento-grid">
        {/* Left Column: 3 Bento Cards */}
        <div className="v12-bento-left">
          {/* Bento Card 1: Seat Profile & Required M365 Pillars */}
          <section className="panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.9rem" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "0.96rem", fontWeight: 700 }}>
                  1. {isTr ? "Hedef Microsoft 365 Mimarisi & Koltuk Profili" : "Target Microsoft 365 Architecture & Seats"}
                </h2>
                <p style={{ margin: "0.18rem 0 0", fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {isTr ? "Kullanıcı sayısını ve ihtiyacınız olan M365 sütunlarını seçin" : "Configure seat count and required M365 security/productivity pillars"}
                </p>
              </div>
              <span
                className="v12-tabular"
                style={{
                  fontSize: "0.74rem",
                  fontFamily: "var(--font-mono), monospace",
                  color: "var(--ink-muted)",
                }}
              >
                {fmtUsd(analysis.recommendedPerSeat)}/{isTr ? "ay" : "mo"} vs E5 ({fmtUsd(LIST_M365_E5)})
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.9rem", flexWrap: "wrap" }}>
              <label htmlFor="stack-seats" style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--ink-secondary)" }}>
                {isTr ? "Kullanıcı:" : "Seats:"}
              </label>
              <input
                id="stack-seats"
                type="number"
                min={10}
                max={100000}
                step={50}
                value={seats}
                onChange={(e) => setSeats(Math.max(1, Math.trunc(Number(e.target.value)) || 1))}
                className="v12-tabular"
                style={{
                  width: "110px",
                  padding: "0.36rem 0.55rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-subtle)",
                  color: "var(--ink-primary)",
                  fontWeight: 700,
                  fontSize: "0.84rem",
                }}
              />
              {[150, 500, 1500, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`v3-pill v12-tabular ${seats === preset ? "active" : ""}`}
                  style={{ cursor: "pointer", fontSize: "0.74rem" }}
                  onClick={() => setSeats(preset)}
                >
                  {preset.toLocaleString("en-US")}
                </button>
              ))}
            </div>

            <div className="v12-kpi-mini-grid" style={{ marginBottom: "0.9rem" }}>
              <div style={{ padding: "0.7rem 0.8rem", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--ink-muted)" }}>
                  {isTr ? "Önerilen Taban" : "Recommended Base"}
                </div>
                <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "var(--ink-primary)", marginTop: "0.2rem" }}>
                  {seats <= 300 && analysis.recommendedPerSeat <= LIST_M365_BP ? "Business Premium" : "M365 E3 / E5"}
                </div>
                <div className="v12-tabular" style={{ fontSize: "0.72rem", color: "var(--accent-primary)", fontFamily: "var(--font-mono), monospace", marginTop: "0.15rem" }}>
                  {fmtUsd(analysis.recommendedPerSeat)}/{isTr ? "kullanıcı" : "user"}
                </div>
              </div>
              <div style={{ padding: "0.7rem 0.8rem", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--ink-muted)" }}>
                  {isTr ? "Çakışan 3. Parti" : "Overlapping Tools"}
                </div>
                <div className="v12-tabular" style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--ink-primary)", marginTop: "0.15rem" }}>
                  {selectedProducts.length - analysis.complementaryBackup.length}
                </div>
                <div style={{ fontSize: "0.71rem", color: "var(--ink-muted)" }}>
                  {isTr ? "E5 çift ödeme önlenir" : "Avoids E5 double-spend"}
                </div>
              </div>
              <div style={{ padding: "0.7rem 0.8rem", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--ink-muted)" }}>
                  {isTr ? "Tamamlayıcı (Backup)" : "Complementary"}
                </div>
                <div className="v12-tabular" style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--ink-primary)", marginTop: "0.15rem" }}>
                  {analysis.complementaryBackup.length}
                </div>
                <div style={{ fontSize: "0.71rem", color: "var(--ink-muted)" }}>
                  {isTr ? "E5 kapsamı dışında" : "Outside M365 E5 scope"}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.42rem" }}>
              {(
                [
                  { id: "defender", tr: "EDR / E-Posta / Kimlik Güvenliği", en: "EDR / Email / Identity Security" },
                  { id: "purview", tr: "Purview DLP & Uyumluluk", en: "Purview DLP & Compliance" },
                  { id: "voice", tr: "Teams Phone (Bulut Santral)", en: "Teams Phone (Cloud PBX)" },
                  { id: "bi", tr: "Power BI Pro", en: "Power BI Pro" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={neededPillars[p.id]}
                  className={`v3-pill ${neededPillars[p.id] ? "active" : ""}`}
                  style={{ cursor: "pointer", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                  onClick={() => togglePillar(p.id)}
                >
                  {neededPillars[p.id] ? (
                    <Check size={12} strokeWidth={2.3} aria-hidden="true" />
                  ) : (
                    <Plus size={12} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{isTr ? p.tr : p.en}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Bento Card 2: Interactive 3rd-Party Stack Selector */}
          <section className="panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "0.96rem", fontWeight: 700 }}>
                  2. {isTr ? "Kurumda Tuttuğunuz 3. Parti Araçlar" : "Active Third-Party Stack to Keep"}
                </h2>
                <p style={{ margin: "0.18rem 0 0", fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {isTr
                    ? "Mevcut üreticileri açıp kapatın; sağdaki CFO kartı anında güncellenir"
                    : "Toggle vendors in your renewal pipeline to recalculate M365 overlap & TCO live"}
                </p>
              </div>
              <span
                className="v12-tabular"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0.2rem 0.6rem",
                  borderRadius: "999px",
                  background: "var(--accent-soft)",
                  color: "var(--accent-ink)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                }}
              >
                {selectedIds.length} {isTr ? "araç seçili" : "tools selected"}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.42rem 0.7rem",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-subtle)",
                marginBottom: "0.8rem",
              }}
            >
              <Search size={14} strokeWidth={2} style={{ color: "var(--ink-muted)", flexShrink: 0 }} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isTr
                    ? `${COMPETITOR_PRODUCTS.length} ürün içinde ara (CrowdStrike, Forcepoint, Veeam...)`
                    : `Search ${COMPETITOR_PRODUCTS.length} products (CrowdStrike, Forcepoint, Veeam...)`
                }
                style={{
                  flex: 1,
                  border: "none",
                  background: "transparent",
                  color: "var(--ink-primary)",
                  fontSize: "0.82rem",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.42rem" }}>
              {visibleCatalog.map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    className={`v3-pill ${active ? "active" : ""}`}
                    style={{ cursor: "pointer", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                    onClick={() => toggleProduct(c.id)}
                  >
                    {active ? (
                      <Check size={12} strokeWidth={2.3} aria-hidden="true" />
                    ) : (
                      <Plus size={12} strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{c.vendor}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bento Card 3: Vendor Overlap Mapping Table (Stitch-inspired) */}
          <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
            <div
              style={{
                padding: "0.95rem 1.2rem",
                borderBottom: "1px solid var(--border-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "0.94rem", fontWeight: 700 }}>
                3. {isTr ? "Seçili Stack & M365 Çakışma Eşleşmesi" : "Selected Stack & M365 Overlap Mapping"}
              </h2>
              <span style={{ fontSize: "0.73rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                {isTr ? "Resmi M365 E3/E5 kapsam eşleşmesi" : "Official M365 E3/E5 pillar mapping"}
              </span>
            </div>

            <div className="matrix-scroll">
              <table className="matrix-table" style={{ margin: 0 }}>
                <thead>
                  <tr>
                    <th>{isTr ? "Seçili Ürün" : "Selected Product"}</th>
                    <th>{isTr ? "Kategori" : "Category"}</th>
                    <th>{isTr ? "M365 İlişkisi" : "M365 Relationship"}</th>
                    <th style={{ textAlign: "right" }}>{isTr ? "İncele" : "Inspect"}</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: "center", padding: "1.2rem", color: "var(--ink-muted)", fontSize: "0.82rem" }}>
                        {isTr
                          ? "Tasarruf modellemek için yukarıdan en az bir 3. parti araç seçin."
                          : "Select at least one third-party tool above to model M365 overlap."}
                      </td>
                    </tr>
                  ) : (
                    selectedProducts.map((p) => {
                      const isBackup = p.category === "backup_continuity";
                      return (
                        <tr key={p.id}>
                          <td>
                            <strong style={{ fontSize: "0.82rem" }}>{p.productName}</strong>
                          </td>
                          <td style={{ fontSize: "0.77rem", color: "var(--ink-secondary)" }}>
                            {CATEGORY_LABELS[p.category][dataLocale]}
                          </td>
                          <td>
                            <span className={`status-tag ${isBackup ? "partial" : "full"}`}>
                              {isBackup
                                ? isTr
                                  ? "Tamamlayıcı (Ayrı)"
                                  : "Complementary"
                                : isTr
                                ? "E5 ile Çakışır"
                                : "Overlaps E5 Pillar"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <Link
                              href={`/compare/${getComparisonSlug(p)}`}
                              className="doc-link"
                              style={{ fontSize: "0.76rem", whiteSpace: "nowrap" }}
                            >
                              {isTr ? "Detay →" : "Compare →"}
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky CFO Savings Scorecard (5 cols) */}
        <aside className="v12-bento-sticky">
          <section className="panel" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            {/* Scorecard Header & Primary Metric */}
            <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.45rem" }}>
                <span
                  style={{
                    fontSize: "0.71rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: "var(--ink-muted)",
                  }}
                >
                  {isTr ? "CFO Tasarruf Skorkartı" : "CFO Savings Scorecard"}
                </span>
                <span
                  className="v12-tabular"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "0.18rem 0.55rem",
                    borderRadius: "999px",
                    background: "var(--emerald-bg)",
                    color: "var(--emerald-ink)",
                    border: "1px solid var(--emerald-border)",
                    fontSize: "0.71rem",
                    fontWeight: 700,
                  }}
                >
                  {savingsPct}% {isTr ? "M365 Tasarrufu" : "M365 Reduction"}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem", flexWrap: "wrap" }}>
                <span
                  className="v12-tabular"
                  style={{
                    fontSize: "2rem",
                    fontWeight: 800,
                    letterSpacing: "-0.03em",
                    color: "var(--ink-primary)",
                    lineHeight: 1.1,
                  }}
                >
                  {fmtUsd(analysis.annualSavingsVsE5)}
                </span>
                <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {isTr ? "/ yıl net M365 tasarrufu" : "/ year net M365 savings"}
                </span>
              </div>

              <div className="v12-tabular" style={{ fontSize: "0.78rem", color: "var(--emerald-ink)", fontWeight: 600, marginTop: "0.35rem" }}>
                {fmtUsd(analysis.threeYearSavingsVsE5)}{" "}
                {isTr ? "3 yıllık kümülatif tasarruf (E5'e kıyasla)" : "cumulative 3-year savings vs blind E5"}
              </div>
            </div>

            <p>{isTr ? "E5 liste fiyatı ile karşılaştırma. Üçüncü taraf ücretleri hariçtir. Kategori çakışması işlev eşdeğerliğini kanıtlamaz." : "Compared with E5 list pricing. Third-party fees excluded. Category overlap does not prove feature parity."}</p>
            {/* Minimalist 1-Year vs 3-Year TCO Comparison */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ink-primary)" }}>
                  {isTr ? "1 Yıllık vs 3 Yıllık M365 Maliyeti" : "1-Year vs 3-Year M365 Spend"}
                </span>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem", fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.28rem" }}>
                    <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: "var(--ink-muted)", display: "inline-block" }} />
                    {isTr ? "Kör E5" : "Blind E5"}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.28rem", color: "var(--ink-primary)", fontWeight: 600 }}>
                    <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: "var(--accent-primary)", display: "inline-block" }} />
                    {isTr ? "Önerilen" : "Optimal"}
                  </span>
                </div>
              </div>

              {/* 1-Year Horizon */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.32rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.73rem" }}>
                  <span style={{ color: "var(--ink-muted)", fontWeight: 600 }}>{isTr ? "1 Yıllık Ufuk" : "1-Year Horizon"}</span>
                  <span className="v12-tabular" style={{ fontFamily: "var(--font-mono), monospace", color: "var(--emerald-ink)", fontWeight: 700 }}>
                    -{fmtUsd(analysis.annualSavingsVsE5)}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div className="v12-cfo-bar-track">
                    <div className="v12-cfo-bar-fill" style={{ width: "100%", background: "var(--ink-muted)", opacity: 0.45 }} />
                  </div>
                  <span className="v12-tabular" style={{ width: "62px", textAlign: "right", fontSize: "0.72rem", fontFamily: "var(--font-mono), monospace", color: "var(--ink-muted)" }}>
                    {fmtCompact(analysis.annualE5)}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div className="v12-cfo-bar-track">
                    <div className="v12-cfo-bar-fill" style={{ width: `${recBarPct}%`, background: "var(--accent-primary)" }} />
                  </div>
                  <span className="v12-tabular" style={{ width: "62px", textAlign: "right", fontSize: "0.72rem", fontFamily: "var(--font-mono), monospace", color: "var(--ink-primary)", fontWeight: 700 }}>
                    {fmtCompact(analysis.annualRec)}
                  </span>
                </div>
              </div>

              {/* 3-Year Horizon */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.32rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.73rem" }}>
                  <span style={{ color: "var(--ink-muted)", fontWeight: 600 }}>{isTr ? "3 Yıllık Ufuk" : "3-Year Horizon"}</span>
                  <span className="v12-tabular" style={{ fontFamily: "var(--font-mono), monospace", color: "var(--emerald-ink)", fontWeight: 700 }}>
                    -{fmtUsd(analysis.threeYearSavingsVsE5)}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div className="v12-cfo-bar-track">
                    <div className="v12-cfo-bar-fill" style={{ width: "100%", background: "var(--ink-muted)", opacity: 0.45 }} />
                  </div>
                  <span className="v12-tabular" style={{ width: "62px", textAlign: "right", fontSize: "0.72rem", fontFamily: "var(--font-mono), monospace", color: "var(--ink-muted)" }}>
                    {fmtCompact(threeYearE5)}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div className="v12-cfo-bar-track">
                    <div className="v12-cfo-bar-fill" style={{ width: `${recBarPct}%`, background: "var(--accent-primary)" }} />
                  </div>
                  <span className="v12-tabular" style={{ width: "62px", textAlign: "right", fontSize: "0.72rem", fontFamily: "var(--font-mono), monospace", color: "var(--ink-primary)", fontWeight: 700 }}>
                    {fmtCompact(threeYearRec)}
                  </span>
                </div>
              </div>
            </div>

            {/* CFO Summary Breakdown */}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "0.9rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.79rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <span style={{ color: "var(--ink-muted)" }}>{isTr ? "Önerilen Mimari" : "Recommended Plan"}</span>
                <strong style={{ textAlign: "right", color: "var(--ink-primary)" }}>
                  {isTr ? analysis.recommendedPlanTr : analysis.recommendedPlanEn}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <span style={{ color: "var(--ink-muted)" }}>{isTr ? "Yıllık M365 Liste Bütçesi" : "Target M365 Annual Spend"}</span>
                <strong className="v12-tabular" style={{ fontFamily: "var(--font-mono), monospace" }}>
                  {fmtUsd(analysis.annualRec)} / {isTr ? "yıl" : "yr"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <span style={{ color: "var(--ink-muted)" }}>{isTr ? "Kör E5 Yıllık Bütçesi" : "Blind M365 E5 Annual Spend"}</span>
                <span className="v12-tabular" style={{ fontFamily: "var(--font-mono), monospace", color: "var(--ink-secondary)" }}>
                  {fmtUsd(analysis.annualE5)} / {isTr ? "yıl" : "yr"}
                </span>
              </div>
            </div>

            {/* White-label Client Name + PDF / Markdown Actions */}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "0.9rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              <input
                type="text"
                value={clientOrg}
                onChange={(e) => setClientOrg(e.target.value)}
                maxLength={64}
                placeholder={isTr ? "Hazırlanan Kurum Adı (PDF başlığı için opsiyonel)" : "Prepared for Client Org (optional PDF header)"}
                style={{
                  width: "100%",
                  padding: "0.45rem 0.68rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-subtle)",
                  color: "var(--ink-primary)",
                  fontSize: "0.78rem",
                }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="v3-pill active"
                  style={{ cursor: "pointer", justifyContent: "center", display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.48rem 0.7rem" }}
                  onClick={handlePdf}
                >
                  <FileText size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{isTr ? "PDF Raporu" : "Export PDF"}</span>
                </button>
                <CopyMarkdownButton
                  isTr={isTr}
                  labelTr="Markdown Kopyala"
                  labelEn="Copy Markdown"
                  buildMarkdown={() =>
                    [
                      `# Capagraph Stack Overlap & M365 Recommendation`,
                      `- Seats: ${seats}`,
                      `- Kept 3rd-Party Stack: ${selectedProducts.map((p) => p.productName).join(", ") || "None"}`,
                      `- Recommended M365 Plan: **${analysis.recommendedPlanEn}** (${fmtUsd(analysis.recommendedPerSeat)}/user/mo)`,
                      `- 1-Year Savings vs Blind M365 E5: **${fmtUsd(analysis.annualSavingsVsE5)}** (${savingsPct}%)`,
                      `- 3-Year Savings vs Blind M365 E5: **${fmtUsd(analysis.threeYearSavingsVsE5)}**`,
                      `- Source: https://capagraph.com/stack`,
                    ].join("\n")
                  }
                />
              </div>
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.2rem" }}>
                <Link
                  href={vsHref}
                  className="doc-link"
                  style={{ fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "0.22rem" }}
                >
                  <span>{isTr ? "Seçilenleri /vs'de Kıyasla" : "Compare Selected in /vs"}</span>
                  <ArrowRight size={12} strokeWidth={2} aria-hidden="true" />
                </Link>
                <span style={{ color: "var(--border-strong)" }}>·</span>
                <Link
                  href={"/planner?" + new URLSearchParams({ seats: String(seats), keep: selectedIds.join(",") })}
                  className="doc-link"
                  style={{ fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "0.22rem" }}
                >
                  <span>{isTr ? "Kişi sayısı ve ürünleri planlayıcıya aktar" : "Transfer seats and products to Planner"}</span>
                  <ArrowRight size={12} strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
