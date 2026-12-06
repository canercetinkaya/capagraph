"use client";

import React from "react";
import Link from "next/link";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { useLocale } from "@/components/LocaleProvider";

function SocialIcon({ name }: { name: "x" | "linkedin" | "youtube" | "reddit" | "instagram" }) {
  if (name === "x") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (name === "linkedin") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37z" />
      </svg>
    );
  }
  if (name === "youtube") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13C24 15.92 24 12 24 12s0-3.92-.5-5.8M9.55 15.57V8.43L15.82 12z" />
      </svg>
    );
  }
  if (name === "reddit") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2m5.84 11.18a1.45 1.45 0 0 1-.47 1.05 4.44 4.44 0 0 1 .08.82c0 2.1-2.44 3.8-5.45 3.8s-5.45-1.7-5.45-3.8a4.4 4.4 0 0 1 .08-.82 1.46 1.46 0 1 1 1.6-2.42 6.84 6.84 0 0 1 3.43-1.08l.65-3.07a.33.33 0 0 1 .39-.25l2.14.45a1.05 1.05 0 1 1-.14.66l-1.85-.39-.56 2.66a6.81 6.81 0 0 1 3.38 1.07 1.46 1.46 0 0 1 2.2 1.32M9.5 13.75a1 1 0 1 0 1 1 1 1 0 0 0-1-1m5 0a1 1 0 1 0 1 1 1 1 0 0 0-1-1m-4.78 2.86a.33.33 0 0 0 0 .47 3.74 3.74 0 0 0 4.56 0 .33.33 0 0 0-.44-.49 3.08 3.08 0 0 1-3.68 0 .33.33 0 0 0-.44.02" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4zm9.65 1.5a1.25 1.25 0 1 1-1.25 1.25 1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 1 1-5 5 5 5 0 0 1 5-5m0 2a3 3 0 1 0 3 3 3 3 0 0 0-3-3" />
    </svg>
  );
}

export default function SiteFooter() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const productLinks = [
    { href: "/planner", label: isTr ? "Planlayıcı" : "Planner" },
    { href: "/compare", label: isTr ? `Rakipler (${COMPETITOR_PRODUCTS.length})` : `Vendors (${COMPETITOR_PRODUCTS.length})` },
    { href: "/updates", label: isTr ? "Roadmap & SKU" : "Roadmap & SKUs" },
    { href: "/trust", label: isTr ? "Veri Şeffaflığı" : "Trust Center" },
    { href: "/contact", label: isTr ? "İletişim & Bülten" : "Contact" },
  ];

  const legalLinks = [
    { href: "/privacy", label: isTr ? "Gizlilik & KVKK" : "Privacy & GDPR" },
    { href: "/terms", label: isTr ? "Kullanım Koşulları" : "Terms of Use" },
    { href: "/legal", label: isTr ? "Marka & Yasal Uyarı" : "Legal & Trademarks" },
  ];

  const socialLinks: Array<{
    href: string;
    label: string;
    icon: "x" | "linkedin" | "youtube" | "reddit" | "instagram";
  }> = [
    { href: "https://x.com/capagraph", label: "Capagraph on X", icon: "x" },
    {
      href: "https://www.linkedin.com/in/capagraph-enterprise-security-matrix-879367454/",
      label: "Capagraph on LinkedIn",
      icon: "linkedin",
    },
    { href: "https://www.youtube.com/@Capagraph", label: "Capagraph on YouTube", icon: "youtube" },
    { href: "https://www.reddit.com/user/capagraph/", label: "Capagraph on Reddit", icon: "reddit" },
    { href: "https://www.instagram.com/capagraph/", label: "Capagraph on Instagram", icon: "instagram" },
  ];

  return (
    <footer
      style={{
        marginTop: "2.5rem",
        borderTop: "1px solid var(--border-subtle)",
        background: "var(--bg-surface)",
      }}
    >
      <div
        className="main-shell"
        style={{
          paddingTop: "1.4rem",
          paddingBottom: "1.6rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          fontSize: "0.8rem",
          color: "var(--ink-muted)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "0.9rem 1.5rem",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: "0.55rem", flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "var(--font-sans), sans-serif",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  letterSpacing: "-0.01em",
                  color: "var(--ink-primary)",
                }}
              >
                Capagraph
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                {isTr
                  ? `${ALL_SUB_FEATURES.length} Yetenek · ${COMPETITOR_PRODUCTS.length} Ürün · 620 Resmi SKU`
                  : `${ALL_SUB_FEATURES.length} Capabilities · ${COMPETITOR_PRODUCTS.length} Vendors · 620 Official SKUs`}
              </span>
            </div>

            <nav
              aria-label={isTr ? "Sosyal Medya Kanalları" : "Social Channels"}
              className="site-footer-social-row"
            >
              {socialLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  title={item.label}
                  className="site-footer-social-btn"
                >
                  <SocialIcon name={item.icon} />
                </a>
              ))}
            </nav>
          </div>

          <nav
            aria-label={isTr ? "Platform Bağlantıları" : "Platform Links"}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.55rem 1.15rem",
              alignItems: "center",
              paddingTop: "0.15rem",
            }}
          >
            {productLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-footer-link"
                style={{ fontWeight: 500, fontSize: "0.79rem" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div
          style={{
            paddingTop: "0.75rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.6rem 1.25rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.72rem", lineHeight: 1.5, maxWidth: "74ch" }}>
            {isTr
              ? "Bağımsız teknik referans platformudur. Microsoft, Microsoft 365 ve listedeki tüm ürün/marka adları ilgili hak sahiplerinin tescilli markalarıdır. TCO, RFP ve olasılıksal tahmin çıktıları bağlayıcı fiyat teklifi değildir."
              : "Independent technical reference platform. Microsoft, Microsoft 365, and all listed product/vendor names are trademarks of their respective owners. TCO, RFP, and probabilistic forecast outputs are indicative simulations, not binding quotes."}
          </p>
          <nav
            aria-label={isTr ? "Yasal Bağlantılar" : "Legal Links"}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem 1rem",
              alignItems: "center",
              fontSize: "0.73rem",
            }}
          >
            {legalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-footer-link"
                style={{ color: "var(--ink-muted)" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
