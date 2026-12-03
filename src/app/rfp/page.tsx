import React, { Suspense } from "react";
import type { Metadata } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { SITE_URL } from "@/lib/seo-hubs";
import SiteNav from "@/components/SiteNav";
import RfpBuilderClient from "@/components/RfpBuilderClient";

const FEATURE_COUNT = ALL_SUB_FEATURES.length;

export const metadata: Metadata = {
  title: `Enterprise RFP & POC Requirements Builder — Score ${COMPETITOR_PRODUCTS.length} Products`,
  description: `Build a custom enterprise security & M365 RFP/POC checklist across ${FEATURE_COUNT} atomic capabilities, automatically score ${COMPETITOR_PRODUCTS.length} vendors and Microsoft 365 E3/E5 with verified official citations, and export to Excel or PDF.`,
  keywords: [
    "Endpoint DLP PoC checklist Purview Netskope Forcepoint",
    "EDR RFP template",
    "DLP RFP requirements checklist",
    "Email security POC scorecard",
    "Microsoft 365 Backup RFP",
    "Enterprise security vendor evaluation matrix",
    "Capagraph RFP builder",
  ],
  alternates: {
    canonical: "/rfp",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/rfp`,
    title: "Enterprise RFP & POC Requirements Builder | Capagraph",
    description:
      `Select mandatory technical capabilities from ${FEATURE_COUNT} atomic criteria and score ${COMPETITOR_PRODUCTS.length} enterprise products + M365 E3/E5 with verified official evidence.`,
  },
};

export default function RfpBuilderPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Capagraph", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "RFP / POC Builder", item: `${SITE_URL}/rfp` },
        ],
      },
      {
        "@type": "WebApplication",
        name: "Capagraph Enterprise RFP & POC Scorecard Builder",
        url: `${SITE_URL}/rfp`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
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
      <SiteNav active="rfp" />
      <Suspense fallback={null}>
        <RfpBuilderClient />
      </Suspense>
    </div>
  );
}
