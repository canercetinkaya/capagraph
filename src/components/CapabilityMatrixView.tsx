"use client";

import React, { useState } from "react";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CapabilityCategory,
  Locale,
  SupportLevel,
} from "@/data/catalog";

interface Props {
  locale: Locale;
}

const MATRIX_SKU_COLUMNS = [
  { id: "m365-f1", label: "M365 F1 ($2.25)" },
  { id: "m365-f3", label: "M365 F3 ($8)" },
  { id: "m365-f3+flw", label: "F3 + Purview FLW ($13.5)" },
  { id: "o365-e1", label: "O365 E1 ($10)" },
  { id: "m365-bp", label: "Bus. Prem ($22)" },
  { id: "m365-e3", label: "M365 E3 ($39)" },
  { id: "m365-e3+purview", label: "E3 + Purview Suite ($51)" },
  { id: "m365-e5", label: "M365 E5 ($60)" },
  { id: "m365-e7", label: "M365 E7 ($99)" },
];

function rankLevel(level: SupportLevel): number {
  if (level === "full") return 2;
  if (level === "partial") return 1;
  return 0;
}

function levelBadgeLabel(level: SupportLevel, locale: Locale): string {
  if (level === "full") return locale === "tr" ? "Tam Destek" : "Full";
  if (level === "partial") return locale === "tr" ? "Kısmi / Sınırlı" : "Partial";
  return locale === "tr" ? "Yok" : "None";
}

