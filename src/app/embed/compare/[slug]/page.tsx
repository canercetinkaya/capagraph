import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { buildComparisonModelBySlug } from "@/lib/seo-comparisons";
import { SITE_URL } from "@/lib/seo-hubs";

export default function EmbedComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ theme?: string; lang?: string }>;
}) {
  return (
    <Suspense fallback={<div style={{ padding: "1rem", fontSize: "0.85rem" }}>Loading Capagraph comparison…</div>}>
      <EmbedCompareContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EmbedCompareContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ theme?: string; lang?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const model = buildComparisonModelBySlug(slug);
  if (!model) notFound();

  const { competitor } = model;
  const isDark = sp.theme === "dark";
  const isTr = sp.lang === "tr";

  const verifiedRows = model.relevantSubFeatures.filter(
    (sf) => sf.competitorLevel !== "unverified"
  );
  const displayRows = (verifiedRows.length > 0 ? verifiedRows : model.relevantSubFeatures).slice(
    0,
    8
  );

  const bg = isDark ? "#0F1624" : "#FFFFFF";
  const bgSubtle = isDark ? "#182338" : "#F8FAFC";
  const border = isDark ? "rgba(148, 163, 184, 0.2)" : "#E2E8F0";
  const ink = isDark ? "#F1F5F9" : "#0F172A";
  const inkMuted = isDark ? "#94A3B8" : "#475569";
  const accent = isDark ? "#60A5FA" : "#2563EB";

  const formatCell = (lvl: string) => {
    if (lvl === "full") return { text: isTr ? "✓ Tam" : "✓ Full", color: isDark ? "#6EE7B7" : "#065F46" };
    if (lvl === "partial") return { text: isTr ? "◐ Kısmi" : "◐ Partial", color: isDark ? "#FCD34D" : "#92400E" };
    if (lvl === "none") return { text: "—", color: inkMuted };
    return { text: isTr ? "Belirtilmedi" : "Unverified", color: inkMuted };
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: bg,
        color: ink,
        padding: "1rem",
        fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          border: `1px solid ${border}`,
          borderRadius: "12px",
          overflow: "hidden",
          background: bg,
        }}
      >
        <div
          style={{
            padding: "0.85rem 1rem",
            background: bgSubtle,
            borderBottom: `1px solid ${border}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: accent }}>
              Capagraph · {isTr ? "Kaynak Doğrulamalı Karşılaştırma" : "Source-Verified Comparison"}
            </div>
            <h1 style={{ margin: "0.15rem 0 0", fontSize: "1.02rem", color: ink }}>
              {competitor.productName} vs Microsoft 365
            </h1>
          </div>
          <span
            style={{
              fontSize: "0.74rem",
              fontWeight: 700,
              padding: "0.22rem 0.6rem",
              borderRadius: "999px",
              background: isDark ? "rgba(16,185,129,0.16)" : "#ECFDF5",
              color: isDark ? "#6EE7B7" : "#065F46",
              border: `1px solid ${isDark ? "rgba(16,185,129,0.35)" : "#A7F3D0"}`,
            }}
          >
            ✓ {verifiedRows.length}/{model.relevantSubFeatures.length}{" "}
            {isTr ? "doğrulanmış" : "verified"}
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
            <thead>
              <tr style={{ background: bgSubtle, borderBottom: `1px solid ${border}` }}>
                <th style={{ textAlign: "left", padding: "0.55rem 0.85rem", color: inkMuted }}>
                  {isTr ? "Atomik Yetenek" : "Atomic Capability"}
                </th>
                <th style={{ textAlign: "center", padding: "0.55rem 0.6rem", color: ink }}>
                  {competitor.vendor}
                </th>
                <th style={{ textAlign: "center", padding: "0.55rem 0.6rem", color: inkMuted }}>
                  M365 E3
                </th>
                <th style={{ textAlign: "center", padding: "0.55rem 0.6rem", color: inkMuted }}>
                  M365 E5
                </th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((sf) => {
                const cCell = formatCell(sf.competitorLevel);
                const e3Cell = formatCell(sf.e3Level);
                const e5Cell = formatCell(sf.e5Level);
                return (
                  <tr key={sf.id} style={{ borderBottom: `1px solid ${border}` }}>
                    <td style={{ padding: "0.52rem 0.85rem", fontWeight: 600 }}>
                      {isTr ? sf.nameTr : sf.nameEn}
                    </td>
                    <td style={{ textAlign: "center", padding: "0.52rem 0.6rem", fontWeight: 700, color: cCell.color }}>
                      {cCell.text}
                    </td>
                    <td style={{ textAlign: "center", padding: "0.52rem 0.6rem", color: e3Cell.color }}>
                      {e3Cell.text}
                    </td>
                    <td style={{ textAlign: "center", padding: "0.52rem 0.6rem", color: e5Cell.color }}>
                      {e5Cell.text}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: "0.65rem 1rem",
            background: bgSubtle,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
            fontSize: "0.74rem",
          }}
        >
          <span style={{ color: inkMuted }}>
            {isTr ? "Verified by Capagraph · Resmi doküman kanıtlı" : "Verified by Capagraph · Official citation backed"}
          </span>
          <a
            href={`${SITE_URL}/compare/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: accent, fontWeight: 700, textDecoration: "none" }}
          >
            {isTr ? "Tam Kanıt Matrisini Aç →" : "Open Full Evidence Matrix →"}
          </a>
        </div>
      </div>
    </div>
  );
}
