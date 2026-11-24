import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/compare", "/compare/"],
      disallow: ["/.internal_evidence_vault/"],
    },
    sitemap: "https://capagraph.com/sitemap.xml",
  };
}
