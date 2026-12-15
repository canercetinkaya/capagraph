"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  Locale,
  RELATIONSHIP_LABELS,
  SCENARIO_PRESETS,
  WorkforcePersona,
} from "@/data/catalog";
import { AgreementMode } from "@/lib/optimizer";
import type { GraphTenantAuditReport } from "@/lib/graph-tenant-audit";

interface SampleTenantMeta {
  id: string;
  title: { tr: string; en: string };
  payload: unknown;
}

export interface CspClientAccount {
  id: string;
  clientName: string;
  renewalDate: string;
  totalSeats: number;
  currentMonthlyUsd: number;
  milpOptimalMonthlyUsd: number;
  annualSavingsUsd: number;
  ecosystemSummary: string;
  personas: WorkforcePersona[];
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
}

const PORTFOLIO_STORAGE_KEY = "capagraph_csp_portfolio_v1";

const DEFAULT_PORTFOLIO_CLIENTS: CspClientAccount[] = [
  {
    id: "csp-acct-1",
    clientName: "Anadolu Üretim & Perakende Holding A.Ş.",
    renewalDate: "2027-01-15",
    totalSeats: 890,
    currentMonthlyUsd: 33285,
    milpOptimalMonthlyUsd: 26397,
    annualSavingsUsd: 82656,
    ecosystemSummary: "CrowdStrike Keep · GTB DLP -> Purview Migrate · 78 Copilot",
    personas: SCENARIO_PRESETS[0].personas,
    competitorSelections: SCENARIO_PRESETS[0].competitorSelections,
    requiredCapabilities: SCENARIO_PRESETS[0].requiredCapabilities,
  },
  {
    id: "csp-acct-2",
    clientName: "Global FinTech Teknoloji (CSP + ISV Co-Sell)",
    renewalDate: "2027-03-01",
    totalSeats: 380,
    currentMonthlyUsd: 16420,
    milpOptimalMonthlyUsd: 11290,
    annualSavingsUsd: 61560,
    ecosystemSummary: "Jamf Pro + Veeam + DocuSign Keep · Slack -> Teams",
    personas:
      SCENARIO_PRESETS[3]?.personas || SCENARIO_PRESETS[1].personas,
    competitorSelections:
      SCENARIO_PRESETS[3]?.competitorSelections || SCENARIO_PRESETS[1].competitorSelections,
    requiredCapabilities:
      SCENARIO_PRESETS[3]?.requiredCapabilities || SCENARIO_PRESETS[1].requiredCapabilities,
  },
];

interface Props {
  locale: Locale;
  onApplyScenarioToWorkbench: (payload: {
    personas: WorkforcePersona[];
    competitorSelections: Record<string, CompetitorAction>;
    requiredCapabilities: string[];
    agreementMode: AgreementMode;
  }) => void;
}

