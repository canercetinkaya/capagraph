"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CapabilityCategory,
  CompetitorProduct,
  EcosystemRelationship,
  RELATIONSHIP_LABELS,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  getProductEvidenceNodes,
  getProductFeatureEvidence,
  getProductSourceStatus,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { getCategorySlug } from "@/lib/seo-hubs";
import { useLocale } from "@/components/LocaleProvider";

function formatCleanCardTitle(comp: CompetitorProduct): string {
  const shortProduct = comp.productName.split("(")[0].trim();
  const vendor = comp.vendor.split("(")[0].trim();
  if (shortProduct.toLowerCase().startsWith(vendor.toLowerCase())) {
    return shortProduct;
  }
  return `${vendor} — ${shortProduct}`;
}

interface CoverageStat {
  verifiedCount: number;
  inScopeCount: number;
  pct: number;
  tier: "high" | "mid" | "low" | "restricted";
  isRestricted: boolean;
}

export default function CompareDirectoryFilterClient() {
  const { dataLocale, t } = useLocale();
  const [query, setQuery] = useState<string>("");
  const [relFilter, setRelFilter] = useState<"all" | EcosystemRelationship>("all");
  const [catFilter, setCatFilter] = useState<"all" | CapabilityCategory>("all");

  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
  const q = query.trim().toLowerCase();

  const coverageMap = useMemo(() => {
    const map = new Map<string, CoverageStat>();
    for (const comp of COMPETITOR_PRODUCTS) {
      const evidenceNodes = getProductEvidenceNodes(comp.id);
      const evidencedParents = new Set(
        ALL_SUB_FEATURES.filter(
          (row) => row.ontologyId && evidenceNodes.has(row.ontologyId)
        ).map((row) => row.parentCapabilityId)
      );
      const hasMappedCapabilities = Object.keys(comp.capabilities).length > 0;
      const relevantCapIds = new Set(
        CAPABILITIES.filter(
          (cap) =>
            Boolean(comp.capabilities[cap.id]) ||
            (!hasMappedCapabilities && cap.category === comp.category) ||
            evidencedParents.has(cap.id)
        ).map((cap) => cap.id)
      );
      const relevant = ALL_SUB_FEATURES.filter(
        (sf) =>
          relevantCapIds.has(sf.parentCapabilityId) &&
          (isProductFeatureInScope(comp.id, sf.ontologyId) ||
            Boolean(sf.ontologyId && evidenceNodes.has(sf.ontologyId)))
      );
      let verifiedCount = 0;
      for (const sf of relevant) {
        if (getProductFeatureEvidence(comp.id, sf.ontologyId)) verifiedCount++;
      }
      const inScopeCount = relevant.length;
      const status = getProductSourceStatus(comp.id);
      const isRestricted = Boolean(status?.isPublisherRestricted);
      const pct =
        inScopeCount > 0 ? Math.round((verifiedCount / inScopeCount) * 100) : 0;
      let tier: CoverageStat["tier"] = "restricted";
      if (verifiedCount === 0 && isRestricted) {
        tier = "restricted";
      } else if (pct >= 75) {
        tier = "high";
      } else if (pct >= 40) {
        tier = "mid";
      } else if (pct > 0) {
        tier = "low";
      }
      map.set(comp.id, { verifiedCount, inScopeCount, pct, tier, isRestricted });
    }
    return map;
  }, []);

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
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/vs" className="v3-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
            {dataLocale === "tr" ? "2–3 Ürünü Yan Yana Kıyasla (VS) →" : "Compare 2–3 Products Side-by-Side (VS) →"}
          </Link>
          <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
            {t.common.backToMatrix}
          </Link>
        </div>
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
        const items = filtered
          .filter((c) => c.category === catKey)
          .sort((a, b) => {
            const sa = coverageMap.get(a.id);
            const sb = coverageMap.get(b.id);
            const pctDiff = (sb?.pct ?? 0) - (sa?.pct ?? 0);
            if (pctDiff !== 0) return pctDiff;
            return (sb?.verifiedCount ?? 0) - (sa?.verifiedCount ?? 0);
          });
        if (items.length === 0) return null;
        return (
          <section key={catKey} className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {CATEGORY_LABELS[catKey][dataLocale]} ({items.length})
                </h2>
              </div>
              <Link
                href={`/compare/category/${getCategorySlug(catKey)}`}
                className="doc-link"
                style={{ fontWeight: 600, fontSize: "0.82rem" }}
              >
                {dataLocale === "tr" ? "Kategori Rehberi →" : "Category Hub →"}
              </Link>
            </div>

            <div className="preset-strip" style={{ marginBottom: 0 }}>
              {items.map((comp) => {
                const slug = getComparisonSlug(comp);
                const cov = coverageMap.get(comp.id);
                const calmTier =
                  !cov || cov.verifiedCount === 0
                    ? "restricted"
                    : cov.pct >= 60
                      ? "high"
                      : "mid";
                const pctText =
                  cov && cov.verifiedCount === 0
                    ? cov.isRestricted
                      ? dataLocale === "tr"
                        ? "Kısıtlı"
                        : "Restricted"
                      : dataLocale === "tr"
                        ? "Bekliyor"
                        : "Pending"
                    : `✓ ${cov?.verifiedCount ?? 0}/${cov?.inScopeCount ?? 0}`;
                const pctTitle =
                  cov && cov.verifiedCount === 0 && cov.isRestricted
                    ? dataLocale === "tr"
                      ? "Yayıncı bot kısıtı (403/robots)"
                      : "Publisher bot restricted (403/robots)"
                    : dataLocale === "tr"
                      ? `Kapsam içi ${cov?.inScopeCount ?? 0} özellikten ${cov?.verifiedCount ?? 0} tanesi resmi dokümanla doğrulandı`
                      : `${cov?.verifiedCount ?? 0} of ${cov?.inScopeCount ?? 0} in-scope features verified via official docs`;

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
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "0.45rem",
                        }}
                      >
                        <span className="preset-tag">
                          {RELATIONSHIP_LABELS[comp.relationship][dataLocale]}
                        </span>
                        <span
                          className={`v9-comp-pct tier-${calmTier}`}
                          title={pctTitle}
                        >
                          {pctText}
                        </span>
                      </div>
                      <Link
                        href={`/compare/${slug}`}
                        className="preset-title"
                        style={{
                          textDecoration: "none",
                          display: "block",
                          marginTop: "0.3rem",
                        }}
                      >
                        {formatCleanCardTitle(comp)}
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
