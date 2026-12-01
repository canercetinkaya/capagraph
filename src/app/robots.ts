import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/compare",
        "/compare/",
        "/compare/category/",
        "/capabilities/",
        "/vs",
        "/rfp",
        "/llms.txt",
        "/llms-full.txt",
      ],
      disallow: ["/api/"],
    },
    sitemap: "https://capagraph.com/sitemap.xml",
  };
}
