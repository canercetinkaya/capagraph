<div align="center">
  <img src="public/logo.svg" alt="Capagraph Logo" width="76" height="76" />

  <h1>Capagraph</h1>
  <p><strong>Zero-Hallucination Enterprise Security Capability Graph, Exact MILP License Optimizer &amp; Live MCP Server</strong></p>

  <p>
    <a href="https://capagraph.com"><img src="https://img.shields.io/badge/Live_Platform-capagraph.com-2563EB?style=flat-square" alt="Live Platform" /></a>
    <a href="https://capagraph.com/mcp"><img src="https://img.shields.io/badge/MCP_JSON--RPC_2.0-%2Fapi%2Fmcp-0F172A?style=flat-square" alt="MCP Server" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-16A34A?style=flat-square" alt="License: Apache-2.0" /></a>
    <a href="https://github.com/canercetinkaya/capagraph/actions"><img src="https://img.shields.io/github/actions/workflow/status/canercetinkaya/capagraph/capagraph-ci.yml?branch=main&style=flat-square&label=Compliance_%26_MILP_CI" alt="CI Status" /></a>
    <a href="https://x.com/capagraph"><img src="https://img.shields.io/badge/X-%40capagraph-000000?style=flat-square" alt="@capagraph on X" /></a>
  </p>

  <p>
    <a href="https://capagraph.com">Live App</a> ·
    <a href="https://capagraph.com/vs">Side-by-Side VS Studio</a> ·
    <a href="https://capagraph.com/planner">MILP License Planner</a> ·
    <a href="https://capagraph.com/rfp">PoC &amp; RFP Kit Builder</a> ·
    <a href="https://capagraph.com/mcp">Connect MCP Server</a> ·
    <a href="https://capagraph.com/trust">Live Trust Ledger</a>
  </p>
</div>

---

![Capagraph Overview](public/brand/capagraph-card-producthunt-1270x760.png)

## Why Capagraph Exists

Enterprise security, IT architecture, and procurement teams routinely overpay millions during **Microsoft 365 E3 / E5** renewals because vendor comparison decks rely on marketing claims, sponsored analyst grids, or LLM hallucinations.

**Capagraph** is an open-source, strictly source-verified **Enterprise Capability Graph** and **Exact Mixed-Integer Linear Programming (MILP) Licensing Engine**:

- **Zero-Hallucination Verbatim Critic Pipeline:** Every vendor capability decision (`full`, `partial`, or explicit `none`) must cite a live, `robots.txt`-compliant official HTTPS vendor document and pass a **verbatim continuous-quote Extractor + independent Critic gate** (`scripts/lib/product_evidence.py`) plus a strict **12-month PDF datasheet freshness cutoff**. Anything undocumented remains transparently `unverified`.
- **80 Enterprise Products × 220+ Atomic Capabilities:** Side-by-side matrices across Endpoint DLP, Enterprise EDR/XDR, Email Security & BEC, M365 Immutable Backup, Identity/SSE, DSPM, UEM, Collaboration, and Cloud PBX — mapped against **620 official Microsoft SKUs**, **796 Service Plan GUIDs**, **54 Add-on eligibility rules**, and **2,440+ live Microsoft 365 Roadmap items**.
- **Exact Piecewise-TUM MILP Seat Optimizer (`src/lib/milp-solver.ts`):** Solves multi-persona licensing & EA cliff constraints to provable mathematical optimality (`25/25` exhaustive optimality benchmark passing in CI).
- **Live Public Model Context Protocol (MCP) Server (`/api/mcp`):** Zero-install JSON-RPC 2.0 MCP endpoint ready for **Grok Build, Grok Bot, Claude Desktop, Cursor, and VS Code**, alongside `/llms.txt`, `/llms-full.txt`, and `/agents.txt`.
- **Multi-Provider AI Routing (xAI Grok + Gemini + Azure OpenAI):** Built-in structured JSON router (`scripts/lib/llm_router.py` & `/api/guide-chat`) with native **xAI Grok (`api.x.ai/v1`, 500K+ context)** support for long-document technical datasheet extraction, cross-model Critic verification, and grounded licensing Q&A.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Sources["Official Publisher Sources (HTTPS + robots.txt)"]
    MS["Microsoft Official SKU CSV & Live Roadmap API"]
    VD["73 Vendor Registries · Docs, Sitemaps & Fresh PDFs"]
  end

  subgraph Agents["Bounded Multi-Agent Verification Engine (Python 3.12)"]
    W["Concurrent Watcher & SHA-256 Drift Detector"]
    D["1-Hop & Sitemap Doc Discovery (Zero-Yield Eviction)"]
    EC["Extractor + Verbatim-Quote Critic (xAI Grok / Gemini / Azure OpenAI)"]
    CG["Compliance-as-Code & Snapshot Quarantine Gate"]
  end

  subgraph App["Next.js 16 + PostgreSQL 16 + Live MCP"]
    UI["/vs · /planner (MILP) · /rfp (PoC Kits) · /trust"]
    MCP["JSON-RPC 2.0 MCP Server (/api/mcp) & /llms.txt"]
  end

  MS --> W
  VD --> W
  W --> D --> EC --> CG --> UI
  CG --> MCP
