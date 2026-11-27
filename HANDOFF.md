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

## 2. Project Story: How We Started · What We Built · What We Will Do Next

### A. How We Started (Origin & Problem Statement)
- The project started as **M365-Plans** with a concrete pain point: Microsoft 365 licensing matrices (Enterprise, Business, Frontline, Education, EEA, plus 50+ add-ons and overlapping third-party SaaS tools) are fragmented, frequently outdated, and heavily biased toward static PDFs or sales pitches.
- We evolved it into **Capagraph (`capagraph.com`)** — a **source-verified, mathematically optimized, zero-touch autonomous Enterprise Capability Graph** that answers three core questions with official Microsoft documentation proof:
  1. *What exact capabilities and Service Plans are included in each Microsoft 365 SKU and add-on?*
  2. *Which third-party enterprise tools (Slack, Zoom, Okta, CrowdStrike, Proofpoint, etc.) overlap with or beat M365?*
  3. *What is the mathematically optimal multi-persona license mix (BoM) for a given organization without EA cliff traps or over-licensing?*

### B. Complete Chronology — What We Built (Phase 0 → v8.0)
| Phase / Release | Key Deliverables Shipped |
| :--- | :--- |
| **Phase 0 (`ff3f809`)** | Core Capability Graph ontology, 24 Tier-A vendors, PostgreSQL 16 schema/seed layer, and initial 105-question accuracy benchmark. |
| **Phase 1 (`v0.5.0`)** | Programmatic SEO `/compare` & `/compare/[slug]` routes, user demand-signal queue, shareable scenarios, and PDF export. |
| **Phase 2 (`v0.6.0`)** | Exact Piecewise-TUM **MILP License Solver** (`25/25` verification suite), neuro-symbolic Source-Grounded Advisor, MCP v1.2, and evidence audit queue. |
| **Phase 3 (`v1.0.0` – `v1.1.0`)** | Graph `subscribedSkus` tenant audit, CSP partner portfolio, ISV portal, MCP v1.3, GitHub Actions CI, expansion to 34 Tier-A vendors, 35 policies, and `115/115` (100%) accuracy benchmark. |
| **Autonomous Core (`v1.2.0`)** | Zero-touch 24/7 4-Agent Autonomous Orchestrator (`autonomous_orchestrator.py`), GitHub Models (`gpt-4o-mini`) + Gemini + Azure OpenAI router, and daily `03:15 UTC` cron sync. |
| **Azure Cloud & TLS** | Standalone Next.js 16 Dockerfile, scale-to-zero Azure Container Apps Bicep, passwordless OIDC deployment, batched `<3s` PostgreSQL seeding, and automated free Managed TLS binding for `capagraph.com` & `www.capagraph.com`. |
| **UX Evolution (`v2.0` – `v5.1`)** | Evolved from guided configurator (`v2.0`) → unified single-screen matrix (`v3.0`) → 52 atomic sub-features & 67 competitors (`v4.0`) → full-capacity **196 atomic sub-features** + live `/updates` center (`v5.0`) → pure capability & license BoM default with opt-in multi-currency cost simulation (`v5.1`). |
| **Neutral Split & Regimes (`v6.0` – `v7.0`)** | Separated neutral Capability Matrix (`/`) from Persona Planner (`/planner`), eliminated Business Premium default bias, added EEA/Education licensing regimes, inline M365 Roadmap badges, Tenant CSV Audit, and Executive Decision Brief. |
| **Add-ons, i18n, Brand & Mobile (`v7.1` – `v7.4`)** | Expanded Add-on Eligibility & Step-Up Matrix to **54 official SKUs** (`v7.1`); unified **6-language i18n** (`EN · TR · DE · FR · ES · PT`) with browser auto-detection (`v7.2`); Concept 1 vector brand identity, `IBM Plex Sans` + `JetBrains Mono`, Deep Navy + Electric Cobalt palette, OG image & JSON-LD (`v7.3`); mobile-first `375px` responsive architecture (`v7.4`). |
| **Graph Mail Engine (`v7.5`)** | Provisioned `hello@capagraph.com` & `updates@capagraph.com` on `cnrctnky.onmicrosoft.com` with least-privilege Exchange RBAC, OAuth2 Graph `sendMail`, `/contact`, newsletter subscribe/unsubscribe/dispatch, Executive Brief email, SPF + DKIM + DMARC (`100% pass`), RFC 2369 `List-Unsubscribe` (`String 0x1045`), and deliverability-tuned HTML templates. |
| **Ultra-Clean Edition (`v8.0`)** | Floating Deep Navy Pill Navigation + animated 2-bar mobile burger, 2-tab Matrix switch (`196` Capabilities | `54` Add-on SKUs), single-row calm toolbar with collapsible filter drawer, and deduplication of repeated fallback text. |

