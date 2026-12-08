"use client";

import React from "react";
import Link from "next/link";
import type { ComparisonPageModel } from "@/lib/seo-comparisons";
import { useLocale } from "@/components/LocaleProvider";
import EmbedCodeButton from "@/components/EmbedCodeButton";
import CopyMarkdownButton from "@/components/CopyMarkdownButton";
import EvidencePopover from "@/components/EvidencePopover";
import { MigrationReviewContent, migrationTitle } from "@/components/MigrationDifferences";
import {
  getProductSourceStatus,
  getUnverifiedReason,
  type ProductFeatureLevel,
} from "@/lib/product-feature-evidence";
import { getCategorySlug, getRelatedCompetitors } from "@/lib/seo-hubs";

interface Props {
  model: ComparisonPageModel;
  totalCount: number;
}

export default function CompareDetailView({ model, totalCount }: Props) {
  const { dataLocale, t } = useLocale();
  const isTr = dataLocale === "tr";
  const { competitor } = model;
  const categorySlug = getCategorySlug(competitor.category);
  const relatedPeers = getRelatedCompetitors(competitor, 6);
  const sourceStatus = getProductSourceStatus(competitor.id);
  const unverifiedReason = getUnverifiedReason(competitor.id);
  const verifiedSubCount = model.relevantSubFeatures.filter(
    (sf) => sf.competitorLevel !== "unverified"
  ).length;

  const formatBadge = (level: ProductFeatureLevel, isCompetitor = false) => {
    if (level === "unverified") {
      return isCompetitor
        ? isTr
          ? unverifiedReason.badgeTr
          : unverifiedReason.badgeEn
        : t.compare.evidenceUnverified;
    }
    if (level === "full") return t.common.included;
    if (level === "partial") return t.common.partial;
    return t.common.missing;
  };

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
          ← {t.compare.detailBreadcrumb} ({totalCount})
        </Link>{" "}
        /{" "}
        <Link href={`/compare/category/${categorySlug}`} className="doc-link">
          {isTr ? model.categoryLabelTr : model.categoryLabelEn}
        </Link>{" "}
        /{" "}
        <strong>
          {competitor.vendor} ({competitor.productName})
        </strong>
      </div>

      <div className="hero-banner">
        <div className="hero-copy">
          <h1>
            {competitor.productName} vs Microsoft 365
          </h1>
          <p>{competitor.summary[dataLocale]}</p>
        </div>

        <div>
          <Link
            href={`/?focus=${encodeURIComponent(competitor.id)}`}
            className="btn-primary"
            style={{ textDecoration: "none", display: "inline-block" }}
          >
            {t.compare.detailOpenMatrix}
          </Link>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-box optimal">
          <span className="kpi-label">{t.compare.detailRelationship}</span>
          <span className="kpi-value" style={{ fontSize: "1.06rem" }}>
            {isTr ? model.relationshipLabelTr : model.relationshipLabelEn}
          </span>
          <span className="kpi-note">
            {isTr ? model.categoryLabelTr : model.categoryLabelEn}
          </span>
        </div>

        <div className="kpi-box">
          <span className="kpi-label">{t.compare.detailCounterpart}</span>
          <span className="kpi-value" style={{ fontSize: "1.06rem" }}>
            {model.counterpartSkuName ?? t.compare.noCounterpart}
          </span>
          <span className="kpi-note">
            {t.compare.detailVerified}: {competitor.lastVerified}
          </span>
        </div>

        <div className="kpi-box">
          <span className="kpi-label">
            {isTr ? "Resmi Üretici Dokümanı" : "Official Vendor Documentation"}
          </span>
          <span className="kpi-value" style={{ fontSize: "1.02rem" }}>
            <a
              href={competitor.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="doc-link"
            >
              {competitor.vendor} ↗
            </a>
          </span>
          <span className="kpi-note">
            {isTr ? "Son doğrulama" : "Verified"}: {competitor.lastVerified}
          </span>
        </div>
      </div>

      {(verifiedSubCount === 0 || sourceStatus?.isPublisherRestricted) && (
        <div
          className="panel"
          style={{
            marginTop: "0.75rem",
            padding: "0.75rem 1rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.6rem",
            background: "var(--bg-subtle)",
          }}
        >
          <span style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
            {isTr
              ? `${competitor.vendor} üreticisi veya yetkili partneri misiniz? Açık erişimli resmi ürün dokümanı / PDF datasheet bağlantısı paylaşarak doğrulama kapsamını artırabilirsiniz.`
              : `Are you a ${competitor.vendor} publisher or authorized partner? Share an open official documentation or PDF datasheet URL to expand verified feature coverage.`}
          </span>
          <Link href="/contact" className="v3-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
            {isTr ? "Resmi Kanıt Bildir →" : "Submit Official Source →"}
          </Link>
        </div>
      )}

      {model.migrationReview && <section className="panel migration-review" aria-labelledby="migration-differences">
        <div className="panel-header">
          <h2 className="panel-title" id="migration-differences">{migrationTitle[dataLocale]}</h2>
        </div>
        <MigrationReviewContent review={model.migrationReview} locale={dataLocale} />
        <Link className="doc-link" href={`/planner?focus=${encodeURIComponent(competitor.id)}&tool=brief`}>
          {isTr ? "Zorunlu Backup PoC ölçütlerini seç →" : "Select mandatory Backup PoC checks →"}
        </Link>
      </section>}

      {model.relevantSubFeatures.length > 0 && (
        <section className="panel">
          <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
            <div>
              <h2 className="panel-title">
                {model.relevantSubFeatures.length} · {t.compare.detailFeatureTable}
              </h2>
              <p className="panel-subtitle">{t.compare.evidenceExplanation}</p>
            </div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <CopyMarkdownButton
                isTr={isTr}
                buildMarkdown={() => {
                  const lines: string[] = [
                    `# ${competitor.productName} vs Microsoft 365`,
                    `Source: https://capagraph.com/compare/${model.slug}`,
                    `Verified in-scope capabilities: ${verifiedSubCount}/${model.relevantSubFeatures.length}`,
                    "",
                    `| Capability | ${competitor.vendor} | M365 E3 | M365 E5 |`,
                    "| :--- | :---: | :---: | :---: |",
                    ...model.relevantSubFeatures
                      .filter((sf) => sf.competitorLevel !== "unverified")
                      .slice(0, 40)
                      .map(
                        (sf) =>
                          `| ${isTr ? sf.nameTr : sf.nameEn} | ${sf.competitorLevel} | ${sf.e3Level} | ${sf.e5Level} |`
                      ),
                    "",
                    `Official vendor source: ${competitor.officialUrl}`,
                  ];
                  return lines.join("\n");
                }}
              />
              <EmbedCodeButton
                slug={model.slug}
                productName={competitor.productName}
                isTr={isTr}
              />
            </div>
          </div>

          {sourceStatus?.isPublisherRestricted && verifiedSubCount === 0 && (
            <div
              style={{
                padding: "0.65rem 0.9rem",
                marginBottom: "0.85rem",
                borderRadius: "8px",
                background: "var(--bg-subtle)",
                border: "1px solid var(--border-strong)",
                fontSize: "0.82rem",
                color: "var(--ink-secondary)",
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: "var(--ink-primary)" }}>
                {isTr
                  ? "Üretici bot erişimini kısıtlıyor"
                  : "Publisher restricts bot access"}
              </strong>{" "}
              ({sourceStatus.accessStatus}):{" "}
              {isTr
                ? `${competitor.vendor} resmi teknik dokümanlarında otomatik tarama erişimini kısıtladığı için Capagraph tahmin üretmez. Resmi üretici sayfasını doğrudan inceleyebilirsiniz:`
                : `${competitor.vendor} restricts automated crawler access on its official documentation, so Capagraph never guesses unverified claims. Inspect the official page directly:`}{" "}
              <a
                href={competitor.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="doc-link"
              >
                {competitor.vendor} ↗
              </a>
            </div>
          )}

          {sourceStatus?.documentType === "pdf" && !sourceStatus.isPublisherRestricted && (
            <div
              style={{
                padding: "0.5rem 0.85rem",
                marginBottom: "0.85rem",
                borderRadius: "8px",
                background: "var(--accent-soft)",
                border: "1px solid var(--border-subtle)",
                fontSize: "0.8rem",
                color: "var(--ink-secondary)",
              }}
            >
              {isTr
                ? `Resmi Üretici PDF Datasheet kaynağı bağlı${sourceStatus.pdfModDate ? ` (Doküman tarihi: ${sourceStatus.pdfModDate})` : ""}: `
                : `Backed by official vendor PDF datasheet${sourceStatus.pdfModDate ? ` (Document date: ${sourceStatus.pdfModDate})` : ""}: `}
              <a
                href={sourceStatus.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="doc-link"
              >
                PDF ↗
              </a>
            </div>
          )}

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>
                    {isTr
                      ? "Alt Özellik & Microsoft Service Plan"
                      : "Sub-Feature & Service Plan Code"}
                  </th>
                  <th className="competitor-col">
                    <div>{competitor.vendor}</div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 500, opacity: 0.78 }}>
                      {verifiedSubCount}/{model.relevantSubFeatures.length}{" "}
                      {isTr ? "Doğrulandı" : "Verified"}
                    </div>
                  </th>
                  <th>Business Premium</th>
                  <th>Microsoft 365 E3</th>
                  <th>Microsoft 365 E5</th>
                  <th>{isTr ? "Açan M365 Eklentisi" : "Unlocking Add-on"}</th>
                  <th>{isTr ? "Kanıt" : "Doc"}</th>
                </tr>
              </thead>
              <tbody>
                {model.relevantSubFeatures.map((sf, idx) => {
                  const subcat = isTr ? sf.subcategoryTr : sf.subcategoryEn;
                  const prevSubcat =
                    idx > 0
                      ? isTr
                        ? model.relevantSubFeatures[idx - 1].subcategoryTr
                        : model.relevantSubFeatures[idx - 1].subcategoryEn
                      : null;
                  return (
                    <React.Fragment key={sf.id}>
                      {subcat !== prevSubcat && (
                        <tr className="v5-subcat-row">
                          <td colSpan={7}>{subcat}</td>
                        </tr>
                      )}
                      <tr>
                        <td>
                          <strong
                            title={
                              sf.servicePlanCode
                                ? `Microsoft Service Plan: ${sf.servicePlanCode}`
                                : undefined
                            }
                          >
                            {isTr ? sf.nameTr : sf.nameEn}
                          </strong>
                        </td>
                        <td style={{ background: "var(--bg-subtle)" }}>
                          <div>
                            <span
                              className={`status-tag ${sf.competitorLevel}`}
                              title={
                                sf.competitorLevel === "unverified"
                                  ? isTr
                                    ? unverifiedReason.detailTr
                                    : unverifiedReason.detailEn
                                  : undefined
                              }
                            >
                              {formatBadge(sf.competitorLevel, true)}
                            </span>
                          </div>
                          {!sf.competitorFact && sf.competitorLevel === "unverified" && (
                            <EvidencePopover
                              triggerLabel={isTr ? "Neden?" : "Why?"}
                              title={isTr ? "Doğrulama Durumu" : "Verification Status"}
                              summary={isTr ? unverifiedReason.detailTr : unverifiedReason.detailEn}
                              sourceUrl={competitor.officialUrl}
                              sourceLabel={competitor.vendor}
                              muted
                              closeLabel={isTr ? "Kapat" : "Close"}
                            />
                          )}
                          {sf.competitorFact && (
                            <EvidencePopover
                              triggerLabel={isTr ? "Kanıt & Kaynak" : "Evidence"}
                              title={`${competitor.vendor} · ${isTr ? sf.nameTr : sf.nameEn}`}
                              summary={
                                isTr
                                  ? sf.competitorFact.factSummaryTr
                                  : sf.competitorFact.factSummaryEn
                              }
                              sourceUrl={sf.competitorFact.officialSourceUrl}
                              sourceLabel={t.compare.evidenceSource}
                              verifiedDate={sf.competitorFact.verifiedAt}
                              closeLabel={isTr ? "Kapat" : "Close"}
                            />
                          )}
                        </td>
                        <td>
                          <span className={`status-tag ${sf.bpLevel}`}>
                            {formatBadge(sf.bpLevel)}
                          </span>
                        </td>
                        <td>
                          <span className={`status-tag ${sf.e3Level}`}>
                            {formatBadge(sf.e3Level)}
                          </span>
                        </td>
                        <td>
                          <span className={`status-tag ${sf.e5Level}`}>
                            {formatBadge(sf.e5Level)}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                            {sf.addonNames || (sf.separateSku
                              ? t.compare.separateLicense + ": " + sf.separateSku[dataLocale]
                              : "—")}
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
                          {sf.microsoftRuleNote && (
                            <details className="v9-disclosure">
                              <summary className="v9-disclosure-summary is-muted">
                                {isTr ? "Kural" : "Rule"}
                              </summary>
                              <div className="v9-disclosure-body">
                                {sf.microsoftRuleNote[dataLocale]}
                              </div>
                            </details>
                          )}
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <details className="v9-section-disclosure">
        <summary className="v9-section-summary">
          <span>
            {isTr
              ? `Üst Seviye Yetenek Özeti & Resmi Kaynaklar (${model.relevantCapabilities.length})`
              : `High-Level Capability Summary & Official Sources (${model.relevantCapabilities.length})`}
          </span>
        </summary>
        <div className="v9-section-body">
          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>{isTr ? "Ana Yetenek Grubu" : "Capability Domain"}</th>
                  <th className="competitor-col">
                    {competitor.vendor} ({competitor.productName})
                  </th>
                  <th>Microsoft 365 E3</th>
                  <th>{isTr ? "Eklenti / Microsoft 365 E5" : "Add-on / Microsoft 365 E5"}</th>
                  <th>{isTr ? "Resmi Kaynaklar" : "Official Sources"}</th>
                </tr>
              </thead>
              <tbody>
                {model.relevantCapabilities.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name[dataLocale]}</strong>
                    </td>
                    <td style={{ background: "hsla(36, 86%, 96%, 0.55)" }}>
                      <span className={`status-tag ${row.competitorLevel}`}>
                        {formatBadge(row.competitorLevel)}
                      </span>
                      {row.competitorNote?.[dataLocale] && (
                        <details className="v9-disclosure">
                          <summary className="v9-disclosure-summary is-muted">
                            {isTr ? "Mimari Not" : "Architecture Note"}
                          </summary>
                          <div className="v9-disclosure-body">
                            {row.competitorNote[dataLocale]}
                          </div>
                        </details>
                      )}
                    </td>
                    <td>
                      <span className={`status-tag ${row.e3Level}`}>
                        {formatBadge(row.e3Level)}
                      </span>
                      {row.e3Note?.[dataLocale] && (
                        <details className="v9-disclosure">
                          <summary className="v9-disclosure-summary is-muted">
                            {isTr ? "Detay" : "Details"}
                          </summary>
                          <div className="v9-disclosure-body">
                            {row.e3Note[dataLocale]}
                          </div>
                        </details>
                      )}
                    </td>
                    <td>
                      <span className={`status-tag ${row.addonOrSuiteLevel}`}>
                        {formatBadge(row.addonOrSuiteLevel)}
                      </span>
                      {(row.addonOrSuiteName || row.addonOrSuiteNote?.[dataLocale]) && (
                        <details className="v9-disclosure">
                          <summary className="v9-disclosure-summary is-muted">
                            {row.addonOrSuiteName || (isTr ? "Detay" : "Details")}
                          </summary>
                          <div className="v9-disclosure-body">
                            {row.addonOrSuiteName && <strong>{row.addonOrSuiteName} · </strong>}
                            {row.addonOrSuiteNote?.[dataLocale]}
                          </div>
                        </details>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                        {row.competitorCitationUrl && (
                          <a href={row.competitorCitationUrl} target="_blank" rel="noopener noreferrer" className="doc-link">
                            {competitor.vendor} ↗
                          </a>
                        )}
                        {row.e3CitationUrl && row.e3CitationUrl !== row.microsoftCitationUrl && (
                          <a href={row.e3CitationUrl} target="_blank" rel="noopener noreferrer" className="doc-link">
                            Microsoft 365 E3 ↗
                          </a>
                        )}
                        {row.microsoftCitationUrl && (
                          <a href={row.microsoftCitationUrl} target="_blank" rel="noopener noreferrer" className="doc-link">
                            Microsoft Learn ↗
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details className="v9-section-disclosure">
        <summary className="v9-section-summary">
          <span>{t.compare.detailFaq} ({model.faqItems.length})</span>
        </summary>
        <div className="v9-section-body">
        {model.faqItems.map((item) => (
          <details key={item.question.en} className="v3-expand-box">
            <summary>{item.question[dataLocale]}</summary>
            <p className="v3-expand-note">
              {item.answer[dataLocale]}
              {item.source && (
                <>{" "}<a href={item.source} target="_blank" rel="noopener noreferrer" className="doc-link">
                  {t.compare.evidenceSource} ↗
                </a></>
              )}
            </p>
          </details>
        ))}
        </div>
      </details>

      {relatedPeers.length > 0 && (
        <section className="panel" style={{ marginTop: "1rem" }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr
                ? `Aynı Kategorideki Diğer Çözümler (${model.categoryLabelTr})`
                : `Other Solutions in ${model.categoryLabelEn}`}
            </h2>
            <Link
              href={`/compare/category/${categorySlug}`}
              className="doc-link"
              style={{ fontWeight: 600 }}
            >
              {isTr ? "Tüm Kategori Rehberi →" : "Full Category Guide →"}
            </Link>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
            }}
          >
            {relatedPeers.map((peer) => (
              <Link
                key={peer.competitor.id}
                href={`/compare/${peer.slug}`}
                className="v3-pill"
                style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
              >
                <span>{peer.competitor.productName.split("(")[0].trim()}</span>
                <span className={`v9-comp-pct tier-${peer.tier}`}>
                  {peer.verifiedCount === 0 && peer.isRestricted
                    ? isTr
                      ? "Kısıtlı"
                      : "Restricted"
                    : `${peer.pct}%`}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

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
          {isTr
            ? "Capagraph bağımsız bir karşılaştırma rehberidir."
            : "Capagraph is an independent comparison guide."}
        </span>
        <Link href="/compare" className="doc-link">
          ← {t.compare.detailBreadcrumb} ({totalCount})
        </Link>
      </footer>
    </main>
  );
}
