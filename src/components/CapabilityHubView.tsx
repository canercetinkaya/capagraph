"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import type { CapabilityHubModel } from "@/lib/seo-hubs";

interface Props {
  model: CapabilityHubModel;
}

export default function CapabilityHubView({ model }: Props) {
  const { dataLocale, t } = useLocale();
  const isTr = dataLocale === "tr";
  const { capability } = model;
  const isBackup = capability.id === "backup-immutable-pitr";

  const formatLvl = (lvl: string) => {
    if (lvl === "full") return t.common.included;
    if (lvl === "partial") return t.common.partial;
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
        <Link href="/" className="doc-link">
          ← {t.nav.matrix}
        </Link>{" "}
        /{" "}
        <Link href={`/compare/category/${model.categorySlug}`} className="doc-link">
          {model.categoryLabel[dataLocale]}
        </Link>{" "}
        / <strong>{capability.name[dataLocale]}</strong>
      </div>

      <section className="hero-banner" style={{ marginBottom: "1rem" }}>
        <div className="hero-copy">
          <div className="eyebrow">
            {isTr ? "Microsoft 365 Yetenek & Lisans Rehberi" : "Microsoft 365 Capability & Licensing Guide"} ·{" "}
            {model.subFeatures.length} {isTr ? "Atomik Özellik" : "Atomic Features"}
          </div>
          <h1 style={{ margin: "0.25rem 0 0.45rem" }}>{capability.name[dataLocale]}</h1>
          <p className="hero-subtitle" style={{ marginBottom: "0.75rem" }}>
            {capability.description[dataLocale]}
          </p>
          {model.servicePlanCodes.length > 0 && (
            <details className="v9-disclosure" style={{ marginBottom: "0.65rem" }}>
              <summary className="v9-disclosure-summary is-muted">
                {isTr
                  ? `Teknik Microsoft Service Plan Kodları (${model.servicePlanCodes.length})`
                  : `Technical Microsoft Service Plan Codes (${model.servicePlanCodes.length})`}
              </summary>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.45rem" }}>
                {model.servicePlanCodes.map((code) => (
                  <code
                    key={code}
                    style={{
                      fontSize: "0.73rem",
                      padding: "0.18rem 0.48rem",
                      borderRadius: "6px",
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    {code}
                  </code>
                ))}
              </div>
            </details>
          )}
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <Link href="/planner" className="v3-pill" style={{ textDecoration: "none" }}>
              {t.nav.planner} →
            </Link>
            <Link
              href={`/compare/category/${model.categorySlug}`}
              className="v3-pill"
              style={{ textDecoration: "none" }}
            >
              {model.categoryLabel[dataLocale]} ({model.competitors.length}) →
            </Link>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            {isTr
              ? `Atomik Alt Özellikler & M365 Lisans Karar Tablosu (${model.subFeatures.length})`
              : `Atomic Sub-Features & M365 Licensing Matrix (${model.subFeatures.length})`}
          </h2>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{isTr ? "Özellik" : "Feature"}</th>
                <th>M365 BP</th>
                <th>M365 E3</th>
                <th>M365 E5</th>
                <th>{isTr ? "Eklenti (Add-on) / Kaynak" : "Add-on / Official Source"}</th>
              </tr>
            </thead>
            <tbody>
              {model.subFeatures.map((sf) => (
                <tr key={sf.id}>
                  <td>
                    <div
                      style={{ fontWeight: 600 }}
                      title={
                        sf.servicePlanCode
                          ? `Microsoft Service Plan: ${sf.servicePlanCode}`
                          : undefined
                      }
                    >
                      {sf.name[dataLocale]}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)", marginTop: "0.15rem" }}>
                      {sf.subcategory[dataLocale]}
                    </div>
                  </td>
                  <td>{formatLvl(sf.bpLevel)}</td>
                  <td>{formatLvl(sf.e3Level)}</td>
                  <td>{formatLvl(sf.e5Level)}</td>
                  <td>
                    <div style={{ fontSize: "0.78rem" }}>
                      {sf.addonNames || sf.separateSku?.[dataLocale] || "—"}
                    </div>
                    <a
                      href={sf.microsoftDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="doc-link"
                      style={{ fontSize: "0.74rem" }}
                    >
                      Microsoft Learn ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {model.competitors.length > 0 && (
        <section className="panel" style={{ marginTop: "1rem" }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr
                ? `Bu Yetenekle Eşleşen 3. Parti Kurumsal Çözümler (${model.competitors.length})`
                : `Matching Third-Party Enterprise Solutions (${model.competitors.length})`}
            </h2>
          </div>
          {isBackup && <p>{isTr
            ? "İncelenen satır sayısı, desteklenen özellik sayısı değildir."
            : "Rows reviewed are not a count of supported features."}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {model.competitors.map((item) => (
              <Link
                key={item.competitor.id}
                href={`/compare/${item.slug}`}
                className="v3-pill"
                style={{
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <span>{item.competitor.productName.split("(")[0].trim()}</span>
                <span className={isBackup ? "kpi-note" : `v9-comp-pct tier-${item.tier}`}>
                  {item.verifiedCount === 0 && item.isRestricted
                    ? isTr
                      ? "Kısıtlı"
                      : "Restricted"
                    : isBackup
                      ? isTr
                        ? `${item.verifiedCount}/${item.inScopeCount} satır incelendi`
                        : `${item.verifiedCount}/${item.inScopeCount} rows reviewed`
                      : `${item.pct}%`}
                </span>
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
    </main>
  );
}