### C. What We Will Do Next (Strategic Roadmap)
- **Immediate / Short-Term (Quality & Polish):**
  1. **Deep Editorial Deduplication:** Audit `src/data/subfeatures.generated.ts`, `src/data/catalog.ts`, and `/compare/[slug]` to replace any remaining generic/template sentences with unique, concrete technical differentiators per vendor and sub-feature.
  2. **UI Modularization & Polish:** Refactor the monolithic `114 KB` `src/components/LicensingWorkbench.tsx` into clean, maintainable sub-components and refine visual whitespace, table density, and `375px` mobile ergonomics.
  3. **100% 6-Language Coverage Audit:** Sweep all components (`/planner`, `TenantCsvAuditPanel`, `ExecutiveDecisionBriefPanel`, `AddonEligibilityMatrix`) to eliminate any remaining hardcoded English/TR-only strings.
- **Mid-Term (Full End-to-End Automation):**
  4. **Autonomous Newsletter Dispatch:** Wire `capagraph-autonomous-agents.yml` to automatically call `POST /api/newsletter/dispatch` (using `ADMIN_DISPATCH_SECRET`) whenever real Microsoft SKU or Roadmap changes are verified.
  5. **Automated E2E & Visual Regression Suite:** Add Playwright smoke tests for `/`, `/planner`, `/compare/[slug]`, `/updates`, `/contact`, and `375px` mobile viewports in CI.
  6. **Mail Reputation Warm-Up:** Complete 7-day domain warm-up on `capagraph.com` so Outlook.com consumer `SCL` drops from `6` to `1` (SPF/DKIM/DMARC/List-Unsubscribe already pass 100%).
- **Long-Term (Platform Growth):**
  7. **Autonomous Vendor Expansion:** Continuously onboard new enterprise software vendors requested via `/api/demand-signal` through `auto_onboard_vendor_agent.py` under the 3 Hard Gates.
  8. **Live Tenant Graph Integration (Read-Only):** Optional Microsoft Graph OAuth consent flow for direct read-only `subscribedSkus` & usage waste analysis in `/planner` alongside CSV audit.

---

## 3. Tech Stack & Critical Platform Rules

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

## 4. Visual Brand System (`v7.3` + `v8.0 Ultra-Clean`)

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

## 5. Repository Structure & Key Files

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

## 6. Zero-Touch Autonomous Multi-Agent Architecture, Gemini Integration & Evidence Audit

Capagraph is designed as a **Zero-Touch, Self-Validating Autonomous Platform** (`mode: ZERO_TOUCH_SELF_VALIDATING_AUTONOMOUS`). Its core value proposition is **source-verified, feature-level competitor comparisons** where every published claim is backed by a live, reachable, SHA-256-hashed official vendor document and verified by an independent Critic — **no manual copy-pasting, no boilerplate fallback, zero hallucination**.

### A. Product-Level Evidence Model (`schemaVersion: 2`, Shipped in PR #2 `bd9a675`)
- **Engine:** `scripts/lib/product_evidence.py` + `src/lib/product-feature-evidence.ts` + `scripts/tests/test_product_evidence.py` (`7/7` regression tests).
- **Published Snapshot:** `db/autonomous_verified_facts.json` (`schemaVersion: 2`), consumed identically by both the main matrix (`LicensingWorkbench.tsx`) and `/compare/[slug]` (`CompareDetailView.tsx`).
- **Strict Honesty Rules:**
  - Every published claim requires: `productId`, `capabilityNodeId`, `supportLevel` (`full` | `partial` | `none` | `related`), `factSummaryTr`, `factSummaryEn`, `officialSourceUrl`, `sourceSha256`, `verifiedAt`, and `verificationMethod` (`source-rule` | `extractor-critic`).
  - Rows without verified product-and-feature evidence (or with conflicting claims) render as **`unverified` ("Doğrulanamadı")** rather than inheriting parent capability scores.
  - Adjacent capabilities (e.g., Slack/Webex/Google Vault Legal Hold vs Purview Records Disposition Review) are tagged `related` and never falsely marked as feature parity.

### B. Live LLM Provider Architecture (`scripts/lib/llm_router.py`)
- **Retired Provider Removed:** GitHub Models (`models.github.ai` & `models.inference.ai.azure.com`) was permanently shut down on July 30, 2026 and removed from `llm_router.py`.
- **Active Production Provider — Dual-Key Google Gemini (`GEMINI_API_KEY` + `GEMINI_API_KEY_2`):**
  - Both keys are configured in GitHub Repository Secrets and wired into `.github/workflows/capagraph-autonomous-agents.yml`.
  - Model waterfall: **`gemini-flash-lite-latest`** → `gemini-3.8-flash` → `gemini-flash-latest` (note: Google API rejects `gemini-2.5-flash` with `HTTP 404` for new API keys; `gemini-flash-lite-latest` is fast, stable, and live-verified).
  - **Rate-Limit Pacing & Failover:** Round-robin across keys with independent per-key `4.3s` interval (`GEMINI_MIN_INTERVAL_SEC`), immediate failover to the second key on `HTTP 429`, and `35s` backoff retry if all keys hit quota.
  - **Batch & Prompt Budget:** `CAPAGRAPH_MAX_EXTRACTIONS=40` URLs/run, `10,000`-char document window, up to `8` claims per official doc, `45s` timeout, and stderr HTTP status diagnostics.
