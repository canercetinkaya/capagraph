<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Capagraph Engineering, Data & Design Constitution

Every agent working in this repository MUST enforce the following platform invariants before committing or pushing to `main`:

### 1. Zero-Hallucination & Source Compliance
- Never fabricate competitor feature claims, pricing, or unverified M365 rules.
- Every vendor citation must be a live, publisher-accessible `https://` URL registered in `config/source_policy_registry.json`.
- Never bypass `robots.txt`, WAFs, CAPTCHAs, or publisher access controls.

### 2. Catalog, Scope & Ontology Invariants (CI-Enforced)
- **100% Product Scope Coverage:** Every product in `COMPETITOR_PRODUCTS` (`src/data/catalog.ts`) MUST have an explicit domain scope (`groups` and/or `leaves`) in `config/product_scope.json`.
- **100% Ontology Binding:** Every sub-feature in `ALL_SUB_FEATURES` (`src/data/subfeatures.ts` + `subfeatures.generated.ts`) MUST carry a valid `ontologyId`.
- **No Hardcoded Drift Counts:** Always derive vendor and capability totals dynamically from `COMPETITOR_PRODUCTS.length` and `ALL_SUB_FEATURES.length`.

### 3. Design System & Accessibility (Capagraph v11)
- **Zero Unnecessary Dependencies:** Keep `package.json` lean; build UI enhancements with semantic CSS custom properties in `src/app/globals.css`.
- **Dark Mode Parity:** Every new surface, badge, table, or popover MUST use semantic tokens (`--bg-surface`, `--bg-elevated`, `--ink-primary`, `--border-subtle`) and look crisp under both light and `html[data-theme="dark"]`.
- **Mobile Lock:** Maintain `0px` horizontal overflow at `390×844` viewport and single-row `48px` mobile nav pill.
- **Typography Lock (CI-Enforced):** Use ONLY the 3 canonical font tokens loaded in `src/app/layout.tsx`: `Instrument Sans` (`--font-sans`) for body & controls, `Red Hat Text` (`--font-display`) for `h1–h6` headings, and `Red Hat Mono` (`--font-mono`) for SKU codes, GUIDs & tabular metrics. Preserve the global `button, input, select, textarea { font-family: inherit; }` reset in `src/app/globals.css` and NEVER hardcode rogue font families (`Arial`, `Inter`, `Roboto`, `Poppins`, `Geist`, `IBM Plex`) inside `src/components/`.
- **No Raw Developer Clutter:** Do not display raw `servicePlanCode` or `CSV` provenance badges inline on primary matrix titles (use hover tooltips or collapsed disclosures).
- **Calm Copy & No Numeric Clutter:** Never put decorative count badges or boastful claims (`Yetenek Matrisi (224)`, `Rakipler (147)`, `620 Resmi SKU`, `Zero-Hallucination`) in navigation links, tab labels, search placeholders, buttons, or footers across any locale (`en`, `tr`, `de`, `fr`, `es`, `pt`). Keep labels clean and reserve counts for contextual filter results and the `/trust` audit surface.

### 4. Motion & Craft Discipline (Emil Kowalski / Impeccable / Taste)
- **Fast, Purposeful Interactions:** Keep UI transitions between `150ms–250ms` using `--ease-spring` (`cubic-bezier(0.22, 1, 0.36, 1)`) and animate GPU-composited `transform` / `opacity` only.
- **No Decorative AI Slop:** Never add purple neon gradients, fake testimonials, blinking dots disconnected from real telemetry, or continuous spinning loops on B2B data surfaces.
- **Action Feedback:** Trigger `showToast(...)` (`src/lib/toast.ts`) for copy/export actions so users get calm, immediate confirmation without jarring alerts.

### 5. Mandatory Pre-Push Verification Checklist
- [ ] `npm run check:compliance` passes (0 policy/scope/ontology violations)
- [ ] `npx tsc --noEmit && npm run lint && npm run build` passes with 0 errors
- [ ] Never stage or commit `.agents/` scratch directories or secrets
- [ ] For major layout/theme changes, run `python3 scripts/verify_ui_playwright.py` against a local build

