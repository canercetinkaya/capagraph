import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  SITE_URL,
  buildCapabilityHubBySlug,
  getAllCapabilitySlugs,
} from "@/lib/seo-hubs";
import SiteNav from "@/components/SiteNav";
import CapabilityHubView from "@/components/CapabilityHubView";

export function generateStaticParams() {
  return getAllCapabilitySlugs();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = buildCapabilityHubBySlug(slug);
  if (!model) {
    return { title: "Capability Not Found" };
  }

  const canonicalPath = `/capabilities/${slug}`;
  return {
    title: model.metadataTitle,
    description: model.metadataDescription,
    keywords: model.keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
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

export default async function CapabilityHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  "use cache";

  const { slug } = await params;
  const model = buildCapabilityHubBySlug(slug);
  if (!model) {
    notFound();
  }

  const pageUrl = `${SITE_URL}/capabilities/${slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Capagraph", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: model.categoryLabel.en,
            item: `${SITE_URL}/compare/category/${model.categorySlug}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: model.capability.name.en,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "TechArticle",
        headline: model.metadataTitle,
        description: model.metadataDescription,
        url: pageUrl,
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        keywords: model.keywords.join(", "),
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
      <SiteNav active="matrix" />
      <CapabilityHubView model={model} />
    </div>
  );
}
