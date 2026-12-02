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
  const highIntentMatchups = [
    {
      name: "CrowdStrike Falcon vs SentinelOne Singularity vs Microsoft Defender for Endpoint",
      url: `${SITE_URL}/vs?a=crowdstrike-falcon&b=sentinelone-singularity`,
    },
    {
      name: "Varonis DSPM vs Netskope One SSE vs Microsoft Purview DLP & DSPM",
      url: `${SITE_URL}/vs?a=varonis-dspm&b=netskope-one-sse`,
    },
    {
      name: "Forcepoint DLP vs Digital Guardian DLP vs Microsoft Purview Endpoint DLP",
      url: `${SITE_URL}/vs?a=forcepoint-dlp&b=digital-guardian-dlp`,
    },
    {
      name: "Proofpoint Enterprise Protection vs Mimecast vs Microsoft Defender for Office 365",
      url: `${SITE_URL}/vs?a=proofpoint-email&b=mimecast-email`,
    },
    {
      name: "Veeam Data Cloud vs Rubrik Security Cloud vs Microsoft 365 Backup",
      url: `${SITE_URL}/vs?a=veeam-m365-backup&b=rubrik-m365-backup`,
    },
    {
      name: "Okta Workforce Identity vs CyberArk vs Microsoft Entra ID P2",
      url: `${SITE_URL}/vs?a=okta-workforce&b=cyberark-identity`,
    },
  ];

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
      {
        "@type": "ItemList",
        name: "High-Intent Enterprise Security & M365 Head-to-Head Comparisons",
        numberOfItems: highIntentMatchups.length,
        itemListElement: highIntentMatchups.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          url: item.url,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Can Microsoft 365 E5 replace third-party EDR, Email Security, and DLP tools?",
            acceptedAnswer: {
              "@type": "Answer",
              text: `Microsoft 365 E5 includes Defender for Endpoint P2, Defender for Office 365 P2, Entra ID P2, and Purview DLP/Information Protection. Capagraph maps ${COMPETITOR_PRODUCTS.length} enterprise products against Microsoft 365 across ${FEATURE_COUNT} atomic capabilities using official publisher citations so teams can verify exact feature parity and gaps before consolidating.`,
            },
          },
          {
            "@type": "Question",
            name: "How does Capagraph verify competitor and Microsoft 365 capability claims?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Every capability support status is backed by live, publisher-accessible official documentation or current official PDF datasheets (checked against robots.txt and a 12-month freshness policy). Claims without official evidence remain explicitly marked as unverified.",
            },
          },
          {
            "@type": "Question",
            name: "Can AI agents query Capagraph comparison data directly?",
            acceptedAnswer: {
              "@type": "Answer",
              text: `Yes. Capagraph exposes a public Model Context Protocol (MCP) endpoint at ${SITE_URL}/api/mcp and machine-readable documentation at ${SITE_URL}/llms.txt for verified Microsoft 365 licensing and vendor comparisons.`,
            },
          },
        ],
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
