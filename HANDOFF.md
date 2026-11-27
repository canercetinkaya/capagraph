# Capagraph — Complete Project Handoff & Architecture Brief

> **Last Updated:** 2026-11-27  
> **Live Production:** https://capagraph.com  
> **GitHub Repository:** `canercetinkaya/capagraph` (branch: `main`)  
> **Current Release:** `v8.0.0` — Ultra-Clean Edition  
> **Health Endpoint:** `https://capagraph.com/api/health`

---

## 1. Executive Summary

**Capagraph** is a source-verified **Enterprise Capability Graph & Microsoft 365 Licensing Decision Platform**. It compares Microsoft 365 commercial plans (`16` core plans + `54` official add-on/step-up SKUs) across `196` atomic sub-features and `67` competing/ecosystem enterprise software products (Slack, Zoom, Okta, CrowdStrike, Proofpoint, ServiceNow, Salesforce, etc.), backed by:

- **Exact MILP License Optimizer** (`src/lib/milp-solver.ts`, `src/lib/optimizer.ts`) — solves multi-persona seat allocation with EA cliff protection and non-greedy marginal allocation (`25/25` verification scenarios passing).
- **Official Microsoft Catalog & Live Roadmap** — `620` official Microsoft SKUs, `796` Service Plans, and `2,420` live Microsoft 365 Roadmap items synced daily via GitHub Actions.
- **Global 6-Language i18n Engine** (`EN · TR · DE · FR · ES · PT`) with browser auto-detection and hydration-safe persistence.
- **Microsoft 365 Graph Mail Engine** (`updates@capagraph.com` & `hello@capagraph.com`) for newsletter subscriptions, automated change digests, contact form routing, and executive brief emailing.
- **Zero-Touch Azure Cloud Deployment** via OIDC Workload Identity Federation, Bicep, Azure Container Registry (ACR), Azure Container Apps (ACA), and PostgreSQL 16 (`azure_postgresql_age_pgvector`).

---

## 2. Tech Stack & Critical Platform Rules

| Layer | Technology |
| :--- | :--- |
| **Framework** | **Next.js 16.4.6** (App Router, Turbopack, `cacheComponents: true`, standalone output) |
| **UI / Runtime** | React 19.3.0, TypeScript 5, ESLint 9 (`eslint-config-next` 16.4.6), CSS Modules + `globals.css` |
| **Database** | PostgreSQL 16 (`pg` client in `src/lib/db.ts`) — Azure Flexible Server (`azure_postgresql_age_pgvector`) |
| **Cloud & Hosting** | Azure Container Apps (`rg-capagraph-dev` / `capagraph-app-dev`), Azure ACR, Custom Domain TLS (`capagraph.com`) |
| **CI/CD & Automation** | GitHub Actions (5 workflows under `.github/workflows/`) |
| **Mail Engine** | Microsoft Graph API `v1.0` (`/users/{sender}/sendMail`) via OAuth2 Client Credentials (`src/lib/mail.ts`) |
| **Python Tooling** | Python 3.12 verification, ontology builder, MILP verification, and autonomous sync scripts (`scripts/`) |

### Critical Next.js 16 & Repo Rules (MUST FOLLOW)
1. **Next.js 16 `cacheComponents: true`:** Check `AGENTS.md` and `node_modules/next/dist/docs/` before modifying caching, route segments, or dynamic data fetching. Never break static prerendering or `use cache` / `Suspense` boundaries.
2. **Never remove `AGENTS.md` Next.js rules block:** `next dev` re-generates it automatically.
3. **ESLint ignores `.agents/**`:** Configured in `eslint.config.mjs`. Keep `npm run lint` at **0 errors and 0 warnings**.
4. **Hydration Safety:** Locale state (`src/components/LocaleProvider.tsx`) uses `useSyncExternalStore` to prevent SSR/client hydration mismatches.
5. **Mandatory Pre-Push Gate:** Always run `npx tsc --noEmit && npm run lint && npm run build` before pushing to `main`.

---

## 3. Visual Brand System (`v7.3` + `v8.0 Ultra-Clean`)

- **Palette:**
  - Deep Navy: `#0F172A` (primary brand surface, floating pill nav, dark badges)
  - Electric Cobalt: `#2563EB` (primary CTA, active indicators, graph node accents)
  - Slate Surface: `#F8FAFC` / Border `#E2E8F0` / Body `#334155`
