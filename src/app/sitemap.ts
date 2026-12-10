import type { MetadataRoute } from "next";
import { CAPABILITIES, CATEGORY_LABELS, COMPETITOR_PRODUCTS, type CapabilityCategory } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { CATEGORY_SEO_SLUGS, SITE_URL } from "@/lib/seo-hubs";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only emit lastModified when the actual page's significant content update is known.
  // Catalog verification dates do not establish when these URLs changed.
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/planner`,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/compare`,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/vs`,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/rfp`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/updates`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/mcp`,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/stack`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/trust`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/legal`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = (
    Object.keys(CATEGORY_LABELS) as CapabilityCategory[]
  ).map((cat) => ({
    url: `${SITE_URL}/compare/category/${CATEGORY_SEO_SLUGS[cat]}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const capabilityRoutes: MetadataRoute.Sitemap = CAPABILITIES.map((cap) => ({
    url: `${SITE_URL}/capabilities/${cap.id}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const comparisonRoutes: MetadataRoute.Sitemap = COMPETITOR_PRODUCTS.map((comp) => ({
    url: `${SITE_URL}/compare/${getComparisonSlug(comp)}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...capabilityRoutes,
    ...comparisonRoutes,
  ];
}
