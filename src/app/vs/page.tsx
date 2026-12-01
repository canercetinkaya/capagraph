import React, { Suspense } from "react";
import type { Metadata } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { SITE_URL } from "@/lib/seo-hubs";
import SiteNav from "@/components/SiteNav";
import VersusStudioClient from "@/components/VersusStudioClient";

const FEATURE_COUNT = ALL_SUB_FEATURES.length;

export const metadata: Metadata = {
  title: `Head-to-Head Multi-Vendor Comparison Studio (VS) — ${COMPETITOR_PRODUCTS.length} Enterprise Products`,
  description: `Compare 2 or 3 enterprise security, DLP/DSPM, Email Security, EDR/XDR, Zero Trust, and M365 Backup solutions side-by-side alongside Microsoft 365 across ${FEATURE_COUNT} source-verified atomic capabilities.`,
  keywords: [
    "CrowdStrike vs SentinelOne vs Microsoft Defender",
    "Proofpoint vs Mimecast vs Abnormal Security",
    "Forcepoint DLP vs Symantec DLP vs Cyera DSPM",
    "Veeam vs Rubrik vs AvePoint M365 Backup",
    "Okta vs Prisma Access vs Netskope vs Entra",
    "Enterprise security comparison tool",
  ],
  alternates: {
    canonical: "/vs",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/vs`,
    title: "Head-to-Head Multi-Vendor Comparison Studio (VS) | Capagraph",
    description:
      "Compare up to 3 enterprise security & productivity products side-by-side with Microsoft 365 using verified official citations.",
  },
};

export default function VersusStudioPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Capagraph", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Head-to-Head Comparison (VS)", item: `${SITE_URL}/vs` },
        ],
      },
      {
        "@type": "WebApplication",
        name: "Capagraph Head-to-Head Vendor Comparison Studio",
        url: `${SITE_URL}/vs`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description:
          `Interactive side-by-side comparison of ${COMPETITOR_PRODUCTS.length} enterprise software vendors and Microsoft 365 across ${FEATURE_COUNT} atomic capabilities.`,
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <SiteNav active="vs" />
      <Suspense fallback={<main className="main-shell" style={{ padding: "2rem" }}>Loading comparison studio...</main>}>
        <VersusStudioClient />
      </Suspense>
    </div>
  );
}