- **Typography:** `IBM Plex Sans` (UI/body) + `JetBrains Mono` (SKU String IDs, GUIDs, metrics).
- **Brand Assets:** `src/components/CapagraphLogo.tsx` (Concept 1 vector emblem), `src/app/icon.svg`, `public/logo.svg`, `src/app/opengraph-image.tsx`, `Organization`/`WebSite` JSON-LD in `src/app/layout.tsx`.
- **v8.0 Ultra-Clean UI Architecture:**
  - Floating Deep Navy Pill Navigation (`SiteNav.tsx`) with animated 2-bar mobile burger dropdown and global 6-language switcher.
  - 2-Tab Matrix Switch in `LicensingWorkbench.tsx`: **Capability Matrix (196)** vs **Add-on Matrix (54 SKU)**.
  - Single-row calm toolbar with collapsible `Filtreler ▾` drawer; mobile-first sticky first matrix column and `375px` overflow protection.

---

## 4. Repository Structure & Key Files

### Pages (`src/app/`)
- `/` (`src/app/page.tsx`) — Main Capagraph Licensing Workbench (`LicensingWorkbench.tsx` + `AddonEligibilityMatrix.tsx`).
- `/planner` (`src/app/planner/page.tsx`) — Multi-persona MILP Licensing Planner, Tenant CSV Audit (`TenantCsvAuditPanel.tsx`), Executive Decision Brief & Email export (`ExecutiveDecisionBriefPanel.tsx`).
- `/compare` (`src/app/compare/page.tsx`) — Programmatic SEO comparison directory (`67` vendors) + demand signals.
- `/compare/[slug]` (`src/app/compare/[slug]/page.tsx`) — Vendor vs Microsoft 365 deep-dive (`CompareDetailView.tsx`, 67 statically/partially prerendered routes).
- `/updates` (`src/app/updates/page.tsx`) — Official Microsoft 365 Watchlist, Live Roadmap (`2,420` items), Autonomous Orchestrator ledger, and Newsletter Subscribe strip.
- `/contact` (`src/app/contact/page.tsx`) — Enterprise inquiry form routed to `hello@capagraph.com` with instant branded confirmation reply.

### API Routes (`src/app/api/`)
- `GET /api/health` — Live platform status, PostgreSQL latency, `mailEngine` status, ontology & MILP/accuracy metrics.
- `POST /api/advisor` — Source-grounded licensing advisor engine (`src/lib/advisor-engine.ts`).
- `POST /api/tenant-audit` — Tenant license optimization & waste audit (`src/lib/graph-tenant-audit.ts`).
- `GET /api/ontology`, `GET /api/m365-official-skus`, `GET /api/m365-roadmap`, `GET /api/autonomous-status`, `GET /api/policy-registry`, `POST /api/learn-verify`, `POST /api/demand-signal`, `GET|POST /api/disputes`, `POST /api/mcp`.
- **Mail & Newsletter APIs:**
  - `POST /api/newsletter/subscribe` — Upserts subscriber in PostgreSQL, sends welcome email via Microsoft Graph with `List-Unsubscribe`.
  - `GET|POST /api/newsletter/unsubscribe?token=...` — One-click RFC 8058 (`POST`) and browser (`GET`) unsubscribe.
  - `POST /api/newsletter/dispatch` — Protected by `x-capagraph-dispatch-secret` (`ADMIN_DISPATCH_SECRET`); dispatches official change + roadmap digests to active subscribers.
  - `POST /api/contact` — Saves inquiry to `contact_messages`, delivers to `hello@capagraph.com` + auto-reply to sender.
  - `POST /api/brief-email` — Emails Executive Licensing Decision Brief from `/planner`.

### Core Data & Engines (`src/data/`, `src/lib/`)
- `src/data/catalog.ts` — 16 Microsoft 365 plans, 12 capability domains, 67 ecosystem products, pricing & documentation links.
- `src/data/subfeatures.ts` & `src/data/subfeatures.generated.ts` — 196 atomic sub-features, per-plan entitlements, and deduplicated competitor evaluation logic (`evaluateCompetitorOnSubFeature`).
- `src/data/addon-matrix.ts` — 54 official Microsoft 365 add-on & step-up SKUs with prerequisite eligibility rules.
- `src/lib/i18n.ts` — Unified 6-language (`en`, `tr`, `de`, `fr`, `es`, `pt`) dictionary and helpers.
- `src/lib/milp-solver.ts` & `src/lib/optimizer.ts` — Exact MILP solver + licensing regime constraints (`src/lib/licensing-regimes.ts`).
- `src/lib/mail.ts` & `src/lib/email-templates.ts` — Microsoft Graph OAuth2 mail engine + deliverability-tuned HTML templates.
- `src/lib/seo-comparisons.ts` — Programmatic SEO comparison dataset & slug resolution.

