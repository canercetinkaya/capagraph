import type { Metadata } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import SiteNav from "@/components/SiteNav";
import CompareDirectoryFilterClient from "@/components/CompareDirectoryFilterClient";
import DemandDirectoryClient from "@/components/DemandDirectoryClient";

export const metadata: Metadata = {
  title: `${COMPETITOR_PRODUCTS.length} Enterprise Software vs Microsoft 365 Comparison Guide | Capagraph`,
  description:
    "Source-verified capability comparison across CrowdStrike, Symantec DLP, Trellix, GTB DLP, Veeam, Druva, Commvault, Zoom, Webex, Slack, Okta, Cisco Duo and 67 enterprise software tools vs Microsoft 365.",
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
