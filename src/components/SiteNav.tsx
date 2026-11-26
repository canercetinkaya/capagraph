import React from "react";
import Link from "next/link";
import { TRUST_STATUS } from "@/lib/trust-status";

export type ActiveTab = "matrix" | "planner" | "compare" | "updates";

interface SiteNavProps {
  active: ActiveTab;
  locale?: "tr" | "en";
  rightSlot?: React.ReactNode;
}

/**
 * Shared 4-destination portal navigation + compact live verification badge.
 */
export default function SiteNav({ active, locale = "tr", rightSlot }: SiteNavProps) {
  const t = TRUST_STATUS;
  const tabs: { id: ActiveTab; href: string; tr: string; en: string }[] = [
    { id: "matrix", href: "/", tr: "Yetenek Matrisi", en: "Capability Matrix" },
    {
      id: "planner",
      href: "/planner",
      tr: "Paket & Profil Planlayıcı",
      en: "Plan & Persona Builder",
    },
    {
      id: "compare",
      href: "/compare",
      tr: `Rakip Rehberi (${t.competitors})`,
      en: `Competitors (${t.competitors})`,
    },
    {
      id: "updates",
      href: "/updates",
      tr: "Resmi Kaynak & Roadmap",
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
              ? `Resmi kaynak · ${t.lastVerifiedDateTr}`
              : `Verified · ${t.lastVerifiedDateTr}`}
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
