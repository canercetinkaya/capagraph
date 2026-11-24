import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildComparisonModelBySlug,
  getAllComparisonSlugs,
} from "@/lib/seo-comparisons";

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
    return { title: "Comparison Not Found | Capagraph" };
  }
  const { competitor } = model;
  return {
    title: `${competitor.vendor} ${competitor.productName} vs Microsoft 365 (E3, E5, E7) — Official Licensing & Capability Comparison | Capagraph`,
    description: `Independent, source-verified capability parity and licensing overlap analysis between ${competitor.vendor} ${competitor.productName} and Microsoft 365 (${model.counterpartSkuName}).`,
  };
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

      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <Link href="/" className="brand-mark" style={{ textDecoration: "none" }}>
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </Link>
            <span className="brand-edition">
              <Link href="/compare" className="doc-link">
                Karşılaştırma Dizini (/compare)
              </Link>{" "}
              / {competitor.vendor}
            </span>
          </div>

          <div className="header-controls">
            <Link
              href={`/?focus=${encodeURIComponent(competitor.id)}`}
              className="btn-primary"
              style={{ textDecoration: "none" }}
            >
              Bu Ürünü TCO Motorunda Simüle Et →
            </Link>
          </div>
        </div>
      </header>

      <main className="main-shell">
        <div className="hero-banner">
          <div className="hero-copy">
            <h1>
              {competitor.vendor} ({competitor.productName}) vs Microsoft 365 — Yetenek & Lisans Analizi
            </h1>
            <p>{competitor.summary.tr}</p>
            <p style={{ marginTop: "0.35rem", fontSize: "0.86rem" }}>
              <em>EN:</em> {competitor.summary.en}
            </p>
          </div>

          <div className="trust-stamp">
            <strong>DOĞRULANMIŞ KADEME-A KAYDI</strong>
            <span>Son Kontrol: {competitor.lastVerified}</span>
          </div>
        </div>

        <div className="kpi-strip">
          <div className="kpi-box optimal">
            <span className="kpi-label">Ekosistem İlişki Sınıfı / Relationship</span>
            <span className="kpi-value" style={{ fontSize: "1.08rem" }}>
              {model.relationshipLabelTr}
            </span>
            <span className="kpi-note">{model.relationshipLabelEn}</span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">Karşılık Gelen Microsoft Paketi / Counterpart SKU</span>
            <span className="kpi-value" style={{ fontSize: "1.08rem" }}>
              {model.counterpartSkuName}
            </span>
            <span className="kpi-note">Kategori: {model.categoryLabelTr}</span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">Doğrulanmış Resmi Üretici Kaynağı</span>
            <span className="kpi-value" style={{ fontSize: "1.02rem" }}>
              <a
                href={competitor.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="doc-link"
              >
                {competitor.vendor} Resmi Doküman ↗
              </a>
            </span>
            <span className="kpi-note">Yalnızca olgu saklanır (facts_only)</span>
          </div>
        </div>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              Mimari ve Ticari Değerlendirme Özeti (Partner & Müşteri Rehberi)
            </h2>
          </div>
          <div className="callout emerald" style={{ marginTop: 0 }}>
            <strong>TR:</strong> {competitor.partnerPitchBrief.tr}
          </div>
          <div className="callout amber">
            <strong>EN:</strong> {competitor.partnerPitchBrief.en}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              Yetenek ve Alt-Lisans Karşılaştırma Tablosu (Resmi Kanıtlı)
            </h2>
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Yetenek / Capability</th>
                  <th className="competitor-col">
                    {competitor.vendor} ({competitor.productName})
                  </th>
                  <th>Microsoft 365 E3 ($39)</th>
                  <th>Modüler Eklenti / M365 E5 ($60)</th>
                  <th>Resmi Kaynaklar</th>
                </tr>
              </thead>
              <tbody>
                {model.relevantCapabilities.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.nameTr}</strong>
                      <span className="cell-note-preview">{row.nameEn}</span>
                    </td>
                    <td style={{ background: "hsla(36, 86%, 96%, 0.55)" }}>
                      <span className={`status-tag ${row.competitorLevel}`}>
                        {row.competitorLevel.toUpperCase()}
                      </span>
                      <span className="cell-note-preview">{row.competitorNoteTr}</span>
                    </td>
                    <td>
                      <span className={`status-tag ${row.e3Level}`}>
                        {row.e3Level.toUpperCase()}
                      </span>
                      <span className="cell-note-preview">{row.e3NoteEn}</span>
                    </td>
                    <td>
                      <span className={`status-tag ${row.addonOrSuiteLevel}`}>
                        {row.addonOrSuiteLevel.toUpperCase()}
                      </span>
                      <span className="cell-note-preview">{row.e5NoteEn}</span>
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

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Sıkça Sorulan Lisanslama Soruları (FAQ)</h2>
          </div>
          <div className="delta-grid">
            {model.faqItems.map((faq, idx) => (
              <div key={idx} className="delta-row">
                <strong>{faq.question}</strong>
                <p className="rationale-text">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <footer
          style={{
            marginTop: "2rem",
            paddingTop: "1.2rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.76rem",
            color: "var(--ink-secondary)",
          }}
        >
          Bağımsız Capagraph Karar Zekâsı (24 Kasım 2026 Sürümü) · Microsoft Corporation veya{" "}
          {competitor.vendor} ile bağlantılı değildir. Bağlayıcı hükümler resmi Product Terms ve üretici sözleşmelerindedir.
        </footer>
      </main>
    </div>
  );
}
