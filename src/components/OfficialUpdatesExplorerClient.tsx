"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { useTabs } from "@/lib/use-tabs";
import { downloadCsvReport } from "@/lib/export-reports";
import type { UiDictionary } from "@/lib/i18n";

export interface RoadmapClientItem {
  id: number;
  title: string;
  description: string;
  status: string;
  gaDate: string;
  modified: string;
  products: string[];
  officialUrl: string;
}

export interface WatchlistClientSource {
  vendor: string;
  topic: string;
  url: string;
  changed_since_last_run: boolean;
  checked_at: string;
}

interface OfficialServicePlan {
  id: string;
  code: string;
  friendlyName: string;
}

interface OfficialSkuRecord {
  productName: string;
  stringId: string;
  guid: string;
  servicePlans: OfficialServicePlan[];
}

interface DiffComparison {
  skuA: { productName: string; stringId: string; guid: string };
  skuB: { productName: string; stringId: string; guid: string };
  sharedPlans: OfficialServicePlan[];
  onlyInA: OfficialServicePlan[];
  onlyInB: OfficialServicePlan[];
}

interface TrustSummaryProps {
  lastVerifiedDateTr: string;
  lastVerifiedTimeUtc: string;
  officialSkus: number;
  servicePlans: number;
  csvMappings: number;
  competitors: number;
  allGatesPassed: boolean;
}

interface Props {
  roadmapItems: RoadmapClientItem[];
  totalRoadmapTracked: number;
  watchlistSources: WatchlistClientSource[];
  changedWatchCount: number;
  trustSummary?: TrustSummaryProps;
}

const POPULAR_SKU_PRESETS = [
  { label: "Microsoft 365 E3 vs E5", a: "SPE_E3", b: "SPE_E5" },
  { label: "Business Premium vs M365 E3", a: "SPB", b: "SPE_E3" },
  { label: "M365 E5 vs M365 E7", a: "SPE_E5", b: "MICROSOFT_365_E7" },
  { label: "M365 F1 vs M365 F3", a: "M365_F1_COMM", b: "SPE_F1" },
];

function statusLabelLocalized(
  st: string,
  t: UiDictionary
): { label: string; cls: "included" | "addon" | "partial" | "missing" } {
  const s = st.toLowerCase();
  if (s.includes("launch")) return { label: t.updates.statusLaunched, cls: "included" };
  if (s.includes("rolling")) return { label: t.updates.statusRolling, cls: "addon" };
  if (s.includes("develop")) return { label: t.updates.statusDeveloping, cls: "partial" };
  return { label: st, cls: "missing" };
}

