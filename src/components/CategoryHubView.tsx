"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import {
  RELATIONSHIP_LABELS,
  type CapabilityCategory,
} from "@/data/catalog";
import {
  CATEGORY_SEO_SLUGS,
  type CategoryHubModel,
} from "@/lib/seo-hubs";

interface Props {
  model: CategoryHubModel;
  allCategories: { key: CapabilityCategory; slug: string; labelTr: string; labelEn: string; count: number }[];
}

export default function CategoryHubView({ model, allCategories }: Props) {
  const { dataLocale, t } = useLocale();
  const isTr = dataLocale === "tr";
  const isBackup = model.slug === "m365-saas-backup-continuity";

  return (
    <main className="main-shell">
      <div
        style={{
          marginBottom: "0.75rem",
          fontSize: "0.82rem",
          color: "var(--ink-muted)",
        }}
      >
        <Link href="/compare" className="doc-link">
          ← {t.compare.detailBreadcrumb}
        </Link>{" "}
        / <strong>{model.label[dataLocale]}</strong>
      </div>

      <section className="hero-banner" style={{ marginBottom: "1rem" }}>
        <div className="hero-copy">
          <div className="eyebrow">
            {isTr ? "Kategori Karşılaştırma Rehberi" : "Category Comparison Hub"} ·{" "}
            {model.products.length} {isTr ? "Kurumsal Çözüm" : "Enterprise Solutions"}
          </div>
          <h1 style={{ margin: "0.25rem 0 0.45rem" }}>{model.headline[dataLocale]}</h1>
          <p className="hero-subtitle" style={{ marginBottom: "0.75rem" }}>
            {model.lead[dataLocale]}
          </p>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
            <span className="v3-pill">
              <strong>M365:</strong> {model.m365Counterpart[dataLocale]}
            </span>
            <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
              {t.nav.matrix} →
            </Link>
            <Link href="/planner" className="v3-pill" style={{ textDecoration: "none" }}>
              {t.nav.planner} →
            </Link>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            {isTr
              ? `${model.label.tr} — ${model.products.length} Ürün Karşılaştırması`
              : `${model.label.en} — ${model.products.length} Solutions Compared`}
          </h2>
        </div>

        {isBackup && <p>{isTr
          ? "İncelenen satır sayısı, desteklenen özellik sayısı değildir."
          : "Rows reviewed are not a count of supported features."}</p>}
        <div className="preset-strip" style={{ marginBottom: 0 }}>
          {model.products.map((item) => {
            const comp = item.competitor;
            const shortProduct = comp.productName.split("(")[0].trim();
            const vendor = comp.vendor.split("(")[0].trim();
            const title = shortProduct.toLowerCase().startsWith(vendor.toLowerCase())
              ? shortProduct
              : `${vendor} — ${shortProduct}`;
            const coverageLabel =
              item.verifiedCount === 0 && item.isRestricted
                ? isTr
                  ? "Kısıtlı"
                  : "Restricted"
                : isBackup
                  ? isTr
                    ? `${item.verifiedCount}/${item.inScopeCount} satır incelendi`
                    : `${item.verifiedCount}/${item.inScopeCount} rows reviewed`
                  : `${item.pct}%`;

            return (
              <div
                key={comp.id}
                className="preset-btn"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "0.55rem",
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
                    <span className={isBackup ? "kpi-note" : `v9-comp-pct tier-${item.tier}`}>
                      {coverageLabel}
                    </span>
                  </div>
                  <Link
                    href={`/compare/${item.slug}`}
                    className="preset-title"
                    style={{ textDecoration: "none", display: "block", marginTop: "0.3rem" }}
                  >
                    {title}
                  </Link>
                  <details className="v9-disclosure">
                    <summary className="v9-disclosure-summary is-muted">
                      {isTr ? "Kısa Özet" : "Summary"}
                    </summary>
                    <div className="v9-disclosure-body">{comp.summary[dataLocale]}</div>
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
                  <Link href={`/compare/${item.slug}`} className="doc-link">
                    {t.compare.openDetail}
                  </Link>
                  <Link href={`/?focus=${comp.id}`} className="doc-link">
                    {t.nav.matrix} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {model.capabilities.length > 0 && (
        <section className="panel" style={{ marginTop: "1rem" }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr
                ? "Bu Kategorideki Microsoft 365 Yetenekleri & Lisans Kuralları"
                : "Microsoft 365 Capabilities & Licensing Decision Points in This Category"}
            </h2>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
            {model.capabilities.map((cap) => (
              <Link
                key={cap.id}
                href={`/capabilities/${cap.id}`}
                className="v3-pill"
                style={{ textDecoration: "none" }}
              >
                {cap.name[dataLocale]} →
              </Link>
            ))}
          </div>
        </section>
      )}

      <details className="v9-section-disclosure" style={{ marginTop: "1rem" }}>
        <summary className="v9-section-summary">
          <span>
            {t.compare.detailFaq} ({model.faqItems.length})
          </span>
        </summary>
        <div className="v9-section-body">
          {model.faqItems.map((faq) => (
            <details key={faq.question.en} className="v3-expand-box">
              <summary>{faq.question[dataLocale]}</summary>
              <p className="v3-expand-note">{faq.answer[dataLocale]}</p>
            </details>
          ))}
        </div>
      </details>

      <section className="panel" style={{ marginTop: "1rem" }}>
        <div className="panel-header">
          <h2 className="panel-title">
            {isTr ? "Diğer Kurumsal Kategoriler" : "Explore Other Enterprise Categories"}
          </h2>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
          {allCategories
            .filter((c) => c.slug !== CATEGORY_SEO_SLUGS[model.category])
            .map((cat) => (
              <Link
                key={cat.key}
                href={`/compare/category/${cat.slug}`}
                className="v5-jump-chip"
                style={{ textDecoration: "none" }}
              >
                {isTr ? cat.labelTr : cat.labelEn} ({cat.count})
              </Link>
            ))}
        </div>
      </section>
    </main>
  );
}
