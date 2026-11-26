import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import OfficialUpdatesExplorerClient, {
  RoadmapClientItem,
  WatchlistClientSource,
} from "@/components/OfficialUpdatesExplorerClient";
import NewsletterSubscribeStrip from "@/components/NewsletterSubscribeStrip";
import { TRUST_STATUS } from "@/lib/trust-status";
import roadmapSnapshot from "../../../db/microsoft_roadmap_snapshot.json";
import watchlistSnapshot from "../../../db/official_watchlist_snapshot.json";

export const metadata: Metadata = {
  title:
    "Official Source Verification, 620 Microsoft SKU Dictionary & Live M365 Roadmap | Capagraph",
  description:
    "Daily verified official Microsoft 365 service descriptions, 620 official SKUs and 796 Service Plan GUIDs, 2,400+ live Microsoft 365 Roadmap features, and 67 enterprise vendor watchlists.",
};

export default async function OfficialUpdatesPage() {
  "use cache";

  const t = TRUST_STATUS;
  const roadmapItems = (roadmapSnapshot.items || []) as RoadmapClientItem[];
  const watchlistSources = (watchlistSnapshot.sources || []) as WatchlistClientSource[];
  const changedCount = Number(watchlistSnapshot.detected_changes_count) || 0;

  return (
    <div>
      <SiteNav active="updates" />

      <main className="main-shell">
        <OfficialUpdatesExplorerClient
          roadmapItems={roadmapItems}
          totalRoadmapTracked={t.roadmapTracked}
          watchlistSources={watchlistSources}
          changedWatchCount={changedCount}
          trustSummary={{
            lastVerifiedDateTr: t.lastVerifiedDateTr,
            lastVerifiedTimeUtc: t.lastVerifiedTimeUtc,
            officialSkus: t.officialSkus,
            servicePlans: t.servicePlans,
            csvMappings: t.csvMappings,
            competitors: t.competitors,
            allGatesPassed: t.allGatesPassed,
          }}
        />
        <NewsletterSubscribeStrip />
      </main>
    </div>
  );
}