### Database & Snapshots (`db/`)
- `db/schema.sql` — PostgreSQL 16 schema (ontology graph tables + `newsletter_subscribers`, `contact_messages`, `email_delivery_log`).
- `db/ontology_v1.json`, `db/microsoft_official_skus_index.json`, `db/microsoft_roadmap_snapshot.json`, `db/official_watchlist_snapshot.json`.
- `db/accuracy_benchmark_report.json` (`115/115` = 100%), `db/milp_verification_report.json` (`25/25` passed).

---

## 5. Zero-Touch Autonomous Multi-Agent Architecture ("Everything Runs Automatically")

Capagraph is designed as a **Zero-Touch, Self-Validating Autonomous Platform** (`mode: ZERO_TOUCH_SELF_VALIDATING_AUTONOMOUS`). Once deployed, **no manual data entry or manual sync is required** — a scheduled 4-agent pipeline + 3 mandatory hard verification gates runs unattended every day at **`03:15 UTC` (`06:15 TRT`)** via `.github/workflows/capagraph-autonomous-agents.yml`.

### The 4 Autonomous Agents (`scripts/autonomous_orchestrator.py`)
1. **Agent 1 — Microsoft Official SKU CSV & Live Roadmap Sync (`scripts/ingest_microsoft_official_catalog.py`):**
   - Fetches official Microsoft licensing CSV & Microsoft 365 Roadmap feeds.
   - Updates `db/microsoft_official_skus_index.json` (`620+` SKUs, `796+` Service Plan GUIDs) and `db/microsoft_roadmap_snapshot.json` (`2,420+` live items).
2. **Agent 2 & 3 — 35-Vendor SHA-256 Watcher, Extractor & Literal-Quote Critic (`scripts/capagraph_agent_pipeline.py`):**
   - Watches official vendor documentation URLs via SHA-256 content diffs (`db/official_watchlist_snapshot.json`).
   - Dual **Extractor + Literal-Quote Critic** verifies every extracted claim against verbatim source quotes; unverified claims are quarantined in `db/autonomous_quarantine_log.json`, verified facts are promoted to `db/autonomous_verified_facts.json`.
   - Uses a zero-cost/flexible LLM provider waterfall: **GitHub Models (`gpt-4o-mini` via `GITHUB_TOKEN`)** → **Gemini (`GEMINI_API_KEY`)** → **Azure OpenAI (`AZURE_OPENAI_*`)** → deterministic fallback.
3. **Agent 4 — Demand-Queue Vendor Auto-Onboarding (`scripts/auto_onboard_vendor_agent.py`):**
   - Evaluates user demand signals (`/api/demand-signal`) and promotes verified Tier B/C vendor dossiers into `db/autonomous_onboarded_vendors.json`.

### The 3 Mandatory Hard Gates (Before Any Auto-Promotion)
No autonomous update can promote unless **all 3 gates pass (`autoDeployApproved: true`)**:
- **Gate A — Compliance-as-Code (`scripts/compliance_ci_gate.py`):** Enforces copyright, official-source provenance, and schema integrity.
- **Gate B — 115-Question Ground-Truth Benchmark (`scripts/run_accuracy_benchmark.py`):** Must pass `115/115` (`100%` accuracy; writes `db/accuracy_benchmark_report.json`).
- **Gate C — 25-Scenario Piecewise-TUM MILP Proof (`scripts/verify_milp_solver.py`):** Must pass `25/25` mathematical optimality tests including EA cliff protection & non-greedy allocation (writes `db/milp_verification_report.json`).

### Zero-Touch Execution, Telemetry & Deployment Loop
1. **Daily Trigger:** `.github/workflows/capagraph-autonomous-agents.yml` (`cron: "15 3 * * *"` + `workflow_dispatch`).
2. **PostgreSQL Sync:** If `DATABASE_URL` is active, runs `npm run seed:postgres` (`scripts/seed_postgresql.py`) to upsert verified graph facts into PostgreSQL 16.
3. **Pre-Promotion Build Gate:** Runs `npx tsc --noEmit && npm run lint && npm run build`.
4. **Telemetry Ledger:** Writes `db/autonomous_sync_ledger.json`, surfaced live on `/updates` and `GET /api/autonomous-status` & `GET /api/health`.
5. **Auto-Commit:** Commits updated `db/` snapshots back to `main` via `capagraph-autonomous-bot[bot]`.
6. **Zero-Touch Azure Deploy:** Code pushes to `main` automatically trigger `.github/workflows/capagraph-azure-deploy.yml` (OIDC → ACR build → PostgreSQL seed → ACA rollout preserving custom domain TLS → `/api/health` smoke test).

