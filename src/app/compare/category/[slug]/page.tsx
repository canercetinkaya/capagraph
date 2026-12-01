import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  type CapabilityCategory,
} from "@/data/catalog";
import {
  CATEGORY_SEO_SLUGS,
  SITE_URL,
  buildCategoryHubBySlug,
  getAllCategorySlugs,
} from "@/lib/seo-hubs";
import SiteNav from "@/components/SiteNav";
import CategoryHubView from "@/components/CategoryHubView";

export function generateStaticParams() {
  return getAllCategorySlugs();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = buildCategoryHubBySlug(slug);
  if (!model) {
    return { title: "Category Not Found" };
  }

  const canonicalPath = `/compare/category/${slug}`;
  return {
    title: model.metadataTitle,
    description: model.metadataDescription,
    keywords: model.keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${canonicalPath}`,
      title: `${model.metadataTitle} | Capagraph`,
      description: model.metadataDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: `${model.metadataTitle} | Capagraph`,
      description: model.metadataDescription,
    },
  };
}

export default async function CategoryHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  "use cache";

  const { slug } = await params;
  const model = buildCategoryHubBySlug(slug);
  if (!model) {
    notFound();
  }

  const pageUrl = `${SITE_URL}/compare/category/${slug}`;
  const allCategories = (Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map(
    (key) => ({
      key,
      slug: CATEGORY_SEO_SLUGS[key],
      labelTr: CATEGORY_LABELS[key].tr,
      labelEn: CATEGORY_LABELS[key].en,
      count: COMPETITOR_PRODUCTS.filter((c) => c.category === key).length,
    })
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Capagraph", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Compare", item: `${SITE_URL}/compare` },
          { "@type": "ListItem", position: 3, name: model.label.en, item: pageUrl },
        ],
      },
      {
        "@type": "ItemList",
        name: model.headline.en,
        description: model.lead.en,
        numberOfItems: model.products.length,
        itemListElement: model.products.map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${p.competitor.productName} vs Microsoft 365`,
          url: `${SITE_URL}/compare/${p.slug}`,
        })),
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
      <CategoryHubView model={model} allCategories={allCategories} />
    </div>
  );
}
