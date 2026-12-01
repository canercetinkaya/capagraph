import React from "react";
import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import StackOverlapWizardClient from "@/components/StackOverlapWizardClient";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { SITE_URL } from "@/lib/seo-hubs";

export const metadata: Metadata = {
  title: "Security Stack Overlap & M365 E3 vs E5 Savings Wizard",
  description: `Select the 3rd-party security & backup tools you keep from ${COMPETITOR_PRODUCTS.length} enterprise products to map Microsoft 365 E5 overlaps and calculate 1Y/3Y savings with E3 + selective Add-ons.`,
  alternates: { canonical: "/stack" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/stack`,
    title: "M365 E3 vs E5 Stack Overlap & Savings Wizard | Capagraph",
    description: "Avoid double-paying for overlapping M365 E5 security pillars when keeping CrowdStrike, Proofpoint, Forcepoint, Okta, or Veeam.",
  },
};

export default function StackPage() {
  return (
    <div>
      <SiteNav active="planner" />
      <StackOverlapWizardClient />
    </div>
  );
}
