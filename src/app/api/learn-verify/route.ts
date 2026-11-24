import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface OfficialLearnHit {
  title: string;
  url: string;
  description: string;
  lastUpdatedDate?: string;
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";

  let snapshot = null;
  try {
    const snapshotPath = path.join(process.cwd(), "db", "official_watchlist_snapshot.json");
    const raw = await fs.readFile(snapshotPath, "utf-8");
    snapshot = JSON.parse(raw);
  } catch {
    snapshot = null;
  }

  let learnResults: OfficialLearnHit[] = [];
  let liveError: string | null = null;

  if (query.length > 0) {
    try {
      const apiUrl = `https://learn.microsoft.com/api/search?search=${encodeURIComponent(
        query
      )}&locale=en-us&$top=6`;
      const res = await fetch(apiUrl, {
        headers: { Accept: "application/json" },
        next: { revalidate: 3600 },
      });
      if (!res.ok) {
        throw new Error(`Microsoft Learn API HTTP ${res.status}`);
      }
      const data = await res.json();
      const rawItems = Array.isArray(data?.results) ? data.results : [];
      learnResults = rawItems
        .filter(
          (item: Record<string, unknown>) =>
            typeof item.url === "string" &&
            (item.url as string).startsWith("https://learn.microsoft.com/")
        )
        .map((item: Record<string, unknown>) => ({
          title: String(item.title || ""),
          url: String(item.url || ""),
          description: String(item.description || ""),
          lastUpdatedDate: item.lastUpdatedDate ? String(item.lastUpdatedDate) : undefined,
        }));
    } catch (err) {
      liveError = err instanceof Error ? err.message : "Live Microsoft Learn query failed";
    }
  }

  return NextResponse.json({
    sourcePolicy: "STRICT_OFFICIAL_DOMAINS_ONLY",
    query,
    learnResults,
    liveError,
    watchlistSnapshot: snapshot,
  });
}
