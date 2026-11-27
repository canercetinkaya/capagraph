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
    return { title: "Comparison Not Found" };
  }
  return {
    title: model.metadataTitle,
    description: model.metadataDescription,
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
      name: faq.question.en,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer.en,
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteNav active="compare" />
      <CompareDetailView model={model} totalCount={totalCount} />
    </div>
  );
}
