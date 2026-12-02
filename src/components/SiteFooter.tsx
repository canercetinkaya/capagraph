"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";

export default function SiteFooter() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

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
          paddingTop: "1.1rem",
          paddingBottom: "1.35rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
          fontSize: "0.78rem",
          color: "var(--ink-muted)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <span style={{ fontWeight: 600, color: "var(--ink-primary)" }}>
            Capagraph · {isTr ? "Bağımsız Kurumsal Yetenek Grafiği" : "Independent Enterprise Capability Graph"}
          </span>
          <nav
            aria-label={isTr ? "Yasal ve Platform Bağlantıları" : "Legal and Platform Links"}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.85rem",
              alignItems: "center",
            }}
          >
            <Link href="/privacy" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              {isTr ? "Gizlilik & KVKK" : "Privacy & GDPR"}
            </Link>
            <Link href="/terms" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              {isTr ? "Kullanım Koşulları" : "Terms of Use"}
            </Link>
            <Link href="/legal" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              {isTr ? "Marka & Yasal Uyarı" : "Legal & Trademarks"}
            </Link>
            <Link href="/trust" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              {isTr ? "Veri Şeffaflığı" : "Trust Center"}
            </Link>
            <Link href="/pro" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              Pro & Partner
            </Link>
            <Link href="/contact" style={{ color: "var(--ink-muted)", textDecoration: "none" }}>
              {isTr ? "İletişim" : "Contact"}
            </Link>
          </nav>
        </div>

        <p style={{ margin: 0, fontSize: "0.72rem", lineHeight: 1.5, opacity: 0.9 }}>
          {isTr
            ? "Bağımsız teknik referans platformudur. Microsoft, Microsoft 365 ve listedeki tüm ürün/marka adları ilgili hak sahiplerinin tescilli ticari markalarıdır. TCO, RFP ve olasılıksal tahmin çıktıları bağlayıcı fiyat teklifi veya mali/hukuki danışmanlık değildir."
            : "Independent technical reference platform. Microsoft, Microsoft 365, and all listed product/vendor names are trademarks of their respective owners. TCO, RFP, and probabilistic forecast outputs are indicative simulations, not binding quotes or legal/financial advice."}
        </p>
      </div>
    </footer>
  );
}