- **Optional Additional Providers (Already Supported in Code):** `AZURE_OPENAI_ENDPOINT` + `AZURE_OPENAI_API_KEY` + `AZURE_OPENAI_DEPLOYMENT` (Priority 1 if set) and `OPENAI_API_KEY` (`gpt-4o-mini`, Priority 3).

### C. Hybrid Official Source & Evidence Coverage (Latest Production State)
- **Live Verified Facts (`db/autonomous_verified_facts.json`):** **`122` verified atomic facts** across **`24 / 67` enterprise products** (`0` rate-limit errors with dual-key Gemini `GEMINI_API_KEY` + `GEMINI_API_KEY_2`).
  - Top verified products: `delinea-secret-server` (15+), `google-workspace-ent` (11), `cisco-duo-umbrella` (10), `slack-pro` (10), `sophos-intercept-x` (8), `cisco-webex-suite` (6), `abnormal-email-security` (5), `zoom-workplace-phone` (5), `checkpoint-harmony-endpoint` (4), `okta-zscaler-stack` (4), plus 14 additional products.
- **Autonomous Official Doc Discovery (`scripts/lib/doc_discovery.py`):**
  - Stage 2B automatically discovers 1-hop same-publisher technical documentation links scored against unverified atomic feature names, percent-encodes paths, skips `/tags/` & login routes, and persists to `db/autonomous_discovered_sources.json` (**`165` discovered feature docs** across `45+` products).
- **Hybrid Official PDF Datasheet Ingestion + Freshness Gate (`scripts/capagraph_agent_pipeline.py`):**
  - Pipeline supports both `text/html` and `application/pdf` (via `pypdf`, up to `6 MB`, extracting up to 25 pages + PDF `/ModDate` and HTTP `Last-Modified` freshness metadata).
  - **20+ Broken/Blocked Catalog URLs Fixed + 4 Previously Blocked Vendors Rescued with Live, Fresh Official Sources:**
    - `cohesity-dataprotect-m365` → `docs.cohesity.com` Alta SaaS Protection HTML doc (`HTTP 200`, `robots=True`)
    - `digital-guardian-dlp` → `static.fortra.com` official PDF datasheet (`HTTP 200`, `robots=True`, `/ModDate: 2025-11-04`, `5,399` chars)
    - `omnissa-ws1` → `developer.omnissa.com` official Workspace ONE PDF guide (`HTTP 200`, `robots=True`, `/ModDate: 2025-03-17`, `44,399` chars)
    - `eight-by-eight-voice` → `cdn.8x8.com` official 8x8 Voice for Microsoft Teams PDF datasheet (`HTTP 200`, `robots=True`, `/ModDate: 2024-01-24`, `Last-Modified: 2025-08-15`, `5,232` chars)
  - **Freshness Rejection Example (Zero Stale Data):** `go.sentinelone.com` hosts an open SentinelOne PDF, but its `/ModDate` is `2020-08-26` (stale); it was intentionally rejected rather than citing outdated 2020 product specs.
- **Transparent Publisher-Restricted UI (`db/autonomous_source_status.json` + `src/lib/product-feature-evidence.ts`):**
  - Pipeline writes per-product source health (`ok`, `robots_disallowed`, `http_403`, `http_429`, `js_only`, `source_removed`, `documentType`, `pdfModDate`) to `db/autonomous_source_status.json` on every run.
  - Both `LicensingWorkbench.tsx` and `CompareDetailView.tsx` surface:
    - Verified evidence counts & sorting in the **"Rakip Seç"** dropdown (`Sophos — Intercept X (8/21 ✓)` at top; `(Bot kısıtlı)` / `(PDF)` badges where applicable).
    - Explicit **"Üretici bot erişimini kısıtlıyor" / "Publisher restricts bot access"** banners with exact status code (`http_429` for `SentinelOne`, `js_only` for `Symantec DLP / Broadcom`) and a direct link to the official vendor page.

