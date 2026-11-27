import type { Metadata } from "next";
import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { LocaleProvider } from "@/components/LocaleProvider";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://capagraph.com"),
  title: {
    default: "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    template: "%s | Capagraph",
  },
  description:
    "Independent, source-verified capability graph, 54 official Add-on eligibility rules, 620 Microsoft SKU Service Plan mappings, and 67 enterprise software comparisons (capagraph.com).",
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
    description:
      "Source-verified Microsoft 365 capability matrix, 54 official Add-on SKUs, 620 Service Plan mappings, and 67 enterprise vendor comparisons.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    description:
      "Source-verified Microsoft 365 capability matrix, 54 official Add-on SKUs, and 67 enterprise vendor comparisons.",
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
    },
    {
      "@type": "WebSite",
      "@id": "https://capagraph.com/#website",
      url: "https://capagraph.com",
      name: "Capagraph",
      publisher: { "@id": "https://capagraph.com/#organization" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ibmPlexSans.variable} ${jetbrainsMono.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(ORGANIZATION_JSON_LD).replace(/</g, "\\u003c"),
          }}
        />
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
