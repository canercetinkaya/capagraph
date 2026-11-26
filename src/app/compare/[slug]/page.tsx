import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import {
  buildComparisonModelBySlug,
  getAllComparisonSlugs,
} from "@/lib/seo-comparisons";
import SiteNav from "@/components/SiteNav";
import CompareDetailView from "@/components/CompareDetailView";

export function generateStaticParams() {
  return getAllComparisonSlugs();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = buildComparisonModelBySlug(slug);
  if (!model) {
    return { title: "Comparison Not Found | Capagraph" };
  }
  const { competitor } = model;
  return {
    title: `${competitor.vendor} ${competitor.productName} vs Microsoft 365 (E3, E5, E7 & Add-ons) | Capagraph`,
    description: `Source-verified sub-feature and Service Plan comparison between ${competitor.vendor} ${competitor.productName} and Microsoft 365 (${model.counterpartSkuName}).`,
  };
}

export default async function ComparisonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  "use cache";

  const { slug } = await params;
  const model = buildComparisonModelBySlug(slug);
  if (!model) {
    notFound();
  }

  const totalCount = COMPETITOR_PRODUCTS.length;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: model.faqItems.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <SiteNav active="compare" />
      <CompareDetailView model={model} totalCount={totalCount} />
    </div>
  );
}
