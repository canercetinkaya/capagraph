import type { Metadata } from "next";
import Link from "next/link";
import {
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  CapabilityCategory,
  RELATIONSHIP_LABELS,
} from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import DemandDirectoryClient from "@/components/DemandDirectoryClient";

export const metadata: Metadata = {
  title: "34+ Kurumsal Yazılım vs Microsoft 365 Karşılaştırma Rehberi | Capagraph",
  description:
    "CrowdStrike, GTB DLP, Veeam, Zoom, Slack, Okta, Zscaler ve 30+ kurumsal yazılımın Microsoft 365 (Business Premium, E3, E5, E7) ile resmi kaynaklı yetenek ve lisans karşılaştırması.",
};

export default async function CompareDirectoryPage() {
  "use cache";

  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];

  return (
    <div>
      <header className="site-header">
        <div className="header-inner" style={{ maxWidth: "1460px" }}>
          <div className="brand-group">
            <Link href="/" className="brand-mark" style={{ textDecoration: "none" }}>
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </Link>
            <span className="brand-edition">
              Microsoft 365 & Kurumsal Yazılım Karşılaştırma Matrisi
            </span>
          </div>

          <div className="header-controls">
            <nav className="nav-tabs" aria-label="Ana Menü">
              <Link href="/" className="nav-tab" style={{ textDecoration: "none" }}>
                Özellik & Paket Matrisi
              </Link>
              <span className="nav-tab active">
                Ürün Karşılaştırma Rehberi (34)
              </span>
            </nav>
          </div>
        </div>
      </header>

      <main className="main-shell">
        <div className="v3-top-intro" style={{ marginBottom: "1.5rem" }}>
          <div>
            <h1>34 Kurumsal Yazılım vs Microsoft 365 Karşılaştırma Rehberi</h1>
            <p>
              Kullandığınız ürünün Microsoft 365 ile birleştirilip birleştirilemeyeceğini veya hangi boşluğu doldurduğunu resmi dokümanlarla inceleyin.
            </p>
          </div>
          <Link href="/" className="btn-primary" style={{ textDecoration: "none" }}>
            ← Matriste Kendi Ortamınızı Seçin
          </Link>
        </div>

        {categories.map((catKey) => {
          const items = COMPETITOR_PRODUCTS.filter((c) => c.category === catKey);
          if (items.length === 0) return null;
          return (
            <section key={catKey} className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">{CATEGORY_LABELS[catKey].tr}</h2>
                </div>
              </div>

              <div className="preset-strip" style={{ marginBottom: 0 }}>
                {items.map((comp) => {
                  const slug = getComparisonSlug(comp);
                  return (
                    <Link
                      key={comp.id}
                      href={`/compare/${slug}`}
                      className="preset-btn"
                      style={{ textDecoration: "none", display: "block" }}
                    >
                      <span className="preset-tag">
                        {RELATIONSHIP_LABELS[comp.relationship].tr}
                      </span>
                      <span className="preset-title">
                        {comp.vendor} ({comp.productName}) vs Microsoft 365
                      </span>
                      <span className="preset-desc">{comp.summary.tr}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}

        <DemandDirectoryClient />
      </main>
    </div>
  );
}
