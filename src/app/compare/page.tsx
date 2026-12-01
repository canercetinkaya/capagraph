import type { Metadata } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import SiteNav from "@/components/SiteNav";
import CompareDirectoryFilterClient from "@/components/CompareDirectoryFilterClient";
import DemandDirectoryClient from "@/components/DemandDirectoryClient";

export const metadata: Metadata = {
  title: `${COMPETITOR_PRODUCTS.length} Enterprise Software vs Microsoft 365 Comparison Guide`,
  description: `Source-verified capability comparison across CrowdStrike, SentinelOne, Proofpoint, Mimecast, FortiMail, Spirion, Netwrix, Cyera, Forcepoint, Symantec DLP, Okta, Prisma Access, Veeam and ${COMPETITOR_PRODUCTS.length} enterprise software tools vs Microsoft 365.`,
  alternates: {
    canonical: "/compare",
  },
  openGraph: {
    title: `${COMPETITOR_PRODUCTS.length} Enterprise Software vs Microsoft 365 Comparison Guide`,
    description: `Compare ${COMPETITOR_PRODUCTS.length} EDR, Email Security, DLP/DSPM, Zero Trust, Backup and Collaboration solutions against Microsoft 365 with verified official citations.`,
    url: "/compare",
    type: "website",
  },
};

export default async function CompareDirectoryPage() {
  "use cache";

  return (
    <div>
      <SiteNav active="compare" />

      <main className="main-shell">
        <CompareDirectoryFilterClient />
        <DemandDirectoryClient />
      </main>
    </div>
  );
}
