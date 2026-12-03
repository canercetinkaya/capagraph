# Capagraph — Complete Project Handoff & Architecture Brief (Codex Edition)

> **Last Updated:** 2026-12-03  
> **HEAD Commit:** `4b956e3` (`main`)  
> **Live Production:** https://capagraph.com (Cloudflare Free proxy `Full (Strict)` → Azure Container Apps)  
> **GitHub Repository:** `canercetinkaya/capagraph` (branch: `main`)  
> **Current Architecture:** `v12` — Enterprise Capability Graph, Motion Craft, Pro/Partner Hub, Multi-Jurisdiction Compliance & TimesFM 2.5 Time-Series Pipeline  
> **Health Endpoint:** `https://capagraph.com/api/health`

---

## 1. Executive Summary

**Capagraph** is a zero-hallucination, source-verified **Enterprise Capability Graph & Microsoft 365 Licensing Decision Platform**. It compares Microsoft 365 plans (`16` core plans + `54` official add-on/step-up SKUs across Commercial, EEA, and Education regimes) against **`80` enterprise software products** across **`200+` atomic capabilities** (dynamically derived from `COMPETITOR_PRODUCTS.length` and `ALL_SUB_FEATURES.length` — never hardcode counts), backed by:

- **Exact MILP License Optimizer** (`src/lib/milp-solver.ts`, `src/lib/optimizer.ts`) — multi-persona seat allocation with EA cliff protection (`25/25` verification suite passing).
- **Official Microsoft Catalog & Live Roadmap** — `620` official Microsoft SKUs, `796` Service Plans, and `2,432` live Microsoft 365 Roadmap items synced via GitHub Actions.
- **Zero-Hallucination Evidence Engine** — `1,343` verified claims across `80/80` products (`0` zero-claim products, `871` discovered official docs, `7` curated 2024–2026 official PDF datasheets, 12-month + `current_year - 2` PDF freshness cutoff).
- **Decision & Export Workbench** — `/planner` (3Y TCO with custom EA/CSP `%` discount, white-label PDF, client-side PII-shielded Tenant CSV Audit), `/vs` (2–3 vendor head-to-head studio + SEO/GEO JSON-LD), `/rfp` (RFP scorecard + white-label PDF/CSV), `/stack` (overlap wizard), `/trust` (live telemetry), `/mcp` (Model Context Protocol endpoint), `/pro` (Early Access, Verified Partner & deterministic Partner Concierge).
- **Multi-Jurisdiction Compliance & EU AI Act Art. 50** — `config/legal_jurisdictions.json` (`TR`, `EU_EEA`, `UK`, `US`, `JP`, `BR`, `MENA_AE`), `/privacy`, `/terms`, `/legal`, unified global `SiteFooter`, form consent checkboxes, client-side CSV email/UPN PII blocker, and `X-AI-Generated` / `aiDisclosure` API headers.
- **Offline TimesFM 2.5 (Apache-2.0) Forecasting Pipeline** — Daily time-series collector (`scripts/record_daily_timeseries.py`) + offline CPU batch worker (`scripts/timesfm_forecast_worker.py`) with strict 21-day cold-start guard (`MIN_HISTORY_POINTS = 21`) and `probabilistic_forecast` tagging.

---

## 2. Recent Major Milestones (Nov 27 → Dec 3, 2026)

