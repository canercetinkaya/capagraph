"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AudienceLens,
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  Locale,
  RELATIONSHIP_LABELS,
  SCENARIO_PRESETS,
  WorkforcePersona,
} from "@/data/catalog";
import { AgreementMode, runDeterministicOptimizer } from "@/lib/optimizer";
import CapabilityMatrixView from "./CapabilityMatrixView";
import OfficialCatalogExplorerView from "./OfficialCatalogExplorerView";
import OfficialSyncAndMcpView from "./OfficialSyncAndMcpView";
import PartnerPortfolioAndGraphView from "./PartnerPortfolioAndGraphView";
import SourceGroundedAdvisorView from "./SourceGroundedAdvisorView";

type ActiveTab =
  | "optimizer"
  | "advisor"
  | "graph_portfolio"
  | "matrix"
  | "official_catalog"
  | "learn"
  | "mcp";

interface SavedScenarioRecord {
  id: string;
  label: string;
  savedAt: string;
  agreementMode: AgreementMode;
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
}

const STORAGE_KEY = "capagraph_saved_scenarios_v1";

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
}

export default function LicensingWorkbench() {
  const defaultPreset = SCENARIO_PRESETS[0];

  const [locale, setLocale] = useState<Locale>("tr");
  const [activeTab, setActiveTab] = useState<ActiveTab>("optimizer");
  const [lens, setLens] = useState<AudienceLens>("architect");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [agreementMode, setAgreementMode] = useState<AgreementMode>("ea_enterprise");
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState<boolean>(false);

  const [personas, setPersonas] = useState<WorkforcePersona[]>(defaultPreset.personas);
  const [competitorSelections, setCompetitorSelections] = useState<
    Record<string, CompetitorAction>
  >(defaultPreset.competitorSelections);
  const [requiredCapabilities, setRequiredCapabilities] = useState<string[]>(
    defaultPreset.requiredCapabilities
  );
  const [privatePriceOverrides, setPrivatePriceOverrides] = useState<Record<string, number>>({});

  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioRecord[]>([]);
  const [scenarioTitleInput, setScenarioTitleInput] = useState<string>("");

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSavedScenarios(parsed);
        }
      } catch {}

      const params = new URLSearchParams(window.location.search);
      const focusComp = params.get("focus");
      const encodedScenario = params.get("scenario");

      if (encodedScenario) {
        try {
          const jsonStr = decodeURIComponent(escape(window.atob(encodedScenario)));
          const payload = JSON.parse(jsonStr);
          if (Array.isArray(payload.p) && payload.c && Array.isArray(payload.r)) {
            setSelectedPresetId("shared");
            setPersonas(payload.p);
            setCompetitorSelections(payload.c);
            setRequiredCapabilities(payload.r);
            if (
              payload.m === "csp_hybrid_cap" ||
              payload.m === "ea_enterprise" ||
              payload.m === "milp_global_optimal"
            ) {
              setAgreementMode(payload.m);
            }
          }
        } catch {}
      } else if (focusComp && COMPETITOR_PRODUCTS.some((c) => c.id === focusComp)) {
        const comp = COMPETITOR_PRODUCTS.find((c) => c.id === focusComp)!;
        const action: CompetitorAction =
          comp.relationship === "fills_native_gap" ||
          comp.relationship === "integrates_enhances"
            ? "keep"
            : "migrate";
        setSelectedPresetId("custom");
        setCompetitorSelections((prev) => ({ ...prev, [focusComp]: action }));
      }
    });
  }, []);

  const result = useMemo(
    () =>
      runDeterministicOptimizer({
        personas,
        competitorSelections,
        requiredCapabilities,
        agreementMode,
        privatePriceOverrides,
      }),
    [personas, competitorSelections, requiredCapabilities, agreementMode, privatePriceOverrides]
  );

  function saveCurrentScenario() {
    const label =
      scenarioTitleInput.trim() ||
      `${locale === "tr" ? "Müşteri Senaryosu" : "Client Scenario"} (${result.totalSeats} seats)`;
    const nextItem: SavedScenarioRecord = {
      id: `sc-${Date.now()}`,
      label,
      savedAt: new Date().toISOString().slice(0, 10),
      agreementMode,
      personas,
      competitorSelections,
      requiredCapabilities,
    };
    const updated = [nextItem, ...savedScenarios].slice(0, 15);
    setSavedScenarios(updated);
    setScenarioTitleInput("");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }

  function loadSavedScenario(id: string) {
    const found = savedScenarios.find((s) => s.id === id);
    if (!found) return;
    setSelectedPresetId("saved");
    setAgreementMode(found.agreementMode);
    setPersonas(found.personas);
    setCompetitorSelections(found.competitorSelections);
    setRequiredCapabilities(found.requiredCapabilities);
  }

  function copyShareableScenarioLink() {
    // Privacy-by-design: privatePriceOverrides are NEVER included in shared URLs
    const compact = {
      m: agreementMode,
      p: personas,
      c: competitorSelections,
      r: requiredCapabilities,
    };
    const encoded = window.btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    const shareUrl = `${window.location.origin}/?scenario=${encodeURIComponent(encoded)}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedShareUrl(true);
    setTimeout(() => setCopiedShareUrl(false), 2500);
  }

  function loadPreset(presetId: string) {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setPersonas(found.personas.map((p) => ({ ...p, name: { ...p.name } })));
    setCompetitorSelections({ ...found.competitorSelections });
    setRequiredCapabilities([...found.requiredCapabilities]);
    if (presetId === "partner-coexistence-pitch") {
      setAgreementMode("csp_hybrid_cap");
      setLens("partner_pitch");
    } else {
      setAgreementMode("ea_enterprise");
    }
  }

  function updatePersona(index: number, patch: Partial<WorkforcePersona>) {
    setSelectedPresetId("custom");
    setPersonas((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  function addPersona() {
    setSelectedPresetId("custom");
    setPersonas((prev) => [
      ...prev,
      {
        id: `p-custom-${Date.now()}`,
        name: {
          tr: `Yeni Çalışan Profili ${prev.length + 1}`,
          en: `Custom Workforce Persona ${prev.length + 1}`,
        },
        seats: 100,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: true,
      },
    ]);
  }

  function removePersona(index: number) {
    if (personas.length <= 1) return;
    setSelectedPresetId("custom");
    setPersonas((prev) => prev.filter((_, idx) => idx !== index));
  }

  function setCompetitorAction(compId: string, action: CompetitorAction) {
    setSelectedPresetId("custom");
    setCompetitorSelections((prev) => ({ ...prev, [compId]: action }));
  }

  function toggleCapability(capId: string) {
    setSelectedPresetId("custom");
    setRequiredCapabilities((prev) =>
      prev.includes(capId) ? prev.filter((id) => id !== capId) : [...prev, capId]
    );
  }

  function copyPartnerExecutiveBrief() {
    const lines = [
      locale === "tr"
        ? `=== CAPAGRAPH (capagraph.com) — KAYNAK DOĞRULAMALI MİMARİ & TCO ÖZETİ (${result.totalSeats} Kullanıcı) ===`
        : `=== CAPAGRAPH (capagraph.com) — SOURCE-VERIFIED ARCHITECTURE & TCO BRIEF (${result.totalSeats} Seats) ===`,
      "",
      ...result.prescriptions.map(
        (p) =>
          `• ${p.personaName[locale]} (${p.totalSeats}): ` +
          p.slices
            .map(
              (s) =>
                `${s.seats}x ${s.baseSku.name}${
                  s.addons.length ? " + " + s.addons.map((a) => a.shortName).join(" + ") : ""
                } ($${s.unitMonthlyUsd}/u)`
            )
            .join("; ")
      ),
      "",
      `${
        locale === "tr" ? "Optimum Aylık Lisans Toplamı" : "Optimal Monthly Licensing Spend"
      }: ${formatUsd(result.optimalM365MonthlyUsd)}/mo`,
      `${
        locale === "tr"
          ? "Yıllık Konsolidasyon + Aşırı Lisanslama Tasarrufu"
          : "Annual Consolidation + Right-Sizing Savings"
      }: ${formatUsd(
        Math.max(0, result.savingsVsBlanketE5AnnualUsd) + result.retiredThirdPartySavingsAnnualUsd
      )}/yr`,
      "",
      ...result.overlapFindings.map(
        (f) => `- ${f.vendorAndProduct}: ${f.partnerPitchBrief[locale]} (${f.officialUrl})`
      ),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2500);
  }

  return (
    <div>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <span className="brand-mark">
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </span>
            <span className="brand-edition">
              {locale === "tr"
                ? "capagraph.com · Bağımsız Yetenek Grafiği & Lisans Karar Zekâsı"
                : "capagraph.com · Independent Capability Graph & Licensing Intelligence"}
            </span>
          </div>

          <div className="header-controls">
            <nav className="nav-tabs" aria-label="Workspace navigation">
              <button
                id="tab-optimizer"
                type="button"
                className={`nav-tab ${activeTab === "optimizer" ? "active" : ""}`}
                onClick={() => setActiveTab("optimizer")}
              >
                {locale === "tr" ? "1. Karar & TCO Motoru" : "1. Decision & TCO Engine"}
              </button>
              <button
                id="tab-advisor"
                type="button"
                className={`nav-tab ${activeTab === "advisor" ? "active" : ""}`}
                onClick={() => setActiveTab("advisor")}
              >
                {locale === "tr" ? "2. Doğal Dil & MILP Danışmanı" : "2. AI & MILP Advisor"}
              </button>
              <button
                id="tab-graph-portfolio"
                type="button"
                className={`nav-tab ${activeTab === "graph_portfolio" ? "active" : ""}`}
                onClick={() => setActiveTab("graph_portfolio")}
              >
                {locale === "tr" ? "3. Graph Keşfi & CSP Portföy" : "3. Graph Audit & CSP Hub"}
              </button>
              <button
                id="tab-matrix"
                type="button"
                className={`nav-tab ${activeTab === "matrix" ? "active" : ""}`}
                onClick={() => setActiveTab("matrix")}
              >
                {locale === "tr" ? "4. Ekosistem Matrisi" : "4. Ecosystem Matrix"}
              </button>
              <button
                id="tab-official-catalog"
                type="button"
                className={`nav-tab ${activeTab === "official_catalog" ? "active" : ""}`}
                onClick={() => setActiveTab("official_catalog")}
              >
                {locale === "tr"
                  ? "5. Ontoloji v1 & 620 SKU"
                  : "5. Ontology v1 & 620 SKUs"}
              </button>
              <button
                id="tab-learn"
                type="button"
                className={`nav-tab ${activeTab === "learn" ? "active" : ""}`}
                onClick={() => setActiveTab("learn")}
              >
                {locale === "tr" ? "6. Resmi Veri İzleme" : "6. Official Doc Watch"}
              </button>
              <button
                id="tab-mcp"
                type="button"
                className={`nav-tab ${activeTab === "mcp" ? "active" : ""}`}
                onClick={() => setActiveTab("mcp")}
              >
                {locale === "tr" ? "7. MCP & Azure IaC" : "7. MCP & Azure IaC"}
              </button>
            </nav>

            <Link
              id="nav-compare-index"
              href="/compare"
              className="btn-secondary"
              style={{
                textDecoration: "none",
                fontSize: "0.78rem",
                padding: "0.38rem 0.72rem",
                whiteSpace: "nowrap",
              }}
            >
              {locale === "tr" ? "Karşılaştırma Dizini (24+)" : "Compare Index (24+)"}
            </Link>

            <div className="lang-switch" role="group" aria-label="Language switch">
              <button
                id="lang-tr"
                type="button"
                className={`lang-btn ${locale === "tr" ? "active" : ""}`}
                onClick={() => setLocale("tr")}
              >
                TR
              </button>
              <button
                id="lang-en"
                type="button"
                className={`lang-btn ${locale === "en" ? "active" : ""}`}
                onClick={() => setLocale("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main-shell">
        <div className="print-only-header">
          <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>
            Capagraph (capagraph.com) —{" "}
            {locale === "tr"
              ? "Kaynak Doğrulamalı Kurumsal Lisans & Mimari Teklif Özeti"
              : "Source-Verified Enterprise Licensing & Architecture Proposal"}
          </div>
          <div style={{ fontSize: "0.85rem", marginTop: "0.25rem", color: "#334155" }}>
            {locale === "tr" ? "Toplam Kapsam" : "Total Scope"}: {result.totalSeats}{" "}
            {locale === "tr" ? "Kullanıcı" : "Seats"} ·{" "}
            {agreementMode === "milp_global_optimal"
              ? result.milpCertificate?.selectedRegimeLabel[locale] || "MILP Global Optimal"
              : agreementMode === "ea_enterprise"
                ? "Enterprise Agreement (EA / MCA-E)"
                : "CSP / Hybrid 300-Seat Business Cap"}
          </div>
        </div>

        <div className="hero-banner">
          <div className="hero-copy">
            <h1>
              {locale === "tr"
                ? "Microsoft 365 ve Küresel Yazılım Ekosistemi İçin Tek Doğru Resmi Karar Platformu"
                : "The Official Decision & Licensing Engine Across Microsoft 365 and 100s of Ecosystem Tools"}
            </h1>
            <p>
              {locale === "tr"
                ? "Müşteriler, satış ekipleri, çözüm mimarları ve hem Microsoft hem 3. parti ISV partnerları için; iletişimden siber güvenliğe, yedeklemeden iş zekasına kadar tüm ürünleri resmi kaynaklarla kıyaslayın, konsolide edin veya birlikte kurgulayın."
                : "Built for IT buyers, sales teams, architects, and both Microsoft & 3rd-party ISV partners—compare, consolidate, or co-architect across collaboration, voice, backup, UEM, BI, security, and AI."}
            </p>
          </div>

          {/* 3-Role Audience Lens Switcher */}
          <div>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "var(--ink-secondary)",
                marginBottom: "0.35rem",
              }}
            >
              {locale === "tr" ? "KULLANICI BAKIŞ AÇISI (ROL MODU):" : "AUDIENCE VIEW MODE:"}
            </div>
            <div className="nav-tabs" role="group" aria-label="Audience lens">
              <button
                id="lens-architect"
                type="button"
                className={`nav-tab ${lens === "architect" ? "active" : ""}`}
                onClick={() => setLens("architect")}
              >
                {locale === "tr" ? "Teknik Mimar" : "Architect"}
              </button>
              <button
                id="lens-sales"
                type="button"
                className={`nav-tab ${lens === "sales_cfo" ? "active" : ""}`}
                onClick={() => setLens("sales_cfo")}
              >
                {locale === "tr" ? "Satış & CFO (TCO)" : "Sales & CFO"}
              </button>
              <button
                id="lens-partner"
                type="button"
                className={`nav-tab ${lens === "partner_pitch" ? "active" : ""}`}
                onClick={() => setLens("partner_pitch")}
              >
                {locale === "tr" ? "Partner Sunum Modu" : "Partner Pitch"}
              </button>
            </div>
          </div>
        </div>

        {activeTab === "optimizer" && (
          <>
            <div className="preset-strip" role="region" aria-label="Scenario presets">
              {SCENARIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  id={`preset-${preset.id}`}
                  type="button"
                  className={`preset-btn ${selectedPresetId === preset.id ? "selected" : ""}`}
                  onClick={() => loadPreset(preset.id)}
                >
                  <span className="preset-tag">{preset.badge[locale]}</span>
                  <span className="preset-title">{preset.title[locale]}</span>
                  <span className="preset-desc">{preset.description[locale]}</span>
                </button>
              ))}
            </div>

            <div className="workspace-action-bar" role="region" aria-label="Scenario workspace actions">
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  id="scenario-title-input"
                  type="text"
                  className="search-input"
                  style={{ minWidth: "210px", padding: "0.42rem 0.68rem", fontSize: "0.82rem" }}
                  value={scenarioTitleInput}
                  onChange={(e) => setScenarioTitleInput(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? "Senaryo adı (ör. Holding 2026 Yenileme)..."
                      : "Scenario title (e.g. Q3 EA Renewal)..."
                  }
                />
                <button
                  id="btn-save-scenario"
                  type="button"
                  className="btn-secondary"
                  onClick={saveCurrentScenario}
                >
                  {locale === "tr" ? "Senaryoyu Kaydet" : "Save Scenario"}
                </button>

                {savedScenarios.length > 0 && (
                  <select
                    id="select-saved-scenario"
                    aria-label={locale === "tr" ? "Kayıtlı senaryolar" : "Saved scenarios"}
                    className="search-input"
                    style={{ minWidth: "190px", padding: "0.42rem 0.65rem", fontSize: "0.82rem" }}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) loadSavedScenario(e.target.value);
                    }}
                  >
                    <option value="">
                      {locale === "tr"
                        ? `Kayıtlı Senaryo Yükle (${savedScenarios.length})`
                        : `Load Saved Scenario (${savedScenarios.length})`}
                    </option>
                    {savedScenarios.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.label} ({sc.savedAt})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                <button
                  id="btn-share-scenario"
                  type="button"
                  className="btn-secondary"
                  onClick={copyShareableScenarioLink}
                >
                  {copiedShareUrl
                    ? locale === "tr"
                      ? "Link Kopyalandı (Özel Fiyatlar Hariç)"
                      : "Link Copied (Private Prices Excluded)"
                    : locale === "tr"
                      ? "Paylaşılabilir Senaryo Linki"
                      : "Copy Shareable Scenario Link"}
                </button>
                <button
                  id="btn-print-proposal"
                  type="button"
                  className="btn-primary"
                  onClick={() => window.print()}
                >
                  {locale === "tr"
                    ? "PDF / Yazdırılabilir Teklif"
                    : "Print / PDF Proposal"}
                </button>
              </div>
            </div>

            <div className="workbench-grid">
              {/* LEFT INPUT COLUMN */}
              <div className="no-print-col">
                <section className="panel" aria-labelledby="personas-heading">
                  <div className="panel-header">
                    <div>
                      <h2 id="personas-heading" className="panel-title">
                        {locale === "tr"
                          ? "Adım 1 — Çalışan Profilleri & İş Yükü İhtiyaçları"
                          : "Step 1 — Workforce Personas & Workload Needs"}
                      </h2>
                      <p className="panel-subtitle">
                        {locale === "tr"
                          ? "Masaüstü, On-Prem, Saha/Mobil, Bulut Santral (Ses), Power BI, Copilot ve Purview ihtiyaçlarını tanımlayın."
                          : "Configure Desktop, On-Prem, Frontline, Cloud Voice, Power BI, Copilot, and Purview needs."}
                      </p>
                    </div>
                    <button
                      id="btn-add-persona"
                      type="button"
                      className="btn-secondary"
                      onClick={addPersona}
                    >
                      {locale === "tr" ? "+ Profil Ekle" : "+ Add Persona"}
                    </button>
                  </div>

                  <div style={{ marginBottom: "0.9rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      id="mode-ea"
                      type="button"
                      className={`btn-secondary ${agreementMode === "ea_enterprise" ? "active" : ""}`}
                      onClick={() => setAgreementMode("ea_enterprise")}
                    >
                      {locale === "tr"
                        ? "Sözleşme: Kurumsal (EA Liste)"
                        : "Agreement: Enterprise (EA List)"}
                    </button>
                    <button
                      id="mode-csp-300"
                      type="button"
                      className={`btn-secondary ${agreementMode === "csp_hybrid_cap" ? "active" : ""}`}
                      onClick={() => setAgreementMode("csp_hybrid_cap")}
                    >
                      {locale === "tr"
                        ? "Sözleşme: CSP Hibrit (İlk 300 Business)"
                        : "Agreement: CSP Hybrid (300 Business Cap)"}
                    </button>
                    <button
                      id="mode-milp"
                      type="button"
                      className={`btn-secondary ${agreementMode === "milp_global_optimal" ? "active" : ""}`}
                      onClick={() => setAgreementMode("milp_global_optimal")}
                    >
                      {locale === "tr"
                        ? "MILP Küresel Optimum (EA Kademe + 300 CSP)"
                        : "MILP Global Optimum (EA Tier + 300 CSP)"}
                    </button>
                  </div>

                  <div className="persona-list">
                    {personas.map((p, idx) => (
                      <div key={p.id} className="persona-row">
                        <div className="persona-top">
                          <input
                            id={`persona-name-${idx}`}
                            type="text"
                            className="persona-name-input"
                            value={p.name[locale]}
                            onChange={(e) =>
                              updatePersona(idx, {
                                name: { ...p.name, [locale]: e.target.value },
                              })
                            }
                          />
                          <div className="seat-input-wrap">
                            <label htmlFor={`persona-seats-${idx}`}>
                              {locale === "tr" ? "Kişi:" : "Seats:"}
                            </label>
                            <input
                              id={`persona-seats-${idx}`}
                              type="number"
                              min={0}
                              max={100000}
                              className="seat-input"
                              value={p.seats}
                              onChange={(e) =>
                                updatePersona(idx, {
                                  seats: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                            />
                            {personas.length > 1 && (
                              <button
                                id={`remove-persona-${idx}`}
                                type="button"
                                className="btn-secondary"
                                onClick={() => removePersona(idx)}
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="persona-flags">
                          <label className={`flag-chip ${p.needsDesktopOffice ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.needsDesktopOffice}
                              onChange={(e) =>
                                updatePersona(idx, {
                                  needsDesktopOffice: e.target.checked,
                                  mobileOrWebOnly: e.target.checked ? false : p.mobileOrWebOnly,
                                })
                              }
                            />
                            {locale === "tr" ? "Masaüstü Office" : "Desktop Office"}
                          </label>

                          <label className={`flag-chip ${p.usesOnPremOffice ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.usesOnPremOffice}
                              onChange={(e) =>
                                updatePersona(idx, { usesOnPremOffice: e.target.checked })
                              }
                            />
                            {locale === "tr" ? "On-Prem Office" : "On-Prem Office"}
                          </label>

                          <label className={`flag-chip ${p.mobileOrWebOnly ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.mobileOrWebOnly}
                              onChange={(e) =>
                                updatePersona(idx, {
                                  mobileOrWebOnly: e.target.checked,
                                  needsDesktopOffice: e.target.checked ? false : p.needsDesktopOffice,
                                })
                              }
                            />
                            {locale === "tr" ? "Saha Mobil/Web" : "Mobile/Web FLW"}
                          </label>

                          <label className={`flag-chip ${p.needsMailbox ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.needsMailbox}
                              onChange={(e) =>
                                updatePersona(idx, { needsMailbox: e.target.checked })
                              }
                            />
                            {locale === "tr" ? "E-Posta" : "Mailbox"}
                          </label>

                          <label className={`flag-chip ${Boolean(p.needsCloudVoice) ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={Boolean(p.needsCloudVoice)}
                              onChange={(e) =>
                                updatePersona(idx, { needsCloudVoice: e.target.checked })
                              }
                            />
                            {locale === "tr" ? "Bulut Santral (Phone)" : "Teams Phone"}
                          </label>

                          <label className={`flag-chip ${Boolean(p.needsPowerBi) ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={Boolean(p.needsPowerBi)}
                              onChange={(e) =>
                                updatePersona(idx, { needsPowerBi: e.target.checked })
                              }
                            />
                            Power BI Pro
                          </label>

                          <label className={`flag-chip ${p.needsCopilot ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.needsCopilot}
                              onChange={(e) =>
                                updatePersona(idx, { needsCopilot: e.target.checked })
                              }
                            />
                            Copilot
                          </label>

                          <label className={`flag-chip ${p.needsAdvancedDlp ? "checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={p.needsAdvancedDlp}
                              onChange={(e) =>
                                updatePersona(idx, { needsAdvancedDlp: e.target.checked })
                              }
                            />
                            {locale === "tr" ? "Gelişmiş DLP" : "Advanced DLP"}
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel" aria-labelledby="stack-heading">
                  <div className="panel-header">
                    <div>
                      <h2 id="stack-heading" className="panel-title">
                        {locale === "tr"
                          ? "Adım 2 — Mevcut 3. Parti Ekosistem Envanteri (10 Kategori)"
                          : "Step 2 — Existing 3rd-Party Ecosystem Stack"}
                      </h2>
                      <p className="panel-subtitle">
                        {locale === "tr"
                          ? "İkame edilebilir (Slack, Zoom, Tableau), kısmi çakışan (GTB, Okta) ve tamamlayıcı (Veeam, Jamf, DocuSign) ürünleri seçin."
                          : "Select replaceable, hybrid-overlapping, and complementary ISV solutions in the customer estate."}
                      </p>
                    </div>
                  </div>

                  <div className="callout amber" style={{ marginTop: 0, marginBottom: "0.85rem" }}>
                    {locale === "tr"
                      ? "Fiyat Gizliliği Kuralı: Girdiğiniz özel sözleşme birim fiyatları ($/kullanıcı) yalnızca tarayıcı belleğinizde tutulur; veritabanına kaydedilmez ve hiç kimseyle paylaşılmaz."
                      : "Pricing Privacy Rule: Custom unit prices ($/seat) entered below stay strictly in local browser memory and are never persisted or shared."}
                  </div>

                  <div className="competitor-list">
                    {COMPETITOR_PRODUCTS.map((comp) => {
                      const currentAction = competitorSelections[comp.id] || "none";
                      const isSynergy =
                        comp.relationship === "fills_native_gap" ||
                        comp.relationship === "integrates_enhances";
                      const activePrice =
                        typeof privatePriceOverrides[comp.id] === "number"
                          ? privatePriceOverrides[comp.id]
                          : comp.indicativePriceUsd;
                      return (
                        <div key={comp.id} className="competitor-item">
                          <div className="comp-meta">
                            <strong>
                              {comp.vendor} — {comp.productName}
                            </strong>
                            <span>
                              {CATEGORY_LABELS[comp.category][locale]} ·{" "}
                              <strong
                                style={{
                                  display: "inline",
                                  fontSize: "0.74rem",
                                  color: isSynergy ? "var(--emerald-ink)" : "var(--amber-ink)",
                                }}
                              >
                                {RELATIONSHIP_LABELS[comp.relationship][locale]}
                              </strong>
                            </span>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                            <label
                              style={{
                                fontSize: "0.73rem",
                                fontFamily: "var(--font-mono)",
                                color: "var(--ink-secondary)",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.25rem",
                              }}
                            >
                              $/u:
                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                className="seat-input"
                                style={{ width: "68px", padding: "0.24rem 0.4rem", fontSize: "0.78rem" }}
                                value={activePrice}
                                onChange={(e) =>
                                  setPrivatePriceOverrides((prev) => ({
                                    ...prev,
                                    [comp.id]: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                              />
                            </label>

                            <div className="action-segmented" role="group" aria-label={comp.productName}>
                              <button
                                id={`comp-${comp.id}-none`}
                                type="button"
                                className={`seg-btn ${currentAction === "none" ? "active-none" : ""}`}
                                onClick={() => setCompetitorAction(comp.id, "none")}
                              >
                                {locale === "tr" ? "Yok" : "None"}
                              </button>
                              <button
                                id={`comp-${comp.id}-keep`}
                                type="button"
                                className={`seg-btn ${currentAction === "keep" ? "active-keep" : ""}`}
                                onClick={() => setCompetitorAction(comp.id, "keep")}
                              >
                                {isSynergy
                                  ? locale === "tr"
                                    ? "Birlikte Kullan"
                                    : "Coexist"
                                  : locale === "tr"
                                  ? "Korunacak"
                                  : "Keep"}
                              </button>
                              {!isSynergy && (
                                <button
                                  id={`comp-${comp.id}-migrate`}
                                  type="button"
                                  className={`seg-btn ${currentAction === "migrate" ? "active-migrate" : ""}`}
                                  onClick={() => setCompetitorAction(comp.id, "migrate")}
                                >
                                  {locale === "tr" ? "M365'e Konsolide Et" : "Consolidate"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="panel" aria-labelledby="caps-heading">
                  <div className="panel-header">
                    <h2 id="caps-heading" className="panel-title">
                      {locale === "tr"
                        ? "Adım 3 — Hedeflenen Yetenek Kriterleri"
                        : "Step 3 — Required Enterprise Capabilities"}
                    </h2>
                  </div>

                  <div className="cap-checklist">
                    {CAPABILITIES.map((cap) => (
                      <label key={cap.id} className="cap-check-row">
                        <input
                          id={`cap-check-${cap.id}`}
                          type="checkbox"
                          checked={requiredCapabilities.includes(cap.id)}
                          onChange={() => toggleCapability(cap.id)}
                        />
                        <div className="cap-check-text">
                          <strong>{cap.name[locale]}</strong>
                          <span>{cap.description[locale]}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </section>
              </div>

              {/* RIGHT RESULTS COLUMN (TAILORED BY AUDIENCE LENS) */}
              <div>
                <div className="kpi-strip">
                  <div className="kpi-box optimal">
                    <span className="kpi-label">
                      {locale === "tr"
                        ? "Optimum Hibrit M365 Aylık Tutar"
                        : "Optimal Hybrid M365 Monthly"}
                    </span>
                    <span className="kpi-value">
                      {formatUsd(result.optimalM365MonthlyUsd)}
                    </span>
                    <span className="kpi-note">
                      {result.totalSeats.toLocaleString("en-US")}{" "}
                      {locale === "tr" ? "kullanıcı · sıfır çakışma" : "seats · zero overlap"}
                    </span>
                  </div>

                  <div className="kpi-box">
                    <span className="kpi-label">
                      {locale === "tr"
                        ? "Yıllık 3. Parti Konsolidasyon Kazancı"
                        : "Annual 3rd-Party Consolidation Savings"}
                    </span>
                    <span className="kpi-value" style={{ color: "var(--emerald-ink)" }}>
                      {formatUsd(result.retiredThirdPartySavingsAnnualUsd)}
                    </span>
                    <span className="kpi-note">
                      {locale === "tr"
                        ? "M365 içine taşınan ikame ürünlerden"
                        : "From retiring overlapping SaaS tools"}
                    </span>
                  </div>

                  <div className="kpi-box">
                    <span className="kpi-label">
                      {locale === "tr"
                        ? "Yıllık Önlenen Aşırı Lisanslama (vs E5)"
                        : "Annual Prevented M365 Waste (vs All-E5)"}
                    </span>
                    <span className="kpi-value">
                      {formatUsd(Math.max(0, result.savingsVsBlanketE5AnnualUsd))}
                    </span>
                    <span className="kpi-note">
                      {locale === "tr"
                        ? `Tümüne E7 verilmesine kıyasla: ${formatUsd(
                            Math.max(0, result.savingsVsBlanketE7AnnualUsd)
                          )}/yıl`
                        : `Vs blanket E7: ${formatUsd(
                            Math.max(0, result.savingsVsBlanketE7AnnualUsd)
                          )}/yr`}
                    </span>
                  </div>
                </div>

                {/* Partner Pitch Builder Banner when Partner or Sales Lens is active */}
                {(lens === "partner_pitch" || lens === "sales_cfo") && (
                  <section className="panel" style={{ borderColor: "var(--accent-primary)" }}>
                    <div className="panel-header">
                      <div>
                        <h2 className="panel-title">
                          {lens === "partner_pitch"
                            ? locale === "tr"
                              ? "Partner Müşteri Sunum Özeti (Microsoft CSP & 3. Parti ISV Tarafsız Kartı)"
                              : "Partner Customer Pitch Card (Neutral Microsoft CSP & 3rd-Party ISV Brief)"
                            : locale === "tr"
                            ? "CFO & Satın Alma Yenileme Özeti (Toplam Sahip Olma Maliyeti - TCO)"
                            : "CFO & Procurement Renewal Executive Summary"}
                        </h2>
                        <p className="panel-subtitle">
                          {locale === "tr"
                            ? "Müşteri toplantısında hangi ürünlerin M365 ile birleştirileceğini ve hangi 3. parti ürünlerin resmi olarak M365'i tamamladığını tek bakışta sunun."
                            : "Present clearly which tools consolidate into M365 and which 3rd-party ISV tools officially complement M365."}
                        </p>
                      </div>
                      <button
                        id="btn-copy-pitch"
                        type="button"
                        className="btn-primary"
                        onClick={copyPartnerExecutiveBrief}
                      >
                        {copiedPitch
                          ? locale === "tr"
                            ? "Panoya Kopyalandı ✓"
                            : "Copied to Clipboard ✓"
                          : locale === "tr"
                          ? "Teklif Özetini Kopyala"
                          : "Copy Proposal Brief"}
                      </button>
                    </div>

                    <div className="delta-grid">
                      {result.overlapFindings.map((item) => (
                        <div key={item.competitorId} className="delta-row">
                          <div className="delta-top">
                            <strong>{item.vendorAndProduct}</strong>
                            <span
                              className={`status-tag ${
                                item.action === "migrate"
                                  ? "full"
                                  : item.relationship === "fills_native_gap" ||
                                    item.relationship === "integrates_enhances"
                                  ? "full"
                                  : "partial"
                              }`}
                            >
                              {RELATIONSHIP_LABELS[item.relationship][locale]}
                            </span>
                          </div>
                          <p className="rationale-text" style={{ color: "var(--ink-primary)" }}>
                            {item.partnerPitchBrief[locale]}
                          </p>
                          <div className="citation-links">
                            <a
                              href={item.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="doc-link"
                            >
                              {item.officialUrl} ↗
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Per-Persona Prescriptions */}
                <section className="panel" aria-labelledby="prescription-heading">
                  <div className="panel-header">
                    <div>
                      <h2 id="prescription-heading" className="panel-title">
                        {locale === "tr"
                          ? "Önerilen Persona Bazlı M365 Lisans Reçetesi"
                          : "Recommended Per-Persona M365 Licensing Prescription"}
                      </h2>
                      <p className="panel-subtitle">
                        {locale === "tr"
                          ? "Resmi String_Id kodları, önkoşullar ve çoklu iş yükü başabaş noktaları (örn. E3 + eklentiler vs E5) hesaplandı."
                          : "Evaluates official String_Id SKUs, prerequisites, and multi-workload break-even points."}
                      </p>
                    </div>
                  </div>

                  {result.milpCertificate && (
                    <div
                      style={{
                        marginBottom: "0.9rem",
                        padding: "0.75rem 0.9rem",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--accent-primary)",
                        background: "var(--bg-elevated)",
                        fontSize: "0.8rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
                        <strong>
                          {result.milpCertificate.solverEngine} —{" "}
                          {result.milpCertificate.selectedRegimeLabel[locale]}
                        </strong>
                        <span className="status-tag full">
                          {result.milpCertificate.optimalityStatus}
                        </span>
                      </div>
                      {result.milpCertificate.activeBindingConstraints.length > 0 && (
                        <ul style={{ margin: 0, paddingLeft: "1.1rem", color: "var(--ink-secondary)", lineHeight: 1.45 }}>
                          {result.milpCertificate.activeBindingConstraints.map((bc, bIdx) => (
                            <li key={bIdx}>{bc[locale]}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {result.architecturalInsights.map((insight, idx) => (
                    <div
                      key={idx}
                      className="callout emerald"
                      style={{ marginBottom: "0.9rem", marginTop: 0 }}
                    >
                      {insight[locale]}
                    </div>
                  ))}

                  {result.prescriptions.map((pres) => (
                    <div key={pres.personaId} className="prescription-block">
                      <div className="prescription-head">
                        <h4>
                          {pres.personaName[locale]} ({pres.totalSeats}{" "}
                          {locale === "tr" ? "kişi" : "seats"})
                        </h4>
                        <span className="mono-price">
                          {formatUsd(pres.totalMonthlyUsd)} / {locale === "tr" ? "ay" : "mo"}
                        </span>
                      </div>

                      {pres.slices.map((slice, sIdx) => (
                        <div
                          key={sIdx}
                          style={{ marginBottom: sIdx < pres.slices.length - 1 ? "0.75rem" : 0 }}
                        >
                          <div className="sku-formula">
                            <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                              {slice.seats}×
                            </span>
                            <a
                              href={slice.baseSku.officialDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sku-badge"
                            >
                              {slice.baseSku.name}
                              {lens === "architect" ? ` [${slice.baseSku.officialStringId}]` : ""} (
                              ${slice.baseSku.listPriceUsd}) ↗
                            </a>
                            {slice.addons.map((addon) => (
                              <React.Fragment key={addon.id}>
                                <span>+</span>
                                <a
                                  href={addon.officialDocUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="sku-badge addon"
                                >
                                  {addon.shortName}
                                  {lens === "architect" ? ` [${addon.officialStringId}]` : ""} ($
                                  {addon.listPriceUsd}) ↗
                                </a>
                              </React.Fragment>
                            ))}
                            <span className="mono-price" style={{ marginLeft: "auto" }}>
                              ${slice.unitMonthlyUsd.toFixed(2)}/{locale === "tr" ? "kişi" : "user"}
                            </span>
                          </div>
                          <p className="rationale-text">{slice.rationale[locale]}</p>
                        </div>
                      ))}

                      {pres.warnings.map((w, wIdx) => (
                        <div key={wIdx} className="callout amber">
                          {w[locale]}
                        </div>
                      ))}
                    </div>
                  ))}
                </section>

                {/* Technical Capability Delta (Especially prominent in Architect Lens) */}
                {result.migrationDeltas.length > 0 && (
                  <section className="panel" aria-labelledby="delta-heading">
                    <div className="panel-header">
                      <div>
                        <h2 id="delta-heading" className="panel-title">
                          {locale === "tr"
                            ? "Teknik Yetenek Fark & Boşluk Analizi (Resmi Doküman Kanıtlı)"
                            : "Technical Capability Parity, Gains & Native Gap Analysis"}
                        </h2>
                      </div>
                    </div>

                    <div className="delta-grid">
                      {result.migrationDeltas.map((delta) => (
                        <div
                          key={`${delta.competitorName}-${delta.capabilityId}`}
                          className="delta-row"
                        >
                          <div className="delta-top">
                            <strong>{delta.capabilityName[locale]}</strong>
                            <span
                              className={`status-tag ${
                                delta.deltaType === "ecosystem_gain"
                                  ? "full"
                                  : delta.deltaType === "watchout_gap"
                                  ? "partial"
                                  : "none"
                              }`}
                            >
                              {delta.deltaType === "ecosystem_gain"
                                ? locale === "tr"
                                  ? "M365 Ekosistem Kazanımı"
                                  : "Net-New M365 Gain"
                                : delta.deltaType === "watchout_gap"
                                ? locale === "tr"
                                  ? "Mimari Fark / Tamamlayıcı Boşluk"
                                  : "Architectural Gap / Watchout"
                                : locale === "tr"
                                ? "Doğrudan İkame"
                                : "Direct Parity"}
                            </span>
                          </div>
                          <p className="rationale-text">{delta.summary[locale]}</p>
                          <div className="citation-links">
                            <a
                              href={delta.microsoftDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="doc-link"
                            >
                              Microsoft Learn ↗
                            </a>
                            <a
                              href={delta.competitorDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="doc-link"
                            >
                              {delta.competitorName}{" "}
                              {locale === "tr" ? "Resmi Dokümanı" : "Official Doc"} ↗
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === "advisor" && (
          <SourceGroundedAdvisorView
            locale={locale}
            onApplyScenarioToWorkbench={(payload) => {
              setSelectedPresetId("advisor");
              setPersonas(payload.personas);
              setCompetitorSelections(payload.competitorSelections);
              setRequiredCapabilities(payload.requiredCapabilities);
              setAgreementMode(payload.agreementMode);
              setActiveTab("optimizer");
            }}
          />
        )}
        {activeTab === "graph_portfolio" && (
          <PartnerPortfolioAndGraphView
            locale={locale}
            onApplyScenarioToWorkbench={(payload) => {
              setSelectedPresetId("graph_audit");
              setPersonas(payload.personas);
              setCompetitorSelections(payload.competitorSelections);
              setRequiredCapabilities(payload.requiredCapabilities);
              setAgreementMode(payload.agreementMode);
              setActiveTab("optimizer");
            }}
          />
        )}
        {activeTab === "matrix" && <CapabilityMatrixView locale={locale} />}
        {activeTab === "official_catalog" && <OfficialCatalogExplorerView locale={locale} />}
        {activeTab === "learn" && <OfficialSyncAndMcpView locale={locale} mode="learn" />}
        {activeTab === "mcp" && <OfficialSyncAndMcpView locale={locale} mode="mcp" />}

        <footer
          style={{
            marginTop: "2.5rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.77rem",
            color: "var(--ink-secondary)",
            lineHeight: 1.6,
          }}
        >
          <strong>
            {locale === "tr"
              ? "Bağımsızlık, Marka ve Sorumluluk Beyanı (24 Kasım 2026 Sürümü):"
              : "Editorial Independence, Trademark & Liability Notice (As of Nov 24, 2026):"}
          </strong>{" "}
          {locale === "tr"
            ? "Bu platform bağımsız bir karar zekâsı altyapısıdır; Microsoft Corporation veya listelenen üçüncü taraf üreticilerle bağlantılı değildir ve onlar tarafından onaylanmamıştır. Satıcı ödemeleri sıralamayı veya yetenek eşlemesini kesinlikle değiştiremez. Sunulan çıktılar resmi dokümanlara dayalı teknik/mali analiz niteliğindedir; bağlayıcı lisans hakları resmi Microsoft Product Terms ve ilgili üretici sözleşmelerindedir."
            : "Independent decision intelligence platform; not affiliated with or endorsed by Microsoft Corporation or listed vendors. Vendor payments never alter rankings or capability mappings. Outputs constitute source-backed guidance; legally binding entitlements reside in official Microsoft Product Terms and vendor agreements."}
        </footer>
      </main>
    </div>
  );
}
