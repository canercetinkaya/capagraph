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

  const selectedCompetitor =
    COMPETITOR_PRODUCTS.find((c) => c.id === selectedCompetitorId) || COMPETITOR_PRODUCTS[0];

  const filteredCapabilities = CAPABILITIES.filter((cap) => {
    if (selectedCategory !== "all" && cap.category !== selectedCategory) return false;
    if (onlyCopilotCritical && !cap.isCriticalForCopilot) return false;
    return true;
  });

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
              ? "Herhangi bir hücreye tıklayarak ilgili özelliğin resmi Microsoft Learn veya üretici doküman kanıtını inceleyebilirsiniz."
              : "Click any cell to inspect the exact architectural note and verified official vendor documentation URL."}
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
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span className={`status-tag ${inspectedCell.level}`}>
                {levelBadgeLabel(inspectedCell.level, locale)}
              </span>
              <button
                id="close-citation-drawer"
                type="button"
                className="btn-secondary"
                onClick={() => setInspectedCell(null)}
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
