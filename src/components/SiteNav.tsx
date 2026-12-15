"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ClipboardCheck,
  Globe,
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
type NavGroupId = "matrix" | "planner" | "vendors" | "tools";

interface SiteNavProps {
  active: ActiveTab;
  rightSlot?: React.ReactNode;
}

interface DropdownItem {
  id: string;
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  label: string;
  sub: string;
  isActive?: boolean;
}

interface NavGroup {
  id: NavGroupId;
  label: string;
  href?: string;
  isActive: boolean;
  align?: "left" | "right";
  items: DropdownItem[];
}

/**
 * Safe Triangle geometry test (2D cross-product sign check):
 * Returns true if point P lies inside triangle (A, B, C).
 */
function pointInTriangle(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number
): boolean {
  const sign = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) =>
    (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = sign(px, py, ax, ay, bx, by);
  const d2 = sign(px, py, bx, by, cx, cy);
  const d3 = sign(px, py, cx, cy, ax, ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/**
 * Capagraph v12 Hover + Click Mega-Dropdown Pill Navigation.
 * Desktop: 4 concise groups (Matrix, Planner, Vendors, Tools) with open/close delays & Safe Triangle.
 * Mobile (<= 860px): Single 48px pill with grouped burger drawer (Escape & outside-click accessible).
 */
export default function SiteNav({ active, rightSlot }: SiteNavProps) {
  const { uiLocale, setUiLocale, t } = useLocale();
  const isTr = uiLocale === "tr";
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const trust = TRUST_STATUS;
  const mobileMenuId = useId();

  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [openGroup, setOpenGroup] = useState<NavGroupId | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRefs = useRef<Partial<Record<NavGroupId, HTMLDivElement | null>>>({});
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelScheduledTimers = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };

  const handleGroupEnter = (id: NavGroupId, e?: React.MouseEvent) => {
    cancelScheduledTimers();
    if (openGroup === id) return;

    // Safe Triangle check when moving diagonally from current tab toward its open submenu
    if (openGroup && e && lastPointerRef.current) {
      const pop = popoverRefs.current[openGroup];
      if (pop) {
        const rect = pop.getBoundingClientRect();
        const prev = lastPointerRef.current;
        const movingTowardSubmenu = pointInTriangle(
          e.clientX,
          e.clientY,
          prev.x,
          prev.y,
          rect.left - 12,
          rect.top,
          rect.right + 12,
          rect.top
        );
        if (movingTowardSubmenu) {
          openTimerRef.current = window.setTimeout(() => {
            setOpenGroup(id);
          }, 200);
          return;
        }
      }
      setOpenGroup(id);
      return;
    }

    // Calm 70ms open-intent delay when opening from rest so casual cursor brushes don't flash
    openTimerRef.current = window.setTimeout(() => {
      setOpenGroup(id);
    }, 70);
  };

  const handleGroupLeave = () => {
    cancelScheduledTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenGroup(null);
    }, 160);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen && !openGroup) return;
    function onPointerDown(e: PointerEvent) {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setOpenGroup(null);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setOpenGroup(null);
        if (menuOpen) burgerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, openGroup]);

  const navGroups: NavGroup[] = [
    {
      id: "matrix",
      label: isTr ? "Matris" : "Matrix",
      href: "/",
      isActive: active === "matrix",
      align: "left",
      items: [],
    },
    {
      id: "planner",
      label: isTr ? "Planlayıcı" : "Planner",
      href: "/planner",
      isActive: active === "planner",
      align: "left",
      items: [],
    },
    {
      id: "vendors",
      label: isTr ? "Rakipler" : "Vendors",
      href: "/compare",
      isActive: active === "compare" || active === "vs",
      align: "left",
      items: [],
    },
    {
      id: "tools",
      label: isTr ? "Araçlar" : "Tools",
      isActive: active === "rfp" || active === "updates",
      align: "right",
      items: [
        {
          id: "tools-rfp",
          href: "/rfp",
          icon: ClipboardCheck,
          label: isTr ? "RFP / POC İhale Skorlayıcı" : "RFP / POC Scoring Builder",
          sub: isTr ? "Zorunlu şartları seç, otomatik puanla" : "Weighted requirements & Top-6 chart",
          isActive: active === "rfp",
        },
        {
          id: "tools-updates",
          href: "/updates",
          icon: Radar,
          label: isTr ? "Roadmap & Resmî SKU Kataloğu" : "Roadmap & Official SKUs",
          sub: isTr ? "Resmi Microsoft değişim radarı" : "Official Microsoft change radar",
          isActive: active === "updates",
        },
        {
          id: "tools-mcp",
          href: "/mcp",
          icon: Plug,
          label: isTr ? "MCP & AI Kurulumu" : "MCP & AI Setup",
          sub: isTr ? "Claude, Cursor & VS Code 1-tık" : "1-click Claude, Cursor & VS Code",
        },
        {
          id: "tools-trust",
          href: "/trust",
          icon: ShieldCheck,
          label: isTr ? "Veri Şeffaflığı (Trust)" : "Data Transparency (Trust)",
          sub: isTr ? "Resmî kaynak yöntemi ve doğrulama" : "Official source methodology & telemetry",
        },
      ],
    },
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

        <nav
          className="v8-pill-links"
          aria-label={t.nav.mainMenuAria}
          onMouseMove={(e) => {
            lastPointerRef.current = { x: e.clientX, y: e.clientY };
          }}
        >
          {navGroups.map((grp) => {
            if (grp.items.length === 0 && grp.href) {
              return (
                <Link
                  key={grp.id}
                  href={grp.href}
                  className={`v8-pill-link ${grp.isActive ? "active" : ""}`}
                  style={{ textDecoration: "none" }}
                  aria-current={grp.isActive ? "page" : undefined}
                  onMouseEnter={() => {
                    cancelScheduledTimers();
                    setOpenGroup(null);
                  }}
                  onClick={() => setOpenGroup(null)}
                >
                  {grp.label}
                </Link>
              );
            }
            const isOpen = openGroup === grp.id;
            return (
              <div
                key={grp.id}
                className="v12-tools-wrap"
                onMouseEnter={(e) => handleGroupEnter(grp.id, e)}
                onMouseLeave={handleGroupLeave}
              >
                {grp.href ? (
                  <Link
                    href={grp.href}
                    className={`v8-pill-link v12-tools-trigger ${grp.isActive ? "active" : ""}`}
                    style={{ textDecoration: "none" }}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => setOpenGroup(null)}
                  >
                    <span>{grp.label}</span>
                    <ChevronDown
                      size={13}
                      strokeWidth={2.2}
                      style={{
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 160ms var(--ease-spring)",
                      }}
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={`v8-pill-link v12-tools-trigger ${grp.isActive ? "active" : ""}`}
                    onClick={() => {
                      cancelScheduledTimers();
                      setOpenGroup((cur) => (cur === grp.id ? null : grp.id));
                    }}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                  >
                    <span>{grp.label}</span>
                    <ChevronDown
                      size={13}
                      strokeWidth={2.2}
                      style={{
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 160ms var(--ease-spring)",
                      }}
                      aria-hidden="true"
                    />
                  </button>
                )}

                <div
                  ref={(node) => {
                    popoverRefs.current[grp.id] = node;
                  }}
                  className={`v12-tools-popover ${grp.align === "left" ? "is-left" : ""} ${isOpen ? "is-open" : ""}`}
                  role="menu"
                  aria-hidden={!isOpen}
                  inert={!isOpen || undefined}
                  onMouseEnter={cancelScheduledTimers}
                  onMouseLeave={handleGroupLeave}
                >
                  {grp.items.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        role="menuitem"
                        tabIndex={isOpen ? 0 : -1}
                        className={`v12-tools-item ${item.isActive ? "is-active" : ""}`}
                        style={{ "--item-idx": idx } as React.CSSProperties}
                        onClick={() => setOpenGroup(null)}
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
              </div>
            );
          })}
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
          className={`v8-mobile-dropdown ${menuOpen ? "is-open" : ""}`}
          aria-label={t.nav.mainMenuAria}
          aria-hidden={!menuOpen}
          inert={!menuOpen || undefined}
        >
          {navGroups.map((grp, gIdx) => (
            <React.Fragment key={grp.id}>
              {gIdx > 0 && grp.items.length > 0 && <div className="v8-mobile-sep" />}
              {grp.items.length === 0 && grp.href ? (
                <Link
                  href={grp.href}
                  className={`v8-mobile-link ${grp.isActive ? "active" : ""}`}
                  aria-current={grp.isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {grp.label}
                </Link>
              ) : (
                <>
                  <div
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "var(--ink-muted)",
                      padding: "0.3rem 0.65rem 0.15rem",
                    }}
                  >
                    {grp.label}
                  </div>
                  {grp.items.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`v8-mobile-link ${item.isActive ? "active" : ""}`}
                      aria-current={item.isActive ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </>
              )}
            </React.Fragment>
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
