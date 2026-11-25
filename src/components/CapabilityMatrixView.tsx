"use client";

import React, { useState } from "react";
import Link from "next/link";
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
  { id: "m365-f1", label: "M365 F1", price: "$2.25" },
  { id: "m365-f3", label: "M365 F3", price: "$8" },
  { id: "m365-f3+flw", label: "F3 + Purview", price: "$13.5" },
  { id: "m365-bp", label: "Bus. Prem", price: "$22" },
  { id: "m365-e3", label: "M365 E3", price: "$39" },
  { id: "m365-e3+purview", label: "E3 + Purview", price: "$51" },
  { id: "m365-e5", label: "M365 E5", price: "$60" },
  { id: "m365-e7", label: "M365 E7", price: "$99" },
];

function rankLevel(level: SupportLevel): number {
  if (level === "full") return 2;
  if (level === "partial") return 1;
  return 0;
}

function levelBadgeLabel(level: SupportLevel, locale: Locale): string {
  if (level === "full") return locale === "tr" ? "Tam" : "Full";
  if (level === "partial") return locale === "tr" ? "Kısmi" : "Partial";
  return "—";
}

export default function CapabilityMatrixView({ locale }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<CapabilityCategory | "all">("all");
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string>("crowdstrike-falcon");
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
            ? `Kanıt kaydı alındı (${data.submission.id}) ✓`
            : `Evidence logged (${data.submission.id}) ✓`
        );
        setEvidenceUrlInput("");
        setClaimSummaryInput("");
      }
    } catch {
      setDisputeFeedback(locale === "tr" ? "Bağlantı hatası." : "Network error.");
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
      note:
        entry?.note[locale] ||
        (locale === "tr" ? "Bu pakette yer almaz." : "Not included in this plan."),
      url: entry?.citationUrl || "https://learn.microsoft.com/",
    };
  }

  return (
    <section className="panel" aria-labelledby="matrix-heading">
      <div className="panel-header">
        <div>
          <h2 id="matrix-heading" className="panel-title">
            {locale === "tr" ? "Ürün & Paket Karşılaştırma Matrisi" : "Product & Plan Comparison Matrix"}
          </h2>
          <p className="panel-subtitle">
            {locale === "tr"
              ? "Detay ve resmi doküman kanıtı için herhangi bir kutucuğa tıklayın."
              : "Click any status badge to inspect the architectural note and official source."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <select
            id="competitor-compare-select"
            aria-label={locale === "tr" ? "Karşılaştırılan Ürün" : "Compared Product"}
            value={selectedCompetitorId}
            onChange={(e) => setSelectedCompetitorId(e.target.value)}
            className="persona-name-input"
            style={{ minWidth: "240px" }}
          >
            {COMPETITOR_PRODUCTS.map((comp) => (
              <option key={comp.id} value={comp.id}>
                {comp.vendor} — {comp.productName}
              </option>
            ))}
          </select>
          <Link
            href={`/compare/${selectedCompetitor.id}-vs-microsoft-365`}
            className="btn-secondary"
            style={{ textDecoration: "none" }}
          >
            {locale === "tr" ? "Özet Kartı Aç ↗" : "Full Summary ↗"}
          </Link>
        </div>
      </div>

      <div className="matrix-toolbar" style={{ marginBottom: "0.85rem" }}>
        <div className="filter-pills">
          <button
            id="filter-cat-all"
            type="button"
            className={`template-pill ${selectedCategory === "all" ? "active" : ""}`}
            onClick={() => setSelectedCategory("all")}
          >
            {locale === "tr" ? "Tümü" : "All"}
          </button>
          {(Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map((catKey) => (
            <button
              key={catKey}
              id={`filter-cat-${catKey}`}
              type="button"
              className={`template-pill ${selectedCategory === catKey ? "active" : ""}`}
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
          {locale === "tr" ? "Copilot İçin Kritik" : "Copilot-Critical"}
        </label>
      </div>

      {inspectedCell && (
        <div className="citation-drawer" role="region" aria-live="polite" style={{ marginBottom: "1rem", marginTop: 0 }}>
          <div className="delta-top">
            <div>
              <strong>{inspectedCell.title}</strong> ·{" "}
              <span style={{ color: "var(--ink-secondary)" }}>{inspectedCell.columnName}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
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
                {locale === "tr" ? "Düzeltme Bildir" : "Report Update"}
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
                ×
              </button>
            </div>
          </div>
          <p className="rationale-text" style={{ color: "var(--ink-primary)", margin: "0.45rem 0" }}>
            {inspectedCell.note}
          </p>
          <a
            href={inspectedCell.url}
            target="_blank"
            rel="noopener noreferrer"
            className="doc-link"
          >
            {locale === "tr" ? "Resmi Kaynağı Görüntüle ↗" : "View Official Source ↗"}
          </a>

          {showDisputeForm && (
            <form
              onSubmit={submitOfficialEvidence}
              style={{
                marginTop: "0.75rem",
                paddingTop: "0.75rem",
                borderTop: "1px solid var(--border-subtle)",
                display: "flex",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <select
                aria-label="Role"
                className="search-input"
                style={{ maxWidth: "180px", padding: "0.38rem 0.55rem", fontSize: "0.8rem" }}
                value={submitterRole}
                onChange={(e) =>
                  setSubmitterRole(
                    e.target.value as "enterprise_architect" | "mct_mvp_reviewer" | "isv_vendor"
                  )
                }
              >
                <option value="enterprise_architect">{locale === "tr" ? "Mimar / Müşteri" : "Architect"}</option>
                <option value="mct_mvp_reviewer">MCT / MVP</option>
                <option value="isv_vendor">{locale === "tr" ? "Üretici (ISV)" : "ISV Vendor"}</option>
              </select>
              <select
                aria-label="Status"
                className="search-input"
                style={{ maxWidth: "130px", padding: "0.38rem 0.55rem", fontSize: "0.8rem" }}
                value={proposedStatus}
                onChange={(e) => setProposedStatus(e.target.value as SupportLevel)}
              >
                <option value="full">{locale === "tr" ? "Tam" : "Full"}</option>
                <option value="partial">{locale === "tr" ? "Kısmi" : "Partial"}</option>
                <option value="none">{locale === "tr" ? "Yok" : "None"}</option>
              </select>
              <input
                type="url"
                required
                className="search-input"
                style={{ minWidth: "200px", padding: "0.38rem 0.55rem", fontSize: "0.8rem" }}
                value={evidenceUrlInput}
                onChange={(e) => setEvidenceUrlInput(e.target.value)}
                placeholder="https://... (Resmi Doküman URL)"
              />
              <input
                type="text"
                required
                className="search-input"
                style={{ flex: 1, minWidth: "200px", padding: "0.38rem 0.55rem", fontSize: "0.8rem" }}
                value={claimSummaryInput}
                onChange={(e) => setClaimSummaryInput(e.target.value)}
                placeholder={locale === "tr" ? "Kısa açıklama..." : "Brief note..."}
              />
              <button type="submit" className="btn-primary">
                {locale === "tr" ? "Gönder" : "Submit"}
              </button>
              {disputeFeedback && (
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--emerald-ink)" }}>
                  {disputeFeedback}
                </span>
              )}
            </form>
          )}
        </div>
      )}

      <div className="matrix-scroll">
        <table className="matrix-table clean-cells">
          <thead>
            <tr>
              <th style={{ minWidth: "240px" }}>
                {locale === "tr" ? "Yetenek" : "Capability"}
              </th>
              <th className="competitor-col" style={{ minWidth: "150px", textAlign: "center" }}>
                {selectedCompetitor.vendor}
                <div style={{ fontWeight: 500, fontSize: "0.72rem" }}>
                  {selectedCompetitor.productName.slice(0, 26)}
                </div>
              </th>
              {MATRIX_SKU_COLUMNS.map((col) => (
                <th key={col.id} style={{ minWidth: "102px", textAlign: "center" }}>
                  {col.label}
                  <div style={{ fontWeight: 500, fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                    {col.price}
                  </div>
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
                  ? "Bu ürünün kapsam alanı dışındadır."
                  : "Outside this product's functional scope.");
              const compUrl = compEntry?.citationUrl || selectedCompetitor.officialUrl;

              return (
                <tr key={cap.id}>
                  <td>
                    <strong style={{ fontSize: "0.84rem" }}>{cap.name[locale]}</strong>
                  </td>

                  <td style={{ background: "hsla(36, 86%, 96%, 0.45)", textAlign: "center" }}>
                    <button
                      type="button"
                      className="matrix-pill-btn"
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
                    </button>
                  </td>

                  {MATRIX_SKU_COLUMNS.map((col) => {
                    const resolved = resolveSkuColumn(cap, col.id);
                    return (
                      <td key={col.id} style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="matrix-pill-btn"
                          onClick={() =>
                            setInspectedCell({
                              title: cap.name[locale],
                              columnName: `${col.label} (${col.price})`,
                              level: resolved.level,
                              note: resolved.note,
                              url: resolved.url,
                            })
                          }
                        >
                          <span className={`status-tag ${resolved.level}`}>
                            {levelBadgeLabel(resolved.level, locale)}
                          </span>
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
