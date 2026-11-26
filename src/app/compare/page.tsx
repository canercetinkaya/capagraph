import type { Metadata } from "next";
import Link from "next/link";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import SiteNav from "@/components/SiteNav";
import CompareDirectoryFilterClient from "@/components/CompareDirectoryFilterClient";
import DemandDirectoryClient from "@/components/DemandDirectoryClient";

export const metadata: Metadata = {
  title: `${COMPETITOR_PRODUCTS.length} Kurumsal Yazılım vs Microsoft 365 Karşılaştırma Rehberi | Capagraph`,
  description:
    "CrowdStrike, Symantec DLP, Trellix, GTB DLP, Veeam, Druva, Commvault, Zoom, Webex, Slack, Okta, Cisco Duo ve 67 kurumsal yazılımın Microsoft 365 ve eklentileriyle resmi kaynaklı karşılaştırması.",
};

export default async function CompareDirectoryPage() {
  "use cache";

  const totalCount = COMPETITOR_PRODUCTS.length;
  const atomicCount = ALL_SUB_FEATURES.length;

  return (
    <div>
      <SiteNav active="compare" />

      <main className="main-shell">
        <div className="v3-top-intro" style={{ marginBottom: "1.25rem" }}>
          <div>
            <h1>{totalCount} Kurumsal Yazılım vs Microsoft 365 & Eklenti (Add-on) Rehberi</h1>
            <p>
              Kullandığınız kurumsal ürünün Microsoft 365 ana paketleri veya eklentileriyle (Purview, Defender, Entra, Intune, Teams Phone, Power BI, Copilot) {atomicCount} atomik yetenek bazında nasıl örtüştüğünü resmi dokümanlarla inceleyin.
            </p>
          </div>
          <Link href="/" className="btn-primary" style={{ textDecoration: "none" }}>
            ← Matriste Kendi Ortamınızı Kurun
          </Link>
        </div>

        <CompareDirectoryFilterClient />

        <DemandDirectoryClient />
      </main>
    </div>
  );
}
