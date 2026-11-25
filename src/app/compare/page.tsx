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
  title: `${COMPETITOR_PRODUCTS.length}+ Kurumsal Yazılım vs Microsoft 365 Karşılaştırma Rehberi | Capagraph`,
  description:
    "CrowdStrike, Symantec DLP, Trellix, GTB DLP, Veeam, Druva, Commvault, Zoom, Webex, Slack, Okta, Cisco Duo ve 60+ kurumsal yazılımın Microsoft 365 ve eklentileriyle resmi kaynaklı karşılaştırması.",
};

export default async function CompareDirectoryPage() {
  "use cache";

  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
  const totalCount = COMPETITOR_PRODUCTS.length;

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
              M365 Ana Paketler + Eklenti (Add-on) Matrisi & {totalCount} Rakip Kıyaslama
            </span>
          </div>

          <div className="header-controls">
            <nav className="nav-tabs" aria-label="Ana Menü">
              <Link href="/" className="nav-tab" style={{ textDecoration: "none" }}>
                Özellik, Eklenti & Profil Matrisi
              </Link>
              <span className="nav-tab active">
                Ürün Karşılaştırma Rehberi ({totalCount})
              </span>
            </nav>
          </div>
        </div>
      </header>

      <main className="main-shell">
        <div className="v3-top-intro" style={{ marginBottom: "1.5rem" }}>
          <div>
            <h1>{totalCount} Kurumsal Yazılım vs Microsoft 365 & Eklenti (Add-on) Rehberi</h1>
            <p>
              Kullandığınız ürünün Microsoft 365 ana paketleri veya eklentileriyle (Purview, Defender, Entra, Intune, Teams Phone, Power BI) alt-özellik bazında nasıl örtüştüğünü resmi dokümanlarla inceleyin.
            </p>
          </div>
          <Link href="/" className="btn-primary" style={{ textDecoration: "none" }}>
            ← Matriste Kendi Ortamınızı Kurun
          </Link>
        </div>

        {categories.map((catKey) => {
          const items = COMPETITOR_PRODUCTS.filter((c) => c.category === catKey);
          if (items.length === 0) return null;
          return (
            <section key={catKey} className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">
                    {CATEGORY_LABELS[catKey].tr} ({items.length} Ürün)
                  </h2>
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
