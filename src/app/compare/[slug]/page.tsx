import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import {
  buildComparisonModelBySlug,
  getAllComparisonSlugs,
} from "@/lib/seo-comparisons";
import {
  SITE_URL,
  buildCompetitorKeywords,
  getCategorySlug,
} from "@/lib/seo-hubs";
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

  const keywords = buildCompetitorKeywords(
    model.competitor,
    model.counterpartSkuName,
    model.relevantSubFeatures.map((sf) => sf.servicePlanCode),
    model.relevantSubFeatures.map((sf) => sf.nameEn)
  );

  const canonicalPath = `/compare/${slug}`;

  return {
    title: model.metadataTitle,
    description: model.metadataDescription,
    keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      url: `${SITE_URL}${canonicalPath}`,
      title: `${model.metadataTitle} | Capagraph`,
      description: model.metadataDescription,
      modifiedTime: `${model.competitor.lastVerified}T00:00:00Z`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${model.metadataTitle} | Capagraph`,
      description: model.metadataDescription,
    },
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
  const categorySlug = getCategorySlug(model.competitor.category);
  const pageUrl = `${SITE_URL}/compare/${slug}`;
  const citations = [
    model.competitor.officialUrl,
    ...model.relevantSubFeatures
      .map((sf) => sf.competitorFact?.officialSourceUrl)
      .filter((u): u is string => Boolean(u)),
  ];
  const uniqueCitations = [...new Set(citations)].slice(0, 12);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Capagraph",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Compare",
            item: `${SITE_URL}/compare`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: model.categoryLabelEn,
            item: `${SITE_URL}/compare/category/${categorySlug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: model.metadataTitle,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "TechArticle",
        headline: model.metadataTitle,
        description: model.metadataDescription,
        url: pageUrl,
        dateModified: `${model.competitor.lastVerified}T00:00:00Z`,
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        about: [
          {
            "@type": "SoftwareApplication",
            name: model.competitor.productName,
            applicationCategory: model.categoryLabelEn,
            url: model.competitor.officialUrl,
          },
          {
            "@type": "SoftwareApplication",
            name: model.counterpartSkuName ?? "Microsoft 365",
            applicationCategory: "Enterprise Productivity & Security Suite",
          },
        ],
        citation: uniqueCitations,
      },
      {
        "@type": "FAQPage",
        mainEntity: model.faqItems.map((faq) => ({
          "@type": "Question",
          name: faq.question.en,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer.en,
          },
        })),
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
      <SiteNav active="compare" />
      <CompareDetailView model={model} totalCount={totalCount} />
    </div>
  );
}
