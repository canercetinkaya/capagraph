# Capagraph Design System (`DESIGN.md`)

> Derived from Google Stitch (`stitch.google.com`) B2B design sessions and bound to Capagraph's semantic CSS custom properties in [`src/app/globals.css`](src/app/globals.css). Companion to [`AGENTS.md`](AGENTS.md).

## 1. Visual Aesthetic & Principles
- **Tone:** Calm, high-trust enterprise B2B (Linear / Stripe Docs / Vercel craft).
- **Surface Clarity:** 1px crisp borders (`--border-subtle`), generous breathing room, `font-variant-numeric: tabular-nums` on every financial, seat, and percentage column.
- **Zero Slop:** No decorative neon gradients, no continuous spinners on static surfaces, no fabricated vendor prices or unverified claims.

## 2. Color & Surface Tokens (Light / Dark Parity)
| Role | Light Token (`:root`) | Dark Token (`html[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `--bg-canvas` (`#F8FAFC`) | `#0B1120` | Page backdrop |
| Elevated Card | `--bg-surface` (`#FFFFFF`) | `#111827` | Panels, Bento cards, Directory cards |
| Subtle Surface | `--bg-subtle` (`#F1F5F9`) | `#1E293B` | Inputs, mini KPI tiles, table headers |
| Primary Ink | `--ink-primary` (`#0F172A`) | `#F8FAFC` | Headings, primary values |
| Secondary Ink | `--ink-secondary` (`#334155`) | `#CBD5E1` | Body copy, descriptions |
| Muted Ink | `--ink-muted` (`#64748B`) | `#94A3B8` | Labels, metadata, footnotes |
| Primary Accent | `--accent-primary` (`#2563EB`) | `#60A5FA` | Active bars, primary links, focus rings |
| Included / Savings | `--emerald-bg` / `--emerald-ink` | Dark emerald layered pair | Included entitlements, TCO reduction badges |
| Partial / Caution | `--amber-bg` / `--amber-ink` | Dark amber layered pair | Partial coverage, complementary backup |

## 3. Typography Scale
- **Display / Headline:** Clean sans-serif (`-0.02em` to `-0.03em` tracking, `700–800` weight).
- **Tabular Metrics:** Always apply `font-variant-numeric: tabular-nums` (`.v12-tabular`) to prices, seat counts, percentages, and counts.
- **Technical Identifiers:** Monospace (`var(--font-mono)`) strictly for SKU String IDs, percentages, and currency figures — never cluttering primary matrix titles.

## 4. Layout Patterns (Standardized Across Capagraph)
1. **Top Single-Row Pill Nav (`SiteNav`):** Sticky single-row floating pill (`48px` locked on mobile `390×844`, `0px` horizontal overflow), theme toggle + `⌘K` command palette.
2. **2-Column Bento + Sticky CFO Scorecard (`/stack`, `/planner`):** `7fr / 5fr` desktop grid (`.v12-bento-grid`), right column sticky (`top: 84px`), collapses cleanly to 1 column at `<= 960px`.
3. **3-Column Vendor Directory (`/compare`):** `3`-col desktop / `2`-col tablet / `1`-col mobile `.v12-dir-grid` with 1px-bordered cards, relationship badge, 2-line summary, and verified M365 coverage progress bar.
4. **Right-Anchored AI Guide Drawer (`CapagraphGuideWidget`):** Slide-over drawer (`max-width: 440px`, `100dvh`), subtle scrim, dark obsidian header with live catalog telemetry, quick prompt chips, and `Escape` dismissal.
5. **Accessible Evidence Popover (`EvidencePopover`):** Viewport-clamped dialog popover (`Escape` + outside click), replacing row-jumping inline disclosures.

## 5. Motion & Interaction Rules
- **State Change:** `120ms ease-out` (pills, hover borders, toggles).
- **Panel / Bar / Drawer:** `200ms–220ms` using `--ease-spring` (`cubic-bezier(0.22, 1, 0.36, 1)`), animating `transform`, `opacity`, or bar `width` only.
- **Feedback:** Every copy/export/PDF action triggers `showToast(...)` via `src/lib/toast.ts`.
