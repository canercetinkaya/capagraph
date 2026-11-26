import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import {
  buildComparisonModelBySlug,
  getAllComparisonSlugs,
} from "@/lib/seo-comparisons";
import SiteNav from "@/components/SiteNav";

export function generateStaticParams() {
  return getAllComparisonSlugs();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = buildComparisonModelBySlug(slug);
  if (!model) {
    return { title: "Karşılaştırma Bulunamadı | Capagraph" };
  }
  const { competitor } = model;
  return {
    title: `${competitor.vendor} ${competitor.productName} vs Microsoft 365 (E3, E5, E7 & Add-ons) — Alt-Özellik Karşılaştırması | Capagraph`,
    description: `${competitor.vendor} ${competitor.productName} ile Microsoft 365 (${model.counterpartSkuName}) arasındaki alt-özellik (Service Plan) ve resmi doküman karşılaştırması.`,
  };
}

function formatSupportBadgeTr(level: "full" | "partial" | "none"): string {
  if (level === "full") return "✓ Tam";
  if (level === "partial") return "◐ Kısmi";
  return "— Yok";
}

export default async function ComparisonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  "use cache";

  const { slug } = await params;
  const model = buildComparisonModelBySlug(slug);
  if (!model) {
    notFound();
  }

  const { competitor } = model;
  const totalCount = COMPETITOR_PRODUCTS.length;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: model.faqItems.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <SiteNav active="compare" />

      <main className="main-shell">
        <div style={{ marginBottom: "0.75rem", fontSize: "0.82rem", color: "var(--ink-muted)" }}>
          <Link href="/compare" className="doc-link">
            ← Tüm {totalCount} Ürün Rehberi
          </Link>{" "}
          / <strong>{competitor.vendor} ({competitor.productName})</strong>
        </div>
        <div className="hero-banner">
          <div className="hero-copy">
            <h1>
              {competitor.vendor} ({competitor.productName}) vs Microsoft 365
            </h1>
            <p>{competitor.summary.tr}</p>
          </div>

          <div>
            <Link
              href={`/?focus=${encodeURIComponent(competitor.id)}`}
              className="btn-primary"
              style={{ textDecoration: "none", display: "inline-block" }}
            >
              Matriste Seçili Olarak Aç & Maliyet Hesapla →
            </Link>
          </div>
        </div>

        <div className="kpi-strip">
          <div className="kpi-box optimal">
            <span className="kpi-label">Microsoft 365 İle İlişkisi</span>
            <span className="kpi-value" style={{ fontSize: "1.06rem" }}>
              {model.relationshipLabelTr}
            </span>
            <span className="kpi-note">{model.categoryLabelTr}</span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">Karşılık Gelen M365 Ana Paket / Eklenti</span>
            <span className="kpi-value" style={{ fontSize: "1.06rem" }}>
              {model.counterpartSkuName}
            </span>
            <span className="kpi-note">Son doğrulama: {competitor.lastVerified}</span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">Resmi Üretici Dokümanı</span>
            <span className="kpi-value" style={{ fontSize: "1.02rem" }}>
              <a
                href={competitor.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="doc-link"
              >
                {competitor.vendor} Resmi Sayfası ↗
              </a>
            </span>
            <span className="kpi-note">
              Lisanslama: Kurumsal teklif usulü · Son doğrulama: {competitor.lastVerified}
            </span>
          </div>
        </div>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              Mimari & Lisanslama Kararı: Korunmalı mı, M365 Eklentisine Geçilmeli mi?
            </h2>
          </div>
          <div className="callout emerald" style={{ marginTop: 0 }}>
            {competitor.partnerPitchBrief.tr}
          </div>
        </section>

        {/* NEW: Atomic Sub-Feature & Service Plan Table */}
        {model.relevantSubFeatures.length > 0 && (
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {model.relevantSubFeatures.length} Atomik Yetenek & Resmi Service Plan Karşılaştırma Tablosu
                </h2>
                <p className="panel-subtitle">
                  Ana başlıkların altındaki tekil teknik yeteneklerin {competitor.vendor}, Business Premium, E3, E5 ve modüler eklentilerdeki (Add-on) karşılığı.
                </p>
              </div>
            </div>

            <div className="matrix-scroll">
              <table className="matrix-table">
                <thead>
                  <tr>
                    <th>Alt Özellik & Microsoft Service Plan Kodu</th>
                    <th className="competitor-col">{competitor.vendor}</th>
                    <th>Business Premium</th>
                    <th>Microsoft 365 E3</th>
                    <th>Microsoft 365 E5</th>
                    <th>Açan M365 Eklentisi (Add-on)</th>
                    <th>Kanıt</th>
                  </tr>
                </thead>
                <tbody>
                  {model.relevantSubFeatures.map((sf, idx) => (
                    <React.Fragment key={sf.id}>
                    {(idx === 0 ||
                      model.relevantSubFeatures[idx - 1].subcategoryTr !== sf.subcategoryTr) && (
                      <tr className="v5-subcat-row">
                        <td colSpan={7}>{sf.subcategoryTr}</td>
                      </tr>
                    )}
                    <tr>
                      <td>
                        <strong>{sf.nameTr}</strong>
                        {sf.servicePlanCode && (
                          <span className="v4-guid-pill">{sf.servicePlanCode}</span>
                        )}
                      </td>
                      <td style={{ background: "hsla(36, 86%, 96%, 0.55)" }}>
                        <span className={`status-tag ${sf.competitorLevel}`}>
                          {formatSupportBadgeTr(sf.competitorLevel)}
                        </span>
                        <span className="cell-note-preview">{sf.competitorNoteTr}</span>
                      </td>
                      <td>
                        <span className={`status-tag ${sf.bpLevel}`}>
                          {formatSupportBadgeTr(sf.bpLevel)}
                        </span>
                      </td>
                      <td>
                        <span className={`status-tag ${sf.e3Level}`}>
                          {formatSupportBadgeTr(sf.e3Level)}
                        </span>
                      </td>
                      <td>
                        <span className={`status-tag ${sf.e5Level}`}>
                          {formatSupportBadgeTr(sf.e5Level)}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                          {sf.addonUnlockText}
                        </span>
                      </td>
                      <td>
                        <a
                          href={sf.microsoftDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          Learn ↗
                        </a>
                      </td>
                    </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Üst Seviye Yetenek Özeti ve Resmi Doküman Bağlantıları</h2>
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Ana Yetenek Grubu</th>
                  <th className="competitor-col">
                    {competitor.vendor} ({competitor.productName})
                  </th>
                  <th>Microsoft 365 E3</th>
                  <th>Eklenti / Microsoft 365 E5</th>
                  <th>Resmi Kaynaklar</th>
                </tr>
              </thead>
              <tbody>
                {model.relevantCapabilities.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.nameTr}</strong>
                    </td>
                    <td style={{ background: "hsla(36, 86%, 96%, 0.55)" }}>
                      <span className={`status-tag ${row.competitorLevel}`}>
                        {formatSupportBadgeTr(row.competitorLevel)}
                      </span>
                      <span className="cell-note-preview">{row.competitorNoteTr}</span>
                    </td>
                    <td>
                      <span className={`status-tag ${row.e3Level}`}>
                        {formatSupportBadgeTr(row.e3Level)}
                      </span>
                      <span className="cell-note-preview">{row.e3NoteTr}</span>
                    </td>
                    <td>
                      <span className={`status-tag ${row.addonOrSuiteLevel}`}>
                        {formatSupportBadgeTr(row.addonOrSuiteLevel)}
                      </span>
                      <span className="cell-note-preview">{row.e5NoteTr}</span>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                        <a
                          href={row.competitorCitationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          {competitor.vendor} ↗
                        </a>
                        <a
                          href={row.microsoftCitationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          Microsoft Learn ↗
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer
          style={{
            marginTop: "2rem",
            paddingTop: "1.2rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.77rem",
            color: "var(--ink-secondary)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <span>
            Capagraph bağımsız bir karşılaştırma rehberidir; tüm özellik notları resmi üretici kaynaklarına dayanır.
          </span>
          <Link href="/compare" className="doc-link">
            ← Tüm {totalCount} Ürüne Dön
          </Link>
        </footer>
      </main>
    </div>
  );
}
