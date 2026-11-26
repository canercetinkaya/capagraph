"use client";

import React from "react";
import Link from "next/link";
import { TRUST_STATUS } from "@/lib/trust-status";
import { useLocale } from "@/components/LocaleProvider";
import { SUPPORTED_UI_LOCALES, type UiLocale } from "@/lib/i18n";
import CapagraphLogo from "@/components/CapagraphLogo";

export type ActiveTab = "matrix" | "planner" | "compare" | "updates";

interface SiteNavProps {
  active: ActiveTab;
  rightSlot?: React.ReactNode;
}

/**
 * Shared 4-destination portal navigation + unified 6-language global switcher.
 * Automatically persists user choice and defaults to browser language on first visit.
 */
export default function SiteNav({ active, rightSlot }: SiteNavProps) {
  const { uiLocale, setUiLocale, t } = useLocale();
  const trust = TRUST_STATUS;

  const tabs: { id: ActiveTab; href: string; label: string }[] = [
    { id: "matrix", href: "/", label: t.nav.matrix },
    { id: "planner", href: "/planner", label: t.nav.planner },
    {
      id: "compare",
      href: "/compare",
      label: `${t.nav.compare} (${trust.competitors})`,
    },
    { id: "updates", href: "/updates", label: t.nav.updates },
  ];

  return (
    <header className="site-header">
      <div className="header-inner" style={{ maxWidth: "1460px" }}>
        <div className="brand-group">
          <Link href="/" className="brand-mark" style={{ textDecoration: "none" }}>
            <CapagraphLogo size={26} />
            <span>Capagraph</span>
          </Link>
          <Link href="/updates" className="v5-trust-pill" title={trust.schedule}>
            <span className="v5-trust-dot" aria-hidden="true" />
            {`${t.nav.verified} · ${trust.lastVerifiedDateTr}`}
          </Link>
        </div>

        <div className="header-controls">
          <nav className="nav-tabs" aria-label={t.nav.mainMenuAria}>
            {tabs.map((tab) =>
              tab.id === active ? (
                <span key={tab.id} className="nav-tab active" aria-current="page">
                  {tab.label}
                </span>
              ) : (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className="nav-tab"
                  style={{ textDecoration: "none" }}
                >
                  {tab.label}
                </Link>
              )
            )}
          </nav>
          {rightSlot}
          <label className="v7-lang-select-wrap" aria-label={t.nav.languageAria}>
            <svg
              className="v7-lang-globe"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <select
              id="global-lang-select"
              className="v7-lang-select"
              value={uiLocale}
              onChange={(e) => setUiLocale(e.target.value as UiLocale)}
              aria-label={t.nav.languageAria}
            >
              {SUPPORTED_UI_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.shortLabel} · {loc.nativeName}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}
