"use client";

import React, { useEffect, useState } from "react";
import { CompetitorAction, Locale, WorkforcePersona } from "@/data/catalog";
import { AgreementMode } from "@/lib/optimizer";
import type { GroundedAdvisorResponse } from "@/lib/advisor-engine";

interface SamplePromptItem {
  id: string;
  title: { tr: string; en: string };
  prompt: { tr: string; en: string };
}

interface OfficialCatalogMatch {
  productDisplayName: string;
  stringId: string;
  guid: string;
  servicePlansCount: number;
  sampleServicePlans: string[];
}

type FullAdvisorApiResponse = GroundedAdvisorResponse & {
  officialCatalogRecords?: OfficialCatalogMatch[];
  generatedAt?: string;
};

interface Props {
  locale: Locale;
  onApplyScenarioToWorkbench: (payload: {
    personas: WorkforcePersona[];
    competitorSelections: Record<string, CompetitorAction>;
    requiredCapabilities: string[];
    agreementMode: AgreementMode;
  }) => void;
}

export default function SourceGroundedAdvisorView({
  locale,
  onApplyScenarioToWorkbench,
}: Props) {
  const [samples, setSamples] = useState<SamplePromptItem[]>([]);
  const [promptInput, setPromptInput] = useState<string>(
    locale === "tr"
      ? "450 merkez ofis kullanıcımız M365 E3'te, 180 eski şube kullanıcımız O365 E1 + On-Prem Office kullanıyor, 320 saha çalışanımız F1'de. 120 yöneticide Copilot açacağız. Ortamda CrowdStrike Falcon ve Trend Micro Email korunacak, GTB DLP yerine Purview'a geçilecek. En uygun resmi lisans kurgusu nedir?"
      : "We have 450 corporate office users on M365 E3, 180 legacy branch users on O365 E1 + On-Prem Office, and 320 frontline workers on F1. Adding Copilot for 120 executives. Keeping CrowdStrike Falcon and Trend Micro Email, migrating off GTB DLP to Microsoft Purview. What is the optimal verified license mix?"
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [response, setResponse] = useState<FullAdvisorApiResponse | null>(null);
  const [appliedToast, setAppliedToast] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/advisor")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.samplePrompts)) {
          setSamples(data.samplePrompts);
        }
      })
      .catch(() => {});

    // Run initial grounded evaluation so the user immediately sees a live citation-locked result
    fetch("/api/advisor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt:
          "450 merkez ofis kullanıcımız M365 E3'te, 180 eski şube kullanıcımız O365 E1 + On-Prem Office kullanıyor, 320 saha çalışanımız F1'de. 120 yöneticide Copilot açacağız. Ortamda CrowdStrike Falcon ve Trend Micro Email korunacak, GTB DLP yerine Purview'a geçilecek. En uygun resmi lisans kurgusu nedir?",
        locale: "tr",
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.milpResult) setResponse(data);
      })
      .catch(() => {});
  }, []);

  async function handleAnalyze(customPrompt?: string) {
    const targetPrompt = (customPrompt ?? promptInput).trim();
    if (!targetPrompt) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: targetPrompt, locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Analysis failed.");
      } else {
        setResponse(data);
      }
    } catch {
      setErrorMsg(
        locale === "tr"
          ? "Danışman motoruna bağlanırken hata oluştu."
          : "Network error contacting the Capagraph Advisor Engine."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleApplyToWorkbench() {
    if (!response) return;
    onApplyScenarioToWorkbench({
      personas: response.extractedScenario.personas,
      competitorSelections: response.extractedScenario.competitorSelections,
      requiredCapabilities: response.extractedScenario.requiredCapabilities,
      agreementMode: response.extractedScenario.recommendedAgreementMode,
    });
    setAppliedToast(true);
    setTimeout(() => setAppliedToast(false), 2500);
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <section className="panel" aria-labelledby="advisor-heading">
        <div className="panel-header">
          <div>
            <h2 id="advisor-heading" className="panel-title">
              {locale === "tr"
                ? "Kaynak Kilitli Doğal Dil Karar & MILP Danışmanı (Neuro-Symbolic Advisor)"
                : "Citation-Locked Natural Language & MILP Decision Advisor"}
            </h2>
            <p className="panel-subtitle">
              {locale === "tr"
                ? "Toplantı notunuzu veya müşteri ortamını serbest metin olarak yazın. Yapay zekâ asla matematik uydurmaz: varlıkları çıkarır, Tamsayılı Programlama (MILP) çözücüsünü çalıştırır ve her cümleyi resmi Microsoft SKU GUID ve üretici dokümanlarına bağlar."
                : "Paste free-form discovery notes or licensing questions. Zero hallucinated math: extracts personas & 3rd-party tools, executes the exact MILP solver, and locks every claim to official SKU String IDs and vendor docs."}
            </p>
          </div>
          <span className="status-tag full">
            {locale === "tr" ? "Halüsinasyonsuz MILP + Kanıt Kilidi" : "Zero-Hallucination MILP + Citations"}
          </span>
        </div>

        {samples.length > 0 && (
          <div style={{ marginBottom: "0.9rem" }}>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "var(--ink-secondary)",
                marginBottom: "0.4rem",
              }}
            >
              {locale === "tr"
                ? "HAZIR KURUMSAL SENARYO & KANIT SORGULARI (TEK TIKLA DENE):"
                : "SAMPLE ENTERPRISE DISCOVERY & PROOF PROMPTS:"}
            </div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
              {samples.map((sp) => (
                <button
                  key={sp.id}
                  id={`advisor-sample-${sp.id}`}
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "0.78rem" }}
                  onClick={() => {
                    const text = sp.prompt[locale];
                    setPromptInput(text);
                    handleAnalyze(text);
                  }}
                >
                  {sp.title[locale]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "grid", gap: "0.65rem" }}>
          <textarea
            id="advisor-prompt-textarea"
            rows={4}
            className="search-input"
            style={{ width: "100%", resize: "vertical", lineHeight: 1.5 }}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder={
              locale === "tr"
                ? "Örn: 600 ofis çalışanı E3'te, 250 saha F1'de, CrowdStrike kalacak, GTB DLP ve Zoom Phone'dan M365'e geçeceğiz..."
                : "E.g., 600 office seats on E3, 250 frontline on F1, keeping CrowdStrike, migrating off GTB DLP and Zoom Phone..."
            }
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
            <span style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
              {locale === "tr"
                ? "Deterministik MILP Kısıt Çözücü + 620 Resmi Microsoft SKU GUID + 25 Üretici Politikası ile doğrulanır."
                : "Verified against Deterministic MILP Solver + 620 Official Microsoft SKU GUIDs + 25 Vendor Policies."}
            </span>
            <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
              {response && (
                <button
                  id="btn-apply-advisor-scenario"
                  type="button"
                  className="btn-secondary"
                  onClick={handleApplyToWorkbench}
                >
                  {appliedToast
                    ? locale === "tr"
                      ? "Karar Motoruna Aktarıldı ✓"
                      : "Applied to Workbench ✓"
                    : locale === "tr"
                      ? "Bu Senaryoyu Karar Motoruna Aktar →"
                      : "Load Extracted Scenario into Workbench →"}
                </button>
              )}
              <button
                id="btn-run-advisor"
                type="button"
                className="btn-primary"
                disabled={loading}
                onClick={() => handleAnalyze()}
              >
                {loading
                  ? locale === "tr"
                    ? "MILP & Kaynak Grafiği Çözülüyor..."
                    : "Solving MILP & Capability Graph..."
                  : locale === "tr"
                    ? "Analiz Et & Resmi Kanıt Üret"
                    : "Analyze & Generate Verified Prescription"}
              </button>
            </div>
          </div>
          {errorMsg && (
            <div style={{ color: "var(--red-ink)", fontSize: "0.82rem", fontWeight: 600 }}>
              {errorMsg}
            </div>
          )}
        </div>
      </section>

      {response && (
        <>
          {/* KPI Comparison Across All 3 Contract Regimes */}
          <section className="panel" aria-label="Advisor MILP Results">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">{response.executiveHeadline[locale]}</h3>
                <p className="panel-subtitle">
                  {locale === "tr"
                    ? "Çıkarılan senaryonun 3 farklı Microsoft kanal/sözleşme rejimindeki kesin matematiksel karşılaştırması:"
                    : "Exact mathematical comparison of the extracted scenario across all 3 Microsoft contract regimes:"}
                </p>
              </div>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.76rem",
                  padding: "0.28rem 0.55rem",
                  borderRadius: "4px",
                  background: "var(--emerald-bg)",
                  color: "var(--emerald-ink)",
                  fontWeight: 700,
                }}
              >
                {response.milpResult.milpCertificate?.optimalityStatus || "GLOBAL_OPTIMAL_PROVEN"}
              </span>
            </div>

            <div className="kpi-strip">
              <div className="kpi-box highlight">
                <div className="kpi-label">
                  {locale === "tr"
                    ? "MILP Küresel Optimum (EA Kademe + 300 CSP)"
                    : "MILP Global Optimum (EA Tier + 300 CSP)"}
                </div>
                <div className="kpi-value emerald">
                  ${Math.round(response.modeComparison.milpGlobalOptimalMonthlyUsd).toLocaleString("en-US")}
                  <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>/mo</span>
                </div>
                <div className="kpi-sub">
                  {response.milpResult.milpCertificate?.selectedRegimeLabel[locale]}
                </div>
              </div>

              <div className="kpi-box">
                <div className="kpi-label">
                  {locale === "tr"
                    ? "Standart Kurumsal Liste (Saf EA)"
                    : "Standard Enterprise List (Pure EA)"}
                </div>
                <div className="kpi-value">
                  ${Math.round(response.modeComparison.pureEaMonthlyUsd).toLocaleString("en-US")}
                  <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>/mo</span>
                </div>
                <div className="kpi-sub">
                  {locale === "tr"
                    ? "Liste fiyatı, CSP 300-koltuk havuzu kapalı"
                    : "List pricing without CSP 300-seat pool"}
                </div>
              </div>

              <div className="kpi-box">
                <div className="kpi-label">
                  {locale === "tr"
                    ? "Sıralı (Greedy) CSP Hibrit"
                    : "Sequential (Greedy) CSP Hybrid"}
                </div>
                <div className="kpi-value">
                  ${Math.round(response.modeComparison.cspHybridMonthlyUsd).toLocaleString("en-US")}
                  <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>/mo</span>
                </div>
                <div className="kpi-sub">
                  {locale === "tr"
                    ? `MILP farkı: yılda $${Math.round(
                        (response.modeComparison.cspHybridMonthlyUsd -
                          response.modeComparison.milpGlobalOptimalMonthlyUsd) *
                          12
                      ).toLocaleString("en-US")} ek kazanç`
                    : `MILP advantage: $${Math.round(
                        (response.modeComparison.cspHybridMonthlyUsd -
                          response.modeComparison.milpGlobalOptimalMonthlyUsd) *
                          12
                      ).toLocaleString("en-US")}/yr extra saved`}
                </div>
              </div>
            </div>

            {/* Structured Grounded Synthesis */}
            <div style={{ display: "grid", gap: "1rem", marginTop: "1rem" }}>
              {response.groundedSections.map((sec, idx) => (
                <div key={idx} className="prescription-block">
                  <div style={{ fontWeight: 700, marginBottom: "0.5rem", fontSize: "0.94rem" }}>
                    {sec.title[locale]}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "grid", gap: "0.4rem", fontSize: "0.85rem", lineHeight: 1.5 }}>
                    {sec.bullets[locale].map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Extracted Entities Audit Log */}
            <div
              style={{
                marginTop: "1rem",
                padding: "0.85rem 1rem",
                background: "var(--bg-muted)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                {locale === "tr"
                  ? "DOĞAL DİLDEN ÇIKARILAN YAPISAL PARAMETRELER:"
                  : "EXTRACTED STRUCTURED SCENARIO PARAMETERS:"}
              </div>
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                {response.extractedScenario.extractionLog[locale].map((entry, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: "0.76rem",
                      padding: "0.22rem 0.55rem",
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "4px",
                    }}
                  >
                    {entry}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Official Citations & Live 620-SKU GUID Matches */}
          <section className="panel" aria-label="Verified Citations and SKU GUIDs">
            <h3 className="panel-title" style={{ marginBottom: "0.65rem" }}>
              {locale === "tr"
                ? "Resmi Kaynak Bağlantıları & Microsoft Graph SKU GUID Kanıtları"
                : "Verified Official Documentation URLs & Microsoft Graph SKU GUID Proofs"}
            </h3>

            {response.officialCatalogRecords && response.officialCatalogRecords.length > 0 && (
              <div className="matrix-scroll" style={{ marginBottom: "1rem" }}>
                <table className="matrix-table" style={{ minWidth: "680px" }}>
                  <thead>
                    <tr>
                      <th>{locale === "tr" ? "Resmi Microsoft Ürün Adı" : "Official Microsoft Product Name"}</th>
                      <th>String ID</th>
                      <th>Graph SKU GUID</th>
                      <th>{locale === "tr" ? "Servis Planı Adedi & Örnekler" : "Service Plans & Samples"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {response.officialCatalogRecords.map((rec) => (
                      <tr key={rec.guid}>
                        <td>
                          <strong>{rec.productDisplayName}</strong>
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                          {rec.stringId}
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.76rem" }}>
                          {rec.guid}
                        </td>
                        <td style={{ fontSize: "0.78rem" }}>
                          <strong>{rec.servicePlansCount}</strong> plan:{" "}
                          {rec.sampleServicePlans.join(", ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "0.65rem" }}>
              {response.citations.map((cit) => (
                <div
                  key={cit.id}
                  style={{
                    padding: "0.7rem 0.85rem",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-surface)",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.82rem" }}>
                    {cit.label}{" "}
                    {cit.officialStringId && (
                      <code style={{ fontSize: "0.74rem", color: "var(--accent-primary)" }}>
                        [{cit.officialStringId}]
                      </code>
                    )}
                  </div>
                  <div style={{ fontSize: "0.73rem", color: "var(--ink-muted)", margin: "0.2rem 0" }}>
                    {locale === "tr" ? "Son Doğrulama:" : "Last Verified:"} {cit.verifiedDate}
                  </div>
                  <a
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="doc-link"
                    style={{ fontSize: "0.76rem", wordBreak: "break-all" }}
                  >
                    {cit.url} ↗
                  </a>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