### D. Codex Audit & Next-Step Verification Checklist
When handing off to **Codex**, ask it to audit and verify these exact items:
1. **Verify Live Dual-Key Sweeps & Remaining Discovered Docs:** Confirm `capagraph-autonomous-agents.yml` runs cleanly with `pypdf` installed, extracts facts from the 3 newly linked PDFs (`omnissa-ws1`, `digital-guardian-dlp`, `eight-by-eight-voice`) and `cohesity-dataprotect-m365`, and continues sweeping the remaining unexamined URLs in `db/autonomous_discovered_sources.json`.
2. **Audit `cyberark-pam` Primary URL (`source_removed`):** Check why `cyberark-pam`'s primary URL returned `source_removed` during the latest watcher scan and replace with a live `HTTP 200` `docs.cyberark.com` page if moved.
3. **Inspect Quarantined Claims (`db/autonomous_quarantine_log.json`):** Audit why valid-looking claims on reachable docs occasionally fail Critic verification (`claim-not-verified`) — check whether increasing the Extractor/Critic context window or normalizing dynamic page hashes (CSRF/timestamps) improves promotion rate without relaxing zero-hallucination rules.
4. **End-to-End Portal & Compliance Check:** Run the mandatory verification suite (`Section 9`) and verify `/`, `/compare/sentinelone-singularity-vs-microsoft-365`, `/compare/symantec-dlp-vs-microsoft-365`, and `/compare/omnissa-ws1-vs-microsoft-365` render the hybrid PDF and bot-restricted banners cleanly in both TR and EN.

### E. The 4 Autonomous Agents & 3 Mandatory Hard Gates (`scripts/autonomous_orchestrator.py`)
1. **Agent 1:** `scripts/ingest_microsoft_official_catalog.py` (`620` SKUs, `796` Service Plans, `2,420` Roadmap items) + `scripts/generate_ontology_subfeatures.py`.
2. **Agent 2 & 3:** `scripts/capagraph_agent_pipeline.py` (SHA-256 HTML+PDF Watcher, Stage 2B Official Doc Discovery, `autonomous_source_status.json` emitter, Dual-Key Gemini Extractor & Literal-Quote Critic).
3. **Agent 4:** `scripts/auto_onboard_vendor_agent.py` (Demand-queue vendor onboarding).
4. **Hard Gates (`autoDeployApproved: true` required):**
   - **Gate A:** `scripts/compliance_ci_gate.py` (`67` policies, `191` HTTPS citations, `0` violations)
   - **Gate B:** `scripts/run_accuracy_benchmark.py` (`115/115` = 100%)
   - **Gate C:** `scripts/verify_milp_solver.py` (`25/25` = 100%)
   - **Product Evidence Suite:** `python3 -m unittest scripts/tests/test_product_evidence.py` (`8/8`)
   - **Build Gate:** `npx tsc --noEmit && npm run lint && npm run build`
5. **Zero-Touch Loop:** Daily `03:15 UTC` cron → auto-commit `db/` → reusable `capagraph-azure-deploy.yml` job rolls out new revision live to `https://capagraph.com`.

---

## 7. Mail Engine & DNS Status (`capagraph.com`)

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

## 8. CI/CD, Secrets & Deployment

### GitHub Actions Workflows (`.github/workflows/`)
1. `capagraph-azure-deploy.yml` — Triggered on push to `main` or called as reusable workflow from `capagraph-autonomous-agents.yml`. OIDC login → Bicep/infra resolve (preserving custom domain TLS) → ACR build → PostgreSQL schema/seed → ACA rollout → `/api/health` smoke test.
2. `capagraph-ci.yml` — TypeScript, ESLint, Next.js build, compliance gate, product evidence unit tests, accuracy & MILP benchmarks.
3. `capagraph-autonomous-agents.yml` — Daily `03:15 UTC` autonomous orchestrator (`scripts/autonomous_orchestrator.py`) + auto-commit + automatic Azure deploy.
4. `official-docs-sync.yml` — Official Microsoft SKU & roadmap sync.
5. `capagraph-custom-domain.yml` — Custom domain TLS binding helper.

### Configured GitHub Repository Secrets (Names Only — Never Commit Values)
- **Azure OIDC:** `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`
- **Database:** `POSTGRES_ADMIN_PASSWORD` / `DATABASE_URL`
- **Autonomous LLM Extraction (Active):** `GEMINI_API_KEY`, `GEMINI_API_KEY_2`
- **Optional Extra LLM Providers:** `OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`
- **Microsoft Graph Mail (Active):** `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`
- **Optional Admin Dispatch:** `ADMIN_DISPATCH_SECRET`

---

## 9. Verification Commands

```bash
# TypeScript + Lint + Production Build (Mandatory before push)
npx tsc --noEmit && npm run lint && npm run build

# Python Quality, Product Evidence & Accuracy Gates
python3 -m unittest scripts/tests/test_product_evidence.py
npm run check:compliance
npm run test:accuracy
npm run test:milp
```


