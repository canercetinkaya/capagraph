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
        <div className="v3-top-intro" style={{ marginBottom: "1.25rem" }}>
          <div>
            <h1>Resmi Kaynak Doğrulama & Canlı Microsoft 365 Değişiklik Takip Merkezi</h1>
            <p>
              Capagraph üzerindeki her lisans kuralı, alt-özellik eşleşmesi ve rakip analizi doğrudan Microsoft&apos;un resmi CSV referans tablosuna, Microsoft Learn belgelerine ve 67 kurumsal üreticinin resmi dokümanlarına dayanır; her gün otomatik kontrol edilir.
            </p>
          </div>
          <Link href="/" className="btn-primary" style={{ textDecoration: "none" }}>
            ← Matrise Dön
          </Link>
        </div>

        {/* Clean, Authoritative Verification Summary Strip */}
        <section className="v5-proof-strip" aria-label="Canlı Resmi Doğrulama Özeti">
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Son Otonom Resmi Kontrol</span>
            <strong>{t.lastVerifiedDateTr}</strong>
            <small>{t.lastVerifiedTimeUtc} · Günlük Otomatik Tarama</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Resmi Microsoft Lisans Kataloğu</span>
            <strong>{formatNumberTr(t.officialSkus)} SKU · {formatNumberTr(t.servicePlans)} Servis</strong>
            <small>{formatNumberTr(t.csvMappings)} resmi Microsoft CSV eşleşmesi</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Canlı Microsoft 365 Roadmap</span>
            <strong>{formatNumberTr(t.roadmapTracked)} Özellik</strong>
            <small>Yayında, dağıtımda ve geliştirilen maddeler</small>
          </div>
          <div className="v5-proof-metric">
            <span className="v5-proof-kicker">Doğruluk & Kaynak Denetimi</span>
            <strong>115/115 Test · {t.competitors} Üretici</strong>
            <small>{t.allGatesPassed ? "✓ Tüm doğruluk ve telif kapıları geçti" : "Kontrol ediliyor"}</small>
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
