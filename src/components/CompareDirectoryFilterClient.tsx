"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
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
  const isTr = dataLocale === "tr";
  const [query, setQuery] = useState<string>("");
  const [relFilter, setRelFilter] = useState<"all" | EcosystemRelationship>("all");
  const [catFilter, setCatFilter] = useState<"all" | CapabilityCategory>("all");

  const cardNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, { left: number; top: number }>>(new Map());
  const hasMountedRef = useRef<boolean>(false);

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

  // Pattern d + h: Vanilla FLIP layout reflow on filter/search changes (zero deps, GPU transform only)
  useLayoutEffect(() => {
    const nextRects = new Map<string, { left: number; top: number }>();
    const toAnimate: Array<{ el: HTMLElement; dx: number; dy: number }> = [];
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (const comp of filtered) {
      const el = cardNodesRef.current.get(comp.id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      nextRects.set(comp.id, { left: r.left, top: r.top });

      if (hasMountedRef.current && !reduceMotion) {
        const prev = prevRectsRef.current.get(comp.id);
        if (prev) {
          const dx = prev.left - r.left;
          const dy = prev.top - r.top;
          const dist = Math.abs(dx) + Math.abs(dy);
          if (dist > 1 && dist < 850) {
            toAnimate.push({ el, dx, dy });
          }
        }
      }
    }

    if (toAnimate.length > 0) {
      for (const { el, dx, dy } of toAnimate) {
        el.style.transition = "none";
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      }
      // Single layout commit before playing GPU transform back to resting coordinates
      void document.body.offsetHeight;

      for (const { el } of toAnimate) {
        el.style.transition = "transform 240ms cubic-bezier(0.32, 0.72, 0, 1)";
        el.style.transform = "translate3d(0, 0, 0)";
        const cleanup = () => {
          el.style.transition = "";
          el.style.transform = "";
          el.removeEventListener("transitionend", cleanup);
        };
        el.addEventListener("transitionend", cleanup);
      }
    }

    prevRectsRef.current = nextRects;
    hasMountedRef.current = true;
  }, [filtered]);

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
      <div className="v3-top-intro" style={{ marginBottom: "1rem" }}>
        <div>
          <div
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              color: "var(--accent-primary)",
              marginBottom: "0.22rem",
            }}
          >
            {isTr ? "Ekosistem & Rakip İstihbaratı" : "Ecosystem & Competitor Intelligence"}
          </div>
          <h1 style={{ marginBottom: 0 }}>
            {COMPETITOR_PRODUCTS.length} {t.compare.pageTitleSuffix}
          </h1>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link
            href="/vs"
            className="v3-pill active"
            style={{ textDecoration: "none", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
          >
            <span>{isTr ? "Yan Yana Kıyasla (VS)" : "Open VS Studio"}</span>
            <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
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
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", width: "100%" }}>
          <div className="v5-search-wrap" style={{ flex: 1, minWidth: "240px", position: "relative" }}>
            <Search
              size={14}
              strokeWidth={2}
              style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)", pointerEvents: "none" }}
              aria-hidden="true"
            />
            <input
              type="search"
              className="v5-search-input"
              style={{ paddingLeft: "2rem" }}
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
                <X size={13} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
          <span
            className="v12-tabular"
            style={{
              fontSize: "0.75rem",
              fontFamily: "var(--font-mono), monospace",
              color: "var(--ink-muted)",
              whiteSpace: "nowrap",
            }}
          >
            {isTr
              ? `${filtered.length} / ${COMPETITOR_PRODUCTS.length} ürün gösteriliyor`
              : `Showing ${filtered.length} of ${COMPETITOR_PRODUCTS.length} products`}
          </span>
        </div>

        <div className="v5-lens-row">
          <div className="v5-lens-group" role="group" aria-label={t.compare.relAll}>
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${relFilter === "all" ? "active" : ""}`}
              onClick={() => setRelFilter("all")}
            >
              {t.compare.relAll} ({COMPETITOR_PRODUCTS.length})
            </button>
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${relFilter === "replaces" ? "active" : ""}`}
              onClick={() => setRelFilter("replaces")}
            >
              {t.compare.relReplaces} ({relCounts.replaces})
            </button>
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${relFilter === "hybrid_overlap" ? "active" : ""}`}
              onClick={() => setRelFilter("hybrid_overlap")}
            >
              {t.compare.relHybrid} ({relCounts.hybrid_overlap})
            </button>
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${relFilter === "fills_native_gap" ? "active" : ""}`}
              onClick={() => setRelFilter("fills_native_gap")}
            >
              {t.compare.relGap} ({relCounts.fills_native_gap})
            </button>
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${relFilter === "integrates_enhances" ? "active" : ""}`}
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
                className={`v5-jump-chip v12-tabular ${catFilter === catKey ? "active" : ""}`}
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
                <h2 className="panel-title v12-tabular">
                  {CATEGORY_LABELS[catKey][dataLocale]} ({items.length})
                </h2>
              </div>
              <Link
                href={`/compare/category/${getCategorySlug(catKey)}`}
                className="doc-link"
                style={{ fontWeight: 600, fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
              >
                <span>{isTr ? "Kategori Rehberi" : "Category Hub"}</span>
                <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>

            <div className="v12-dir-grid">
              {items.map((comp) => {
                const slug = getComparisonSlug(comp);
                const cov = coverageMap.get(comp.id);
                const isRestricted = Boolean(cov && cov.verifiedCount === 0 && cov.isRestricted);
                const pct = cov?.pct ?? 0;
                const pctLabel = isRestricted
                  ? isTr
                    ? "Kısıtlı (403)"
                    : "Restricted"
                  : `${cov?.verifiedCount ?? 0}/${cov?.inScopeCount ?? 0} (${pct}%)`;
                const pctTitle = isRestricted
                  ? isTr
                    ? "Yayıncı bot kısıtı (403/robots)"
                    : "Publisher bot restricted (403/robots)"
                  : isTr
                  ? `Kapsam içi ${cov?.inScopeCount ?? 0} özellikten ${cov?.verifiedCount ?? 0} tanesi resmi dokümanla doğrulandı`
                  : `${cov?.verifiedCount ?? 0} of ${cov?.inScopeCount ?? 0} in-scope features verified via official docs`;

                return (
                  <article
                    key={comp.id}
                    className="v12-dir-card"
                    ref={(node) => {
                      if (node) {
                        cardNodesRef.current.set(comp.id, node);
                      } else {
                        cardNodesRef.current.delete(comp.id);
                      }
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
                        <Link
                          href={`/compare/${slug}`}
                          style={{
                            textDecoration: "none",
                            color: "var(--ink-primary)",
                            fontWeight: 700,
                            fontSize: "0.9rem",
                            lineHeight: 1.3,
                          }}
                        >
                          {formatCleanCardTitle(comp)}
                        </Link>
                        <span className="preset-tag" style={{ flexShrink: 0 }}>
                          {RELATIONSHIP_LABELS[comp.relationship][dataLocale]}
                        </span>
                      </div>

                      <p className="v12-dir-summary">{comp.summary[dataLocale]}</p>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", paddingTop: "0.65rem", borderTop: "1px solid var(--border-subtle)" }}>
                      <div title={pctTitle} style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.71rem" }}>
                          <span style={{ color: "var(--ink-muted)", fontWeight: 600 }}>
                            {isTr ? "Doğrulanmış Kanıt Kapsamı" : "Verified Evidence Coverage"}
                          </span>
                          <span
                            className="v12-tabular"
                            style={{
                              fontFamily: "var(--font-mono), monospace",
                              fontWeight: 700,
                              color: isRestricted ? "var(--ink-muted)" : "var(--ink-primary)",
                            }}
                          >
                            {pctLabel}
                          </span>
                        </div>
                        <div className="v12-dir-bar-track">
                          <div
                            className={`v12-dir-bar-fill ${isRestricted ? "is-restricted" : ""}`}
                            style={{ width: `${isRestricted ? 100 : Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap", fontSize: "0.76rem", alignItems: "center" }}>
                        <Link href={`/compare/${slug}`} className="doc-link" style={{ fontWeight: 600 }}>
                          {t.compare.openDetail}
                        </Link>
                        <span className="v12-dir-secondary-links">
                          <Link href={`/?focus=${comp.id}`} className="doc-link">
                            {t.nav.matrix} →
                          </Link>
                          <Link href={`/planner?focus=${comp.id}`} className="doc-link">
                            {t.nav.planner} →
                          </Link>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
