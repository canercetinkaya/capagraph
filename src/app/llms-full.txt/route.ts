import { NextResponse } from "next/server";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  type CapabilityCategory,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  CATEGORY_SEO_SLUGS,
  SITE_URL,
  computeProductCoverage,
} from "@/lib/seo-hubs";

export function GET() {
  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
  const lines: string[] = [
    "# Capagraph — Full Enterprise Capability & Vendor Index (llms-full.txt)",
    "",
    `Canonical URL: ${SITE_URL}`,
    `Tracked Enterprise Products: ${COMPETITOR_PRODUCTS.length}`,
    `Tracked Microsoft 365 Capabilities: ${CAPABILITIES.length}`,
    `Atomic Sub-Features: ${ALL_SUB_FEATURES.length}`,
    "",
    "## 1. Enterprise Software Comparisons by Category",
  ];

  for (const cat of categories) {
    const items = COMPETITOR_PRODUCTS.filter((c) => c.category === cat)
      .map(computeProductCoverage)
      .sort((a, b) => b.pct - a.pct || b.verifiedCount - a.verifiedCount);

    lines.push("");
    lines.push(
      `### ${CATEGORY_LABELS[cat].en} — ${SITE_URL}/compare/category/${CATEGORY_SEO_SLUGS[cat]}`
    );
    for (const item of items) {
      const c = item.competitor;
      const covLabel =
        item.verifiedCount === 0 && item.isRestricted
          ? "publisher bot-restricted"
          : `${item.pct}% verified (${item.verifiedCount}/${item.inScopeCount} features)`;
      lines.push(
        `- **${c.productName}** (${c.vendor}) vs Microsoft 365: ${SITE_URL}/compare/${item.slug} | Relationship: ${c.relationship} | Evidence: ${covLabel} | Official Source: ${c.officialUrl}`
      );
    }
  }

  lines.push("");
  lines.push("## 2. Microsoft 365 Capabilities & Official Service Plan Codes");
  for (const cap of CAPABILITIES) {
    const subs = ALL_SUB_FEATURES.filter((sf) => sf.parentCapabilityId === cap.id);
    const codes = [
      ...new Set(subs.map((s) => s.servicePlanCode).filter((x): x is string => Boolean(x))),
    ];
    lines.push(
      `- **${cap.name.en}**: ${SITE_URL}/capabilities/${cap.id} | Sub-features: ${subs.length}` +
        (codes.length > 0 ? ` | Service Plan Codes: ${codes.join(", ")}` : "")
    );
  }

  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
