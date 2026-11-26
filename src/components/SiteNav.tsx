import React from "react";
import Link from "next/link";
import { TRUST_STATUS, formatNumberTr } from "@/lib/trust-status";

type ActiveTab = "matrix" | "compare" | "updates";

interface SiteNavProps {
  active: ActiveTab;
  locale?: "tr" | "en";
  rightSlot?: React.ReactNode;
}

/**
 * Shared, calm 3-destination navigation + live trust pill.
 * Works in both Server and Client components (no hooks).
 */
export default function SiteNav({ active, locale = "tr", rightSlot }: SiteNavProps) {
  const t = TRUST_STATUS;
  const tabs: { id: ActiveTab; href: string; tr: string; en: string }[] = [
    { id: "matrix", href: "/", tr: "Özellik & Paket Matrisi", en: "Feature & Plan Matrix" },
    {
      id: "compare",
      href: "/compare",
      tr: `Rakip Ürün Rehberi (${t.competitors})`,
      en: `Competitor Guide (${t.competitors})`,
    },
    {
      id: "updates",
      href: "/updates",
      tr: "Resmi Kaynak & Yol Haritası",
      en: "Official Sources & Roadmap",
    },
  ];

  return (
    <header className="site-header">
      <div className="header-inner" style={{ maxWidth: "1460px" }}>
        <div className="brand-group">
          <Link href="/" className="brand-mark" style={{ textDecoration: "none" }}>
            <span className="brand-square" aria-hidden="true" />
            Capagraph
          </Link>
          <Link href="/updates" className="v5-trust-pill" title={t.schedule}>
            <span className="v5-trust-dot" aria-hidden="true" />
            {locale === "tr"
              ? `Resmi kaynak doğrulamalı · Son kontrol ${t.lastVerifiedDateTr}`
              : `Official-source verified · Last check ${t.lastVerifiedDateTr}`}
            <span className="v5-trust-meta">
              {formatNumberTr(t.officialSkus)} SKU · {formatNumberTr(t.atomicCapabilities)}{" "}
              {locale === "tr" ? "yetenek" : "capabilities"} · {t.competitors}{" "}
              {locale === "tr" ? "rakip" : "vendors"}
            </span>
          </Link>
        </div>

        <div className="header-controls">
          <nav className="nav-tabs" aria-label={locale === "tr" ? "Ana Menü" : "Main menu"}>
            {tabs.map((tab) =>
              tab.id === active ? (
                <span key={tab.id} className="nav-tab active" aria-current="page">
                  {tab[locale]}
                </span>
              ) : (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className="nav-tab"
                  style={{ textDecoration: "none" }}
                >
                  {tab[locale]}
                </Link>
              )
            )}
          </nav>
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
