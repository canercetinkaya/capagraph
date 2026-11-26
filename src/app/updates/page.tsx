import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import OfficialUpdatesExplorerClient, {
  RoadmapClientItem,
  WatchlistClientSource,
} from "@/components/OfficialUpdatesExplorerClient";
import { TRUST_STATUS, formatNumberTr } from "@/lib/trust-status";
import roadmapSnapshot from "../../../db/microsoft_roadmap_snapshot.json";
import watchlistSnapshot from "../../../db/official_watchlist_snapshot.json";

export const metadata: Metadata = {
  title: "Resmi Kaynak Doğrulama, 620 Microsoft SKU Sözlüğü & Canlı M365 Yol Haritası | Capagraph",
  description:
    "Günlük doğrulanan resmi Microsoft 365 hizmet açıklamaları, 620 resmi SKU ve 796 Service Plan GUID sözlüğü, 2.400+ canlı Microsoft 365 Roadmap özelliği ve 67 kurumsal yazılım kaynak kaydı.",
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
        <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
          <div>
            <h1 style={{ marginBottom: 0 }}>
              Resmi Kaynak Doğrulama & Canlı Microsoft 365 Yol Haritası
            </h1>
          </div>
          <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
            ← Yetenek Matrisine Dön
          </Link>
        </div>

        <section className="v5-proof-strip" aria-label="Canlı Resmi Doğrulama Özeti">
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Son Kontrol</span>
            <strong>{t.lastVerifiedDateTr}</strong>
            <small>{t.lastVerifiedTimeUtc} · Günlük Otomatik</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Resmi Microsoft Kataloğu</span>
            <strong>{formatNumberTr(t.officialSkus)} SKU · {formatNumberTr(t.servicePlans)} Plan</strong>
            <small>{formatNumberTr(t.csvMappings)} resmi CSV kaydı</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">M365 Yol Haritası</span>
            <strong>{formatNumberTr(t.roadmapTracked)} Özellik</strong>
            <small>Yayında · Dağıtımda · Geliştirmede</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Doğruluk Denetimi</span>
            <strong>115/115 Test · {t.competitors} Üretici</strong>
            <small>{t.allGatesPassed ? "✓ Doğrulandı" : "Kontrol ediliyor"}</small>
          </div>
        </section>

        <OfficialUpdatesExplorerClient
          roadmapItems={roadmapItems}
          totalRoadmapTracked={t.roadmapTracked}
          watchlistSources={watchlistSources}
          changedWatchCount={changedCount}
        />
      </main>
    </div>
  );
}
