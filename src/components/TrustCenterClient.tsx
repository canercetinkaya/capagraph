"use client";

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useLocale } from "@/components/LocaleProvider";
import type { CategoryCoverageDatum } from "@/components/TrustCoverageChart";

const TrustCoverageChart = dynamic(() => import("@/components/TrustCoverageChart"), {
  ssr: false,
  loading: () => (
    <div style={{ height: 310, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-muted)", fontSize: "0.82rem" }}>
      Loading chart...
    </div>
  ),
});

export interface TrustCenterClientProps {
  productCount: number;
  subFeatureCount: number;
  verifiedTotal: number;
  editorialTotal: number;
  verifiedPct: number;
  inScopeCells: number;
  openSources: number;
  restrictedSources: number;
  categoryChartData: CategoryCoverageDatum[];
}

export default function TrustCenterClient({
  productCount,
  subFeatureCount,
  verifiedTotal,
  editorialTotal,
  verifiedPct,
  inScopeCells,
  openSources,
  restrictedSources,
  categoryChartData,
}: TrustCenterClientProps) {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const kpis = [
    {
      label: isTr ? "Kurumsal Ürün" : "Enterprise Products",
      value: String(productCount),
      sub: isTr ? "%100 alan kapsamı tanımlı" : "100% domain-scoped",
    },
    {
      label: isTr ? "Atomik Yetenek" : "Atomic Capabilities",
      value: String(subFeatureCount),
      sub: isTr ? "%100 ontoloji bağlı" : "100% ontology-bound",
    },
    {
      label: isTr ? "Otomatik matris kanıtı" : "Automated matrix evidence",
      value: String(verifiedTotal),
      sub: isTr
        ? `${inScopeCells} kapsam içi hücrede %${verifiedPct}`
        : `${verifiedPct}% of ${inScopeCells} in-scope cells`,
    },
    {
      label: isTr ? "Editoryal kaynak incelemesi" : "Editorial source review",
      value: `${editorialTotal}/${inScopeCells}`,
      sub: isTr ? "Ürün–alt özellik; laboratuvar testi değil" : "Product-feature rows; not lab tests",
    },
    {
      label: isTr ? "Açık Yayıncı Kaynağı" : "Open Publisher Sources",
      value: `${openSources}/${productCount}`,
      sub: isTr
        ? `${restrictedSources} bot-kısıtlı kaynağa saygı duyulur`
        : `${restrictedSources} bot-restricted honored`,
    },
  ];

  return (
    <main className="page-shell" style={{ maxWidth: "1080px", margin: "0 auto", padding: "1.5rem 1rem 3rem" }}>
      <section className="panel" style={{ padding: "1.35rem", marginBottom: "1.15rem" }}>
        <div
          style={{
            fontSize: "0.74rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--emerald-ink)",
          }}
        >
          {isTr
            ? "Capagraph Güven Merkezi · Canlı Doğrulama Telemetrisi"
            : "Capagraph Trust Center · Live Verification Telemetry"}
        </div>
        <h1 style={{ margin: "0.25rem 0 0.5rem" }}>
          {isTr
            ? "Veri Şeffaflığı, Doğrulama Metodolojisi ve Sıfır Halüsinasyon Politikası"
            : "Data Transparency, Verification Methodology & Zero-Hallucination Policy"}
        </h1>
        <p style={{ margin: "0 0 1rem", color: "var(--ink-secondary)", maxWidth: "760px" }}>
          {isTr
            ? "Capagraph üzerindeki her yetenek iddiası, yayıncı erişimine açık resmi üretici HTTPS dokümanlarına veya Microsoft'un resmi lisans kataloglarına dayanır. Bir üretici belirli bir atomik özelliği kamuya açık biçimde beyan etmemişse, Capagraph tahmin yürütmek yerine açıkça doğrulanmamış olarak işaretler."
            : "Every capability claim on Capagraph is grounded in live, publisher-accessible official vendor HTTPS documentation or Microsoft's official licensing catalogs. When a vendor does not state a specific atomic feature publicly, Capagraph explicitly marks it unverified rather than guessing."}
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.75rem" }}>
          {kpis.map((k) => (
            <div
              key={k.label}
              style={{
                padding: "0.85rem",
                borderRadius: "10px",
                background: "var(--bg-subtle)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--ink-muted)" }}>{k.label}</div>
              <div className="v12-tabular" style={{ fontSize: "1.35rem", fontWeight: 800, margin: "0.15rem 0" }}>
                {k.value}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--ink-secondary)" }}>{k.sub}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" style={{ padding: "1.25rem", marginBottom: "1.15rem" }}>
        <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.02rem" }}>
          {isTr
            ? `Kategori Bazlı Canlı Doğrulama Kapsamı (${categoryChartData.length} Kurumsal Alan)`
            : `Live Verified Coverage by Category (${categoryChartData.length} Enterprise Domains)`}
        </h2>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
          {isTr
            ? `Takip edilen ${productCount} ürün genelinde kapsam içi doğrulanmış ve doğrulanmamış resmi yetenek hücreleri.`
            : `In-scope official capability claims verified vs unverified across all ${productCount} tracked products.`}
        </p>
        <TrustCoverageChart data={categoryChartData} isTr={isTr} />
      </section>

      <section className="panel" style={{ padding: "1.25rem", marginBottom: "1.15rem" }}>
        <h2 style={{ margin: "0 0 0.65rem", fontSize: "1.02rem" }}>
          {isTr ? "4 Temel Yönetişim Garantisi" : "4 Core Governance Guarantees"}
        </h2>
        <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--ink-secondary)", lineHeight: 1.65, fontSize: "0.86rem" }}>
          <li>
            <strong>{isTr ? "Sıfır Halüsinasyon Kuralı:" : "Zero-Hallucination Rule:"}</strong>{" "}
            {isTr
              ? 'Bir üreticinin kamuya açık dokümanında bir özellikten bahsedilmemesi asla "dahil" veya "yok" olarak yorumlanmaz. Yalnızca açık resmi beyanlar Çift-Eleştirmen (Dual-Critic) doğrulama kapısından geçer.'
              : 'Silence in a vendor\'s public datasheet is never treated as "included" or "excluded". Only explicit official statements pass our Dual-Critic verification gate.'}
          </li>
          <li>
            <strong>
              {isTr
                ? "%100 Yayıncı ve robots.txt Uyumluluğu:"
                : "100% Publisher & robots.txt Compliance:"}
            </strong>{" "}
            {isTr ? (
              <>
                Otomatik kontroller yayıncıların <code>robots.txt</code> kurallarına, nazik sunucu hız sınırlarına ve RFC 9110 <code>Retry-After</code> başlıklarına kesin olarak uyar; WAF, giriş duvarı veya CAPTCHA asla aşılmaz.
              </>
            ) : (
              <>
                Automated checks strictly respect publisher <code>robots.txt</code>, polite per-host rate limits, and RFC 9110 <code>Retry-After</code> headers—never bypassing WAFs, logins, or CAPTCHAs.
              </>
            )}
          </li>
          <li>
            <strong>{isTr ? "Alan Bazlı Kesin Kapsam Sınırları:" : "Domain-Exact Scope Boundaries:"}</strong>{" "}
            {isTr
              ? `${productCount} ürünün her biri yalnızca kendi güvenlik/verimlilik alanı içinde değerlendirilir (örneğin EDR araçları Teams Phone veya Power BI eksikliği nedeniyle cezalandırılmaz).`
              : `Each of the ${productCount} products is evaluated strictly against its relevant security/productivity domain (e.g., EDR tools are never penalized for lacking Teams Phone or Power BI).`}
          </li>
          <li>
            <strong>{isTr ? "CI Destekli Bütünlük Kapıları:" : "CI-Enforced Integrity Gates:"}</strong>{" "}
            {isTr
              ? "Her commit dağıtım öncesinde otomatik uyumluluk, %100 ürün kapsamı, %100 ontoloji bağı ve matematiksel MILP doğrulamasından geçer."
              : "Every commit passes automated compliance, 100% scope coverage, 100% ontology binding, and mathematical MILP verification before deployment."}
          </li>
        </ul>
      </section>

      <section className="panel" style={{ padding: "1.25rem" }}>
        <h2 style={{ margin: "0 0 0.55rem", fontSize: "1.02rem" }}>
          {isTr
            ? "Makine Okunabilir Protokoller ve Üretici Doğrulaması"
            : "Machine-Readable Protocols & Vendor Verification"}
        </h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/mcp" className="v3-pill active" style={{ textDecoration: "none" }}>
            {isTr ? "1-Tık MCP Kurulumu (/mcp) →" : "1-Click MCP Setup (/mcp) →"}
          </Link>
          <a href="/agents.txt" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            /agents.txt ↗
          </a>
          <a href="/feed.xml" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "RSS / Teams Akışı (/feed.xml) ↗" : "RSS / Teams Feed (/feed.xml) ↗"}
          </a>
          <a href="/api/policy-registry" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Kaynak Politika Kaydı JSON ↗" : "Source Policy Registry JSON ↗"}
          </a>
          <Link href="/contact" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Üretici Kanıt Bildirimi / İtiraz →" : "Vendor Self-Verification / Dispute →"}
          </Link>
        </div>
      </section>
    </main>
  );
}
