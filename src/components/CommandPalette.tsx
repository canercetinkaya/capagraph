"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  type CapabilityCategory,
} from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { CATEGORY_SEO_SLUGS } from "@/lib/seo-hubs";
import { useLocale } from "@/components/LocaleProvider";

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  sub: string;
  href: string;
  keywords: string;
}

export default function CommandPalette() {
  const pathname = usePathname();
  const router = useRouter();
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";
  const isEmbed = pathname?.startsWith("/embed") ?? false;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEmbed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("capagraph:open-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("capagraph:open-palette", onCustomOpen);
    };
  }, [isEmbed]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const productCount = COMPETITOR_PRODUCTS.length;
    const categoryKeys = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
    const capabilityCount = CAPABILITIES.length;

    const tools: PaletteItem[] = [
      {
        id: "tool-matrix",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "Yetenek & Lisans Matrisi" : "M365 Capability Matrix",
        sub: "/",
        href: "/",
        keywords: "matrix matris m365 e3 e5 f3 bp add-on",
      },
      {
        id: "tool-stack",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "Güvenlik Stack Çakışma & Tasarruf Sihirbazı" : "Security Stack Overlap & Savings Wizard",
        sub: "/stack",
        href: "/stack",
        keywords: "stack overlap çakışma tasarruf savings e3 e5 crowdstrike proofpoint veeam",
      },
      {
        id: "tool-vs",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "Yan Yana Karşılaştırma Stüdyosu (VS)" : "Head-to-Head Vendor Studio (VS)",
        sub: "/vs",
        href: "/vs",
        keywords: "vs versus yan yana kıyasla compare",
      },
      {
        id: "tool-rfp",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "RFP / POC Gereksinim & Skorlayıcı" : "Enterprise RFP / POC Builder",
        sub: "/rfp",
        href: "/rfp",
        keywords: "rfp poc ihale scorecard puanlama",
      },
      {
        id: "tool-planner",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "Lisans Planlayıcı & 3 Yıllık CFO TCO" : "MILP License Planner & 3Y TCO",
        sub: "/planner",
        href: "/planner",
        keywords: "planner tco milp persona csv graph spe_f1",
      },
      {
        id: "tool-updates",
        group: isTr ? "Araçlar" : "Tools",
        label: isTr ? "Canlı Değişim Radarı, 620 SKU & Roadmap" : "Live Change Radar, 620 SKUs & Roadmap",
        sub: "/updates",
        href: "/updates",
        keywords: "updates roadmap sku spe_f1 spe_e5 changes",
      },
      {
        id: "tool-mcp",
        group: isTr ? "AI & Entegrasyon" : "AI & Integrations",
        label: isTr ? "1-Tık MCP Sunucu Kurulumu (Claude / Cursor)" : "1-Click MCP Server Setup (Claude / Cursor)",
        sub: "/mcp",
        href: "/mcp",
        keywords: "mcp claude cursor vscode json-rpc api",
      },
      {
        id: "tool-trust",
        group: isTr ? "AI & Entegrasyon" : "AI & Integrations",
        label: isTr ? "Veri Şeffaflığı & Doğrulama Metodolojisi" : "Data Transparency & Trust Center",
        sub: "/trust",
        href: "/trust",
        keywords: "trust methodology şeffaflık doğrulama robots compliance",
      },
    ];

    const products: PaletteItem[] = COMPETITOR_PRODUCTS.map((c) => ({
      id: `prod-${c.id}`,
      group: isTr ? `Ürün Karşılaştırmaları (${productCount})` : `Vendor Comparisons (${productCount})`,
      label: c.productName,
      sub: `${c.vendor} · ${CATEGORY_LABELS[c.category][dataLocale]}`,
      href: `/compare/${getComparisonSlug(c)}`,
      keywords: `${c.id} ${c.vendor} ${c.productName} ${CATEGORY_LABELS[c.category].en} ${CATEGORY_LABELS[c.category].tr}`,
    }));

    const categories: PaletteItem[] = categoryKeys.map((cat) => ({
      id: `cat-${cat}`,
      group: isTr ? `Kategoriler (${categoryKeys.length})` : `Categories (${categoryKeys.length})`,
      label: CATEGORY_LABELS[cat][dataLocale],
      sub: `/compare/category/${CATEGORY_SEO_SLUGS[cat]}`,
      href: `/compare/category/${CATEGORY_SEO_SLUGS[cat]}`,
      keywords: `${cat} ${CATEGORY_LABELS[cat].en} ${CATEGORY_LABELS[cat].tr}`,
    }));

    const caps: PaletteItem[] = CAPABILITIES.map((cap) => ({
      id: `cap-${cap.id}`,
      group: isTr ? `M365 Yetenek Rehberleri (${capabilityCount})` : `M365 Capability Guides (${capabilityCount})`,
      label: cap.name[dataLocale],
      sub: `/capabilities/${cap.id}`,
      href: `/capabilities/${cap.id}`,
      keywords: `${cap.id} ${cap.name.en} ${cap.name.tr}`,
    }));

    return [...tools, ...products, ...categories, ...caps];
  }, [dataLocale, isTr]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const hay = `${item.label} ${item.sub} ${item.keywords}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 16);
  }, [allItems, query]);

  const clampedIdx = filtered.length > 0 ? Math.min(activeIdx, filtered.length - 1) : 0;

  const navigateTo = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  if (isEmbed || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isTr ? "Hızlı Komut Paleti" : "Quick Command Palette"}
      onClick={() => setOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9998,
        background: "rgba(9, 13, 22, 0.56)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "min(12vh, 96px) 1rem 1rem",
      }}
    >
      <div
        className="panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(620px, 100%)",
          maxHeight: "min(520px, 76vh)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "var(--shadow-lg)",
          padding: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            padding: "0.75rem 0.95rem",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <Search size={15} strokeWidth={2} style={{ color: "var(--ink-muted)", flexShrink: 0 }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && filtered[clampedIdx]) {
                e.preventDefault();
                navigateTo(filtered[clampedIdx].href);
              }
            }}
            placeholder={
              isTr
                ? `Ürün (${COMPETITOR_PRODUCTS.length}), yetenek (${CAPABILITIES.length}), kategori veya araç ara (CrowdStrike, DLP, MCP, Stack)...`
                : `Search ${COMPETITOR_PRODUCTS.length} products, ${CAPABILITIES.length} capabilities, or tools (CrowdStrike, DLP, MCP, Stack)...`
            }
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              color: "var(--ink-primary)",
              fontSize: "0.9rem",
              outline: "none",
            }}
          />
          <kbd
            style={{
              fontSize: "0.68rem",
              padding: "0.14rem 0.42rem",
              borderRadius: "6px",
              border: "1px solid var(--border-subtle)",
              color: "var(--ink-muted)",
              background: "var(--bg-subtle)",
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ overflowY: "auto", padding: "0.45rem" }}>
          {filtered.length === 0 ? (
            <div style={{ padding: "1.4rem", textAlign: "center", color: "var(--ink-muted)", fontSize: "0.84rem" }}>
              {isTr ? "Eşleşen sonuç bulunamadı." : "No matching results."}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === clampedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => navigateTo(item.href)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.55rem 0.72rem",
                    borderRadius: "8px",
                    border: "none",
                    cursor: "pointer",
                    background: active ? "var(--accent-soft)" : "transparent",
                    color: "var(--ink-primary)",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize: "0.73rem", color: "var(--ink-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.sub}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      fontSize: "0.68rem",
                      fontWeight: 600,
                      color: active ? "var(--accent-ink)" : "var(--ink-muted)",
                    }}
                  >
                    <span>{item.group}</span>
                    <CornerDownLeft size={11} strokeWidth={2} aria-hidden="true" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
