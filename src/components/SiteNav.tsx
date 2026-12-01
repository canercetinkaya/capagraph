"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { TRUST_STATUS } from "@/lib/trust-status";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";
import { SUPPORTED_UI_LOCALES, type UiLocale } from "@/lib/i18n";
import CapagraphLogo from "@/components/CapagraphLogo";

export type ActiveTab = "matrix" | "planner" | "compare" | "vs" | "rfp" | "updates";

interface SiteNavProps {
  active: ActiveTab;
  rightSlot?: React.ReactNode;
}

/**
 * Capagraph v8.0 Ultra-Clean Floating Pill Navigation.
 * Desktop: Centered Deep Navy (#0F172A) rounded pill with Concept 1 mark, 6 tabs, verified dot, and 6-language selector.
 * Mobile (<= 900px): Single compact pill with animated 2-bar burger dropdown (Escape & outside-click accessible).
 */
export default function SiteNav({ active, rightSlot }: SiteNavProps) {
  const { uiLocale, setUiLocale, t } = useLocale();
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const trust = TRUST_STATUS;
  const mobileMenuId = useId();
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const tabs: { id: ActiveTab; href: string; label: string }[] = [
    { id: "matrix", href: "/", label: t.nav.matrix },
    { id: "planner", href: "/planner", label: t.nav.planner },
    {
      id: "compare",
      href: "/compare",
      label: `${t.nav.compare} (${trust.competitors})`,
    },
    {
      id: "vs",
      href: "/vs",
      label: uiLocale === "tr" ? "VS" : "VS",
    },
    {
      id: "rfp",
      href: "/rfp",
      label: "RFP",
    },
    { id: "updates", href: "/updates", label: t.nav.updates },
  ];

  return (
    <header className="v8-header-shell">
      <div
        ref={pillRef}
        onBlur={(event) => {
          if (menuOpen && !event.currentTarget.contains(event.relatedTarget)) {
            setMenuOpen(false);
          }
        }}
        className={`v8-pill-nav ${menuOpen ? "is-open" : ""}`}
      >
        <div className="v8-pill-left">
          <Link href="/" className="v8-brand" style={{ textDecoration: "none" }}>
            <CapagraphLogo size={24} variant="dark" />
            <span>Capagraph</span>
          </Link>
          <Link
            href="/updates"
            className="v8-verified-dot-link"
            title={`${t.nav.verified} · ${trust.lastVerifiedDateTr}`}
            aria-label={`${t.nav.verified} · ${trust.lastVerifiedDateTr}`}
          >
            <span className="v8-live-dot" aria-hidden="true" />
            <span className="v8-verified-date">{trust.lastVerifiedDateTr}</span>
          </Link>
        </div>

        <nav className="v8-pill-links" aria-label={t.nav.mainMenuAria}>
          {tabs.map((tab) =>
            tab.id === active ? (
              <span key={tab.id} className="v8-pill-link active" aria-current="page">
                {tab.label}
              </span>
            ) : (
              <Link
                key={tab.id}
                href={tab.href}
                className="v8-pill-link"
                style={{ textDecoration: "none" }}
              >
                {tab.label}
              </Link>
            )
          )}
        </nav>

        <div className="v8-pill-right">
          {rightSlot}
          <button
            type="button"
            className="v11-theme-toggle v11-cmdk-btn"
            onClick={() => window.dispatchEvent(new CustomEvent("capagraph:open-palette"))}
            aria-label={uiLocale === "tr" ? "Hızlı arama (Ctrl+K)" : "Quick search (Ctrl+K)"}
            title={uiLocale === "tr" ? "Hızlı arama (⌘K / Ctrl+K)" : "Quick search (⌘K / Ctrl+K)"}
          >
            <svg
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
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
          <button
            type="button"
            className="v11-theme-toggle"
            onClick={toggleTheme}
            aria-label={
              isDark
                ? uiLocale === "tr"
                  ? "Aydınlık temaya geç"
                  : "Switch to light mode"
                : uiLocale === "tr"
                ? "Karanlık temaya geç"
                : "Switch to dark mode"
            }
            title={
              isDark
                ? uiLocale === "tr"
                  ? "Aydınlık tema"
                  : "Light mode"
                : uiLocale === "tr"
                ? "Karanlık tema"
                : "Dark mode"
            }
          >
            {isDark ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="v11-theme-icon"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="v11-theme-icon"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
          <label className="v8-lang-wrap" aria-label={t.nav.languageAria}>
            <svg
              width="13"
              height="13"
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
              className="v8-lang-select"
              value={uiLocale}
              onChange={(e) => setUiLocale(e.target.value as UiLocale)}
              aria-label={t.nav.languageAria}
            >
              {SUPPORTED_UI_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.shortLabel}
                </option>
              ))}
            </select>
          </label>

          <button
            ref={burgerRef}
            type="button"
            className="v8-burger"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={menuOpen}
            aria-controls={mobileMenuId}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="v8-burger-bar" />
            <span className="v8-burger-bar" />
          </button>
        </div>

        {/* Mobile Floating Dropdown Menu */}
        <nav
          id={mobileMenuId}
          className="v8-mobile-dropdown"
          aria-label={t.nav.mainMenuAria}
          hidden={!menuOpen}
        >
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              href={tab.href}
              className={`v8-mobile-link ${tab.id === active ? "active" : ""}`}
              aria-current={tab.id === active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {tab.label}
            </Link>
          ))}
          <div className="v8-mobile-sep" />
          <Link
            href="/contact"
            className="v8-mobile-cta"
            onClick={() => setMenuOpen(false)}
          >
            {t.nav.contactNewsletter}
          </Link>
        </nav>
      </div>
    </header>
  );
}
