"use client";

import React, { useEffect, useMemo, useState } from "react";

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

interface Props {
  roadmapItems: RoadmapClientItem[];
  totalRoadmapTracked: number;
  watchlistSources: WatchlistClientSource[];
  changedWatchCount: number;
}

const POPULAR_SKU_PRESETS = [
  { label: "Microsoft 365 E3 vs E5", a: "SPE_E3", b: "SPE_E5" },
  { label: "Business Premium vs M365 E3", a: "SPB", b: "SPE_E3" },
  { label: "M365 E5 vs M365 E7", a: "SPE_E5", b: "MICROSOFT_365_E7" },
  { label: "M365 F1 vs M365 F3", a: "M365_F1_COMM", b: "SPE_F1" },
];

function statusLabelTr(st: string): { label: string; cls: "included" | "addon" | "partial" | "missing" } {
  const s = st.toLowerCase();
  if (s.includes("launch")) return { label: "Yayında (Launched)", cls: "included" };
  if (s.includes("rolling")) return { label: "Dağıtımda (Rolling out)", cls: "addon" };
  if (s.includes("develop")) return { label: "Geliştirmede", cls: "partial" };
  return { label: st, cls: "missing" };
}

export default function OfficialUpdatesExplorerClient({
  roadmapItems,
  totalRoadmapTracked,
  watchlistSources,
  changedWatchCount,
}: Props) {
  const [activeTab, setActiveTab] = useState<"roadmap" | "skus" | "sources">("roadmap");

  // Roadmap filter state
  const [rmQuery, setRmQuery] = useState<string>("");
  const [rmStatus, setRmStatus] = useState<string>("all");
  const [rmProduct, setRmProduct] = useState<string>("all");
  const [rmLimit, setRmLimit] = useState<number>(36);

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
      {/* Clean 3-Segment Sub-Navigation */}
      <div className="v5-updates-tabs" role="tablist" aria-label="Resmi Takip Bölümleri">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "roadmap"}
          className={`v5-updates-tab ${activeTab === "roadmap" ? "active" : ""}`}
          onClick={() => setActiveTab("roadmap")}
        >
          <strong>Microsoft 365 Yol Haritası ({totalRoadmapTracked.toLocaleString("tr-TR")})</strong>
          <span>Yeni çıkan, dağıtımdaki ve geliştirilen resmi M365 özellikleri</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "skus"}
          className={`v5-updates-tab ${activeTab === "skus" ? "active" : ""}`}
          onClick={() => setActiveTab("skus")}
        >
          <strong>Resmi Microsoft 620 SKU & 796 Service Plan Sözlüğü</strong>
          <span>Kiracı lisans kodlarını arayın veya iki paketin farkını satır satır kıyaslayın</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sources"}
          className={`v5-updates-tab ${activeTab === "sources" ? "active" : ""}`}
          onClick={() => setActiveTab("sources")}
        >
          <strong>İzlenen Resmi Kaynaklar & Değişiklik Kaydı ({changedWatchCount} Güncelleme)</strong>
          <span>Günlük kontrol edilen resmi üretici dokümanları ve değişiklik durumu</span>
        </button>
      </div>

      {/* TAB 1: LIVE M365 ROADMAP */}
      {activeTab === "roadmap" && (
        <section className="panel">
          <div className="v5-matrix-toolbar" style={{ marginBottom: "1rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
            <div className="v5-search-wrap">
              <input
                type="search"
                className="v5-search-input"
                value={rmQuery}
                onChange={(e) => {
                  setRmQuery(e.target.value);
                  setRmLimit(36);
                }}
                placeholder="Microsoft 365 yol haritasında özellik adı, ürün veya Feature ID ara (örn: Copilot, DLP, Teams, Purview, Intune, 582052...)"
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
                  Tüm Durumlar ({roadmapItems.length} Güncel Kayıt)
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "launched" ? "active" : ""}`}
                  onClick={() => setRmStatus("launched")}
                >
                  Yayında (Launched)
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "rolling out" ? "active" : ""}`}
                  onClick={() => setRmStatus("rolling out")}
                >
                  Dağıtımda (Rolling out)
                </button>
                <button
                  type="button"
                  className={`v5-lens-chip ${rmStatus === "in development" ? "active" : ""}`}
                  onClick={() => setRmStatus("in development")}
                >
                  Geliştirmede (In development)
                </button>
              </div>
            </div>

            <div className="v5-section-jump">
              <button
                type="button"
                className={`v5-jump-chip ${rmProduct === "all" ? "active" : ""}`}
                onClick={() => setRmProduct("all")}
              >
                Tüm M365 Ürünleri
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
              const badge = statusLabelTr(item.status);
              return (
                <article key={item.id} className="v5-roadmap-card">
                  <div className="v5-roadmap-top">
                    <span className={`v3-badge ${badge.cls}`}>{badge.label}</span>
                    <span className="v5-roadmap-meta">
                      ID #{item.id} · Hedef GA: <strong>{item.gaDate || "—"}</strong>
                    </span>
                  </div>
                  <h3 className="v5-roadmap-title">{item.title}</h3>
                  <p className="v5-roadmap-desc">{item.description}</p>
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
                      Resmi Roadmap ↗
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
                Daha Fazla Göster ({filteredRoadmap.length - rmLimit} kayıt daha)
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: OFFICIAL 620 SKU & 796 SERVICE PLAN DICTIONARY + DIFF */}
      {activeTab === "skus" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  İki Resmi Microsoft Lisans Paketini Service Plan Düzeyinde Kıyasla
                </h2>
                <p className="panel-subtitle">
                  Microsoft&apos;un resmi lisanslama referans tablosundaki (620 SKU · 796 Service Plan) gerçek teknik alt servis farklarını anında görün.
                </p>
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

            <div className="matrix-scroll">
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
      )}

      {/* TAB 3: WATCHED OFFICIAL VENDOR DOCS */}
      {activeTab === "sources" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Günlük İzlenen Resmi Dokümanlar & SHA-256 Değişiklik Kaydı
              </h2>
              <p className="panel-subtitle">
                Capagraph, Microsoft Learn ve kurumsal üreticilerin resmi hizmet açıklaması sayfalarını düzenli olarak tarar ve içerik değiştiğinde işaretler.
              </p>
            </div>
            <div className="v3-preset-pills">
              <button
                type="button"
                className={`v3-pill ${!onlyChangedSources ? "active" : ""}`}
                onClick={() => setOnlyChangedSources(false)}
              >
                Tüm İzlenen Kaynaklar ({watchlistSources.length})
              </button>
              <button
                type="button"
                className={`v3-pill ${onlyChangedSources ? "active" : ""}`}
                onClick={() => setOnlyChangedSources(true)}
              >
                Son Taramada Değişenler ({changedWatchCount})
              </button>
            </div>
          </div>

          <div className="v5-search-wrap" style={{ marginBottom: "1rem" }}>
            <input
              type="search"
              className="v5-search-input"
              value={srcQuery}
              onChange={(e) => setSrcQuery(e.target.value)}
              placeholder="Üretici veya resmi doküman URL'si filtrele (örn: microsoft, crowdstrike, google, sophos...)"
            />
          </div>

          <div className="matrix-scroll">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Üretici</th>
                  <th>İzlenen Resmi Kaynak Başlığı</th>
                  <th>Son Kontrol Durumu</th>
                  <th>Bağlantı</th>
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
                        <span className="v3-badge addon">Güncelleme Tespit Edildi</span>
                      ) : (
                        <span className="v3-badge included">✓ Doğrulandı (Değişiklik Yok)</span>
                      )}
                    </td>
                    <td>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="doc-link"
                      >
                        Resmi Dokümanı Aç ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
