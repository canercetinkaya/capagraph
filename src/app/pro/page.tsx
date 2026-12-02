import { Suspense } from "react";
import type { Metadata } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { SITE_URL } from "@/lib/seo-hubs";
import SiteNav from "@/components/SiteNav";
import ProPartnerPageClient from "@/components/ProPartnerPageClient";

export const metadata: Metadata = {
  title: "Capagraph Pro, Verified Partner Program & Enterprise MCP API",
  description: `Early access and pilot programs for MSPs, enterprise IT/FinOps teams, Microsoft Solutions Partners, and AI agent MCP consumers built on ${COMPETITOR_PRODUCTS.length} enterprise products and ${ALL_SUB_FEATURES.length} verified atomic capabilities.`,
  alternates: {
    canonical: "/pro",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/pro`,
    title: "Capagraph Pro, Partner & Enterprise API",
    description:
      "Impartial Microsoft 365 licensing & capability intelligence for MSPs, enterprise procurement, and AI agents.",
  },
};

export default async function ProPartnerPage() {
  "use cache";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Capagraph", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Pro & Partner", item: `${SITE_URL}/pro` },
        ],
      },
      {
        "@type": "WebPage",
        name: "Capagraph Pro, Verified Partner Program & Enterprise MCP API",
        url: `${SITE_URL}/pro`,
        description: `Early access and pilot programs built on ${COMPETITOR_PRODUCTS.length} enterprise products and ${ALL_SUB_FEATURES.length} verified capabilities.`,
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
      <SiteNav active="updates" />
      <Suspense fallback={null}>
        <ProPartnerPageClient />
      </Suspense>
    </div>
  );
}
