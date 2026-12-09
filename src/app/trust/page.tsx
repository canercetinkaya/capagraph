import React from "react";
import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import TrustCenterClient from "@/components/TrustCenterClient";
import type { CategoryCoverageDatum } from "@/components/TrustCoverageChart";
import { CATEGORY_LABELS, COMPETITOR_PRODUCTS, type CapabilityCategory } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  getProductFeatureEvidence,
  getProductSourceStatus,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";
import { getCatalogEditorialEvidence } from "@/lib/catalog-editorial-evidence";
import { SITE_URL } from "@/lib/seo-hubs";

export const metadata: Metadata = {
  title: "Data Transparency, Verification Methodology & Trust Center",
  description: `Live verification telemetry, zero-hallucination policy, robots.txt compliance, and source-citation methodology powering Capagraph across ${COMPETITOR_PRODUCTS.length} enterprise vendors and ${ALL_SUB_FEATURES.length} atomic capabilities.`,
  alternates: { canonical: "/trust" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/trust`,
    title: "Capagraph Trust Center — Verification Methodology & Live Telemetry",
    description: "How Capagraph verifies official vendor documentation with zero hallucination and 100% publisher compliance.",
  },
};

export default function TrustPage() {
  let inScopeCells = 0;
  let editorialTotal = 0;
  let fullCount = 0;
  let partialCount = 0;
  let noneCount = 0;
  let openSources = 0;
  let restrictedSources = 0;
  const catStats = new Map<CapabilityCategory, { verified: number; unverified: number }>();

  for (const comp of COMPETITOR_PRODUCTS) {
    const st = getProductSourceStatus(comp.id);
    if (st?.isPublisherRestricted) restrictedSources++;
    else openSources++;

    const bucket = catStats.get(comp.category) ?? { verified: 0, unverified: 0 };

    for (const sf of ALL_SUB_FEATURES) {
      const ev = getProductFeatureEvidence(comp.id, sf.ontologyId);
      if (isProductFeatureInScope(comp.id, sf.ontologyId)) {
        inScopeCells++;
        if (getCatalogEditorialEvidence(comp.id, sf.ontologyId)) editorialTotal++;
        if (ev.level === "full") {
          fullCount++;
          bucket.verified++;
        } else if (ev.level === "partial") {
          partialCount++;
          bucket.verified++;
        } else if (ev.level === "none") {
          noneCount++;
          bucket.verified++;
        } else {
          bucket.unverified++;
        }
      }
    }
    catStats.set(comp.category, bucket);
  }

  const categoryChartData: CategoryCoverageDatum[] = (
    Object.keys(CATEGORY_LABELS) as CapabilityCategory[]
  ).map((cat) => {
    const b = catStats.get(cat) ?? { verified: 0, unverified: 0 };
    return {
      categoryEn: CATEGORY_LABELS[cat].en.split("(")[0].trim(),
      categoryTr: CATEGORY_LABELS[cat].tr.split("(")[0].trim(),
      verified: b.verified,
      unverified: b.unverified,
    };
  });

  const verifiedTotal = fullCount + partialCount + noneCount;
  const verifiedPct = inScopeCells > 0 ? Math.round((verifiedTotal / inScopeCells) * 100) : 0;

  return (
    <div>
      <SiteNav active="updates" />
      <TrustCenterClient
        editorialTotal={editorialTotal}
        productCount={COMPETITOR_PRODUCTS.length}
        subFeatureCount={ALL_SUB_FEATURES.length}
        verifiedTotal={verifiedTotal}
        verifiedPct={verifiedPct}
        inScopeCells={inScopeCells}
        openSources={openSources}
        restrictedSources={restrictedSources}
        categoryChartData={categoryChartData}
      />
    </div>
  );
}
