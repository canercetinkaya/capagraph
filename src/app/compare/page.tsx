import type { Metadata } from "next";
import Link from "next/link";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import SiteNav from "@/components/SiteNav";
import CompareDirectoryFilterClient from "@/components/CompareDirectoryFilterClient";
import DemandDirectoryClient from "@/components/DemandDirectoryClient";

export const metadata: Metadata = {
  title: `${COMPETITOR_PRODUCTS.length} Kurumsal Yazılım vs Microsoft 365 Karşılaştırma Rehberi | Capagraph`,
  description:
    "CrowdStrike, Symantec DLP, Trellix, GTB DLP, Veeam, Druva, Commvault, Zoom, Webex, Slack, Okta, Cisco Duo ve 67 kurumsal yazılımın Microsoft 365 ile resmi kaynaklı karşılaştırması.",
};

export default async function CompareDirectoryPage() {
  "use cache";

  const totalCount = COMPETITOR_PRODUCTS.length;

  return (
    <div>
      <SiteNav active="compare" />

      <main className="main-shell">
        <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
          <div>
            <h1 style={{ marginBottom: 0 }}>
              {totalCount} Kurumsal Yazılım vs Microsoft 365 Rehberi
            </h1>
          </div>
          <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
            ← Yetenek Matrisine Dön
          </Link>
        </div>

        <CompareDirectoryFilterClient />

        <DemandDirectoryClient />
      </main>
    </div>
  );
}