| Area | Key Commits | What Was Shipped |
| :--- | :--- | :--- |
| **UX & Motion Craft (`v12`)** | `38ca2d5`, `d4ed1ea`, `cc39aca`, `fcb47ce` | 4 hover+click Mega-Dropdowns with geometric **Safe Triangle** (`pointInTriangle`), zero-re-render FLIP sliding pill (`src/hooks/useSlidingPill.ts`), 80-card FLIP grid on `/compare`, Controls-by-Intent, swipe-right AI Guide drawer, `⌘K` Command Palette, `DESIGN.md` 5-Module Constitution. |
| **Browser Render & Link Audit** | `55b3324`, `6e7689e`, `b0e0488`, `4b956e3` | Full Playwright PNG audit across all routes; fixed quote clipping, nested boxes, `/vs` duplicate status icons, `/rfp` Y-axis label collisions, mobile `390×844` overflow (`0px`), 2 broken category links (`20/20` HTTP 200), removed legacy duplicate workbench footer & unified `SiteFooter.tsx`. |
| **Azure ACR Fix** | `89c1771` | Permanently fixed Docker Hub `toomanyrequests` in `Dockerfile` by switching to `FROM public.ecr.aws/docker/library/node:22-alpine AS base` shared across `deps`, `builder`, and `runner`. |
| **Evidence Coverage Upgrade (`34% → 46%+`)** | `8beb6b8`, `570a8a8`, `2bf9f6b`, `4d141a5`, `08f9370`, `5accf61` | Raised `DOCUMENT_BUDGET` `10K → 24K`, `EXTRACTION_VERSION` `3 → 4`, gap-first round-robin & unverified-node focus, sitemap discovery `16/product`, upgraded 8 open vendor URLs, added **12-month + `current_year - 2` PDF freshness guard**, added `config/curated_datasheets.json` (7 verified 2024–2026 official PDFs). |
| **Growth, TimesFM & Pro/Partner Hub** | `eb7f360`, `0429a50`, `60f0e2c`, `e0edebc`, `5f3b777`, `0d376c3`, `6ba6af1` | Added `GROWTH_STRATEGY.md`, `daily_ecosystem_metrics` SQL table, `scripts/record_daily_timeseries.py`, `scripts/timesfm_forecast_worker.py`, `/vs` `ItemList` + `FAQPage` JSON-LD, `/pro` hub + deterministic `PartnerConciergePanel`, custom EA/CSP `%` discount + white-label `preparedFor`/`preparedBy` PDF fields (100% browser-only with local privacy notice), and AI Guide Rule #7 commercial guardrail. |
| **Multi-Jurisdiction Legal & EU AI Act Art. 50** | `85c584a` | Added `config/legal_jurisdictions.json` (7 jurisdictions), `/privacy`, `/terms`, `/legal`, global `SiteFooter`, client-side email/UPN PII blocker in `TenantCsvAuditPanel.tsx`, KVKK/GDPR consent checkboxes across `/contact`, `/pro`, and Newsletter, `X-AI-Generated: true` + `aiDisclosure` on `/api/guide-chat`, deterministic provenance on `/api/advisor`, non-binding PDF/TCO disclaimers, and automated CI gates in `scripts/compliance_ci_gate.py`. |

---

## 3. Immediate Codex Priority Queue (Start Here!)

### Priority 1 (Operational Blocker): Fix 60m Timeout in `capagraph-autonomous-agents.yml`
- **Observed Fact:** Even after lowering `CAPAGRAPH_MAX_EXTRACTIONS` from `140` → `85`, both `#46988954914` (`workflow_dispatch`) and `#47017474416` (`03:15 UTC` schedule) timed out at `1h0m18s` and were cancelled **before** committing `db/autonomous_verified_facts.json` or `db/ecosystem_timeseries.json`.
- **Why It Matters:** Our 7 newly curated official PDFs (`config/curated_datasheets.json`) and daily time-series snapshots are not landing on `main` when the orchestrator exceeds 60m.
- **Concrete Fix for Codex:**
  1. Inspect logs of `#46988954914` / `#47017474416` (`gh run view 47017474416 --log`) to pinpoint which stage is burning the 60m (likely Gemini `429` backoff loops, slow PDF downloads, or sitemap discovery across 80 products).
  2. Add a **hard wall-clock budget guard** inside `scripts/capagraph_agent_pipeline.py` / `scripts/lib/product_evidence.py` (e.g., `CAPAGRAPH_MAX_RUNTIME_SEC = 2100` — 35 minutes): when elapsed time exceeds the budget, **stop fetching new URLs gracefully, flush all extracted facts to `db/autonomous_verified_facts.json`, run the hard gates, and commit & push**! Never lose 59 minutes of extracted work to a CI timeout.
  3. Prioritize `config/curated_datasheets.json` URLs at the very top of the extraction queue so newly added official PDFs are always processed first.

