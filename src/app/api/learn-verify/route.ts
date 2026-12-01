import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { checkRateLimit, getClientIp } from "@/lib/security";

export interface OfficialLearnHit {
  title: string;
  url: string;
  description: string;
  lastUpdatedDate?: string;
}

const LEARN_CACHE_TTL_MS = 10 * 60 * 1000;
const LEARN_CACHE_MAX_ENTRIES = 200;
const learnQueryCache = new Map<string, { expiresAt: number; hits: OfficialLearnHit[] }>();

function readLearnCache(key: string): OfficialLearnHit[] | null {
  const entry = learnQueryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    learnQueryCache.delete(key);
    return null;
  }
  return entry.hits;
}

function writeLearnCache(key: string, hits: OfficialLearnHit[]): void {
  if (learnQueryCache.size >= LEARN_CACHE_MAX_ENTRIES) {
    const oldest = learnQueryCache.keys().next().value;
    if (oldest) learnQueryCache.delete(oldest);
  }
  learnQueryCache.set(key, { expiresAt: Date.now() + LEARN_CACHE_TTL_MS, hits });
}

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`learn-verify:ip:${clientIp}`, 15, 5 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  const query = (request.nextUrl.searchParams.get("q")?.trim() || "").slice(0, 160);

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
  let cacheStatus: "hit" | "miss" | "bypass" = "bypass";

  if (query.length > 0) {
    const cacheKey = query.toLowerCase();
    const cached = readLearnCache(cacheKey);
    if (cached) {
      learnResults = cached;
      cacheStatus = "hit";
    } else {
      cacheStatus = "miss";
      try {
        const apiUrl = `https://learn.microsoft.com/api/search?search=${encodeURIComponent(
          query
        )}&locale=en-us&$top=6`;
        const res = await fetch(apiUrl, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(8000),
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
        writeLearnCache(cacheKey, learnResults);
      } catch {
        liveError = "Live Microsoft Learn query temporarily unavailable";
      }
    }
  }

  return NextResponse.json(
    {
      sourcePolicy: "STRICT_OFFICIAL_DOMAINS_ONLY",
      query,
      cacheStatus,
      learnResults,
      liveError,
      watchlistSnapshot: snapshot,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=600",
      },
    }
  );
}