```

---

## Connect to Capagraph via MCP (`10 Seconds`)

Point **Grok Build**, **Grok Bot**, **Cursor**, or **Claude Desktop** directly at Capagraph's live read-only MCP endpoint (`https://capagraph.com/api/mcp`):

```json
{
  "mcpServers": {
    "capagraph": {
      "url": "https://capagraph.com/api/mcp"
    }
  }
}
```

Test live from your terminal:

```bash
curl -s -X POST https://capagraph.com/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

---

## xAI Grok Integration (`XAI_API_KEY`)

Capagraph natively supports **xAI Grok** (`https://api.x.ai/v1/chat/completions`, default `grok-4-latest`) across both the **Autonomous Multi-Agent Evidence Extractor/Critic** (`scripts/lib/llm_router.py`) and the **Grounded Platform Guide API** (`src/app/api/guide-chat/route.ts`):

```bash
export XAI_API_KEY="xai-..."
export XAI_MODEL="grok-4-latest"   # Optional override
export XAI_PRIMARY="1"             # Set to 1 to make xAI Grok primary in scripts/lib/llm_router.py
```

Why long-context Grok matters for Capagraph:
1. **Full-Manual Technical Extraction:** Enterprise administration guides and SEC/compliance filings routinely exceed 50K–200K tokens; Grok's 500K+ context window reduces passage-window misses while preserving strict verbatim-quote verification.
2. **Cross-Family Adversarial Critic:** Running extraction and independent Critic verification across distinct model families eliminates correlated single-model blind spots.
3. **Agentic MCP Tool-Use Benchmarks:** Stress-testing multi-step licensing and TCO queries through `/api/mcp` in Grok Build and Grok Bot.

---

## Quickstart & Verification Gates

Prerequisites: **Node.js 22+** and **Python 3.12+**.

```bash
npm ci
pip install pypdf

# Start local development server (http://localhost:3000)
npm run dev
```

Every commit and pull request is gated by five deterministic checks:

```bash
# 1. Compliance-as-Code Gate (73 vendor policies, 230+ HTTPS citations, 100% scope/ontology, EU AI Act Art. 50)
npm run check:compliance

# 2. Python Evidence, Discovery, Social & Time-Series Unit Tests (50+ tests)
python3 -m unittest discover -s scripts/tests -v

# 3. 115-Question Microsoft 365 Licensing Ground-Truth Benchmark (100% pass gate)
npm run test:accuracy

# 4. 25-Scenario Piecewise-TUM MILP Global Optimality Proof (100% exact match)
npm run test:milp

# 5. TypeScript, ESLint & Next.js 16 Production Build (153 routes)
npx tsc --noEmit && npm run lint && npm run build
```

---

## Repository Structure

| Path | Responsibility |
| :--- | :--- |
| `src/app/` | Next.js 16 App Router (`153` static/dynamic routes including `/vs`, `/planner`, `/rfp`, `/trust`, `/mcp`, `/api/mcp`, `/llms.txt`) |
| `src/lib/milp-solver.ts` | Exact branch-and-bound / piecewise-TUM Mixed-Integer Linear Programming seat optimizer |
| `src/data/` | Typed M365 SKUs, Add-on rules, 80 enterprise products (`catalog.ts`), atomic sub-features, and 4-vertical PoC Evaluation Kits (`poc-criteria.ts`) |
| `scripts/capagraph_agent_pipeline.py` | Bounded SHA-256 Watcher, 1-hop + Sitemap Discovery, Extractor, Verbatim Critic & Per-Row Snapshot Guard |
| `scripts/lib/llm_router.py` | Zero-dependency multi-provider structured JSON router (**xAI Grok**, Azure OpenAI, Gemini, OpenAI + deterministic fallback) |
| `scripts/compliance_ci_gate.py` | Automated policy, copyright (`<= 550` chars), neutrality, ontology, EU AI Act Art. 50 & typography gate |
| `config/` | `vendor_registry.json` (`73` vendor policies), `product_scope.json`, `curated_datasheets.json`, `capability_synonyms.json`, `legal_jurisdictions.json` |
| `db/` | Canonical `ontology_v1.json`, verified facts ledger (`autonomous_verified_facts.json`), official M365 SKU & Roadmap snapshots, PostgreSQL 16 `schema.sql` |

---

## Independence, Legal & License

- **Editorial Independence:** Capagraph is an independent engineering & research platform and is not affiliated with, endorsed by, or sponsored by Microsoft Corporation or any listed software vendor. Vendor payments never alter capability mappings or solver rankings.
- **License:** Source code is licensed under the **[Apache License 2.0](./LICENSE)**. All third-party product names and trademarks belong to their respective owners.
