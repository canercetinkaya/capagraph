# Capagraph Design System & Clean Interface Constitution (`DESIGN.md`)

> Derived from Google Stitch (`stitch.google.com`) B2B design sessions and the 5-Module Frontend Clean Interface & Continuity Constitution. Bound to Capagraph's semantic CSS custom properties in [`src/app/globals.css`](src/app/globals.css). Companion to [`AGENTS.md`](AGENTS.md).

## Module 1 — Layout & Information Hierarchy
- **No boxes inside boxes:** Never nest bordered cards inside bordered cards or add redundant divider lines.
- **No explanatory UI clutter:** Avoid decorative taglines, redundant subtitles, or text that explains how the interface works.
- **Alignment & spacing over chrome:** Separate levels of hierarchy with whitespace, typographic weight, and grid alignment rather than extra borders.

## Module 2 — Visuals, Color & Whitespace (90 / 10 Discipline)
- **Overall reference:** Calm, high-trust enterprise B2B minimalism (Apple / Linear / Stripe Docs).
- **90 / 10 Color Ratio:** 90% of the canvas in neutral surfaces and ink; 10% in one primary accent color (`#004AC6` Light / `#2563EB` Dark) marking the core action or key telemetry.
- **Zero decorative slop:** No neon gradients, saturated rainbow backgrounds, complex multi-layered drop shadows, or continuous spinners on static data surfaces.
- **Weight & lightness contrast:** Headings bolder and darker (`700–800`, `--ink-primary`); body copy lighter and calmer (`400–500`, `--ink-secondary` / `--ink-muted`).
- **Generous whitespace:** Prefer breathing room over dense packing; leave space empty rather than filling every pixel.

| Role | Light Token (`:root`) | Dark Token (`html[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `--bg-canvas` (`#FAF8FF`) | `#11131B` | Page backdrop |
| Elevated Card | `--bg-surface` (`#FFFFFF`) | `#191B23` | Panels, Bento cards, Directory cards |
| Subtle Surface | `--bg-subtle` (`#F3F3FE`) | `#1D1F27` | Inputs, mini KPI tiles, table headers |
| Primary Ink | `--ink-primary` (`#191B23`) | `#E1E2ED` | Headings, primary values |
| Secondary Ink | `--ink-secondary` (`#434655`) | `#C3C6D7` | Body copy, descriptions |
| Muted Ink | `--ink-muted` (`#64748B`) | `#8B949E` | Labels, metadata, footnotes |
| Primary Accent | `--accent-primary` (`#004AC6`) | `#2563EB` | Active bars, primary links, focus rings |
| Included / Savings | `--emerald-bg` / `--emerald-ink` | Dark emerald layered pair | Included entitlements, TCO reduction badges |
| Partial / Caution | `--amber-bg` / `--amber-ink` | Dark amber layered pair | Partial coverage, complementary backup |

## Module 3 — Typography, 4px Grid & Uniform Icons
- **Fonts (Capagraph Stitch Stack — Zero Extra Dependencies):**
  - Display / Headings: `Instrument Sans` (`var(--font-display)`, `-0.02em` tracking, `600–700` weight).
  - Body / UI: `Red Hat Text` (`var(--font-sans)`, `14px–16px`, `400–500` weight).
  - Technical Metrics: `Red Hat Mono` (`var(--font-mono)`) + `.v12-tabular` (`font-variant-numeric: tabular-nums`) strictly for SKU IDs, prices, seat counts, and percentages.
- **4px Spacing Grid:** All new padding, margin, and gap values use whole multiples of `4px` (`4, 8, 12, 16, 24, 32px`).
- **Concentric Corner Radii:** `8px`–`24px` scaled by component size; nested elements obey `innerRadius = outerRadius - padding` (e.g., `14px` popover − `6px` padding = `8px` item radius).
- **Icons (`lucide-react` — Zero Extra Dependencies):** Crisp `1.5px–1.9px` stroke inside uniform square frames (`24×24px` or `28×28px`) so rows share one optical centerline.

## Module 4 — Interaction, Desktop Menus & Continuous Transitions
- **Controls by intent:** Keep secondary row/card utility actions calm by default and reveal them on `:hover` / `:focus-within` (always accessible on touch `@media (hover: none)`).
- **Desktop Multi-Level Menus (`SiteNav`):** Implement open-intent delay (`70ms`), close delay (`160ms`), and geometric **Safe Triangle** protection so diagonal movement from a parent tab to its open dropdown never triggers neighboring tabs.
- **Continuous Motion (GPU `transform` / `opacity` only):**
  - Curve: `cubic-bezier(0.32, 0.72, 0, 1)` (interruptible CSS transitions & vanilla FLIP; zero layout-property animations).
  - Timing: Desktop `175–260ms` (keyboard `175ms`), Mobile `360–400ms`, list stagger `25ms`.
  - Accessibility: Full focus transfer on open & return to trigger on close; `@media (prefers-reduced-motion: reduce)` removes all `transform` movement/scaling and preserves a `150ms` `opacity` fade.
  - Static exemptions: Window `resize` and responsive breakpoint switches never animate.

## Module 5 — Browser Render Acceptance
- **Real rendered output is the standard:** Never sign off on CSS values from code alone.
- Every visual or interaction change MUST be verified in a real headless browser (Playwright against `node .next/standalone/server.js`) across:
  - Desktop `1440×900` & Mobile `390×844` (`0px` horizontal overflow, `48px` mobile pill bar)
  - Light & Dark themes
  - `prefers-reduced-motion: reduce`
  - Keyboard focus loops, rapid clicks/interruption, and `0` console/page errors.

## Module 6 — Typography Constitution (CI-Enforced)
- **3 Canonical Font Tokens Only (`src/app/layout.tsx`):**
  - Body, navigation, buttons, inputs, and cards: **`Instrument Sans`** (`--font-sans`)
  - Headings (`h1–h6`): **`Red Hat Text`** (`--font-display`)
  - SKU String IDs, GUIDs, percentages, and tabular numbers: **`Red Hat Mono`** (`--font-mono`)
- **Mandatory Control Inheritance:** `src/app/globals.css` MUST preserve `button, input, select, textarea { font-family: inherit; }` so interactive cards and form controls never fall back to OS Arial/Helvetica.
- **Zero Rogue Fonts:** Never hardcode `Arial`, `Helvetica`, `Inter`, `Roboto`, `Poppins`, `Geist`, or `IBM Plex` inside `src/components/*.tsx` (enforced automatically by `scripts/compliance_ci_gate.py`).

