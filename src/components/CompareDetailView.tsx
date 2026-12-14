"use client";

import { rfpLink } from "@/lib/decision-flow";
import EvidenceNotice from "./EvidenceNotice";

import React, { useState } from "react";
import Link from "next/link";
import type { ComparisonPageModel } from "@/lib/seo-comparisons";
import { useLocale } from "@/components/LocaleProvider";
import EmbedCodeButton from "@/components/EmbedCodeButton";
import CopyMarkdownButton from "@/components/CopyMarkdownButton";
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
  const [onlyReviewed, setOnlyReviewed] = useState(false);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase(dataLocale);
  const visibleFeatures = model.relevantSubFeatures.filter(row =>
    (!onlyReviewed || row.editorial) && (!needle ||
      `${row.nameTr} ${row.nameEn}`.toLocaleLowerCase(dataLocale).includes(needle)));
  const { competitor } = model;
  const rfpHref = rfpLink([competitor]);
  const categorySlug = getCategorySlug(competitor.category);
  const relatedPeers = getRelatedCompetitors(competitor, 6);
  const sourceStatus = getProductSourceStatus(competitor.id);
  const unverifiedReason = getUnverifiedReason(competitor.id);
  const verifiedSubCount = model.relevantSubFeatures.filter(
    (sf) => sf.editorial !== null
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

  const editorialLabel = (decision: string | undefined) => {
    if (decision === "documented") return isTr ? "Belgelenmiş" : "Documented";
    if (decision === "partial") return isTr ? "Kısmi / koşullu" : "Partial / conditional";
    if (decision === "explicitly_unsupported") return isTr ? "Açıkça desteklenmiyor" : "Explicitly unsupported";
    if (decision === "unverified_after_review") return isTr ? "İncelendi, doğrulanamadı" : "Reviewed, unverified";
    return isTr ? "Doğrulanamadı" : "Unverified";
  };
  const safeCell = (value: string) => value.replaceAll("|", "\\|").replace(/[\r\n]+/g, " ");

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
            {model.decisionLead?.title[dataLocale] ?? (`${competitor.productName} vs Microsoft 365`)}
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
          {!rfpHref.includes("template=custom") && <p>
            <Link className="doc-link" href={rfpHref}>
              {isTr ? "Bu ürünü RFP kriterleriyle değerlendir →" : "Assess this product against RFP criteria →"}
            </Link>
          </p>}
          {model.relevantSubFeatures.length > 0 && <p>
            <a href="#catalog-feature-evidence" className="doc-link">
              {isTr ? "Ürünün tüm alt özelliklerine git ↓" : "Jump to all scoped features ↓"}
            </a>
          </p>}
        </div>
      </div>

      {model.decisionLead && (
        <section className="panel" aria-labelledby="comparison-decision-lead">
          <h2 className="panel-title" id="comparison-decision-lead">
            {model.decisionLead.question[dataLocale]}
          </h2>
          <ul>
            {model.decisionLead.points.map((point) => (
              <li key={point.sourceUrl}>
                {point.copy[dataLocale]}{" "}
                <a className="doc-link" href={point.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {point.sourceLabel} ↗
                </a>
              </li>
            ))}
          </ul>
          <p>
            {isTr ? "Resmî belgelere dayalı karşılaştırma; laboratuvar testi değildir." : "Official documentation comparison, not a lab test."}{" "}
            <a className="doc-link" href="#catalog-feature-evidence">
              {isTr ? "Özellikleri ve kaynakları incele" : "Inspect feature scope and sources"}
            </a>
          </p>
        </section>
      )}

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
        <Link className="doc-link" href={`/planner?review=${encodeURIComponent(competitor.id)}&tool=brief`}>
          {isTr ? "İsteğe bağlı PoC ölçütlerini aç →" : "Open optional PoC checks →"}
        </Link>
      </section>}

      {model.relevantSubFeatures.length > 0 && (
        <section className="panel" aria-labelledby="catalog-feature-evidence">
          <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
            <div>
              <h2 className="panel-title" id="catalog-feature-evidence">
                {model.relevantSubFeatures.length} · {t.compare.detailFeatureTable}
              </h2>
              <p className="panel-subtitle">{isTr
                ? "Tüm kapsam içi alt özellikler listelenir. Doğrulanamadı, destek yok demek değildir. Belgelenmiş satırlar laboratuvar sonucu değildir."
                : "All scoped features are listed. Unverified does not mean unsupported. Documented rows are not lab results."}</p>
            </div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <CopyMarkdownButton
                isTr={isTr}
                buildMarkdown={() => {
                  const lines: string[] = [
                    `# ${competitor.productName} vs Microsoft 365`,
                    `Source: https://capagraph.com/compare/${model.slug}`,
                    `Editorial source review: ${verifiedSubCount}/${model.relevantSubFeatures.length}`,
                    "",
                    "| Capability | Editorial status | Scope | Vendor source | Microsoft source | Reviewed |",
                    "| :--- | :--- | :--- | :--- | :--- | :--- |",
                    ...model.relevantSubFeatures.map((sf) => {
                      const e = sf.editorial;
                      return [isTr ? sf.nameTr : sf.nameEn, editorialLabel(e?.decision) + (sf.conflict ? (isTr ? " ⚠ Otomatik kayıtla uyuşmuyor" : " ⚠ Automated record differs") : ""), e?.scope[dataLocale] ?? "",
                        e?.vendor.url ?? "", e?.microsoft.url ?? "", e?.reviewedOn ?? ""].map(safeCell).join(" | ").replace(/^/, "| ") + " |";
                    }),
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

          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.8rem", marginBottom: "0.75rem" }}>
            <label>
              {isTr ? "Alt özellik ara" : "Find a feature"}{" "}
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <label><input type="checkbox" checked={onlyReviewed} onChange={event => setOnlyReviewed(event.target.checked)} />{" "}
              {isTr ? "Sadece kaynağı incelenenler" : "Only source-reviewed"}
            </label>
            <span role="status">{visibleFeatures.length}/{model.relevantSubFeatures.length}</span>
          </div>
          {visibleFeatures.length === 0 && <p>{isTr ? "Bu filtreyle eşleşen özellik yok." : "No features match these filters."}</p>}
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
                      {isTr ? "kaynak incelemesi tamamlandı" : "source-reviewed"}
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
                {visibleFeatures.map((sf, idx) => {
                  const subcat = isTr ? sf.subcategoryTr : sf.subcategoryEn;
                  const prevSubcat =
                    idx > 0
                      ? isTr
                        ? visibleFeatures[idx - 1].subcategoryTr
                        : visibleFeatures[idx - 1].subcategoryEn
                      : null;
                  return (
                    <React.Fragment key={sf.id}>
                      {subcat !== prevSubcat && (
                        <tr className="v5-subcat-row">
                          <td colSpan={7}>{subcat}</td>
                        </tr>
                      )}
                      <tr data-catalog-feature={sf.ontologyId}>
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
                          <span className={`status-tag ${sf.editorial?.decision === "documented" ? "full"
                            : sf.editorial?.decision === "partial" ? "partial"
                            : sf.editorial?.decision === "explicitly_unsupported" ? "none" : "unverified"}`}>
                            {editorialLabel(sf.editorial?.decision)}
                          </span>
                          <EvidenceNotice conflict={sf.conflict} candidateUrl={sf.candidateUrl} reviewed={!!sf.editorial} tr={isTr} />
                          {sf.editorial ? (
                            <details className="v9-disclosure">
                              <summary className="v9-disclosure-summary">{isTr ? "Kaynak ve kapsam" : "Source and scope"}</summary>
                              <div className="v9-disclosure-body">
                                <p>{sf.editorial.vendor.note[dataLocale]}</p>
                                <p>{sf.editorial.scope[dataLocale]}</p>
                                <p><a href={sf.editorial.vendor.url} target="_blank" rel="noopener noreferrer" className="doc-link">
                                  {sf.editorial.decision === "unverified_after_review"
                                    ? (isTr ? "İncelenen üretici kaynağı" : "Vendor source reviewed")
                                    : (isTr ? "Üretici kaynağı" : "Vendor source")}
                                </a> · {sf.editorial.vendor.locator}</p>
                                {sf.editorial.vendor.related && <p><a href={sf.editorial.vendor.related.url} target="_blank" rel="noopener noreferrer" className="doc-link">
                                  {isTr ? "İlgili ürün belgesi · eşdeğerlik kanıtı değil" : "Related product documentation · not proof of parity"}
                                </a> · {sf.editorial.vendor.related.locator}</p>}
                                {sf.editorial.microsoft.status === "unverified"
                                  ? <p>{isTr ? "Microsoft karşılığı doğrulanamadı: " : "Microsoft counterpart unverified: "}{sf.editorial.microsoft.reason[dataLocale]}</p>
                                  : <p>{sf.editorial.microsoft.note[dataLocale]} <a href={sf.editorial.microsoft.url} target="_blank" rel="noopener noreferrer" className="doc-link">
                                    Microsoft Learn
                                  </a> · {sf.editorial.microsoft.locator}</p>}
                                <p>{isTr ? "İnceleme:" : "Reviewed:"} <time dateTime={sf.editorial.reviewedOn}>{sf.editorial.reviewedOn}</time></p>
                              </div>
                            </details>
                          ) : <p>{isTr ? "Bu ürün ve alt özellik için resmî kanıt henüz onaylanmadı." : "Official evidence for this exact product and feature has not been approved yet."}</p>}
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
                <span className={`v9-comp-pct tier-${peer.tier}`} title={isTr ? "Editoryal kaynak incelemesi / kapsam" : "Editorial source review / scoped features"}>
                  {peer.verifiedCount === 0 && peer.isRestricted
                    ? isTr
                      ? "Kısıtlı"
                      : "Restricted"
                    : `${peer.verifiedCount}/${peer.inScopeCount}`}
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
