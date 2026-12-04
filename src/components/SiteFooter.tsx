"use client";

import React from "react";
import Link from "next/link";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { useLocale } from "@/components/LocaleProvider";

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

  const socialLinks = [
    { href: "https://x.com/capagraph", label: "X" },
    { href: "https://www.linkedin.com/in/capagraph-enterprise-security-matrix-879367454/", label: "LinkedIn" },
    { href: "https://www.youtube.com/@Capagraph", label: "YouTube" },
    { href: "https://www.reddit.com/user/capagraph/", label: "Reddit" },
    { href: "https://www.instagram.com/capagraph/", label: "Instagram" },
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
          paddingTop: "1.25rem",
          paddingBottom: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          fontSize: "0.8rem",
          color: "var(--ink-muted)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem 1.25rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.55rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontFamily: "var(--font-sans), sans-serif",
                fontWeight: 700,
                fontSize: "0.86rem",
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
            aria-label={isTr ? "Platform Bağlantıları" : "Platform Links"}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem 1rem",
              alignItems: "center",
            }}
          >
            {productLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  color: "var(--ink-secondary, var(--ink-primary))",
                  textDecoration: "none",
                  fontWeight: 500,
                  fontSize: "0.78rem",
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div
          style={{
            paddingTop: "0.65rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem 1rem",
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
              gap: "0.5rem 0.9rem",
              alignItems: "center",
              fontSize: "0.73rem",
            }}
          >
            {legalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{ color: "var(--ink-muted)", textDecoration: "none" }}
              >
                {item.label}
              </Link>
            ))}
            <span aria-hidden="true" style={{ color: "var(--border-subtle)" }}>·</span>
            {socialLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--ink-muted)", textDecoration: "none" }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
