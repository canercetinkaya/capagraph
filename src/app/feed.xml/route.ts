import { NextResponse } from "next/server";
import factsSnapshot from "../../../db/autonomous_verified_facts.json";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { SITE_URL } from "@/lib/seo-hubs";

interface VerifiedFactRow {
  productId: string;
  capabilityNodeId: string;
  supportLevel: string;
  factSummaryEn: string;
  officialSourceUrl: string;
  verifiedAt: string;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const productById = new Map(COMPETITOR_PRODUCTS.map((c) => [c.id, c]));
  const rawFacts = ((factsSnapshot as { facts?: VerifiedFactRow[] }).facts ?? [])
    .filter((f) => f && f.supportLevel !== "related" && productById.has(f.productId))
    .sort((a, b) => Date.parse(b.verifiedAt) - Date.parse(a.verifiedAt))
    .slice(0, 40);

  const itemsXml = rawFacts
    .map((f) => {
      const comp = productById.get(f.productId)!;
      const slug = getComparisonSlug(comp);
      const link = `${SITE_URL}/compare/${slug}`;
      const pubDate = new Date(f.verifiedAt).toUTCString();
      const title = `[${f.supportLevel.toUpperCase()}] ${comp.productName} — ${f.capabilityNodeId.split(".").pop()?.replace(/_/g, " ") ?? f.capabilityNodeId}`;
      const guid = `${link}#${f.capabilityNodeId}-${f.verifiedAt.slice(0, 10)}`;
      const desc = `${f.factSummaryEn} Official source: ${f.officialSourceUrl}`;

      return [
        "    <item>",
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(guid)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(desc)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const rss = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Capagraph — Live M365 &amp; Enterprise Security Verification Feed</title>",
    `    <link>${SITE_URL}/updates</link>`,
    `    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />`,
    `    <description>Source-verified capability updates across ${COMPETITOR_PRODUCTS.length} enterprise security &amp; productivity vendors and Microsoft 365.</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    itemsXml,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new NextResponse(rss, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=1800",
    },
  });
}
