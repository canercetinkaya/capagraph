import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface RoadmapSummaryItem {
  id: number;
  title: string;
  description: string;
  status: string;
  gaDate: string;
  modified: string;
  products: string[];
  officialUrl: string;
}

interface RoadmapSnapshot {
  generatedAt: string;
  totalRoadmapFeaturesTracked: number;
  items: RoadmapSummaryItem[];
}

let cachedSnapshot: RoadmapSnapshot | null = null;

async function loadSnapshot(): Promise<RoadmapSnapshot> {
  if (cachedSnapshot) return cachedSnapshot;
  const snapshotPath = path.join(process.cwd(), "db", "microsoft_roadmap_snapshot.json");
  const raw = await fs.readFile(snapshotPath, "utf-8");
  cachedSnapshot = JSON.parse(raw) as RoadmapSnapshot;
  return cachedSnapshot;
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  try {
    const snapshot = await loadSnapshot();
    const filtered = snapshot.items.filter((item) => {
      if (!q) return true;
      const prodStr = item.products.join(" ").toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        prodStr.includes(q)
      );
    });

    return NextResponse.json({
      source: "https://www.microsoft.com/releasecommunications/api/v1/m365",
      generatedAt: snapshot.generatedAt,
      totalRoadmapFeaturesTracked: snapshot.totalRoadmapFeaturesTracked,
      matchedCount: filtered.length,
      items: filtered.slice(0, 18),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load official M365 Roadmap index",
        items: [],
      },
      { status: 500 }
    );
  }
}
