"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ClipboardCheck,
  Globe,
  Layers,
  Moon,
  Plug,
  Radar,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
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
 * Capagraph v12 Ultra-Clean Stitch Floating Pill Navigation.
 * Desktop: 4 concise primary tabs + 1 keyboard-accessible "Tools" dropdown (RFP, Stack, Roadmap, MCP, Trust).
 * Mobile (<= 900px): Single 48px pill with animated 2-bar burger dropdown (Escape & outside-click accessible).
 */
export default function SiteNav({ active, rightSlot }: SiteNavProps) {
  const { uiLocale, setUiLocale, t } = useLocale();
  const isTr = uiLocale === "tr";
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const trust = TRUST_STATUS;
  const mobileMenuId = useId();
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [toolsOpen, setToolsOpen] = useState<boolean>(false);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const toolsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen && !toolsOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (menuOpen && pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (toolsOpen && toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setToolsOpen(false);
        if (menuOpen) burgerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, toolsOpen]);

  const primaryTabs: { id: ActiveTab; href: string; label: string }[] = [
    { id: "matrix", href: "/", label: isTr ? "Matris" : "Matrix" },
    { id: "planner", href: "/planner", label: isTr ? "Planlayıcı" : "Planner" },
    {
      id: "compare",
      href: "/compare",
      label: isTr ? `Rakipler (${trust.competitors})` : `Vendors (${trust.competitors})`,
    },
    { id: "vs", href: "/vs", label: "VS" },
  ];

  const toolItems = [
    {
      id: "rfp",
      href: "/rfp",
      icon: ClipboardCheck,
      label: isTr ? "RFP / POC Skorlayıcı" : "RFP / POC Scoring",
      sub: isTr ? "İhale şartname & puanlama" : "Requirements & vendor scorecard",
    },
    {
      id: "stack",
      href: "/stack",
      icon: Layers,
      label: isTr ? "Stack Çakışma & Tasarruf" : "Stack Overlap & Savings",
      sub: isTr ? "M365 E3/E5 1Y & 3Y CFO özeti" : "1Y & 3Y M365 consolidation CFO brief",
    },
    {
      id: "updates",
      href: "/updates",
      icon: Radar,
      label: isTr ? "Canlı Roadmap & 620 SKU" : "Live Roadmap & 620 SKUs",
      sub: isTr ? "Resmi Microsoft değişim radarı" : "Official Microsoft change radar",
    },
    {
      id: "mcp",
      href: "/mcp",
      icon: Plug,
      label: isTr ? "MCP & AI Kurulumu" : "MCP & AI Setup",
      sub: isTr ? "Claude, Cursor & VS Code 1-tık" : "1-click Claude, Cursor & VS Code",
    },
    {
      id: "trust",
      href: "/trust",
      icon: ShieldCheck,
      label: isTr ? "Veri Şeffaflığı (Trust)" : "Data Transparency (Trust)",
      sub: isTr ? "Doğrulama & kaynak politikası" : "Verification & source policy",
    },
  ];

  const isToolsActive = active === "rfp" || active === "updates";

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
            <CapagraphLogo size={24} variant={isDark ? "dark" : "light"} />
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
          {primaryTabs.map((tab) =>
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

          {/* Compact Accessible Tools Dropdown */}
          <div ref={toolsRef} className="v12-tools-wrap">
            <button
              type="button"
              className={`v8-pill-link v12-tools-trigger ${isToolsActive ? "active" : ""}`}
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
            >
              <span>{isTr ? "Araçlar" : "Tools"}</span>
              <ChevronDown
                size={13}
                strokeWidth={2.2}
                style={{
                  transform: toolsOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 160ms var(--ease-spring)",
                }}
                aria-hidden="true"
              />
            </button>

            {toolsOpen && (
              <div className="v12-tools-popover" role="menu">
                {toolItems.map((item) => {
                  const Icon = item.icon;
                  const itemActive = item.id === active;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      role="menuitem"
                      className={`v12-tools-item ${itemActive ? "is-active" : ""}`}
                      onClick={() => setToolsOpen(false)}
                    >
                      <span className="v12-tools-icon" aria-hidden="true">
                        <Icon size={15} strokeWidth={1.9} />
                      </span>
                      <span className="v12-tools-copy">
                        <span className="v12-tools-title">{item.label}</span>
                        <span className="v12-tools-sub">{item.sub}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="v8-pill-right">
          {rightSlot}
          <button
            type="button"
            className="v11-theme-toggle v11-cmdk-btn"
            onClick={() => window.dispatchEvent(new CustomEvent("capagraph:open-palette"))}
            aria-label={isTr ? "Hızlı arama (Ctrl+K)" : "Quick search (Ctrl+K)"}
            title={isTr ? "Hızlı arama (⌘K / Ctrl+K)" : "Quick search (⌘K / Ctrl+K)"}
          >
            <Search size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="v11-theme-toggle"
            onClick={toggleTheme}
            aria-label={
              isDark
                ? isTr
                  ? "Aydınlık temaya geç"
                  : "Switch to light mode"
                : isTr
                ? "Karanlık temaya geç"
                : "Switch to dark mode"
            }
            title={
              isDark
                ? isTr
                  ? "Aydınlık tema"
                  : "Light mode"
                : isTr
                ? "Karanlık tema"
                : "Dark mode"
            }
          >
            {isDark ? (
              <Sun size={15} strokeWidth={1.8} className="v11-theme-icon" aria-hidden="true" />
            ) : (
              <Moon size={14} strokeWidth={1.8} className="v11-theme-icon" aria-hidden="true" />
            )}
          </button>
          <label className="v8-lang-wrap" aria-label={t.nav.languageAria}>
            <Globe size={13} strokeWidth={1.8} aria-hidden="true" />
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
          {primaryTabs.map((tab) => (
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
          {toolItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`v8-mobile-link ${item.id === active ? "active" : ""}`}
              aria-current={item.id === active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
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
