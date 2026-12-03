# Capagraph — Complete Project Handoff & Architecture Brief (Codex Edition)

> **Last Updated:** 2026-12-03  
> **HEAD Commit:** `fdea9c2` (`main`)  
> **Live Production:** https://capagraph.com (Cloudflare Free proxy `Full (Strict)` → Azure Container Apps)  
> **GitHub Repository:** `canercetinkaya/capagraph` (branch: `main`)  
> **Current Architecture:** `v12` — 4-Vertical Procurement & PoC Kits (31 Criteria), Multi-Language Gemini Weekly Digest, Typography CI Lock, Multi-Jurisdiction Legal & TimesFM 2.5 Time-Series Pipeline  
> **Health Endpoint:** `https://capagraph.com/api/health`

---

## 1. Executive Summary

**Capagraph** is a zero-hallucination, source-verified **Enterprise Security Capability Comparison & Microsoft 365 Licensing Platform**. It compares **`80` enterprise software products** alongside Microsoft 365 plans (`16` core plans + `54` official add-on/step-up SKUs across Commercial, EEA, and Education regimes) across **`200+` atomic capabilities** (dynamically derived from `COMPETITOR_PRODUCTS.length` and `ALL_SUB_FEATURES.length` — never hardcode counts), backed by:

- **4 Flagship Procurement & PoC Verticals (`src/data/poc-criteria.ts` — 31 Criteria):** Endpoint DLP (14), Enterprise EDR/XDR (6), Email Security & BEC (6), and M365 Immutable Backup (5) — integrated into `/vs` (collapsible PoC/Package/Scope rows), `/` (homepage showcase strip), and `/rfp` (zero-PII downloadable **PoC Evaluation Kit Excel/CSV**).
- **Exact MILP License Optimizer** (`src/lib/milp-solver.ts`, `src/lib/optimizer.ts`) — multi-persona seat allocation with EA cliff protection (`25/25` verification suite passing).
- **Official Microsoft Catalog & Live Roadmap** — `620` official Microsoft SKUs, `796` Service Plans, and `2,432` live Microsoft 365 Roadmap items synced via GitHub Actions.
- **Zero-Hallucination Evidence Engine (35m Bounded Autonomous Pipeline)** — `644 / 1,426` in-scope cells verified (`~45%` on `/trust`, `685` unique `(product, node)` pairs, `859` discovered docs across `69/80` products, `49` PDF-sourced facts, 12-month + `current_year - 2` PDF freshness cutoff, `35m` wall-clock runtime budget in `scripts/lib/runtime_budget.py`).
- **Branded Multi-Language Mail Engine** — Licensed Regular User mailboxes (`hello@capagraph.com`, `updates@capagraph.com`), Outlook/Gmail-safe PNG logo (`public/logo-email.png`), multi-jurisdiction legal footer, Azure OIDC direct ACA weekly digest (`weekly-newsletter-digest.yml`), and zero-hallucination per-locale Gemini executive briefing (`src/lib/newsletter-digest-ai.ts`).
- **Multi-Jurisdiction Compliance, Typography Lock & TimesFM 2.5** — `config/legal_jurisdictions.json` (7 jurisdictions), `/privacy`, `/terms`, `/legal`, global `SiteFooter`, versioned DB form consent (`consent_at`/`policy_version`), `/api/disputes` PII redaction, client-side CSV PII shield, EU AI Act Art. 50 headers, CI-enforced Typography Lock (`Instrument Sans` / `Red Hat Text` / `Red Hat Mono`), and offline TimesFM 2.5 batch pipeline.

---

## 2. Recent Major Milestones (Nov 27 → Dec 3, 2026)

| Area | Key Commits | What Was Shipped |
| :--- | :--- | :--- |
| **UX, Motion & Typography Lock (`v12`)** | `38ca2d5`, `d4ed1ea`, `cc39aca`, `fcb47ce`, `2d8827a`, `f3778bb`, `4b956e3` | Safe Triangle mega-menus, FLIP sliding pills & 80-card `/compare` grid, unified global `SiteFooter`, global `button, input, select, textarea { font-family: inherit; }`, and CI-enforced Typography Constitution (`AGENTS.md`, `DESIGN.md` Module 6, `compliance_ci_gate.py`). |
| **4-Vertical PoC Kits & Homepage Promise** | `e5f00ef`, `37d570a` | `src/data/poc-criteria.ts` (31 criteria across Endpoint DLP, EDR/XDR, Email/BEC, M365 Backup), `/vs` collapsible PoC/Scope/Package rows, `/rfp` zero-PII PoC Evaluation Kit Excel/CSV, updated homepage promise & 4-vertical strip. |
| **Autonomous Evidence Engine & 35m Budget** | `2bf9f6b`, `4d141a5`, `08f9370`, `c80d7ea`, `b57b2af` | 24K doc budget, 12-month + `current_year - 2` PDF freshness gate, `config/curated_datasheets.json` (7 official PDFs), 35-minute runtime budget (`runtime_budget.py`) with graceful flush & curated PDF priority (`+102` newly promoted claims, `49` PDF-sourced facts). |
| **Compliance P0/P1/P2 & Legal Architecture** | `85c584a`, `07f22dd` | `config/legal_jurisdictions.json`, `/privacy`, `/terms`, `/legal`, client-side CSV PII blocker, versioned server-side form consent (`consent_at`, `policy_version`), `/api/disputes` pending-text protection, EU AI Act Art. 50 disclosures & headers. |
| **Pro/Partner Hub & Branded Gemini Digest** | `e0edebc`, `5f3b777`, `6ba6af1`, `8f042dd`, `b18af88`, `fdea9c2` | `/pro` hub + deterministic `PartnerConciergePanel`, browser-only EA/CSP `%` discount + white-label PDF fields, Azure OIDC direct ACA weekly digest dispatch, per-locale Gemini executive summarizer (`newsletter-digest-ai.ts`), `public/logo-email.png` & legal email footer. |

