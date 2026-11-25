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
  title: "Compare Microsoft 365 vs 3rd-Party Enterprise Software | Capagraph",
  description:
    "Source-verified licensing overlap, capability parity, and TCO comparison index across 24+ Tier-A enterprise software products and Microsoft 365 (E3, E5, E7, Purview, Defender, Entra, Intune).",
};

export default async function CompareDirectoryPage() {
  "use cache";

  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];

  return (
    <div>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <Link href="/" className="brand-mark" style={{ textDecoration: "none" }}>
              <span className="brand-square" aria-hidden="true" />
              Capagraph
            </Link>
          </div>

          <div className="header-controls">
            <Link href="/" className="btn-primary" style={{ textDecoration: "none" }}>
              ← Planlayıcıya Dön
            </Link>
          </div>
        </div>
      </header>

      <main className="main-shell">
        <div className="calm-hero" style={{ marginBottom: "1.75rem" }}>
          <h1>Microsoft 365 vs 34+ Kurumsal Yazılım Karşılaştırma Rehberi</h1>
          <p className="calm-hero-sub">
            Hangi ürünün Microsoft 365 ile birleştirilebileceğini, hangisinin tamamlayıcı olduğunu resmi kaynaklarla inceleyin.
          </p>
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
                        Kademe A · {RELATIONSHIP_LABELS[comp.relationship].tr}
                      </span>
                      <span className="preset-title">
                        {comp.vendor} {comp.productName} vs Microsoft 365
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
