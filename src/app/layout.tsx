import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Instrument_Sans, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import { LocaleProvider } from "@/components/LocaleProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import CapagraphGuideWidget from "@/components/CapagraphGuideWidget";
import CommandPalette from "@/components/CommandPalette";
import SiteFooter from "@/components/SiteFooter";
import ToastViewport from "@/components/ToastViewport";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var k=localStorage.getItem('capagraph-theme');var d=k==='dark'||(k==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var t=d?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

const instrumentSans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const redHatText = Red_Hat_Text({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  display: "swap",
});

const redHatMono = Red_Hat_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  display: "swap",
});

const PRODUCT_COUNT = COMPETITOR_PRODUCTS.length;

export const metadata: Metadata = {
  metadataBase: new URL("https://capagraph.com"),
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  title: {
    default: "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    template: "%s | Capagraph",
  },
  description: `Independent, source-verified capability graph, 54 official Add-on eligibility rules, 620 Microsoft SKU Service Plan mappings, and ${PRODUCT_COUNT} enterprise software comparisons (EDR, Email Security, DLP, DSPM, Zero Trust, Backup).`,
  keywords: [
    "Microsoft 365 licensing matrix",
    "Microsoft 365 E3 vs E5",
    "Microsoft Purview DLP vs Forcepoint Symantec Spirion Cyera",
    "Microsoft Defender for Endpoint vs CrowdStrike SentinelOne",
    "Microsoft Defender for Office 365 vs Proofpoint Mimecast FortiMail",
    "Microsoft Entra ID vs Okta Zscaler Prisma Access",
    "Microsoft Intune vs Jamf Workspace ONE",
    "Microsoft 365 Service Plan GUID",
    "Enterprise Capability Graph",
    "Capagraph",
  ],
  applicationName: "Capagraph",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    type: "website",
    url: "https://capagraph.com",
    siteName: "Capagraph",
    title: "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    description: `Source-verified Microsoft 365 capability matrix, 54 official Add-on SKUs, 620 Service Plan mappings, and ${PRODUCT_COUNT} enterprise vendor comparisons.`,
  },
  twitter: {
    card: "summary_large_image",
    title: "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    description: `Source-verified Microsoft 365 capability matrix, 54 official Add-on SKUs, and ${PRODUCT_COUNT} enterprise vendor comparisons.`,
  },
  verification: {
    other: {
      "msvalidate.01": "0005B7F2F7DB29CCCB6497DBA5467360",
    },
  },
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://capagraph.com/#organization",
      name: "Capagraph",
      url: "https://capagraph.com",
      logo: {
        "@type": "ImageObject",
        url: "https://capagraph.com/logo.svg",
        width: 512,
        height: 512,
      },
      sameAs: [
        "https://x.com/capagraph",
        "https://www.linkedin.com/in/capagraph-enterprise-security-matrix-879367454/",
        "https://www.youtube.com/@Capagraph",
        "https://www.reddit.com/user/capagraph/",
        "https://www.instagram.com/capagraph/",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://capagraph.com/#website",
      url: "https://capagraph.com",
      name: "Capagraph",
      publisher: { "@id": "https://capagraph.com/#organization" },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://capagraph.com/compare?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${redHatText.variable} ${redHatMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key="H6em7QPFzcJYCV4iiVuSjw"
          async
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(ORGANIZATION_JSON_LD).replace(/</g, "\\u003c"),
          }}
        />
        <ThemeProvider>
          <LocaleProvider>
            {children}
            <SiteFooter />
            <Suspense fallback={null}>
              <CapagraphGuideWidget />
              <CommandPalette />
              <ToastViewport />
            </Suspense>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