export default function PartnerPortfolioAndGraphView({
  locale,
  onApplyScenarioToWorkbench,
}: Props) {
  const [subTab, setSubTab] = useState<"graph_audit" | "csp_portfolio" | "isv_portal">(
    "graph_audit"
  );
  const [powerShellCmd, setPowerShellCmd] = useState<string>("");
  const [sampleTenants, setSampleTenants] = useState<SampleTenantMeta[]>([]);
  const [rawInput, setRawInput] = useState<string>("");
  const [loadingAudit, setLoadingAudit] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string>("");
  const [auditReport, setAuditReport] = useState<GraphTenantAuditReport | null>(null);
  const [newClientName, setNewClientName] = useState<string>("");
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const [portfolio, setPortfolio] = useState<CspClientAccount[]>(DEFAULT_PORTFOLIO_CLIENTS);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const stored = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) setPortfolio(parsed);
        }
      } catch {}
    });

    fetch("/api/tenant-audit")
      .then((r) => r.json())
      .then((data) => {
        if (typeof data?.powerShellSnippet === "string") {
          setPowerShellCmd(data.powerShellSnippet);
        }
        if (Array.isArray(data?.sampleTenants) && data.sampleTenants.length > 0) {
          setSampleTenants(data.sampleTenants);
          const firstJson = JSON.stringify(data.sampleTenants[0].payload, null, 2);
          setRawInput(firstJson);
          return fetch("/api/tenant-audit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rawPayload: firstJson }),
          }).then((r2) => r2.json());
        }
        return null;
      })
      .then((auditData) => {
        if (auditData?.report) setAuditReport(auditData.report);
      })
      .catch(() => {});
  }, []);

  async function runAudit(overridePayload?: string) {
    const target = (overridePayload ?? rawInput).trim();
    if (!target) return;
    setLoadingAudit(true);
    setAuditError("");
    try {
      const res = await fetch("/api/tenant-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawPayload: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuditError(data?.error || "Audit failed.");
      } else if (data?.report) {
        setAuditReport(data.report);
      }
    } catch {
      setAuditError(
        locale === "tr"
          ? "Graph denetim servisine erişilirken hata oluştu."
          : "Network error running Graph subscribedSkus audit."
      );
    } finally {
      setLoadingAudit(false);
    }
  }

  function addAuditedTenantToPortfolio() {
    if (!auditReport) return;
    const name =
      newClientName.trim() ||
      `${locale === "tr" ? "Graph Keşif Müşterisi" : "Audited Graph Tenant"} (${auditReport.totalConsumedUnits} seats)`;
    const item: CspClientAccount = {
      id: `csp-${Date.now()}`,
      clientName: name,
      renewalDate: "2027-04-01",
      totalSeats: auditReport.totalConsumedUnits,
      currentMonthlyUsd: Math.round(auditReport.currentEstimatedMonthlyUsd),
      milpOptimalMonthlyUsd: Math.round(auditReport.milpOptimization.optimalM365MonthlyUsd),
      annualSavingsUsd: Math.round(auditReport.netAnnualRenewalSavingsUsd),
      ecosystemSummary: `Graph Audit (${auditReport.auditedLines.length} SKUs · ${auditReport.totalUnassignedUnits} Shelfware)`,
      personas: auditReport.reconstructedPersonas,
      competitorSelections: {},
      requiredCapabilities: auditReport.inferredRequiredCapabilities,
    };
    const updated = [item, ...portfolio];
    setPortfolio(updated);
    setNewClientName("");
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
    if (window.confirm(locale === "tr"
      ? "Müşteri adları ve tahmini maliyetlerle portföyü bu tarayıcıda kalıcı olarak saklamak istiyor musunuz? İptal ederseniz yeni kayıt yalnızca açık sayfada kalır."
      : "Persist the portfolio including client names and estimated costs in this browser? Cancel to keep the new entry in this page only.")) {
      try {
        window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        window.alert(locale === "tr" ? "Portföy yalnızca açık sayfada tutuluyor." : "Portfolio is available in this page only.");
      }
    }
  }

  function exportPortfolioJson() {
    if (!window.confirm(locale === "tr" ? "Müşteri ve maliyet bilgilerini içeren JSON dosyası indirilsin mi?" : "Download JSON including client and cost data?")) return;
    const blob = new Blob([JSON.stringify(portfolio, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "capagraph-csp-portfolio.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      {/* Faz 3 Sub-Navigation */}
      <div className="workspace-action-bar" style={{ marginBottom: 0 }}>
        <div className="nav-tabs" role="group" aria-label="Enterprise ecosystem modules">
          <button
            id="subtab-graph-audit"
            type="button"
            className={`nav-tab ${subTab === "graph_audit" ? "active" : ""}`}
            onClick={() => setSubTab("graph_audit")}
          >
            {locale === "tr"
              ? "A. Microsoft Graph subscribedSkus & Atıl Lisans Analizi"
              : "A. Microsoft Graph subscribedSkus & Shelfware Audit"}
          </button>
          <button
            id="subtab-csp-portfolio"
            type="button"
            className={`nav-tab ${subTab === "csp_portfolio" ? "active" : ""}`}
            onClick={() => setSubTab("csp_portfolio")}
          >
            {locale === "tr"
              ? `B. Çok Müşterili CSP / Partner Portföyü (${portfolio.length})`
              : `B. Multi-Client CSP / Partner Portfolio (${portfolio.length})`}
          </button>
          <button
            id="subtab-isv-portal"
            type="button"
            className={`nav-tab ${subTab === "isv_portal" ? "active" : ""}`}
            onClick={() => setSubTab("isv_portal")}
          >
            {locale === "tr"
              ? "C. Doğrulanmış ISV & Birlikte Satış (Co-Sell) Dizini"
              : "C. Verified ISV & Co-Sell Portal"}
          </button>
        </div>
      </div>

      {subTab === "graph_audit" && (
        <>
          <section className="panel" aria-labelledby="graph-audit-heading">
            <div className="panel-header">
              <div>
                <h2 id="graph-audit-heading" className="panel-title">
                  {locale === "tr"
                    ? "Salt-Okunur Microsoft Graph (subscribedSkus) & Admin Center CSV Keşif Motoru"
                    : "Read-Only Microsoft Graph (subscribedSkus) & Admin Center CSV Discovery Engine"}
                </h2>
                <p className="panel-subtitle">
                  {locale === "tr"
                    ? "Hiçbir kullanıcı kimliği (PII/UPN) veya yazma izni gerekmez. Graph `/v1.0/subscribedSkus` çıktısını veya `SkuPartNumber,Enabled,Consumed` CSV tablosunu yapıştırın; 620 resmi SKU GUID ile atıl koltukları, `SPE_F1 = M365 F3` tuzaklarını ve MILP yenileme reçetesini anında çıkarın."
                    : "Zero PII/UPNs or write permissions required. Paste Graph `/v1.0/subscribedSkus` JSON or `SkuPartNumber,Enabled,Consumed` CSV to audit shelfware, `SPE_F1 = M365 F3` quirks, and reconstruct MILP personas."}
                </p>
              </div>
              <span className="status-tag full">
                {locale === "tr" ? "Sıfır PII · Salt-Okunur Keşif" : "Zero-PII · Read-Only Audit"}
              </span>
            </div>

            {powerShellCmd && (
              <div style={{ marginBottom: "0.9rem" }}>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "var(--ink-secondary)",
                    marginBottom: "0.3rem",
                  }}
                >
                  {locale === "tr"
                    ? "MÜŞTERİ VEYA PARTNER ORTAMINDA ÇALIŞTIRILACAK SALT-OKUNUR GRAPH KOMUTU:"
                    : "READ-ONLY GRAPH POWERSHELL COMMAND FOR CUSTOMER/CSP DISCOVERY:"}
                </div>
                <pre className="code-pre" style={{ padding: "0.65rem 0.9rem", fontSize: "0.76rem" }}>
                  {powerShellCmd}
                </pre>
              </div>
            )}

            {sampleTenants.length > 0 && (
              <div style={{ marginBottom: "0.85rem" }}>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "var(--ink-secondary)",
                    marginBottom: "0.35rem",
                  }}
                >
                  {locale === "tr"
                    ? "ÖRNEK GERÇEK GRAPH TENANT DÖKÜMLERİ (TEK TIKLA YÜKLE):"
                    : "SAMPLE REAL-WORLD GRAPH TENANT PAYLOADS:"}
                </div>
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                  {sampleTenants.map((st) => (
                    <button
                      key={st.id}
                      id={`sample-tenant-${st.id}`}
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: "0.78rem" }}
                      onClick={() => {
                        const formatted = JSON.stringify(st.payload, null, 2);
                        setRawInput(formatted);
                        runAudit(formatted);
                      }}
                    >
                      {st.title[locale]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              id="graph-payload-textarea"
              rows={7}
              className="search-input"
              style={{
                width: "100%",
                fontFamily: "var(--font-mono)",
                fontSize: "0.77rem",
                lineHeight: 1.45,
                resize: "vertical",
              }}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />

            <div
              style={{
                marginTop: "0.7rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.6rem",
              }}
            >
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="text"
                  className="search-input"
                  style={{ minWidth: "220px", padding: "0.42rem 0.68rem", fontSize: "0.8rem" }}
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? "Müşteri adı (CSP Portföyüne kaydetmek için)..."
                      : "Client name (to save into CSP Portfolio)..."
                  }
                />
                <button
                  id="btn-save-to-portfolio"
                  type="button"
                  className="btn-secondary"
                  disabled={!auditReport}
                  onClick={addAuditedTenantToPortfolio}
                >
                  {savedToast
                    ? locale === "tr"
                      ? "CSP Portföyüne Eklendi ✓"
                      : "Saved to CSP Portfolio ✓"
                    : locale === "tr"
                      ? "+ CSP Portföyüne Ekle"
                      : "+ Add to CSP Portfolio"}
                </button>
              </div>

              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
                {auditReport && (
                  <button
                    id="btn-import-graph-to-workbench"
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      onApplyScenarioToWorkbench({
                        personas: auditReport.reconstructedPersonas,
                        competitorSelections: {},
                        requiredCapabilities: auditReport.inferredRequiredCapabilities,
                        agreementMode: "milp_global_optimal",
                      })
                    }
                  >
                    {locale === "tr"
                      ? "Keşfedilen Profilleri Karar Motoruna Aktar →"
                      : "Import Discovered Cohorts to Workbench →"}
                  </button>
                )}
                <button
                  id="btn-run-graph-audit"
                  type="button"
                  className="btn-primary"
                  disabled={loadingAudit}
                  onClick={() => runAudit()}
                >
                  {loadingAudit
                    ? locale === "tr"
                      ? "620 SKU GUID & MILP Taranıyor..."
                      : "Auditing 620 SKU GUIDs & MILP..."
                    : locale === "tr"
                      ? "Graph Lisanslarını Denetle"
                      : "Audit Graph Subscriptions"}
                </button>
              </div>
            </div>

            {auditError && (
              <div style={{ marginTop: "0.5rem", color: "var(--red-ink)", fontWeight: 600, fontSize: "0.82rem" }}>
                {auditError}
              </div>
            )}
          </section>

          {auditReport && (
            <section className="panel" aria-label="Graph Tenant Audit Results">
              <div className="kpi-strip">
                <div className="kpi-box">
                  <span className="kpi-label">
                    {locale === "tr"
                      ? "Mevcut Tahmini Aylık Fatura"
                      : "Current Est. Monthly Spend"}
                  </span>
                  <span className="kpi-value">
                    ${Math.round(auditReport.currentEstimatedMonthlyUsd).toLocaleString("en-US")}
                  </span>
                  <span className="kpi-note">
                    {auditReport.totalConsumedUnits} / {auditReport.totalSubscribedUnits}{" "}
                    {locale === "tr" ? "aktif taban koltuk" : "assigned base seats"}
                  </span>
                </div>

                <div className="kpi-box">
                  <span className="kpi-label">
                    {locale === "tr"
                      ? "Yıllık Atıl Lisans (Shelfware) İsrafı"
                      : "Annual Unassigned Shelfware Waste"}
                  </span>
                  <span className="kpi-value" style={{ color: "var(--amber-ink)" }}>
                    ${Math.round(auditReport.shelfwareAnnualUsd).toLocaleString("en-US")}
                  </span>
                  <span className="kpi-note">
                    {locale === "tr"
                      ? "Hiçbir kullanıcıya atanmamış koltuklar"
                      : "Paid licenses with zero user assignment"}
                  </span>
                </div>

                <div className="kpi-box optimal">
                  <span className="kpi-label">
                    {locale === "tr"
                      ? "MILP Yenileme Optimumu + Yıllık Net Kazanç"
                      : "MILP Renewal Optimum + Net Annual Savings"}
                  </span>
                  <span className="kpi-value" style={{ color: "var(--emerald-ink)" }}>
                    ${Math.round(auditReport.netAnnualRenewalSavingsUsd).toLocaleString("en-US")}/yr
                  </span>
                  <span className="kpi-note">
                    {locale === "tr"
                      ? `Yeni aylık hedef: $${Math.round(
                          auditReport.milpOptimization.optimalM365MonthlyUsd
                        ).toLocaleString("en-US")}/ay`
                      : `New monthly target: $${Math.round(
                          auditReport.milpOptimization.optimalM365MonthlyUsd
                        ).toLocaleString("en-US")}/mo`}
                  </span>
                </div>
              </div>

              {auditReport.findings.map((f, idx) => (
                <div
                  key={idx}
                  className={`callout ${
                    f.severity === "critical_waste" || f.severity === "governance_gap"
                      ? "amber"
                      : "emerald"
                  }`}
                  style={{ marginTop: "0.75rem" }}
                >
                  <strong>{f.title[locale]}:</strong> {f.detail[locale]}
                </div>
              ))}

              <div className="matrix-scroll" style={{ marginTop: "1rem" }}>
                <table className="matrix-table">
                  <thead>
                    <tr>
                      <th>String ID (`skuPartNumber`)</th>
                      <th>{locale === "tr" ? "Resmi Microsoft Ürün Adı" : "Official Product Name"}</th>
                      <th>Graph `skuId` GUID</th>
                      <th>{locale === "tr" ? "Satın Alınan / Atanan / Atıl" : "Enabled / Assigned / Idle"}</th>
                      <th>{locale === "tr" ? "Aylık Tutar & Denetim Notu" : "Monthly Spend & Audit Note"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditReport.auditedLines.map((ln) => (
                      <tr key={`${ln.skuPartNumber}-${ln.resolvedGuid}`}>
                        <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                          {ln.skuPartNumber}
                        </td>
                        <td>
                          <strong>{ln.officialProductName}</strong>
                          <span className="cell-note-preview">
                            {ln.servicePlansCount}{" "}
                            {locale === "tr" ? "resmi servis planı" : "official service plans"}
                          </span>
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
                          {ln.resolvedGuid}
                        </td>
                        <td>
                          <strong>{ln.enabledUnits}</strong> / {ln.consumedUnits} /{" "}
                          <span
                            style={{
                              color:
                                ln.unassignedUnits > 0 ? "var(--amber-ink)" : "var(--emerald-ink)",
                              fontWeight: 700,
                            }}
                          >
                            {ln.unassignedUnits}
                          </span>
                        </td>
                        <td>
                          <strong>${ln.currentMonthlySpendUsd.toLocaleString("en-US")}/mo</strong>
                          {ln.auditNotes.map((nt, nIdx) => (
                            <span key={nIdx} className="cell-note-preview">
                              • {nt[locale]}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {subTab === "csp_portfolio" && (
        <section className="panel" aria-labelledby="csp-portfolio-heading">
          <div className="panel-header">
            <div>
              <h2 id="csp-portfolio-heading" className="panel-title">
                {locale === "tr"
                  ? "Çok Müşterili CSP / MSP & Danışman Yenileme Portföyü"
                  : "Multi-Client CSP / MSP & Advisory Renewal Portfolio"}
              </h2>
              <p className="panel-subtitle">
                {locale === "tr"
                  ? "Birden fazla kurumsal müşterinin yenileme tarihlerini, mevcut M365 faturalarını ve MILP konsolidasyon fırsatlarını tek çalışma alanında yönetin."
                  : "Manage renewal timelines, current M365 spend, and MILP consolidation opportunities across all client accounts."}
              </p>
            </div>
            <button
              id="btn-export-portfolio"
              type="button"
              className="btn-secondary"
              onClick={exportPortfolioJson}
            >
              {locale === "tr" ? "Portföy JSON Dışa Aktar" : "Export Portfolio JSON"}
            </button>
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>{locale === "tr" ? "Müşteri Hesabı" : "Client Account"}</th>
                  <th>{locale === "tr" ? "Yenileme Tarihi" : "Renewal Date"}</th>
                  <th>{locale === "tr" ? "Koltuk" : "Seats"}</th>
                  <th>{locale === "tr" ? "Mevcut Aylık" : "Current / mo"}</th>
                  <th>{locale === "tr" ? "MILP Optimum / ay" : "MILP Optimal / mo"}</th>
                  <th>{locale === "tr" ? "Yıllık Tasarruf Potansiyeli" : "Annual Savings Opportunity"}</th>
                  <th>{locale === "tr" ? "İşlem" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.map((acct) => (
                  <tr key={acct.id}>
                    <td>
                      <strong>{acct.clientName}</strong>
                      <span className="cell-note-preview">{acct.ecosystemSummary}</span>
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{acct.renewalDate}</td>
                    <td>{acct.totalSeats.toLocaleString("en-US")}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      ${acct.currentMonthlyUsd.toLocaleString("en-US")}
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                      ${acct.milpOptimalMonthlyUsd.toLocaleString("en-US")}
                    </td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontWeight: 700,
                        color: "var(--emerald-ink)",
                      }}
                    >
                      ${acct.annualSavingsUsd.toLocaleString("en-US")}/yr
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ fontSize: "0.78rem", padding: "0.35rem 0.65rem" }}
                        onClick={() =>
                          onApplyScenarioToWorkbench({
                            personas: acct.personas,
                            competitorSelections: acct.competitorSelections,
                            requiredCapabilities: acct.requiredCapabilities,
                            agreementMode: "milp_global_optimal",
                          })
                        }
                      >
                        {locale === "tr" ? "Çalışma Alanına Yükle →" : "Open in Workbench →"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === "isv_portal" && (
        <section className="panel" aria-labelledby="isv-portal-heading">
          <div className="panel-header">
            <div>
              <h2 id="isv-portal-heading" className="panel-title">
                {locale === "tr"
                  ? "Doğrulanmış 3. Parti ISV Birlikte Yaşam & Co-Sell Şeffaflık Dizini"
                  : "Verified 3rd-Party ISV Co-Existence & Co-Sell Transparency Directory"}
              </h2>
              <p className="panel-subtitle">
                {locale === "tr"
                  ? "Anayasal İlke: `VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING`. Hem Microsoft CSP'leri hem de bağımsız yazılım üreticileri (ISV) ürünlerinin M365 ile nerede örtüştüğünü ve nerede yerel boşluk doldurduğunu resmi kanıtlarıyla burada doğrular."
                  : "Constitutional Rule: `VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING`. Neutral proof portal showing where ISV solutions overlap or fill native gaps in Microsoft 365."}
              </p>
            </div>
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>{locale === "tr" ? "Üretici & Ürün" : "ISV Vendor & Product"}</th>
                  <th>{locale === "tr" ? "M365 Mimari İlişki Tipi" : "M365 Architectural Relationship"}</th>
                  <th>{locale === "tr" ? "İlgili M365 Katmanı" : "M365 Counterpart"}</th>
                  <th>{locale === "tr" ? "Son Doğrulama & Kanıt" : "Verified Date & Proof"}</th>
                </tr>
              </thead>
              <tbody>
                {COMPETITOR_PRODUCTS.map((comp) => (
                  <tr key={comp.id}>
                    <td>
                      <strong>
                        {comp.vendor} — {comp.productName}
                      </strong>
                      <span className="cell-note-preview">{comp.partnerPitchBrief[locale]}</span>
                    </td>
                    <td>
                      <span
                        className={`status-tag ${
                          comp.relationship === "fills_native_gap" ||
                          comp.relationship === "integrates_enhances"
                            ? "full"
                            : "partial"
                        }`}
                      >
                        {RELATIONSHIP_LABELS[comp.relationship][locale]}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8rem" }}>{comp.overlapsM365Suite}</td>
                    <td>
                      <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                        {comp.lastVerified}
                      </div>
                      <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.2rem", flexWrap: "wrap" }}>
                        <Link
                          href={`/compare/${comp.id}-vs-microsoft-365`}
                          className="doc-link"
                          style={{ fontSize: "0.76rem" }}
                        >
                          {locale === "tr" ? "SEO Karşılaştırma Sayfası →" : "Compare Page →"}
                        </Link>
                        <a
                          href={comp.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                          style={{ fontSize: "0.76rem" }}
                        >
                          {locale === "tr" ? "Resmi Doküman ↗" : "Official Doc ↗"}
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