### Priority 2 (Evidence Coverage Ceiling — `46% → 65%+`)
- Once the wall-clock guard is in place and daily runs commit reliably, expand `config/curated_datasheets.json` with additional live, `robots.txt`-allowed 2025–2026 official PDF datasheets for high-gap EDR/DLP/DSPM products (`forcepoint-dlp`, `paloalto-cortex-xdr`, `fortinet-fortiedr`, `varonis-dspm`, `sentinelone-singularity`).

### Priority 3 (Compliance P2 Hardening)
- Persist `consent_at` and `policy_version` columns in `contact_messages` and `newsletter_subscribers` (`db/schema.sql` + `src/lib/mail.ts` + `/api/contact` + `/api/newsletter/subscribe`), and enforce `consentAccepted: true` server-side.
- Add moderation/PII-scrubbing guard on `GET /api/disputes` so unmoderated `stagedMemoryQueue` entries are never exposed publicly.
- Add optional double opt-in confirmation flow for `/api/newsletter/subscribe` (ETK/GDPR best practice).

### Priority 4 (Code Maintainability & Distribution Readiness)
- Modularize monolithic `src/components/LicensingWorkbench.tsx` (`~134 KB`) into clean sub-components without breaking FLIP sliding pills or mobile `390×844` `0px` overflow.
- Once `db/ecosystem_timeseries.json` accumulates `>= 21` daily observations, enable CPU `timesfm` batch run in a weekly GitHub Actions workflow and surface P10/P50/P90 velocity charts on `/updates`.

---

## 4. Tech Stack, Invariants & Constitution (`AGENTS.md` + `DESIGN.md`)

| Layer | Technology |
| :--- | :--- |
| **Framework** | **Next.js 16.4.6** (App Router, Turbopack, `cacheComponents: true`, `output: "standalone"`) |
| **UI / Runtime** | React 19.3.0, TypeScript 5, ESLint 9 (`eslint-config-next` 16.4.6), semantic CSS tokens in `src/app/globals.css` |
| **Typography** | `Instrument Sans` (`--font-sans`), `Red Hat Text`, `Red Hat Mono` (`--font-mono`) |
| **Database** | PostgreSQL 16 (`src/lib/db.ts`, `db/schema.sql` — 12 tables incl. `daily_ecosystem_metrics`) |
| **Cloud & Edge** | Cloudflare Free (`Full (Strict)`) → Azure Container Apps (`rg-capagraph-dev` / `capagraph-app-dev`), Azure ACR (`public.ecr.aws/docker/library/node:22-alpine`) |
| **Mail Engine** | Microsoft Graph API `v1.0` OAuth2 (`hello@capagraph.com`, `updates@capagraph.com`, MAPI `String 0x1045` `List-Unsubscribe`, SPF/DKIM/DMARC 100% pass) |
| **Python / ML** | Python 3.12 (`pypdf`, `scripts/lib/product_evidence.py`, `scripts/record_daily_timeseries.py`, `scripts/timesfm_forecast_worker.py`) |

### Non-Negotiable Platform Invariants (CI-Enforced)
1. **Zero Hallucination:** Never fabricate vendor claims, pricing, or unverified M365 rules. Every citation must be a live `https://` URL registered in `config/vendor_registry.json`.
2. **100% Scope & Ontology Binding:** Every product in `COMPETITOR_PRODUCTS` must have scope in `config/product_scope.json`; every sub-feature in `ALL_SUB_FEATURES` must carry a valid `ontologyId`.
3. **No Hardcoded Drift Counts:** Always use `COMPETITOR_PRODUCTS.length` and `ALL_SUB_FEATURES.length`.
4. **React 19 & Next.js 16 Rules:** Never call `setState` synchronously inside `useEffect` (`react-hooks/set-state-in-effect`); wrap `useSearchParams()` client components in `<Suspense fallback={null}>` inside `"use cache"` pages.
5. **Dark Mode & Mobile Lock:** Semantic CSS custom properties only; `0px` horizontal overflow at `390×844`; `48px` single-row mobile nav pill.
6. **Never Stage `.agents/` or Secrets:** `.agents/` is local scratch only.
7. **TimesFM Isolation:** Never add ML packages to `package.json` or run TimesFM inside the Next.js container — keep Azure ACA `scale-to-zero`.