export default function OfficialUpdatesExplorerClient({
  roadmapItems,
  totalRoadmapTracked,
  watchlistSources,
  changedWatchCount,
  trustSummary,
}: Props) {
  const { uiLocale, dataLocale, t } = useLocale();
  const [activeTab, setActiveTab] = useState<"radar" | "roadmap" | "skus" | "sources">("radar");
  const updateTabs = useTabs(activeTab, setActiveTab);

  const changedVendorDocs = useMemo(
    () => watchlistSources.filter((s) => s.changed_since_last_run),
    [watchlistSources]
  );

  const recentRoadmapChanges = useMemo(
    () =>
      [...roadmapItems]
        .sort((a, b) => (b.modified || "").localeCompare(a.modified || ""))
        .slice(0, 12),
    [roadmapItems]
  );

  // Roadmap filter state
  const [rmQuery, setRmQuery] = useState<string>("");
  const [rmStatus, setRmStatus] = useState<string>("all");
  const [rmProduct, setRmProduct] = useState<string>("all");
  const [rmLimit, setRmLimit] = useState<number>(18);

  // Official 620-SKU dictionary & diff state
  const [skuQuery, setSkuQuery] = useState<string>("SPE_E5");
  const [skuResults, setSkuResults] = useState<OfficialSkuRecord[]>([]);
  const [totalSkuMatches, setTotalSkuMatches] = useState<number>(0);
  const [expandedSkuGuid, setExpandedSkuGuid] = useState<string | null>(null);
  const [skuA, setSkuA] = useState<string>("SPE_E3");
  const [skuB, setSkuB] = useState<string>("SPE_E5");
  const [skuDiff, setSkuDiff] = useState<DiffComparison | null>(null);
  const [fetchedKey, setFetchedKey] = useState<string>("");
  const currentSkuKey = `${skuQuery}|${skuA}|${skuB}`;
  const skuLoading = activeTab === "skus" && fetchedKey !== currentSkuKey;

  // Official watchlist filter
  const [onlyChangedSources, setOnlyChangedSources] = useState<boolean>(false);
  const [srcQuery, setSrcQuery] = useState<string>("");

  const topProducts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of roadmapItems) {
      for (const p of item.products) {
        map.set(p, (map.get(p) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [roadmapItems]);

  const filteredRoadmap = useMemo(() => {
    const q = rmQuery.trim().toLocaleLowerCase("tr");
    return roadmapItems.filter((it) => {
      if (rmStatus !== "all" && it.status.toLowerCase() !== rmStatus) return false;
      if (rmProduct !== "all" && !it.products.includes(rmProduct)) return false;
      if (!q) return true;
      const hay = `${it.id} ${it.title} ${it.description} ${it.products.join(" ")}`.toLocaleLowerCase("tr");
      return hay.includes(q);
    });
  }, [roadmapItems, rmQuery, rmStatus, rmProduct]);

  const filteredSources = useMemo(() => {
    const q = srcQuery.trim().toLocaleLowerCase("tr");
    return watchlistSources.filter((s) => {
      if (onlyChangedSources && !s.changed_since_last_run) return false;
      if (!q) return true;
      return `${s.vendor} ${s.topic} ${s.url}`.toLocaleLowerCase("tr").includes(q);
    });
  }, [watchlistSources, onlyChangedSources, srcQuery]);

  useEffect(() => {
    if (activeTab !== "skus") return;
    let cancelled = false;
    const reqKey = `${skuQuery}|${skuA}|${skuB}`;
    const params = new URLSearchParams({
      q: skuQuery,
      skuA,
      skuB,
      limit: "25",
    });
    fetch(`/api/m365-official-skus?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setSkuResults(Array.isArray(data.results) ? data.results : []);
        setTotalSkuMatches(Number(data.totalMatches) || 0);
        setSkuDiff(data.diffComparison || null);
        setFetchedKey(reqKey);
      })
      .catch(() => {
        if (!cancelled) setFetchedKey(reqKey);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, skuQuery, skuA, skuB]);

  return (
    <div>
      <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
        <div>
          <h1 style={{ marginBottom: 0 }}>{t.updates.pageTitle}</h1>
        </div>
        <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
          {t.common.backToMatrix}
        </Link>
      </div>

      {trustSummary && (
        <section className="v5-proof-strip" aria-label={t.updates.officialCatalog}>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">{t.updates.lastCheck}</span>
            <strong>{trustSummary.lastVerifiedDateTr}</strong>
            <small>
              {trustSummary.lastVerifiedTimeUtc} · {t.updates.dailyAuto}
            </small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">{t.updates.officialCatalog}</span>
            <strong>
              {trustSummary.officialSkus.toLocaleString(uiLocale)} SKU ·{" "}
              {trustSummary.servicePlans.toLocaleString(uiLocale)} Plan
            </strong>
            <small>
              {trustSummary.csvMappings.toLocaleString(uiLocale)} {t.updates.csvRecords}
            </small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">{t.updates.roadmapTitle}</span>
            <strong>{totalRoadmapTracked.toLocaleString(uiLocale)}</strong>
            <small>{t.updates.roadmapSub}</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">{t.updates.accuracyAudit}</span>
            <strong>
              115/115 · {trustSummary.competitors} {t.nav.compare}
            </strong>
            <small>
              {trustSummary.allGatesPassed ? t.updates.verifiedOk : t.updates.checking}
            </small>
          </div>
        </section>
      )}

      {/* Clean 4-Segment Sub-Navigation */}
      <div
        className="v5-updates-tabs"
        role="tablist"
        aria-label={t.updates.pageTitle}
        {...updateTabs.tabListProps}
      >
        <button
          type="button"
          {...updateTabs.tabProps("radar")}
          className={`v5-updates-tab ${activeTab === "radar" ? "active" : ""}`}
        >
          <strong>
            {dataLocale === "tr"
              ? `Bu Hafta Ne Değişti? (${changedVendorDocs.length + recentRoadmapChanges.length})`
              : `Live Change Radar (${changedVendorDocs.length + recentRoadmapChanges.length})`}
          </strong>
          <span>
            {dataLocale === "tr"
              ? "Değişen resmi vendor dokümanları & son M365 Roadmap akışı"
              : "Changed vendor docs & latest M365 Roadmap feed"}
          </span>
        </button>

        <button
          type="button"
          {...updateTabs.tabProps("roadmap")}
          className={`v5-updates-tab ${activeTab === "roadmap" ? "active" : ""}`}
        >
          <strong>
            {t.updates.tabRoadmap} ({totalRoadmapTracked.toLocaleString(uiLocale)})
          </strong>
          <span>{t.updates.tabRoadmapSub}</span>
        </button>

        <button
          type="button"
          {...updateTabs.tabProps("skus")}
          className={`v5-updates-tab ${activeTab === "skus" ? "active" : ""}`}
        >
          <strong>{t.updates.tabSkus}</strong>
          <span>{t.updates.tabSkusSub}</span>
        </button>

        <button
          type="button"
          {...updateTabs.tabProps("sources")}
          className={`v5-updates-tab ${activeTab === "sources" ? "active" : ""}`}
        >
          <strong>
            {t.updates.tabSources} ({changedWatchCount})
          </strong>
          <span>{t.updates.tabSourcesSub}</span>
        </button>
      </div>

      {/* TAB 0: LIVE CHANGE RADAR ("WHAT CHANGED THIS WEEK?") */}
      {activeTab === "radar" ? (
        <section className="panel" {...updateTabs.panelProps("radar")}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                {dataLocale === "tr"
                  ? "Canlı Değişiklik Akışı — Resmi Vendor Dokümanları & M365 Roadmap"
                  : "Live Change Radar — Official Vendor Docs & M365 Roadmap"}
              </h2>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="v3-pill"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  const headers =
                    dataLocale === "tr"
                      ? ["Kaynak Tipi", "Üretici / Ürün", "Başlık / Konu", "Tarih", "Resmi URL"]
                      : ["Source Type", "Vendor / Product", "Title / Topic", "Date", "Official URL"];
                  const rows = [
                    ...changedVendorDocs.map((s) => [
                      "Vendor Doc Change",
                      s.vendor,
                      s.topic,
                      s.checked_at,
                      s.url,
                    ]),
                    ...recentRoadmapChanges.map((r) => [
                      `M365 Roadmap (${r.status})`,
                      r.products.join(" / "),
                      r.title,
                      r.modified || r.gaDate,
                      r.officialUrl,
                    ]),
                  ];
                  downloadCsvReport("capagraph-change-radar.csv", headers, rows);
                }}
              >
                {dataLocale === "tr" ? "Değişiklikleri CSV İndir" : "Export Changes CSV"}
              </button>
              <Link href="/contact" className="v3-pill" style={{ textDecoration: "none" }}>
                {dataLocale === "tr" ? "Haftalık Bültene Abone Ol →" : "Subscribe to Weekly Digest →"}
              </Link>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "1rem",
            }}
          >
            <div>
              <h3 style={{ fontSize: "0.9rem", marginBottom: "0.55rem" }}>
                {dataLocale === "tr"
                  ? `Değişiklik Tespit Edilen Resmi Vendor Dokümanları (${changedVendorDocs.length})`
                  : `Recently Changed Official Vendor Docs (${changedVendorDocs.length})`}
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {changedVendorDocs.slice(0, 15).map((s) => (
                  <div
                    key={`${s.vendor}-${s.url}`}
                    style={{
                      padding: "0.55rem 0.7rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-surface)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.6rem",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.84rem", textTransform: "capitalize" }}>
                        {s.vendor}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
                        {s.topic}
                      </div>
                    </div>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="doc-link"
                      style={{ whiteSpace: "nowrap", fontSize: "0.76rem" }}
                    >
                      Docs ↗
                    </a>
                  </div>
                ))}
                {changedVendorDocs.length === 0 && (
                  <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                    {dataLocale === "tr"
                      ? "Son taramada tüm izlenen dokümanlar güncel."
                      : "All monitored vendor docs are unchanged since the last check."}
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: "0.9rem", marginBottom: "0.55rem" }}>
                {dataLocale === "tr"
                  ? `En Son Güncellenen M365 Roadmap Kalemleri (${recentRoadmapChanges.length})`
                  : `Most Recently Updated M365 Roadmap Items (${recentRoadmapChanges.length})`}
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {recentRoadmapChanges.map((rm) => {
                  const st = statusLabelLocalized(rm.status, t);
                  return (
                    <div
                      key={rm.id}
                      style={{
                        padding: "0.55rem 0.7rem",
                        borderRadius: "8px",
                        border: "1px solid var(--border-subtle)",
                        background: "var(--bg-surface)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                        <span className={`v3-badge ${st.cls}`}>{st.label}</span>
                        <span style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                          {rm.gaDate || rm.modified}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: "0.83rem", marginTop: "0.3rem" }}>
                        <a
                          href={rm.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          {rm.title} ↗
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div {...updateTabs.panelProps("radar")} />
      )}

      {/* TAB 1: LIVE M365 ROADMAP */}
      {activeTab === "roadmap" ? (
        <section className="panel" {...updateTabs.panelProps("roadmap")}>
          <div
            className="v5-matrix-toolbar"
            style={{
              marginBottom: "1rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div className="v5-search-wrap">
              <input
                type="search"
                className="v5-search-input"
                value={rmQuery}
                onChange={(e) => {
                  setRmQuery(e.target.value);
                  setRmLimit(36);
                }}
                placeholder={t.updates.roadmapSearch}
              />
              {rmQuery && (
                <button
                  type="button"
                  className="v5-search-clear"
                  onClick={() => setRmQuery("")}
                >
                  ✕
                </button>
              )}
            </div>

            <div className="v5-lens-row">
              <div className="v5-lens-group">
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "all" ? "active" : ""}`}
                  onClick={() => setRmStatus("all")}
                >
                  {t.updates.allStatuses} ({roadmapItems.length})
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "launched" ? "active" : ""}`}
                  onClick={() => setRmStatus("launched")}
                >
                  {t.updates.statusLaunched}
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "rolling out" ? "active" : ""}`}
                  onClick={() => setRmStatus("rolling out")}
                >
                  {t.updates.statusRolling}
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "in development" ? "active" : ""}`}
                  onClick={() => setRmStatus("in development")}
                >
                  {t.updates.statusDeveloping}
                </button>
              </div>
            </div>

            <div className="v5-section-jump">
              <button
                type="button"
                className={`v5-jump-chip ${rmProduct === "all" ? "active" : ""}`}
                onClick={() => setRmProduct("all")}
              >
                {t.updates.allProducts}
              </button>
              {topProducts.map(([prod, cnt]) => (
                <button
                  key={prod}
                  type="button"
                  className={`v5-jump-chip ${rmProduct === prod ? "active" : ""}`}
                  onClick={() => setRmProduct((prev) => (prev === prod ? "all" : prod))}
                >
                  {prod} ({cnt})
                </button>
              ))}
            </div>
          </div>

          <div className="v5-roadmap-grid">
            {filteredRoadmap.slice(0, rmLimit).map((item) => {
              const badge = statusLabelLocalized(item.status, t);
              return (
                <article key={item.id} className="v5-roadmap-card">
                  <div className="v5-roadmap-top">
                    <span className={`v3-badge ${badge.cls}`}>{badge.label}</span>
                    <span className="v5-roadmap-meta">
                      ID #{item.id} · GA: <strong>{item.gaDate || "—"}</strong>
                    </span>
                  </div>
                  <h3 className="v5-roadmap-title">{item.title}</h3>
                  {item.description && (
                    <details className="v9-disclosure">
                      <summary className="v9-disclosure-summary is-muted">
                        {dataLocale === "tr" ? "Açıklamayı Gör" : "View Details"}
                      </summary>
                      <div className="v9-disclosure-body">{item.description}</div>
                    </details>
                  )}
                  <div className="v5-roadmap-foot">
                    <div className="v5-roadmap-tags">
                      {item.products.slice(0, 3).map((p) => (
                        <span key={p} className="v4-guid-pill" style={{ marginLeft: 0 }}>
                          {p}
                        </span>
                      ))}
                    </div>
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="doc-link"
                    >
                      Roadmap ↗
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredRoadmap.length > rmLimit && (
            <div style={{ textAlign: "center", marginTop: "1.25rem" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setRmLimit((n) => n + 48)}
              >
                {t.updates.loadMore} (+{filteredRoadmap.length - rmLimit})
              </button>
            </div>
          )}
        </section>
      ) : (
        <div {...updateTabs.panelProps("roadmap")} />
      )}

      {/* TAB 2: OFFICIAL 620 SKU & 796 SERVICE PLAN DICTIONARY + DIFF */}
      {activeTab === "skus" ? (
        <div className="v5-sku-panel-grid" {...updateTabs.panelProps("skus")}>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">{t.updates.skuCompareTitle}</h2>
                <p className="panel-subtitle">{t.updates.tabSkusSub}</p>
              </div>
              <div className="v3-preset-pills">
                {POPULAR_SKU_PRESETS.map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    className={`v3-pill ${skuA === pr.a && skuB === pr.b ? "active" : ""}`}
                    onClick={() => {
                      setSkuA(pr.a);
                      setSkuB(pr.b);
                    }}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
              <label className="v5-price-item" style={{ flex: "1 1 220px" }}>
                <span><strong>1. Paket String ID:</strong></span>
                <input
                  type="text"
                  value={skuA}
                  onChange={(e) => setSkuA(e.target.value.trim())}
                  style={{ width: "160px" }}
                />
              </label>
              <label className="v5-price-item" style={{ flex: "1 1 220px" }}>
                <span><strong>2. Paket String ID:</strong></span>
                <input
                  type="text"
                  value={skuB}
                  onChange={(e) => setSkuB(e.target.value.trim())}
                  style={{ width: "160px" }}
                />
              </label>
            </div>

            {skuDiff && (
              <div className="v5-diff-columns">
                <div className="v3-expand-box">
                  <div className="v3-expand-head">
                    <strong>Sadece {skuDiff.skuA.productName} ({skuDiff.onlyInA.length})</strong>
                    <span className="v4-guid-pill">{skuDiff.skuA.stringId}</span>
                  </div>
                  <div className="v5-plan-pill-list">
                    {skuDiff.onlyInA.length === 0 ? (
                      <span className="v5-sub-micro">Diğer pakette olmayan ek servis planı yok (alt küme).</span>
                    ) : (
                      skuDiff.onlyInA.map((sp) => (
                        <span key={sp.id} className="v5-plan-chip" title={sp.code}>
                          {sp.friendlyName} <small>({sp.code})</small>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="v3-expand-box microsoft-side">
                  <div className="v3-expand-head">
                    <strong>Sadece {skuDiff.skuB.productName} ({skuDiff.onlyInB.length})</strong>
                    <span className="v4-guid-pill">{skuDiff.skuB.stringId}</span>
                  </div>
                  <div className="v5-plan-pill-list">
                    {skuDiff.onlyInB.map((sp) => (
                      <span key={sp.id} className="v5-plan-chip highlight" title={sp.code}>
                        {sp.friendlyName} <small>({sp.code})</small>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="v3-expand-box">
                  <div className="v3-expand-head">
                    <strong>Her İki Pakette Ortak Servis Planları ({skuDiff.sharedPlans.length})</strong>
                  </div>
                  <div className="v5-plan-pill-list">
                    {skuDiff.sharedPlans.map((sp) => (
                      <span key={sp.id} className="v5-plan-chip" title={sp.code}>
                        {sp.friendlyName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  620 Resmi Microsoft Lisans Kodu & GUID Arama ({skuLoading ? "Yükleniyor..." : `${totalSkuMatches} Eşleşme`})
                </h2>
                <p className="panel-subtitle">
                  Entra Admin Center veya PowerShell çıktısındaki herhangi bir SKU adını, String ID&apos;yi (örn. <code>SPE_E5</code>, <code>SPB</code>) veya alt servis kodunu (örn. <code>WINDEFATP</code>, <code>MIP_S_CLP2</code>) arayın.
                </p>
              </div>
            </div>

            <div className="v5-search-wrap" style={{ marginBottom: "1rem" }}>
              <input
                type="search"
                className="v5-search-input"
                value={skuQuery}
                onChange={(e) => setSkuQuery(e.target.value)}
                placeholder="SKU adı, String ID, GUID veya Service Plan kodu ara (örn: SPE_E5, WINDEFATP, MIP_S_CLP2, Intune, Purview...)"
              />
            </div>

            <div className="matrix-scroll" role="region" aria-label={t.updates.officialCatalog} tabIndex={0}>
              <table className="matrix-table">
                <thead>
                  <tr>
                    <th>Resmi Ürün Adı (Microsoft CSV)</th>
                    <th>String ID</th>
                    <th>GUID</th>
                    <th>İçerdiği Service Plan</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {skuResults.map((sku) => {
                    const key = `${sku.guid}:${sku.stringId}`;
                    const open = expandedSkuGuid === key;
                    return (
                      <React.Fragment key={key}>
                        <tr>
                          <td><strong>{sku.productName}</strong></td>
                          <td><span className="v4-guid-pill" style={{ marginLeft: 0 }}>{sku.stringId}</span></td>
                          <td><code style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>{sku.guid}</code></td>
                          <td>{sku.servicePlans.length} adet</td>
                          <td>
                            <button
                              type="button"
                              className="v4-drill-btn"
                              aria-expanded={open}
                              onClick={() => setExpandedSkuGuid(open ? null : key)}
                            >
                              {open ? "▲ Gizle" : "▼ Servisleri Gör"}
                            </button>
                          </td>
                        </tr>
                        {open && (
                          <tr>
                            <td colSpan={5} style={{ background: "var(--bg-subtle)" }}>
                              <div className="v5-plan-pill-list">
                                {sku.servicePlans.map((sp) => (
                                  <span key={sp.id} className="v5-plan-chip">
                                    <strong>{sp.friendlyName}</strong> <small>({sp.code})</small>
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div {...updateTabs.panelProps("skus")} />
      )}

      {/* TAB 3: WATCHED OFFICIAL VENDOR DOCS */}
      {activeTab === "sources" ? (
        <section className="panel" {...updateTabs.panelProps("sources")}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">{t.updates.tabSources}</h2>
              <p className="panel-subtitle">{t.updates.tabSourcesSub}</p>
            </div>
            <div className="v3-preset-pills">
              <button
                type="button"
                className={`v3-pill ${!onlyChangedSources ? "active" : ""}`}
                onClick={() => setOnlyChangedSources(false)}
              >
                {t.common.all} ({watchlistSources.length})
              </button>
              <button
                type="button"
                className={`v3-pill ${onlyChangedSources ? "active" : ""}`}
                onClick={() => setOnlyChangedSources(true)}
              >
                {t.updates.onlyChanged} ({changedWatchCount})
              </button>
            </div>
          </div>

          <div className="v5-search-wrap" style={{ marginBottom: "1rem" }}>
            <input
              type="search"
              className="v5-search-input"
              value={srcQuery}
              onChange={(e) => setSrcQuery(e.target.value)}
              placeholder={t.updates.sourcesSearch}
            />
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>{dataLocale === "tr" ? "Üretici" : "Vendor"}</th>
                  <th>{dataLocale === "tr" ? "İzlenen Resmi Kaynak" : "Official Source"}</th>
                  <th>{dataLocale === "tr" ? "Durum" : "Status"}</th>
                  <th>{dataLocale === "tr" ? "Bağlantı" : "Link"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredSources.map((s) => (
                  <tr key={s.url}>
                    <td>
                      <strong style={{ textTransform: "capitalize" }}>{s.vendor}</strong>
                    </td>
                    <td>{s.topic}</td>
                    <td>
                      {s.changed_since_last_run ? (
                        <span className="v3-badge addon">{t.updates.changedBadge}</span>
                      ) : (
                        <span className="v3-badge included">✓ {t.updates.noChangeBadge}</span>
                      )}
                    </td>
                    <td>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="doc-link"
                      >
                        Docs ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div {...updateTabs.panelProps("sources")} />
      )}
    </div>
  );
}
