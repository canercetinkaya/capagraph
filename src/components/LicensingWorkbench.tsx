"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CAPABILITIES,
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

type PrimaryView = "plan" | "compare" | "pro_tools";
type ProSubView = "graph_import" | "official_catalog" | "doc_watch" | "mcp_api";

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
  const [view, setView] = useState<PrimaryView>("plan");
  const [proSubView, setProSubView] = useState<ProSubView>("graph_import");
  const [openStep, setOpenStep] = useState<1 | 2 | 3>(1);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [agreementMode, setAgreementMode] = useState<AgreementMode>("milp_global_optimal");

  const [personas, setPersonas] = useState<WorkforcePersona[]>(defaultPreset.personas);
  const [competitorSelections, setCompetitorSelections] = useState<
    Record<string, CompetitorAction>
  >(defaultPreset.competitorSelections);
  const [requiredCapabilities, setRequiredCapabilities] = useState<string[]>(
    defaultPreset.requiredCapabilities
  );
  const [privatePriceOverrides, setPrivatePriceOverrides] = useState<Record<string, number>>({});

  // Quick Natural Language Bar state
  const [magicPrompt, setMagicPrompt] = useState<string>("");
  const [magicLoading, setMagicLoading] = useState<boolean>(false);
  const [magicStatus, setMagicStatus] = useState<string>("");

  // Vendor search inside Step 2
  const [vendorQuery, setVendorQuery] = useState<string>("");

  // Save / Share / Copy state
  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioRecord[]>([]);
  const [scenarioTitleInput, setScenarioTitleInput] = useState<string>("");
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState<boolean>(false);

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
        setCompetitorSelections({ [focusComp]: action });
        setOpenStep(2);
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

  async function runMagicSetup(e: React.FormEvent) {
    e.preventDefault();
    const text = magicPrompt.trim();
    if (!text) return;
    setMagicLoading(true);
    setMagicStatus("");
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, locale }),
      });
      const data = await res.json();
      if (res.ok && data?.extractedScenario) {
        setSelectedPresetId("magic");
        setPersonas(data.extractedScenario.personas);
        setCompetitorSelections(data.extractedScenario.competitorSelections);
        setRequiredCapabilities(data.extractedScenario.requiredCapabilities);
        setAgreementMode("milp_global_optimal");
        setMagicStatus(
          locale === "tr"
            ? `Senaryo otomatik kuruldu (${data.milpResult?.totalSeats ?? ""} kullanıcı) ✓`
            : `Scenario configured (${data.milpResult?.totalSeats ?? ""} seats) ✓`
        );
      }
    } catch {
      setMagicStatus(
        locale === "tr" ? "Bağlantı hatası oluştu." : "Connection error."
      );
    } finally {
      setMagicLoading(false);
    }
  }

  function resetCleanSlate() {
    setSelectedPresetId("blank");
    setPersonas([
      {
        id: "p-clean-1",
        name: { tr: "Ofis Çalışanları", en: "Office Staff" },
        seats: 250,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: false,
        needsCloudVoice: false,
        needsPowerBi: false,
      },
    ]);
    setCompetitorSelections({});
    setRequiredCapabilities([]);
    setAgreementMode("milp_global_optimal");
    setOpenStep(1);
    setMagicStatus("");
  }

  function loadPreset(presetId: string) {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setPersonas(found.personas.map((p) => ({ ...p, name: { ...p.name } })));
    setCompetitorSelections({ ...found.competitorSelections });
    setRequiredCapabilities([...found.requiredCapabilities]);
    setAgreementMode("milp_global_optimal");
    setMagicStatus("");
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
          tr: `Grup ${prev.length + 1}`,
          en: `Group ${prev.length + 1}`,
        },
        seats: 100,
        currentSkuHint: "m365-e3",
        needsDesktopOffice: true,
        usesOnPremOffice: false,
        mobileOrWebOnly: false,
        needsMailbox: true,
        needsCopilot: false,
        needsAdvancedDlp: false,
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

  function saveCurrentScenario() {
    const label =
      scenarioTitleInput.trim() ||
      `${locale === "tr" ? "Senaryo" : "Scenario"} (${result.totalSeats})`;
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
    setTimeout(() => setCopiedShareUrl(false), 2200);
  }

  function copyExecutiveSummaryText() {
    const totalAnnualGain =
      Math.max(0, result.savingsVsBlanketE5AnnualUsd) +
      result.retiredThirdPartySavingsAnnualUsd;
    const lines = [
      `Capagraph — ${result.totalSeats} ${locale === "tr" ? "Kullanıcı Lisans Özeti" : "Seat Licensing Summary"}`,
      "",
      ...result.prescriptions.map(
        (p) =>
          `• ${p.personaName[locale]} (${p.totalSeats}): ` +
          p.slices
            .map(
              (s) =>
                `${s.seats}x ${s.baseSku.shortName}${
                  s.addons.length ? " + " + s.addons.map((a) => a.shortName).join(" + ") : ""
                } ($${s.unitMonthlyUsd.toFixed(2)}/u)`
            )
            .join("; ")
      ),
      "",
      `${locale === "tr" ? "Aylık M365 Toplamı" : "Monthly M365 Total"}: ${formatUsd(result.optimalM365MonthlyUsd)}/mo`,
      `${locale === "tr" ? "Yıllık Toplam Avantaj" : "Total Annual Savings"}: ${formatUsd(totalAnnualGain)}/yr`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2200);
  }

  const activeVendors = COMPETITOR_PRODUCTS.filter(
    (c) => competitorSelections[c.id] === "keep" || competitorSelections[c.id] === "migrate"
  );

  const unselectedFilteredVendors = COMPETITOR_PRODUCTS.filter((c) => {
    const act = competitorSelections[c.id] || "none";
    if (act !== "none") return false;
    if (!vendorQuery.trim()) return true;
    const q = vendorQuery.toLowerCase();
    return (
      c.vendor.toLowerCase().includes(q) ||
      c.productName.toLowerCase().includes(q) ||
      c.overlapsM365Suite.toLowerCase().includes(q)
    );
  });

  const combinedAnnualAdvantageUsd =
    Math.max(0, result.savingsVsBlanketE5AnnualUsd) +
    result.retiredThirdPartySavingsAnnualUsd;

  return (
    <div>
      {/* Minimal, Calm Top Bar */}
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <span className="brand-mark">
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </span>
          </div>

          <div className="header-controls">
            <nav className="nav-tabs" aria-label="Main navigation">
              <button
                id="tab-plan"
                type="button"
                className={`nav-tab ${view === "plan" ? "active" : ""}`}
                onClick={() => setView("plan")}
              >
                {locale === "tr" ? "Planla" : "Plan"}
              </button>
              <button
                id="tab-compare"
                type="button"
                className={`nav-tab ${view === "compare" ? "active" : ""}`}
                onClick={() => setView("compare")}
              >
                {locale === "tr" ? "Karşılaştır" : "Compare"}
              </button>
              <button
                id="tab-pro"
                type="button"
                className={`nav-tab ${view === "pro_tools" ? "active" : ""}`}
                onClick={() => setView("pro_tools")}
              >
                {locale === "tr" ? "İçe Aktar & Uzman" : "Import & Pro"}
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
              {locale === "tr" ? "34+ Rehber ↗" : "34+ Guides ↗"}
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
            Capagraph —{" "}
            {locale === "tr"
              ? "Microsoft 365 & Ekosistem Lisans Teklif Özeti"
              : "Microsoft 365 & Ecosystem Licensing Proposal"}
          </div>
          <div style={{ fontSize: "0.85rem", marginTop: "0.2rem", color: "#334155" }}>
            {result.totalSeats} {locale === "tr" ? "Kullanıcı" : "Seats"} · capagraph.com
          </div>
        </div>

        {view === "plan" && (
          <>
            {/* Minimal Hero + 1-Line Natural Language Bar */}
            <div className="calm-hero">
              <h1>
                {locale === "tr"
                  ? "Mevcut yazılımlarınızı seçin, en doğru Microsoft 365 paketini bulun."
                  : "Select your current tools, get the exact Microsoft 365 plan mix."}
              </h1>
              <p className="calm-hero-sub">
                {locale === "tr"
                  ? "Mükerrer lisans ödemeden, resmi kaynaklara dayalı en düşük maliyetli kurguyu saniyeler içinde çıkarın."
                  : "Eliminate duplicate spend with an official-source-verified licensing prescription in seconds."}
              </p>

              <form onSubmit={runMagicSetup} className="quick-magic-bar">
                <input
                  id="magic-prompt-input"
                  type="text"
                  className="quick-magic-input"
                  value={magicPrompt}
                  onChange={(e) => setMagicPrompt(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? "Kısaca yazın (Örn: 450 ofis, 300 saha çalışanı; CrowdStrike kalacak, GTB DLP'den çıkıp Copilot açacağız)..."
                      : "Describe briefly (e.g. 450 office, 300 frontline; keeping CrowdStrike, moving off GTB DLP, adding Copilot)..."
                  }
                />
                <button
                  id="btn-magic-setup"
                  type="submit"
                  className="btn-primary"
                  disabled={magicLoading}
                  style={{ whiteSpace: "nowrap" }}
                >
                  {magicLoading
                    ? locale === "tr"
                      ? "Kuruluyor..."
                      : "Setting up..."
                    : locale === "tr"
                      ? "Otomatik Kur"
                      : "Auto-Configure"}
                </button>
              </form>

              {magicStatus && (
                <div
                  style={{
                    marginTop: "0.5rem",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--emerald-ink)",
                  }}
                >
                  {magicStatus}
                </div>
              )}

              <div className="quick-template-row">
                <button
                  id="preset-blank"
                  type="button"
                  className={`template-pill ${selectedPresetId === "blank" ? "active" : ""}`}
                  onClick={resetCleanSlate}
                >
                  {locale === "tr" ? "Sıfırdan Başla" : "Start Blank"}
                </button>
                {SCENARIO_PRESETS.slice(0, 3).map((preset, i) => (
                  <button
                    key={preset.id}
                    id={`preset-${preset.id}`}
                    type="button"
                    className={`template-pill ${selectedPresetId === preset.id ? "active" : ""}`}
                    onClick={() => loadPreset(preset.id)}
                  >
                    {locale === "tr"
                      ? i === 0
                        ? "Örnek: 1.000 Kişi Konsolidasyon"
                        : i === 1
                          ? "Örnek: CrowdStrike + Purview Geçişi"
                          : "Örnek: 380 Kişi Hibrit KOBİ"
                      : i === 0
                        ? "Sample: 1,000-Seat Consolidation"
                        : i === 1
                          ? "Sample: CrowdStrike + Purview"
                          : "Sample: 380-Seat Hybrid"}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Two-Column Layout: 3-Step Accordion Left, Live Prescription Right */}
            <div className="clarity-grid">
              {/* LEFT: 3 PROGRESSIVE STEPS */}
              <div className="no-print-col">
                {/* STEP 1: WORKFORCE */}
                <div className={`step-card ${openStep === 1 ? "open" : ""}`}>
                  <button
                    id="step-btn-1"
                    type="button"
                    className="step-trigger"
                    onClick={() => setOpenStep(1)}
                  >
                    <span className="step-title-group">
                      <span className="step-num">1</span>
                      <span className="step-title-text">
                        {locale === "tr" ? "Çalışan Grupları" : "Workforce Groups"}
                      </span>
                    </span>
                    <span className="step-badge-summary">
                      {result.totalSeats.toLocaleString("en-US")}{" "}
                      {locale === "tr" ? "kullanıcı" : "users"}
                    </span>
                  </button>

                  {openStep === 1 && (
                    <div className="step-body">
                      <div className="persona-list" style={{ marginTop: "0.75rem" }}>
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
                                <input
                                  id={`persona-seats-${idx}`}
                                  type="number"
                                  min={0}
                                  max={100000}
                                  aria-label={locale === "tr" ? "Kişi sayısı" : "Seats"}
                                  className="seat-input"
                                  value={p.seats}
                                  onChange={(e) =>
                                    updatePersona(idx, {
                                      seats: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                />
                                <span>{locale === "tr" ? "kişi" : "users"}</span>
                                {personas.length > 1 && (
                                  <button
                                    id={`remove-persona-${idx}`}
                                    type="button"
                                    className="btn-secondary"
                                    style={{ padding: "0.25rem 0.5rem" }}
                                    onClick={() => removePersona(idx)}
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="persona-flags">
                              <label
                                className={`flag-chip ${
                                  p.needsDesktopOffice && !p.mobileOrWebOnly ? "checked" : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={p.needsDesktopOffice && !p.mobileOrWebOnly}
                                  onChange={(e) =>
                                    updatePersona(idx, {
                                      needsDesktopOffice: e.target.checked,
                                      mobileOrWebOnly: !e.target.checked,
                                    })
                                  }
                                />
                                {locale === "tr" ? "Masaüstü Office" : "Desktop Office"}
                              </label>

                              <label
                                className={`flag-chip ${p.mobileOrWebOnly ? "checked" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={p.mobileOrWebOnly}
                                  onChange={(e) =>
                                    updatePersona(idx, {
                                      mobileOrWebOnly: e.target.checked,
                                      needsDesktopOffice: !e.target.checked,
                                    })
                                  }
                                />
                                {locale === "tr" ? "Saha / Mobil" : "Frontline"}
                              </label>

                              <label
                                className={`flag-chip ${p.needsCopilot ? "checked" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={p.needsCopilot}
                                  onChange={(e) =>
                                    updatePersona(idx, { needsCopilot: e.target.checked })
                                  }
                                />
                                Copilot AI
                              </label>

                              <label
                                className={`flag-chip ${p.needsAdvancedDlp ? "checked" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={p.needsAdvancedDlp}
                                  onChange={(e) =>
                                    updatePersona(idx, { needsAdvancedDlp: e.target.checked })
                                  }
                                />
                                Purview DLP
                              </label>

                              <label
                                className={`flag-chip ${Boolean(p.needsCloudVoice) ? "checked" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(p.needsCloudVoice)}
                                  onChange={(e) =>
                                    updatePersona(idx, { needsCloudVoice: e.target.checked })
                                  }
                                />
                                {locale === "tr" ? "Bulut Santral" : "Cloud Phone"}
                              </label>

                              <label
                                className={`flag-chip ${Boolean(p.needsPowerBi) ? "checked" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(p.needsPowerBi)}
                                  onChange={(e) =>
                                    updatePersona(idx, { needsPowerBi: e.target.checked })
                                  }
                                />
                                Power BI
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginTop: "0.9rem",
                          gap: "0.5rem",
                        }}
                      >
                        <button
                          id="btn-add-persona"
                          type="button"
                          className="btn-secondary"
                          onClick={addPersona}
                        >
                          {locale === "tr" ? "+ Grup Ekle" : "+ Add Group"}
                        </button>
                        <button
                          id="btn-next-step-2"
                          type="button"
                          className="btn-primary"
                          onClick={() => setOpenStep(2)}
                        >
                          {locale === "tr" ? "Mevcut Ürünler →" : "Current Tools →"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 2: CURRENT 3RD-PARTY TOOLS */}
                <div className={`step-card ${openStep === 2 ? "open" : ""}`}>
                  <button
                    id="step-btn-2"
                    type="button"
                    className="step-trigger"
                    onClick={() => setOpenStep(2)}
                  >
                    <span className="step-title-group">
                      <span className="step-num">2</span>
                      <span className="step-title-text">
                        {locale === "tr" ? "Mevcut Yazılımlarınız" : "Your Current Tools"}
                      </span>
                    </span>
                    <span className="step-badge-summary">
                      {activeVendors.length}{" "}
                      {locale === "tr" ? "seçili" : "selected"}
                    </span>
                  </button>

                  {openStep === 2 && (
                    <div className="step-body">
                      {activeVendors.length > 0 && (
                        <div className="active-stack-chips">
                          {activeVendors.map((comp) => {
                            const act = competitorSelections[comp.id];
                            return (
                              <span
                                key={comp.id}
                                className={`stack-chip ${act === "migrate" ? "migrate" : "keep"}`}
                              >
                                {comp.vendor} ·{" "}
                                {act === "migrate"
                                  ? locale === "tr"
                                    ? "M365'e Taşı"
                                    : "Consolidate"
                                  : locale === "tr"
                                    ? "Koru"
                                    : "Keep"}
                                <button
                                  type="button"
                                  title={
                                    locale === "tr" ? "Koru / Taşı Değiştir" : "Switch Keep/Migrate"
                                  }
                                  onClick={() =>
                                    setCompetitorAction(
                                      comp.id,
                                      act === "keep" ? "migrate" : "keep"
                                    )
                                  }
                                >
                                  ⇄
                                </button>
                                <button
                                  type="button"
                                  title={locale === "tr" ? "Kaldır" : "Remove"}
                                  onClick={() => setCompetitorAction(comp.id, "none")}
                                >
                                  ×
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <input
                        id="vendor-search-input"
                        type="text"
                        className="search-input"
                        style={{
                          width: "100%",
                          marginTop: "0.65rem",
                          marginBottom: "0.65rem",
                          padding: "0.45rem 0.7rem",
                          fontSize: "0.84rem",
                        }}
                        value={vendorQuery}
                        onChange={(e) => setVendorQuery(e.target.value)}
                        placeholder={
                          locale === "tr"
                            ? "Ürün ara (CrowdStrike, GTB, Veeam, Zoom, Slack, Mimecast...)"
                            : "Search tools (CrowdStrike, GTB, Veeam, Zoom, Slack, Mimecast...)"
                        }
                      />

                      <div className="compact-vendor-grid">
                        {unselectedFilteredVendors.map((comp) => (
                          <div key={comp.id} className="compact-vendor-row">
                            <div>
                              <strong>{comp.vendor}</strong>{" "}
                              <span style={{ color: "var(--ink-secondary)" }}>
                                {comp.productName}
                              </span>
                            </div>
                            <div style={{ display: "flex", gap: "0.35rem", flexShrink: 0 }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: "0.24rem 0.52rem", fontSize: "0.74rem" }}
                                onClick={() => setCompetitorAction(comp.id, "keep")}
                              >
                                {locale === "tr" ? "Koru" : "Keep"}
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{
                                  padding: "0.24rem 0.52rem",
                                  fontSize: "0.74rem",
                                  color: "var(--emerald-ink)",
                                  borderColor: "var(--emerald-border)",
                                }}
                                onClick={() => setCompetitorAction(comp.id, "migrate")}
                              >
                                {locale === "tr" ? "M365'e Taşı" : "Replace"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {activeVendors.length > 0 && (
                        <details className="calm-details">
                          <summary>
                            {locale === "tr"
                              ? "Özel sözleşme birim fiyatlarınızı girin (isteğe bağlı) ▾"
                              : "Enter custom contract unit prices (optional) ▾"}
                          </summary>
                          <div style={{ display: "grid", gap: "0.4rem", marginTop: "0.4rem" }}>
                            {activeVendors.map((comp) => (
                              <div
                                key={comp.id}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  fontSize: "0.78rem",
                                }}
                              >
                                <span>{comp.vendor} ($/ay):</span>
                                <input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  className="seat-input"
                                  style={{ width: "76px", padding: "0.22rem 0.4rem" }}
                                  placeholder={String(comp.indicativePriceUsd)}
                                  value={privatePriceOverrides[comp.id] ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setPrivatePriceOverrides((prev) => {
                                      const next = { ...prev };
                                      if (val === "") delete next[comp.id];
                                      else next[comp.id] = Math.max(0, Number(val) || 0);
                                      return next;
                                    });
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        </details>
                      )}

                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.85rem" }}>
                        <button
                          id="btn-next-step-3"
                          type="button"
                          className="btn-primary"
                          onClick={() => setOpenStep(3)}
                        >
                          {locale === "tr" ? "Ek İhtiyaçlar & Sözleşme →" : "Needs & Contract →"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 3: NEEDS & CONTRACT CHANNEL */}
                <div className={`step-card ${openStep === 3 ? "open" : ""}`}>
                  <button
                    id="step-btn-3"
                    type="button"
                    className="step-trigger"
                    onClick={() => setOpenStep(3)}
                  >
                    <span className="step-title-group">
                      <span className="step-num">3</span>
                      <span className="step-title-text">
                        {locale === "tr" ? "Ek İhtiyaçlar & Sözleşme" : "Capabilities & Contract"}
                      </span>
                    </span>
                    <span className="step-badge-summary">
                      {agreementMode === "milp_global_optimal"
                        ? locale === "tr"
                          ? "Otomatik En Uygun"
                          : "Auto-Optimal"
                        : agreementMode === "ea_enterprise"
                          ? "EA"
                          : "CSP"}
                    </span>
                  </button>

                  {openStep === 3 && (
                    <div className="step-body">
                      <div style={{ marginTop: "0.65rem", marginBottom: "0.85rem" }}>
                        <div
                          style={{
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            color: "var(--ink-secondary)",
                            marginBottom: "0.4rem",
                          }}
                        >
                          {locale === "tr" ? "SÖZLEŞME MODELİ:" : "CONTRACT MODEL:"}
                        </div>
                        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                          <button
                            id="mode-milp"
                            type="button"
                            className={`template-pill ${
                              agreementMode === "milp_global_optimal" ? "active" : ""
                            }`}
                            onClick={() => setAgreementMode("milp_global_optimal")}
                          >
                            {locale === "tr" ? "Otomatik En Uygun (Önerilen)" : "Auto Best Mix (Recommended)"}
                          </button>
                          <button
                            id="mode-ea"
                            type="button"
                            className={`template-pill ${
                              agreementMode === "ea_enterprise" ? "active" : ""
                            }`}
                            onClick={() => setAgreementMode("ea_enterprise")}
                          >
                            {locale === "tr" ? "Sadece Kurumsal (EA)" : "Enterprise Only (EA)"}
                          </button>
                          <button
                            id="mode-csp-300"
                            type="button"
                            className={`template-pill ${
                              agreementMode === "csp_hybrid_cap" ? "active" : ""
                            }`}
                            onClick={() => setAgreementMode("csp_hybrid_cap")}
                          >
                            {locale === "tr" ? "CSP (300 Business Kotası)" : "CSP (300 Business Cap)"}
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: "var(--ink-secondary)",
                          marginBottom: "0.45rem",
                        }}
                      >
                        {locale === "tr" ? "ZORUNLU YETENEKLER:" : "REQUIRED CAPABILITIES:"}
                      </div>
                      <div className="persona-flags">
                        {CAPABILITIES.map((cap) => {
                          const checked = requiredCapabilities.includes(cap.id);
                          return (
                            <label
                              key={cap.id}
                              className={`flag-chip ${checked ? "checked" : ""}`}
                            >
                              <input
                                id={`cap-check-${cap.id}`}
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCapability(cap.id)}
                              />
                              {cap.name[locale]}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT: CLEAN, STICKY LIVE PRESCRIPTION */}
              <div className="sticky-summary-col">
                <div className="kpi-strip">
                  <div className="kpi-box optimal">
                    <span className="kpi-label">
                      {locale === "tr" ? "Aylık Optimum M365" : "Optimal Monthly M365"}
                    </span>
                    <span className="kpi-value">
                      {formatUsd(result.optimalM365MonthlyUsd)}
                    </span>
                    <span className="kpi-note">
                      {result.totalSeats.toLocaleString("en-US")}{" "}
                      {locale === "tr" ? "kullanıcı" : "users"}
                    </span>
                  </div>

                  <div className="kpi-box">
                    <span className="kpi-label">
                      {locale === "tr" ? "Yıllık Toplam Avantaj" : "Annual Total Savings"}
                    </span>
                    <span className="kpi-value" style={{ color: "var(--emerald-ink)" }}>
                      {formatUsd(combinedAnnualAdvantageUsd)}
                    </span>
                    <span className="kpi-note">
                      {locale === "tr"
                        ? "Mükerrer ve aşırı lisans önlendi"
                        : "Duplicate & over-licensing saved"}
                    </span>
                  </div>

                  <div className="kpi-box">
                    <span className="kpi-label">
                      {locale === "tr" ? "Kişi Başı Ortalama" : "Avg Cost / User"}
                    </span>
                    <span className="kpi-value">
                      $
                      {result.totalSeats > 0
                        ? (result.optimalM365MonthlyUsd / result.totalSeats).toFixed(2)
                        : "0.00"}
                    </span>
                    <span className="kpi-note">
                      {locale === "tr" ? "Tam E5: $60.00/kişi" : "vs Blanket E5: $60/u"}
                    </span>
                  </div>
                </div>

                {/* Clean Prescription Card */}
                <section className="panel" aria-labelledby="prescription-heading">
                  <div className="panel-header">
                    <h2 id="prescription-heading" className="panel-title">
                      {locale === "tr" ? "Önerilen Lisans Paketi" : "Recommended License Mix"}
                    </h2>
                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                      <button
                        id="btn-share-scenario"
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                        onClick={copyShareableScenarioLink}
                      >
                        {copiedShareUrl
                          ? locale === "tr"
                            ? "Link Kopyalandı ✓"
                            : "Link Copied ✓"
                          : locale === "tr"
                            ? "Link Paylaş"
                            : "Share Link"}
                      </button>
                      <button
                        id="btn-copy-pitch"
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                        onClick={copyExecutiveSummaryText}
                      >
                        {copiedPitch
                          ? locale === "tr"
                            ? "Kopyalandı ✓"
                            : "Copied ✓"
                          : locale === "tr"
                            ? "Özeti Kopyala"
                            : "Copy Text"}
                      </button>
                      <button
                        id="btn-print-proposal"
                        type="button"
                        className="btn-primary"
                        style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem" }}
                        onClick={() => window.print()}
                      >
                        {locale === "tr" ? "PDF Teklif Al" : "Export PDF"}
                      </button>
                    </div>
                  </div>

                  {result.prescriptions.map((pres) => (
                    <div key={pres.personaId} className="prescription-block">
                      <div className="prescription-head">
                        <h4>
                          {pres.personaName[locale]}{" "}
                          <span style={{ fontWeight: 500, color: "var(--ink-secondary)" }}>
                            ({pres.totalSeats})
                          </span>
                        </h4>
                        <span className="mono-price">
                          {formatUsd(pres.totalMonthlyUsd)}/{locale === "tr" ? "ay" : "mo"}
                        </span>
                      </div>

                      {pres.slices.map((slice, sIdx) => (
                        <div key={sIdx} style={{ marginTop: sIdx > 0 ? "0.55rem" : 0 }}>
                          <div className="sku-formula">
                            <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                              {slice.seats}×
                            </span>
                            <a
                              href={slice.baseSku.officialDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sku-badge"
                            >
                              {slice.baseSku.shortName} ↗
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
                                  {addon.shortName} ↗
                                </a>
                              </React.Fragment>
                            ))}
                            <span className="mono-price" style={{ marginLeft: "auto" }}>
                              ${slice.unitMonthlyUsd.toFixed(2)}/{locale === "tr" ? "kişi" : "u"}
                            </span>
                          </div>

                          <details className="calm-details">
                            <summary>
                              {locale === "tr" ? "Neden bu paket? ▾" : "Why this plan? ▾"}
                            </summary>
                            <p className="rationale-text" style={{ marginTop: "0.25rem" }}>
                              {slice.rationale[locale]}
                            </p>
                          </details>
                        </div>
                      ))}

                      {pres.warnings.map((w, wIdx) => (
                        <div key={wIdx} className="callout amber" style={{ fontSize: "0.79rem" }}>
                          {w[locale]}
                        </div>
                      ))}
                    </div>
                  ))}

                  {/* Compact Current Stack Impact */}
                  {result.overlapFindings.length > 0 && (
                    <div
                      style={{
                        marginTop: "1rem",
                        paddingTop: "0.9rem",
                        borderTop: "1px solid var(--border-subtle)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          marginBottom: "0.55rem",
                        }}
                      >
                        {locale === "tr"
                          ? "Mevcut Yazılımlarınızın Durumu"
                          : "Your Current Tools Impact"}
                      </div>
                      <div style={{ display: "grid", gap: "0.45rem" }}>
                        {result.overlapFindings.map((item) => (
                          <div
                            key={item.competitorId}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "0.5rem",
                              padding: "0.5rem 0.7rem",
                              background: "var(--bg-elevated)",
                              border: "1px solid var(--border-subtle)",
                              borderRadius: "var(--radius-sm)",
                              fontSize: "0.81rem",
                              flexWrap: "wrap",
                            }}
                          >
                            <div>
                              <strong>{item.vendorAndProduct}</strong>
                              <span
                                style={{
                                  display: "block",
                                  fontSize: "0.75rem",
                                  color: "var(--ink-secondary)",
                                }}
                              >
                                {RELATIONSHIP_LABELS[item.relationship][locale]}
                              </span>
                            </div>
                            <span
                              className={`status-tag ${
                                item.action === "migrate" ? "full" : "partial"
                              }`}
                            >
                              {item.action === "migrate"
                                ? locale === "tr"
                                  ? `M365'e Taşınıyor (-${formatUsd(item.estimatedThirdPartyMonthlyUsd)}/ay)`
                                  : `Consolidating (-${formatUsd(item.estimatedThirdPartyMonthlyUsd)}/mo)`
                                : locale === "tr"
                                  ? "Korunuyor · Çakışma Önlendi"
                                  : "Retained · Zero Overlap"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optional Expandable Deep Technical Proof & Save Scenario */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                      marginTop: "0.9rem",
                      paddingTop: "0.75rem",
                      borderTop: "1px solid var(--border-subtle)",
                    }}
                  >
                    {result.migrationDeltas.length > 0 && (
                      <details className="calm-details" style={{ marginTop: 0, width: "100%" }}>
                        <summary>
                          {locale === "tr"
                            ? `Teknik yetenek farkları ve resmi doküman kanıtları (${result.migrationDeltas.length}) ▾`
                            : `Technical capability deltas & official proofs (${result.migrationDeltas.length}) ▾`}
                        </summary>
                        <div className="delta-grid" style={{ marginTop: "0.6rem" }}>
                          {result.migrationDeltas.map((delta) => (
                            <div
                              key={`${delta.competitorName}-${delta.capabilityId}`}
                              className="delta-row"
                            >
                              <div className="delta-top">
                                <strong>{delta.capabilityName[locale]}</strong>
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
                                    {delta.competitorName} ↗
                                  </a>
                                </div>
                              </div>
                              <p className="rationale-text">{delta.summary[locale]}</p>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    <details className="calm-details" style={{ marginTop: 0 }}>
                      <summary>
                        {locale === "tr"
                          ? `Senaryoyu Kaydet / Yükle (${savedScenarios.length}) ▾`
                          : `Save / Load Scenario (${savedScenarios.length}) ▾`}
                      </summary>
                      <div
                        style={{
                          display: "flex",
                          gap: "0.45rem",
                          marginTop: "0.45rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <input
                          type="text"
                          className="search-input"
                          style={{ minWidth: "170px", padding: "0.35rem 0.55rem", fontSize: "0.8rem" }}
                          value={scenarioTitleInput}
                          onChange={(e) => setScenarioTitleInput(e.target.value)}
                          placeholder={locale === "tr" ? "Senaryo adı..." : "Scenario name..."}
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={saveCurrentScenario}
                        >
                          {locale === "tr" ? "Kaydet" : "Save"}
                        </button>
                        {savedScenarios.length > 0 && (
                          <select
                            aria-label="Saved scenarios"
                            className="search-input"
                            style={{ minWidth: "160px", padding: "0.35rem 0.55rem", fontSize: "0.8rem" }}
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) loadSavedScenario(e.target.value);
                            }}
                          >
                            <option value="">
                              {locale === "tr" ? "Kayıtlı seçin..." : "Load saved..."}
                            </option>
                            {savedScenarios.map((sc) => (
                              <option key={sc.id} value={sc.id}>
                                {sc.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </details>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}

        {view === "compare" && <CapabilityMatrixView locale={locale} />}

        {view === "pro_tools" && (
          <div style={{ display: "grid", gap: "1.2rem" }}>
            <div className="workspace-action-bar" style={{ marginBottom: 0 }}>
              <div className="nav-tabs" role="group" aria-label="Pro tools navigation">
                <button
                  type="button"
                  className={`nav-tab ${proSubView === "graph_import" ? "active" : ""}`}
                  onClick={() => setProSubView("graph_import")}
                >
                  {locale === "tr"
                    ? "Mevcut M365 Lisans İçe Aktar (Graph / CSV) & CSP Portföy"
                    : "Import M365 Licenses (Graph / CSV) & CSP Portfolio"}
                </button>
                <button
                  type="button"
                  className={`nav-tab ${proSubView === "official_catalog" ? "active" : ""}`}
                  onClick={() => setProSubView("official_catalog")}
                >
                  {locale === "tr" ? "Resmi 620 SKU & Roadmap" : "Official 620 SKUs & Roadmap"}
                </button>
                <button
                  type="button"
                  className={`nav-tab ${proSubView === "doc_watch" ? "active" : ""}`}
                  onClick={() => setProSubView("doc_watch")}
                >
                  {locale === "tr" ? "Otonom Veri Durumu" : "Autonomous Sync Status"}
                </button>
                <button
                  type="button"
                  className={`nav-tab ${proSubView === "mcp_api" ? "active" : ""}`}
                  onClick={() => setProSubView("mcp_api")}
                >
                  MCP & API
                </button>
              </div>
            </div>

            {proSubView === "graph_import" && (
              <PartnerPortfolioAndGraphView
                locale={locale}
                onApplyScenarioToWorkbench={(payload) => {
                  setSelectedPresetId("graph_audit");
                  setPersonas(payload.personas);
                  setCompetitorSelections(payload.competitorSelections);
                  setRequiredCapabilities(payload.requiredCapabilities);
                  setAgreementMode(payload.agreementMode);
                  setView("plan");
                }}
              />
            )}
            {proSubView === "official_catalog" && <OfficialCatalogExplorerView locale={locale} />}
            {proSubView === "doc_watch" && <OfficialSyncAndMcpView locale={locale} mode="learn" />}
            {proSubView === "mcp_api" && <OfficialSyncAndMcpView locale={locale} mode="mcp" />}
          </div>
        )}

        <footer
          style={{
            marginTop: "3rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.75rem",
            color: "var(--ink-muted)",
            textAlign: "center",
          }}
        >
          {locale === "tr"
            ? "Capagraph bağımsız bir karar platformudur; Microsoft veya listelenen üreticilerle bağlantılı değildir. Bağlayıcı hükümler resmi Product Terms ve üretici sözleşmelerindedir."
            : "Capagraph is an independent decision platform, not affiliated with Microsoft or listed vendors. Refer to official Product Terms for binding licensing rules."}
        </footer>
      </main>
    </div>
  );
}
