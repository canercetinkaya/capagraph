"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CapabilityCategory,
  EcosystemRelationship,
  RELATIONSHIP_LABELS,
} from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { useLocale } from "@/components/LocaleProvider";

export default function CompareDirectoryFilterClient() {
  const { dataLocale, t } = useLocale();
  const [query, setQuery] = useState<string>("");
  const [relFilter, setRelFilter] = useState<"all" | EcosystemRelationship>("all");
  const [catFilter, setCatFilter] = useState<"all" | CapabilityCategory>("all");

  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return COMPETITOR_PRODUCTS.filter((c) => {
      if (relFilter !== "all" && c.relationship !== relFilter) return false;
      if (catFilter !== "all" && c.category !== catFilter) return false;
      if (!q) return true;
      const hay =
        `${c.vendor} ${c.productName} ${c.summary.tr} ${c.summary.en} ${CATEGORY_LABELS[c.category].tr} ${CATEGORY_LABELS[c.category].en}`.toLowerCase();
      return hay.includes(q);
    });
  }, [q, relFilter, catFilter]);

  const relCounts = useMemo(() => {
    const counts: Record<EcosystemRelationship, number> = {
      replaces: 0,
      hybrid_overlap: 0,
      integrates_enhances: 0,
      fills_native_gap: 0,
    };
    for (const c of COMPETITOR_PRODUCTS) counts[c.relationship]++;
    return counts;
  }, []);

  return (
    <div>
      <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
        <div>
          <h1 style={{ marginBottom: 0 }}>
            {COMPETITOR_PRODUCTS.length} {t.compare.pageTitleSuffix}
          </h1>
        </div>
        <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
          {t.common.backToMatrix}
        </Link>
      </div>

      <section
        className="v5-matrix-toolbar"
        style={{
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          marginBottom: "1.25rem",
        }}
      >
        <div className="v5-search-wrap">
          <input
            type="search"
            className="v5-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.compare.searchPlaceholder}
          />
          {query && (
            <button
              type="button"
              className="v5-search-clear"
              onClick={() => setQuery("")}
              aria-label={t.common.reset}
            >
              ✕
            </button>
          )}
        </div>

        <div className="v5-lens-row">
          <div className="v5-lens-group" role="group" aria-label={t.compare.relAll}>
            <button
              type="button"
              className={`v5-lens-chip ${relFilter === "all" ? "active" : ""}`}
              onClick={() => setRelFilter("all")}
            >
              {t.compare.relAll} ({COMPETITOR_PRODUCTS.length})
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${relFilter === "replaces" ? "active" : ""}`}
              onClick={() => setRelFilter("replaces")}
            >
              {t.compare.relReplaces} ({relCounts.replaces})
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${relFilter === "hybrid_overlap" ? "active" : ""}`}
              onClick={() => setRelFilter("hybrid_overlap")}
            >
              {t.compare.relHybrid} ({relCounts.hybrid_overlap})
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${relFilter === "fills_native_gap" ? "active" : ""}`}
              onClick={() => setRelFilter("fills_native_gap")}
            >
              {t.compare.relGap} ({relCounts.fills_native_gap})
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${relFilter === "integrates_enhances" ? "active" : ""}`}
              onClick={() => setRelFilter("integrates_enhances")}
            >
              {t.compare.relEnhances} ({relCounts.integrates_enhances})
            </button>
          </div>
        </div>

        <div className="v5-section-jump">
          <button
            type="button"
            className={`v5-jump-chip ${catFilter === "all" ? "active" : ""}`}
            onClick={() => setCatFilter("all")}
          >
            {t.compare.allCategories}
          </button>
          {categories.map((catKey) => {
            const cnt = COMPETITOR_PRODUCTS.filter((c) => c.category === catKey).length;
            if (!cnt) return null;
            return (
              <button
                key={catKey}
                type="button"
                className={`v5-jump-chip ${catFilter === catKey ? "active" : ""}`}
                onClick={() => setCatFilter((prev) => (prev === catKey ? "all" : catKey))}
              >
                {CATEGORY_LABELS[catKey][dataLocale]} ({cnt})
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 && (
        <div className="panel" style={{ textAlign: "center", padding: "2rem" }}>
          {t.compare.noResults}
        </div>
      )}

      {categories.map((catKey) => {
        const items = filtered.filter((c) => c.category === catKey);
        if (items.length === 0) return null;
        return (
          <section key={catKey} className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {CATEGORY_LABELS[catKey][dataLocale]} ({items.length})
                </h2>
              </div>
            </div>

            <div className="preset-strip" style={{ marginBottom: 0 }}>
              {items.map((comp) => {
                const slug = getComparisonSlug(comp);
                return (
                  <div
                    key={comp.id}
                    className="preset-btn"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "0.6rem",
                    }}
                  >
                    <div>
                      <span className="preset-tag">
                        {RELATIONSHIP_LABELS[comp.relationship][dataLocale]}
                      </span>
                      <Link
                        href={`/compare/${slug}`}
                        className="preset-title"
                        style={{
                          textDecoration: "none",
                          display: "block",
                          marginTop: "0.2rem",
                        }}
                      >
                        {comp.vendor} ({comp.productName})
                      </Link>
                      <details className="v9-disclosure">
                        <summary className="v9-disclosure-summary is-muted">
                          {dataLocale === "tr" ? "Kısa Özet" : "Summary"}
                        </summary>
                        <div className="v9-disclosure-body">
                          {comp.summary[dataLocale]}
                        </div>
                      </details>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                        paddingTop: "0.35rem",
                        borderTop: "1px solid var(--border-subtle)",
                      }}
                    >
                      <Link href={`/compare/${slug}`} className="doc-link">
                        {t.compare.openDetail}
                      </Link>
                      <Link href={`/?focus=${comp.id}`} className="doc-link">
                        {t.nav.matrix} →
                      </Link>
                      <Link href={`/planner?focus=${comp.id}`} className="doc-link">
                        {t.nav.planner} →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