---

## 5. Repository Map (Key Files as of 2026-12-03)

### Governance & Strategy Docs (Root)
- `AGENTS.md` — Engineering, data & design constitution + Next.js 16 rules block.
- `DESIGN.md` — 5-Module Clean Interface & Motion Constitution (Safe Triangle, FLIP, Browser Render Acceptance).
- `GROWTH_STRATEGY.md` — B2B positioning, 4-layer monetization (no display ads), 2026–2027 windows, TimesFM 2.5 roadmap, 12-month KPIs.
- `EVIDENCE_ROADMAP.md` — Evidence pipeline design.
- `HANDOFF.md` — This file.

### Routes (`src/app/` — `153` Built Routes)
- Core: `/`, `/planner`, `/compare`, `/compare/[slug]` (`80`), `/compare/category/[slug]` (`10`), `/capabilities/[slug]` (`15`), `/vs`, `/rfp`, `/stack`, `/updates`, `/trust`, `/mcp`, `/pro`, `/contact`.
- Legal & Machine-Readable: `/privacy`, `/terms`, `/legal`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/agents.txt`, `/feed.xml`, `/embed/compare/[slug]`.
- APIs (`src/app/api/`): `health`, `advisor`, `guide-chat`, `tenant-audit`, `contact`, `brief-email`, `newsletter/{subscribe,unsubscribe,dispatch}`, `demand-signal`, `disputes`, `mcp`, `ontology`, `policy-registry`, `m365-official-skus`, `m365-roadmap`, `autonomous-status`, `learn-verify`.

### Config & Data (`config/`, `db/`)
- `config/vendor_registry.json` — `73` vendor policies + `editorialRule` lock.
- `config/product_scope.json` — `100%` product domain scope map.
- `config/curated_datasheets.json` — `7` live-verified, `robots.txt`-allowed 2024–2026 official PDF datasheets.
- `config/legal_jurisdictions.json` — `7` regional compliance frameworks (`TR`, `EU_EEA`, `UK`, `US`, `JP`, `BR`, `MENA_AE`).
- `db/autonomous_verified_facts.json` (`1,343` claims), `db/autonomous_discovered_sources.json` (`871` docs), `db/autonomous_source_status.json`, `db/ecosystem_timeseries.json`, `db/ecosystem_forecasts.json`, `db/schema.sql`.

---

## 6. Secrets & Workflows (`.github/workflows/`)

- `capagraph-azure-deploy.yml` — OIDC login → Bicep/ACR build → PostgreSQL seed → ACA rollout → `/api/health` smoke test.
- `capagraph-ci.yml` — TypeScript, ESLint, Next.js build, `compliance_ci_gate.py`, unit tests, accuracy & MILP benchmarks.
- `capagraph-autonomous-agents.yml` — Daily `03:15 UTC` autonomous orchestrator + `record_daily_timeseries.py` + `timesfm_forecast_worker.py` + build gate + auto-commit + Azure deploy.
- `official-docs-sync.yml` & `capagraph-custom-domain.yml`.
- **Secrets (names only):** `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `POSTGRES_ADMIN_PASSWORD`, `POSTGRES_APP_PASSWORD`, `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `ADMIN_DISPATCH_SECRET`, optional `OPENAI_API_KEY` / `AZURE_OPENAI_*`.

---

## 7. Mandatory Pre-Push Verification Commands

```bash
# 1. Compliance-as-Code Gate (vendor policies, HTTPS citations, scope/ontology, legal/AI-Act gates)
npm run check:compliance

# 2. TypeScript + ESLint + Production Build (must pass with 0 errors, 0 warnings)
npx tsc --noEmit && npm run lint && npm run build

# 3. Python Unit Tests (27 tests: product evidence, PDF freshness, time-series & TimesFM cold-start guard)
python3 -m unittest discover -s scripts/tests -v

# 4. Accuracy & MILP Benchmarks (optional full verification)
npm run test:accuracy && npm run test:milp
```
