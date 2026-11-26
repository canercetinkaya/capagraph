"use client";

import React, { useState } from "react";
import { CompetitorAction, Locale, WorkforcePersona } from "@/data/catalog";
import type { GraphTenantAuditReport } from "@/lib/graph-tenant-audit";

interface Props {
  locale: Locale;
  competitorSelections: Record<string, CompetitorAction>;
  onApplyAudit: (personas: WorkforcePersona[], inferredCaps: string[]) => void;
  onClose: () => void;
}

const SAMPLE_HOLDING_CSV = `SkuPartNumber,Enabled,Consumed
SPE_E5,140,115
SPE_E3,420,380
SPE_F1,280,260
EMS,95,95
POWER_BI_PRO,80,80`;

const SAMPLE_MIDMARKET_CSV = `SkuPartNumber,Enabled,Consumed
SPB,260,245
INFORMATION_PROTECTION_COMPLIANCE,60,55
MCOEV,90,85
MICROSOFT_365_COPILOT,40,38`;

export default function TenantCsvAuditPanel({
  locale,
  competitorSelections,
  onApplyAudit,
  onClose,
}: Props) {
  const [rawInput, setRawInput] = useState<string>(SAMPLE_HOLDING_CSV);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [report, setReport] = useState<GraphTenantAuditReport | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<boolean>(false);

  async function runAudit(payloadText: string) {
    setLoading(true);
    setErrorMsg("");
    setAppliedBanner(false);
    try {
      const res = await fetch("/api/tenant-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: payloadText,
          competitorSelections,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.report) {
        setErrorMsg(data.error || "Geçersiz lisans dökümü.");
        return;
      }
      setReport(data.report as GraphTenantAuditReport);
    } catch {
      setErrorMsg("Analiz sırasında bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || "");
      setRawInput(txt);
      runAudit(txt);
    };
    reader.readAsText(file);
  }

  return (
    <section className="v4-profile-panel" aria-label="Mevcut Lisans Dökümü (CSV) Analizi">
      <div className="v4-profile-header">
        <div>
          <h2 style={{ marginBottom: 0 }}>
            {locale === "tr"
              ? "Mevcut Kiracı Lisans Dökümü (CSV / Graph) Analizi"
              : "Existing Tenant License Export (CSV / Graph) Audit"}
          </h2>
        </div>

        <div className="v3-preset-pills">
          <label className="v3-pill" style={{ cursor: "pointer" }}>
            {locale === "tr" ? "CSV / JSON Dosya Seç" : "Upload CSV / JSON"}
            <input
              type="file"
              accept=".csv,.txt,.json"
              onChange={handleFileUpload}
              style={{ display: "none" }}
            />
          </label>
          <button
            type="button"
            className="v3-pill"
            onClick={() => {
              setRawInput(SAMPLE_HOLDING_CSV);
              runAudit(SAMPLE_HOLDING_CSV);
            }}
          >
            {locale === "tr" ? "Örnek: Holding CSV" : "Sample: Enterprise CSV"}
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={() => {
              setRawInput(SAMPLE_MIDMARKET_CSV);
              runAudit(SAMPLE_MIDMARKET_CSV);
            }}
          >
            {locale === "tr" ? "Örnek: KOBİ CSV" : "Sample: Midmarket CSV"}
          </button>
          <button type="button" className="v3-pill" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "0.6rem", alignItems: "start", marginBottom: "0.85rem" }}>
        <textarea
          rows={4}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder="SkuPartNumber,Enabled,Consumed&#10;SPE_E3,400,380"
          style={{
            width: "100%",
            fontFamily: "var(--font-mono), monospace",
            fontSize: "0.78rem",
            padding: "0.55rem 0.7rem",
            borderRadius: "6px",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-surface)",
            color: "var(--ink-primary)",
          }}
        />
        <button
          type="button"
          className="btn-primary"
          disabled={loading}
          onClick={() => runAudit(rawInput)}
        >
          {loading
            ? "..."
            : locale === "tr"
            ? "620 Resmi SKU İle Çözümle"
            : "Audit Against 620 SKUs"}
        </button>
      </div>

      {errorMsg && (
        <div style={{ color: "#b42318", fontSize: "0.8rem", fontWeight: 600 }}>
          {errorMsg}
        </div>
      )}

      {report && (
        <div style={{ display: "grid", gap: "0.85rem" }}>
          <div className="v5-proof-strip" style={{ marginBottom: 0 }}>
            <div className="v5-proof-metric">
              <span className="v5-proof-kicker">
                {locale === "tr" ? "Alınan Toplam Lisans" : "Total Subscribed"}
              </span>
              <strong>{report.totalSubscribedUnits.toLocaleString("en-US")}</strong>
            </div>
            <div className="v5-proof-metric">
              <span className="v5-proof-kicker">
                {locale === "tr" ? "Atanmış (Aktif)" : "Assigned"}
              </span>
              <strong>{report.totalConsumedUnits.toLocaleString("en-US")}</strong>
            </div>
            <div className="v5-proof-metric">
              <span className="v5-proof-kicker">
                {locale === "tr" ? "Atanmamış (Atıl)" : "Unassigned"}
              </span>
              <strong>{report.totalUnassignedUnits.toLocaleString("en-US")}</strong>
            </div>
            <div className="v5-proof-metric" style={{ justifyContent: "center" }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onApplyAudit(
                    report.reconstructedPersonas,
                    report.inferredRequiredCapabilities
                  );
                  setAppliedBanner(true);
                }}
              >
                {appliedBanner
                  ? locale === "tr"
                    ? "Planlayıcıya Aktarıldı ✓"
                    : "Applied to Planner ✓"
                  : locale === "tr"
                  ? "Profilleri Planlayıcıya Aktar →"
                  : "Apply Personas to Planner →"}
              </button>
            </div>
          </div>

          <div className="v3-matrix-scroll">
            <table className="v4-subfeature-table">
              <thead>
                <tr>
                  <th>{locale === "tr" ? "Resmi Microsoft Ürün Adı" : "Official Product"}</th>
                  <th>String ID</th>
                  <th>{locale === "tr" ? "Alınan" : "Enabled"}</th>
                  <th>{locale === "tr" ? "Atanan" : "Assigned"}</th>
                  <th>{locale === "tr" ? "Atıl" : "Idle"}</th>
                  <th>{locale === "tr" ? "Servis Planı" : "Service Plans"}</th>
                </tr>
              </thead>
              <tbody>
                {report.auditedLines.map((line) => (
                  <tr key={line.skuPartNumber}>
                    <td>
                      <strong>{line.officialProductName}</strong>
                      {line.auditNotes.map((n, i) => (
                        <div key={i} className="v5-sub-micro">
                          {n[locale]}
                        </div>
                      ))}
                    </td>
                    <td>
                      <span className="v4-guid-pill" style={{ marginLeft: 0 }}>
                        {line.skuPartNumber}
                      </span>
                    </td>
                    <td>{line.enabledUnits}</td>
                    <td>{line.consumedUnits}</td>
                    <td>
                      {line.unassignedUnits > 0 ? (
                        <span className="v3-badge partial">{line.unassignedUnits}</span>
                      ) : (
                        "0"
                      )}
                    </td>
                    <td>{line.servicePlansCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {report.findings.length > 0 && (
            <div style={{ display: "grid", gap: "0.45rem" }}>
              {report.findings.map((f, i) => (
                <div
                  key={i}
                  className="v3-expand-box"
                  style={{ padding: "0.55rem 0.85rem" }}
                >
                  <strong style={{ fontSize: "0.82rem" }}>{f.title[locale]}: </strong>
                  <span style={{ fontSize: "0.79rem", color: "var(--ink-secondary)" }}>
                    {f.detail[locale]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