export default function CapabilityMatrixView({ locale }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<CapabilityCategory | "all">("all");
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string>("gtb-dlp");
  const [onlyCopilotCritical, setOnlyCopilotCritical] = useState<boolean>(false);
  const [inspectedCell, setInspectedCell] = useState<{
    title: string;
    columnName: string;
    level: SupportLevel;
    note: string;
    url: string;
  } | null>(null);

  const [showDisputeForm, setShowDisputeForm] = useState<boolean>(false);
  const [submitterRole, setSubmitterRole] = useState<
    "enterprise_architect" | "mct_mvp_reviewer" | "isv_vendor"
  >("enterprise_architect");
  const [proposedStatus, setProposedStatus] = useState<SupportLevel>("full");
  const [evidenceUrlInput, setEvidenceUrlInput] = useState<string>("");
  const [claimSummaryInput, setClaimSummaryInput] = useState<string>("");
  const [disputeFeedback, setDisputeFeedback] = useState<string>("");

  const selectedCompetitor =
    COMPETITOR_PRODUCTS.find((c) => c.id === selectedCompetitorId) || COMPETITOR_PRODUCTS[0];

  const filteredCapabilities = CAPABILITIES.filter((cap) => {
    if (selectedCategory !== "all" && cap.category !== selectedCategory) return false;
    if (onlyCopilotCritical && !cap.isCriticalForCopilot) return false;
    return true;
  });

  async function submitOfficialEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!inspectedCell) return;
    setDisputeFeedback("");
    try {
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submitterRole,
          targetCapabilityTitle: inspectedCell.title,
          targetProductOrSku: inspectedCell.columnName,
          proposedSupportStatus: proposedStatus,
          evidenceUrl: evidenceUrlInput,
          claimSummary: claimSummaryInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDisputeFeedback(data?.error || "Submission rejected.");
      } else {
        setDisputeFeedback(
          locale === "tr"
            ? `Kanıt kaydı denetim kuyruğuna alındı (${data.submission.id}) ✓`
            : `Evidence logged into editorial audit queue (${data.submission.id}) ✓`
        );
        setEvidenceUrlInput("");
        setClaimSummaryInput("");
      }
    } catch {
      setDisputeFeedback(
        locale === "tr" ? "Bağlantı hatası oluştu." : "Network error submitting evidence."
      );
    }
  }

  function resolveSkuColumn(
    cap: (typeof CAPABILITIES)[number],
    colId: string
  ): { level: SupportLevel; note: string; url: string } {
    if (colId === "m365-e3+purview") {
      const base = cap.skuSupport["m365-e3"];
      const add = cap.skuSupport["purview-suite"];
      const best =
        add && rankLevel(add.level) >= rankLevel(base?.level || "none") ? add : base;
      return {
        level: best?.level || "none",
        note: best?.note[locale] || "",
        url: best?.citationUrl || "https://learn.microsoft.com/",
      };
    }
    if (colId === "m365-f3+flw") {
      const base = cap.skuSupport["m365-f3"];
      const add = cap.skuSupport["purview-suite-flw"];
      const best =
        add && rankLevel(add.level) >= rankLevel(base?.level || "none") ? add : base;
      return {
        level: best?.level || "none",
        note: best?.note[locale] || "",
        url: best?.citationUrl || "https://learn.microsoft.com/",
      };
    }
    const entry = cap.skuSupport[colId];
    return {
      level: entry?.level || "none",
      note: entry?.note[locale] || (locale === "tr" ? "Bu pakette yer almaz." : "Not included in this plan."),
      url: entry?.citationUrl || "https://learn.microsoft.com/",
    };
  }

  return (
    <section className="panel" aria-labelledby="matrix-heading">
      <div className="panel-header">
        <div>
          <h2 id="matrix-heading" className="panel-title">
            {locale === "tr"
              ? "Resmi Kaynak Doğrulamalı M365 Paket & Rakip Yetenek Matrisi"
              : "Official-Citation M365 Plan & Competitor Capability Matrix"}
          </h2>
          <p className="panel-subtitle">
            {locale === "tr"
              ? "Herhangi bir hücreye tıklayarak ilgili özelliğin resmi Microsoft Learn veya üretici doküman kanıtını inceleyebilir ya da resmi HTTPS kanıtıyla düzeltme bildirebilirsiniz."
              : "Click any cell to inspect verified official vendor documentation or submit an auditable HTTPS evidence update."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <label
            htmlFor="competitor-compare-select"
            style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--ink-secondary)" }}
          >
            {locale === "tr" ? "Karşılaştırılan Rakip:" : "Compared Competitor:"}
          </label>
          <select
            id="competitor-compare-select"
            value={selectedCompetitorId}
            onChange={(e) => setSelectedCompetitorId(e.target.value)}
            className="persona-name-input"
            style={{ minWidth: "230px" }}
          >
            {COMPETITOR_PRODUCTS.map((comp) => (
              <option key={comp.id} value={comp.id}>
                {comp.vendor} — {comp.productName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="matrix-toolbar">
        <div className="filter-pills">
          <button
            id="filter-cat-all"
            type="button"
            className={`btn-secondary ${selectedCategory === "all" ? "active" : ""}`}
            onClick={() => setSelectedCategory("all")}
          >
            {locale === "tr" ? "Tüm Yetenekler" : "All Capabilities"}
          </button>
          {(Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map((catKey) => (
            <button
              key={catKey}
              id={`filter-cat-${catKey}`}
              type="button"
              className={`btn-secondary ${selectedCategory === catKey ? "active" : ""}`}
              onClick={() => setSelectedCategory(catKey)}
            >
              {CATEGORY_LABELS[catKey][locale]}
            </button>
          ))}
        </div>

        <label className={`flag-chip ${onlyCopilotCritical ? "checked" : ""}`}>
          <input
            id="toggle-copilot-critical"
            type="checkbox"
            checked={onlyCopilotCritical}
            onChange={(e) => setOnlyCopilotCritical(e.target.checked)}
          />
          {locale === "tr" ? "Yalnızca Copilot İçin Kritik Olanlar" : "Copilot-Critical Only"}
        </label>
      </div>

      {inspectedCell && (
        <div className="citation-drawer" role="region" aria-live="polite">
          <div className="delta-top">
            <div>
              <strong>{inspectedCell.title}</strong> —{" "}
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>
                {inspectedCell.columnName}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span className={`status-tag ${inspectedCell.level}`}>
                {levelBadgeLabel(inspectedCell.level, locale)}
              </span>
              <button
                id="btn-toggle-dispute-form"
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowDisputeForm((v) => !v);
                  setDisputeFeedback("");
                }}
              >
                {locale === "tr"
                  ? "Kanıt Gönder / Güncelleme Bildir"
                  : "Submit Official Evidence / Dispute"}
              </button>
              <button
                id="close-citation-drawer"
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setInspectedCell(null);
                  setShowDisputeForm(false);
                }}
              >
                {locale === "tr" ? "Kapat" : "Close"}
              </button>
            </div>
          </div>
          <p className="rationale-text" style={{ color: "var(--ink-primary)" }}>
            {inspectedCell.note}
          </p>
          <div className="citation-links">
            <a
              href={inspectedCell.url}
              target="_blank"
              rel="noopener noreferrer"
              className="doc-link"
            >
              {locale === "tr" ? "Resmi Dokümanı Aç ↗ " : "Open Official Documentation ↗ "}
              ({inspectedCell.url})
            </a>
          </div>

          {showDisputeForm && (
            <form
              onSubmit={submitOfficialEvidence}
              style={{
                marginTop: "0.85rem",
                paddingTop: "0.85rem",
                borderTop: "1px solid var(--border-subtle)",
                display: "grid",
                gap: "0.55rem",
              }}
            >
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ink-secondary)" }}>
                {locale === "tr"
                  ? "ISV / MCT / MİMAR RESMİ KANIT BİLDİRİMİ (Satıcı ödemeleri yetenek eşlemesini asla değiştirmez):"
                  : "ISV / MCT / ARCHITECT EVIDENCE SUBMISSION (Vendor payments never alter mappings):"}
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <select
                  aria-label="Submitter role"
                  className="search-input"
                  style={{ maxWidth: "220px", padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                  value={submitterRole}
                  onChange={(e) =>
                    setSubmitterRole(
                      e.target.value as
                        | "enterprise_architect"
                        | "mct_mvp_reviewer"
                        | "isv_vendor"
                    )
                  }
                >
                  <option value="enterprise_architect">
                    {locale === "tr" ? "Kurumsal Mimar / Müşteri" : "Enterprise Architect"}
                  </option>
                  <option value="mct_mvp_reviewer">
                    {locale === "tr" ? "MCT / MVP Hakem" : "MCT / MVP Reviewer"}
                  </option>
                  <option value="isv_vendor">
                    {locale === "tr" ? "Üretici / ISV Temsilcisi" : "ISV Vendor Representative"}
                  </option>
                </select>

                <select
                  aria-label="Proposed support level"
                  className="search-input"
                  style={{ maxWidth: "180px", padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                  value={proposedStatus}
                  onChange={(e) => setProposedStatus(e.target.value as SupportLevel)}
                >
                  <option value="full">{locale === "tr" ? "Öneri: Tam Destek" : "Proposed: Full"}</option>
                  <option value="partial">{locale === "tr" ? "Öneri: Kısmi" : "Proposed: Partial"}</option>
                  <option value="none">{locale === "tr" ? "Öneri: Yok" : "Proposed: None"}</option>
                </select>

                <input
                  type="url"
                  required
                  className="search-input"
                  style={{ flex: 1, minWidth: "240px", padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                  value={evidenceUrlInput}
                  onChange={(e) => setEvidenceUrlInput(e.target.value)}
                  placeholder="https://learn.microsoft.com/... (Resmi HTTPS Kanıt URL)"
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <input
                  type="text"
                  required
                  className="search-input"
                  style={{ flex: 1, minWidth: "260px", padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                  value={claimSummaryInput}
                  onChange={(e) => setClaimSummaryInput(e.target.value)}
                  placeholder={
                    locale === "tr"
                      ? "Sürüm notu veya resmi dokümandaki olgusal değişikliği kısaca özetleyin..."
                      : "Briefly state the factual entitlement or release-note update..."
                  }
                />
                <button type="submit" className="btn-primary">
                  {locale === "tr" ? "Denetim Kuyruğuna Gönder" : "Submit to Audit Queue"}
                </button>
              </div>
              {disputeFeedback && (
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--emerald-ink)" }}>
                  {disputeFeedback}
                </div>
              )}
            </form>
          )}
        </div>
      )}

      <div className="matrix-scroll" style={{ marginTop: "1rem" }}>
        <table className="matrix-table">
          <thead>
            <tr>
              <th style={{ minWidth: "240px" }}>
                {locale === "tr" ? "Yetenek / Özellik" : "Capability / Feature"}
              </th>
              <th className="competitor-col" style={{ minWidth: "210px" }}>
                {selectedCompetitor.vendor}
                <div style={{ fontWeight: 500, fontSize: "0.74rem" }}>
                  {selectedCompetitor.productName}
                </div>
              </th>
              {MATRIX_SKU_COLUMNS.map((col) => (
                <th key={col.id} style={{ minWidth: "132px" }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredCapabilities.map((cap) => {
              const compEntry = selectedCompetitor.capabilities[cap.id];
              const compLevel: SupportLevel = compEntry?.level || "none";
              const compNote =
                compEntry?.architectureNote[locale] ||
                (locale === "tr"
                  ? "Bu rakip ürünün kapsam alanı dışındadır."
                  : "Outside this vendor product's functional scope.");
              const compUrl = compEntry?.citationUrl || selectedCompetitor.officialUrl;

              return (
                <tr key={cap.id}>
                  <td>
                    <strong>{cap.name[locale]}</strong>
                    <span className="cell-note-preview">{cap.description[locale]}</span>
                  </td>

                  <td style={{ background: "hsla(36, 86%, 96%, 0.55)" }}>
                    <button
                      type="button"
                      className="matrix-cell-btn"
                      onClick={() =>
                        setInspectedCell({
                          title: cap.name[locale],
                          columnName: `${selectedCompetitor.vendor} ${selectedCompetitor.productName}`,
                          level: compLevel,
                          note: compNote,
                          url: compUrl,
                        })
                      }
                    >
                      <span className={`status-tag ${compLevel}`}>
                        {levelBadgeLabel(compLevel, locale)}
                      </span>
                      <span className="cell-note-preview">{compNote}</span>
                    </button>
                  </td>

                  {MATRIX_SKU_COLUMNS.map((col) => {
                    const resolved = resolveSkuColumn(cap, col.id);
                    return (
                      <td key={col.id}>
                        <button
                          type="button"
                          className="matrix-cell-btn"
                          onClick={() =>
                            setInspectedCell({
                              title: cap.name[locale],
                              columnName: col.label,
                              level: resolved.level,
                              note: resolved.note,
                              url: resolved.url,
                            })
                          }
                        >
                          <span className={`status-tag ${resolved.level}`}>
                            {levelBadgeLabel(resolved.level, locale)}
                          </span>
                          <span className="cell-note-preview">{resolved.note}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
