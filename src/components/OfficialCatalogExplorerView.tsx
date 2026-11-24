"use client";

import React, { useEffect, useState } from "react";
import { Locale } from "@/data/catalog";

interface ServicePlanItem {
  id: string;
  code: string;
  friendlyName: string;
}

interface OfficialSkuItem {
  productName: string;
  stringId: string;
  guid: string;
  servicePlans: ServicePlanItem[];
}

interface SkuDiffResult {
  skuA: { productName: string; stringId: string; guid: string };
  skuB: { productName: string; stringId: string; guid: string };
  sharedPlans: ServicePlanItem[];
  onlyInA: ServicePlanItem[];
  onlyInB: ServicePlanItem[];
}

interface RoadmapItem {
  id: number;
  title: string;
  description: string;
  status: string;
  gaDate: string;
  products: string[];
  officialUrl: string;
}

interface OntologyNode {
  id: string;
  domain: string;
  domainName: { tr: string; en: string };
  groupName: { tr: string; en: string };
  name: { tr: string; en: string };
  microsoftServicePlanHints: string[];
}

interface OntologyDomain {
  order: number;
  slug: string;
  name: { tr: string; en: string };
  capabilityNodeCount: number;
}

interface Props {
  locale: Locale;
}

export default function OfficialCatalogExplorerView({ locale }: Props) {
  const [skuQuery, setSkuQuery] = useState<string>("Microsoft 365 E");
  const [skuResults, setSkuResults] = useState<OfficialSkuItem[]>([]);
  const [stats, setStats] = useState<{
    totalCsvMappings: number;
    totalOfficialSkus: number;
    totalUniqueServicePlans: number;
  } | null>(null);
  const [selectedSkuA, setSelectedSkuA] = useState<string>("SPE_E3");
  const [selectedSkuB, setSelectedSkuB] = useState<string>("SPE_E5");
  const [diffResult, setDiffResult] = useState<SkuDiffResult | null>(null);

  const [ontologyStats, setOntologyStats] = useState<{
    domains: number;
    totalOntologyGraphNodes: number;
  } | null>(null);
  const [ontologyDomains, setOntologyDomains] = useState<OntologyDomain[]>([]);
  const [selectedOntDomain, setSelectedOntDomain] = useState<string>("data_security");
  const [ontologyNodes, setOntologyNodes] = useState<OntologyNode[]>([]);

  const [roadmapQuery, setRoadmapQuery] = useState<string>("Copilot");
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItem[]>([]);
  const [totalRoadmapCount, setTotalRoadmapCount] = useState<number>(0);
  const [loadingRoadmap, setLoadingRoadmap] = useState<boolean>(false);

  async function searchOfficialSkus(q: string, skuA = selectedSkuA, skuB = selectedSkuB) {
    const res = await fetch(
      `/api/m365-official-skus?q=${encodeURIComponent(q)}&skuA=${encodeURIComponent(
        skuA
      )}&skuB=${encodeURIComponent(skuB)}&limit=14`
    );
    const data = await res.json();
    if (data.stats) setStats(data.stats);
    setSkuResults(Array.isArray(data.results) ? data.results : []);
    if (data.diffComparison) setDiffResult(data.diffComparison);
  }

  async function loadOntologyDomain(domainSlug: string) {
    setSelectedOntDomain(domainSlug);
    const res = await fetch(`/api/ontology?domain=${encodeURIComponent(domainSlug)}`);
    const data = await res.json();
    if (data.stats) setOntologyStats(data.stats);
    if (Array.isArray(data.domains)) setOntologyDomains(data.domains);
    setOntologyNodes(Array.isArray(data.nodes) ? data.nodes : []);
  }

  async function searchRoadmap(q: string) {
    setLoadingRoadmap(true);
    try {
      const res = await fetch(`/api/m365-roadmap?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setRoadmapItems(Array.isArray(data.items) ? data.items : []);
      if (typeof data.totalRoadmapFeaturesTracked === "number") {
        setTotalRoadmapCount(data.totalRoadmapFeaturesTracked);
      }
    } finally {
      setLoadingRoadmap(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/m365-official-skus?q=Microsoft%20365%20E&skuA=SPE_E3&skuB=SPE_E5&limit=14`).then(
        (r) => r.json()
      ),
      fetch(`/api/ontology?domain=data_security`).then((r) => r.json()),
      fetch(`/api/m365-roadmap?q=Copilot`).then((r) => r.json()),
    ])
      .then(([skuData, ontData, rmData]) => {
        if (!active) return;
        if (skuData.stats) setStats(skuData.stats);
        setSkuResults(Array.isArray(skuData.results) ? skuData.results : []);
        if (skuData.diffComparison) setDiffResult(skuData.diffComparison);

        if (ontData.stats) setOntologyStats(ontData.stats);
        if (Array.isArray(ontData.domains)) setOntologyDomains(ontData.domains);
        setOntologyNodes(Array.isArray(ontData.nodes) ? ontData.nodes : []);

        setRoadmapItems(Array.isArray(rmData.items) ? rmData.items : []);
        if (typeof rmData.totalRoadmapFeaturesTracked === "number") {
          setTotalRoadmapCount(rmData.totalRoadmapFeaturesTracked);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {stats && (
        <div className="kpi-strip">
          <div className="kpi-box optimal">
            <span className="kpi-label">
              {locale === "tr"
                ? "Capagraph Ontoloji v1 (Kanonik Graf Düğümü)"
                : "Capagraph Ontology v1 (Graph Nodes)"}
            </span>
            <span className="kpi-value">
              {ontologyStats ? ontologyStats.totalOntologyGraphNodes : 237}
            </span>
            <span className="kpi-note">
              {ontologyStats ? ontologyStats.domains : 12}{" "}
              {locale === "tr"
                ? "kurumsal yazılım alanı · 500+ satıcıya hazır şablon"
                : "enterprise software domains · 500+ vendor ready"}
            </span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">
              {locale === "tr"
                ? "Resmi SKU & Alt Servis Planı (GUID)"
                : "Official SKUs & Service Plans (GUIDs)"}
            </span>
            <span className="kpi-value">
              {stats.totalOfficialSkus} / {stats.totalUniqueServicePlans}
            </span>
            <span className="kpi-note">
              {stats.totalCsvMappings.toLocaleString("en-US")}{" "}
              {locale === "tr" ? "resmi CSV eşleşmesi" : "official CSV mappings"}
            </span>
          </div>

          <div className="kpi-box">
            <span className="kpi-label">
              {locale === "tr"
                ? "Takip Edilen Resmi Yol Haritası Kaydı"
                : "Tracked Official Roadmap Features"}
            </span>
            <span className="kpi-value">
              {totalRoadmapCount > 0 ? totalRoadmapCount.toLocaleString("en-US") : "2,401"}
            </span>
            <span className="kpi-note">
              {locale === "tr"
                ? "Release Communications API & MCP"
                : "Release Communications API & MCP"}
            </span>
          </div>
        </div>
      )}

      {/* Ontology v1 Explorer Panel */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {locale === "tr"
                ? "Capagraph Yetenek Ontolojisi v1 (12 Alan · Kanonik Düğüm Ağacı)"
                : "Capagraph Capability Ontology v1 (12 Domains · Canonical Node Tree)"}
            </h2>
            <p className="panel-subtitle">
              {locale === "tr"
                ? "Her yeni üretici sisteme kod yazarak değil, bu standart yetenek kimliklerine (id) olgu bağlanarak eklenir."
                : "Every new vendor scales purely as data by binding verified facts to these canonical capability IDs."}
            </p>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: "1rem" }}>
          {ontologyDomains.map((dom) => (
            <button
              key={dom.slug}
              type="button"
              className={`btn-secondary ${selectedOntDomain === dom.slug ? "active" : ""}`}
              onClick={() => loadOntologyDomain(dom.slug)}
            >
              {dom.name[locale]} ({dom.capabilityNodeCount})
            </button>
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
            gap: "0.65rem",
          }}
        >
          {ontologyNodes.map((node) => (
            <div key={node.id} className="delta-row">
              <strong style={{ display: "block", fontSize: "0.84rem" }}>
                {node.name[locale]}
              </strong>
              <span
                style={{
                  display: "block",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.71rem",
                  color: "var(--accent-ink)",
                  marginTop: "0.2rem",
                }}
              >
                {node.id}
              </span>
              {node.microsoftServicePlanHints.length > 0 && (
                <span
                  style={{
                    display: "block",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.7rem",
                    color: "var(--ink-muted)",
                    marginTop: "0.18rem",
                  }}
                >
                  ServicePlan: {node.microsoftServicePlanHints.join(", ")}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="workbench-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                {locale === "tr"
                  ? "620 Resmi SKU & Service Plan (GUID) Karşılaştırıcı"
                  : "620 Official SKU & Service Plan (GUID) Comparator"}
              </h2>
            </div>
          </div>

          <form
            className="search-bar"
            onSubmit={(e) => {
              e.preventDefault();
              searchOfficialSkus(skuQuery);
            }}
          >
            <input
              id="official-sku-search"
              type="text"
              className="search-input"
              value={skuQuery}
              onChange={(e) => setSkuQuery(e.target.value)}
              placeholder="SPE_E5, Teams, Intune, Power BI, Purview..."
            />
            <button id="official-sku-search-btn" type="submit" className="btn-primary">
              {locale === "tr" ? "SKU Ara" : "Search SKUs"}
            </button>
          </form>

          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              alignItems: "center",
              flexWrap: "wrap",
              marginBottom: "1rem",
            }}
          >
            <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              {locale === "tr" ? "Servis Planı Farkı:" : "Service Plan Diff:"}
            </span>
            <input
              id="diff-sku-a"
              type="text"
              className="seat-input"
              style={{ width: "130px", textAlign: "left" }}
              value={selectedSkuA}
              onChange={(e) => setSelectedSkuA(e.target.value)}
            />
            <span>vs</span>
            <input
              id="diff-sku-b"
              type="text"
              className="seat-input"
              style={{ width: "130px", textAlign: "left" }}
              value={selectedSkuB}
              onChange={(e) => setSelectedSkuB(e.target.value)}
            />
            <button
              id="run-sku-diff"
              type="button"
              className="btn-secondary"
              onClick={() => searchOfficialSkus(skuQuery, selectedSkuA, selectedSkuB)}
            >
              {locale === "tr" ? "Farkları Göster" : "Compare Plans"}
            </button>
          </div>

          {diffResult && (
            <div className="prescription-block" style={{ marginBottom: "1rem" }}>
              <strong>
                {diffResult.skuA.productName} ({diffResult.skuA.stringId}) ↔{" "}
                {diffResult.skuB.productName} ({diffResult.skuB.stringId})
              </strong>
              <p className="rationale-text">
                {locale === "tr"
                  ? `Ortak Servis: ${diffResult.sharedPlans.length} | Sadece ${diffResult.skuB.stringId} içinde gelen ek servisler (${diffResult.onlyInB.length}):`
                  : `Shared Plans: ${diffResult.sharedPlans.length} | Exclusive to ${diffResult.skuB.stringId} (${diffResult.onlyInB.length}):`}
              </p>
              <div className="sku-formula" style={{ marginTop: "0.5rem" }}>
                {diffResult.onlyInB.slice(0, 12).map((sp) => (
                  <span key={sp.id} className="sku-badge addon" title={sp.id}>
                    {sp.friendlyName}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="delta-grid">
            {skuResults.map((sku) => (
              <div key={`${sku.guid}-${sku.stringId}`} className="delta-row">
                <div className="delta-top">
                  <strong>{sku.productName}</strong>
                  <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "0.18rem 0.45rem", fontSize: "0.72rem" }}
                      onClick={() => {
                        setSelectedSkuA(sku.stringId);
                        searchOfficialSkus(skuQuery, sku.stringId, selectedSkuB);
                      }}
                    >
                      SKU A
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "0.18rem 0.45rem", fontSize: "0.72rem" }}
                      onClick={() => {
                        setSelectedSkuB(sku.stringId);
                        searchOfficialSkus(skuQuery, selectedSkuA, sku.stringId);
                      }}
                    >
                      SKU B
                    </button>
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.73rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  {sku.stringId} · {sku.servicePlans.length}{" "}
                  {locale === "tr" ? "alt servis planı" : "service plans"}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                {locale === "tr"
                  ? "Canlı Resmi Yol Haritası (Roadmap) Takipçisi"
                  : "Live Official Roadmap Feed"}
              </h2>
            </div>
          </div>

          <form
            className="search-bar"
            onSubmit={(e) => {
              e.preventDefault();
              searchRoadmap(roadmapQuery);
            }}
          >
            <input
              id="roadmap-search-input"
              type="text"
              className="search-input"
              value={roadmapQuery}
              onChange={(e) => setRoadmapQuery(e.target.value)}
            />
            <button id="roadmap-search-btn" type="submit" className="btn-primary">
              {loadingRoadmap
                ? locale === "tr"
                  ? "Yükleniyor..."
                  : "Loading..."
                : locale === "tr"
                ? "Filtrele"
                : "Filter"}
            </button>
          </form>

          <div className="delta-grid">
            {roadmapItems.slice(0, 10).map((item) => (
              <div key={item.id} className="delta-row">
                <div className="delta-top">
                  <strong>{item.title}</strong>
                  <span className="status-tag full">
                    {item.status} {item.gaDate ? `· ${item.gaDate}` : ""}
                  </span>
                </div>
                <p className="rationale-text">{item.description}</p>
                <div className="citation-links">
                  <a
                    href={item.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="doc-link"
                  >
                    #{item.id} · {locale === "tr" ? "Resmi Roadmap ↗" : "Official Roadmap ↗"}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