---

## 3. Immediate Codex Priority Queue (Start Here!)

### Priority 1 (Core Research & Engineering Mission): Verified Evidence Coverage (`644 / 1,426 = 45%` → Maximum Honest Coverage / Toward `100%`)
- **Current Live Telemetry (`/trust` & `db/autonomous_verified_facts.json`):**
  - Rendered verified coverage: **`644 / 1,426` in-scope cells (`45%`)** (`685` unique `(product, node)` pairs in ledger; `859` discovered docs across `69 / 80` products; `49` PDF-sourced facts).
  - **Bottom coverage products:** `sentinelone-singularity` (`0`), `atlassian-confluence-jira` (`1`), `cyberark-pam` (`1`), `dropbox-enterprise` (`1`), `miro-enterprise` (`1`), `notion-enterprise` (`1`), `asana-enterprise` (`2`), `box-enterprise` (`2`), `citrix-daas` (`2`), `omnissa-ws1` (`2`), `smartsheet-enterprise` (`2`), `tableau-cloud` (`2`).
  - **4 Flagship PoC Verticals Priority:** `netskope-one-sse`, `forcepoint-dlp`, `crowdstrike-falcon`, `sentinelone-singularity`, `proofpoint-core-email`, `mimecast-email-sec`, `veeam-m365`, `rubrik-m365-backup`.
- **Non-Negotiable Rule:** Reaching toward `100%` MUST NEVER violate `AGENTS.md` Zero-Hallucination, `robots.txt`, WAF/CAPTCHA compliance, or the 12-month PDF freshness rule. Any feature genuinely undocumented by a vendor stays `unverified` or is accurately scoped.
- **5 Concrete Investigation & Execution Levers for Codex:**
  1. **Gap Root-Cause Telemetry Script:** Audit all `~782` unverified in-scope cells and classify each into: *(A) Over-broad scope in `config/product_scope.json`*, *(B) Bot-restricted / JS-only publisher (`http_403`, `http_429`, `js_only`)*, *(C) Shallow marketing `officialUrl` needing a deep official docs URL*, *(D) Reachable doc with rejected/quarantined claim in `db/autonomous_quarantine_log.json`*, or *(E) Undiscovered official docs (`11` products with `0` discovered docs)*.
  2. **Scope Hygiene (`config/product_scope.json`):** Tighten any over-broad group/leaf bindings where a product structurally does not compete in that leaf (eliminates false unverified denominators honestly).
  3. **Official Docs & 2025–2026 PDF Datasheet Rescue (`src/data/catalog.ts` + `config/curated_datasheets.json`):** Replace thin marketing URLs with live, `robots.txt`-allowed official technical docs (`docs.*`, `help.*`, `support.*`) and add live-verified 2025–2026 official PDF datasheets for bot-restricted/low-coverage products — starting with our **4 Flagship PoC Verticals** (Endpoint DLP, EDR/XDR, Email/BEC, M365 Backup).
  4. **Quarantine & Critic Precision Audit (`db/autonomous_quarantine_log.json` + `scripts/lib/product_evidence.py`):** Analyze top rejection reasons (`claim-not-verified`, passage truncation, alias mismatch, multi-edition ambiguity) and improve retrieval/passage ranking & terminology aliases **without** weakening verbatim-quote verification.
  5. **Actionable Coverage Roadmap:** Produce a clear ceiling analysis showing realistic target bands (e.g., `45% → 65%` via docs/PDFs/aliases, `65% → 85%+` via scope hygiene + deep sub-docs, and what % truly requires Vendor Portal official attestation to reach `100%`).

### Priority 2 (Code Maintainability & Distribution Readiness)
- Modularize monolithic `src/components/LicensingWorkbench.tsx` (`~134 KB`) into clean sub-components without breaking FLIP sliding pills or mobile `390×844` `0px` overflow.
- Once `db/ecosystem_timeseries.json` accumulates `>= 21` daily observations, enable CPU `timesfm` batch run in a weekly GitHub Actions workflow and surface P10/P50/P90 velocity charts on `/updates`.
- Add optional double opt-in confirmation flow for `/api/newsletter/subscribe` (ETK/GDPR best practice).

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
