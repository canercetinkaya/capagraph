import type { MetadataRoute } from "next";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://capagraph.com";
  const lastModified = new Date("2026-11-24T00:00:00Z");

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/planner`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/compare`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/updates`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const comparisonRoutes: MetadataRoute.Sitemap = COMPETITOR_PRODUCTS.map((comp) => ({
    url: `${baseUrl}/compare/${getComparisonSlug(comp)}`,
    lastModified: new Date(`${comp.lastVerified}T00:00:00Z`),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...comparisonRoutes];
}