> **Important Design Principle for Future Agents/Codex:** Never introduce features that require manual human maintenance or manual JSON editing when an automated pipeline, official feed, or self-validating gate can handle it. Any new automation must respect the 3 Hard Gates and preserve zero-touch operation.

---

## 6. Mail Engine & DNS Status (`capagraph.com`)

- **Tenant:** `cnrctnky.onmicrosoft.com` (Entra ID App: `Capagraph-Mail-Graph-Sender`, scoped via Exchange Online RBAC strictly to `hello@capagraph.com` and `updates@capagraph.com`).
- **Setup Script:** `scripts/setup_m365_mail_tenant.ps1` (already executed on tenant; isolates Graph & Exchange in separate `pwsh` processes to prevent MSAL DLL conflicts).
- **DNS Verified Live (`capagraph.com`):**
  - `MX`: `0 capagraph-com.mail.protection.outlook.com.` ✅
  - `SPF`: `v=spf1 include:spf.protection.outlook.com -all` ✅
  - `DKIM`: `selector1._domainkey` & `selector2._domainkey` CNAMEs active & signing (`dkim=pass header.d=capagraph.com`) ✅
  - `DMARC`: `v=DMARC1; p=quarantine; pct=100; adkim=r; aspf=r; rua=mailto:hello@capagraph.com;` (`dmarc=pass`) ✅
- **Important Microsoft Graph Quirk (Already Handled in `src/lib/mail.ts`):**
  - `internetMessageHeaders` rejects non-`X-` headers with HTTP 400.
  - `List-Unsubscribe` is therefore attached via MAPI `singleValueExtendedProperties` (`id: "String 0x1045"` / `PR_LIST_UNSUBSCRIBE`), verified live in received headers.
- **Deliverability Note:** Authentication passes `100%` (`spf=pass`, `dkim=pass`, `dmarc=pass`, `compauth=pass`, `BCL:0`). Because `capagraph.com` is a brand-new sending domain, Outlook.com consumer SmartScreen initially assigned `SCL: 6` (normal new-domain warm-up period). HTML templates were streamlined (no hidden `display:none` preheader, minimal footer links).

---

## 7. CI/CD, Secrets & Deployment

### GitHub Actions Workflows (`.github/workflows/`)
1. `capagraph-azure-deploy.yml` — Triggered on push to `main`. OIDC login → Bicep/infra resolve (preserving custom domain TLS) → ACR build → PostgreSQL schema/seed → ACA rollout → `/api/health` smoke test.
2. `capagraph-ci.yml` — TypeScript, ESLint, Next.js build, compliance gate, accuracy & MILP benchmarks.
3. `capagraph-autonomous-agents.yml` — Daily `03:15 UTC` autonomous orchestrator (`scripts/autonomous_orchestrator.py`).
4. `official-docs-sync.yml` — Official Microsoft SKU & roadmap sync.
5. `capagraph-custom-domain.yml` — Custom domain TLS binding helper.

### Required GitHub Repository Secrets (Names Only — Never Commit Values)
- Azure OIDC: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`
- Database: `DATABASE_URL` (or provisioned via ACA secret)
- Microsoft Graph Mail: `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`
- Optional Admin Dispatch: `ADMIN_DISPATCH_SECRET`

---

## 8. Verification Commands

```bash
# TypeScript + Lint + Production Build (Mandatory before push)
npx tsc --noEmit && npm run lint && npm run build

# Python Quality & Accuracy Gates
npm run check:compliance
npm run test:accuracy
npm run test:milp
```

---

## 9. Potential Next Roadmap Items

1. **Automated Newsletter Dispatch Hook:** Trigger `POST /api/newsletter/dispatch` from `capagraph-autonomous-agents.yml` when real SKU/roadmap changes are detected (requires `ADMIN_DISPATCH_SECRET` secret).
2. **Domain Warm-up & Gmail/M365 Deliverability Check:** Verify inbox placement on Gmail/corporate M365 and monitor DMARC aggregate reports at `hello@capagraph.com`.
3. **Continuous Content Enrichment:** Expand vendor-specific sub-feature notes in `src/data/subfeatures.ts` and onboard additional enterprise vendors via `scripts/auto_onboard_vendor_agent.py`.
4. **End-to-End Automated Tests:** Add Playwright smoke tests covering `/`, `/planner`, `/compare/[slug]`, `/updates`, `/contact`, and mobile `375px` layouts.
