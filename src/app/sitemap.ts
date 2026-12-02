import type { MetadataRoute } from "next";
import { CAPABILITIES, CATEGORY_LABELS, COMPETITOR_PRODUCTS, type CapabilityCategory } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { CATEGORY_SEO_SLUGS, SITE_URL } from "@/lib/seo-hubs";

export default function sitemap(): MetadataRoute.Sitemap {
  const latestDateStr =
    COMPETITOR_PRODUCTS.map((c) => c.lastVerified)
      .sort()
      .reverse()[0] ?? "2026-12-01";
  const lastModified = new Date(`${latestDateStr}T00:00:00Z`);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/planner`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/compare`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/vs`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/rfp`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/updates`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/mcp`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/stack`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/trust`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/pro`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/legal`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = (
    Object.keys(CATEGORY_LABELS) as CapabilityCategory[]
  ).map((cat) => ({
    url: `${SITE_URL}/compare/category/${CATEGORY_SEO_SLUGS[cat]}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const capabilityRoutes: MetadataRoute.Sitemap = CAPABILITIES.map((cap) => ({
    url: `${SITE_URL}/capabilities/${cap.id}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const comparisonRoutes: MetadataRoute.Sitemap = COMPETITOR_PRODUCTS.map((comp) => ({
    url: `${SITE_URL}/compare/${getComparisonSlug(comp)}`,
    lastModified: new Date(`${comp.lastVerified}T00:00:00Z`),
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
