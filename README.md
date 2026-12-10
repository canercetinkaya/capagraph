<div align="center">
  <img src="public/logo.svg" alt="Capagraph Logo" width="76" height="76" />

  <h1>Capagraph</h1>
  <p><strong>Evidence-backed security comparisons, Microsoft 365 licensing planner &amp; MCP server</strong></p>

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

## Start here

<p align="center">
  <a href="https://capagraph.com/"><img src="./assets/workbench/matrix.svg" width="222" height="44" alt="Browse the matrix" /></a>
  <a href="https://capagraph.com/planner"><img src="./assets/workbench/planner.svg" width="222" height="44" alt="Plan licensing" /></a>
  <a href="https://capagraph.com/trust"><img src="./assets/workbench/evidence.svg" width="222" height="44" alt="Inspect the evidence" /></a>
</p>

- **Compare products:** Use the [live capability matrix](https://capagraph.com/) to review differences by product, package and deployment scope.
- **Plan licensing:** Use the [License Planner](https://capagraph.com/planner) to compare options against your requirements. Results depend on the modeled catalog and constraints; confirm prices, region, terms and prerequisites before purchasing.
- **Check the evidence:** The [Trust Center](https://capagraph.com/trust) shows review coverage. Official vendor documentation is evidence of the documented claim, not a tenant test. Missing or inconclusive evidence stays unverified; it does not mean unsupported. Use the [RFP/PoC tools](https://capagraph.com/rfp) for buyer-specific validation.

The repository includes the evidence pipeline, licensing solver, and public MCP endpoint. Automated checks support source review; they do not guarantee the absence of errors.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Sources["Official Publisher Sources (HTTPS + robots.txt)"]
    MS["Microsoft Official SKU CSV & Live Roadmap API"]
    VD["85 Vendor Registries · Docs, Sitemaps & Fresh PDFs"]
  end

  subgraph Agents["Bounded Multi-Agent Verification Engine (Python 3.12)"]
    W["Concurrent Watcher & SHA-256 Drift Detector"]
    D["1-Hop & Sitemap Doc Discovery (Zero-Yield Eviction)"]
    EC["Extractor + Verbatim-Quote Critic (Multi-Provider AI)"]
    CG["Compliance-as-Code & Snapshot Quarantine Gate"]
  end

  subgraph App["Next.js 16 + PostgreSQL 16 + Live MCP"]
    UI["/vs · /planner (MILP) · /rfp (PoC Kits) · /trust"]
    MCP["JSON-RPC 2.0 MCP Server (/api/mcp) & server.json"]
  end

  MS --> W
  VD --> W
  W --> D --> EC --> CG --> UI
  CG --> MCP
```

---

## Connect to Capagraph via MCP (`10 Seconds`)

Capagraph exposes a live, stateless JSON-RPC 2.0 MCP server at `https://capagraph.com/api/mcp` (with an official registry manifest in [`server.json`](./server.json)).

**Claude Code (1-liner):**
```bash
claude mcp add --transport http capagraph https://capagraph.com/api/mcp
```

**OpenAI Codex (`~/.codex/config.toml`):**
```toml
[mcp_servers.capagraph]
url = "https://capagraph.com/api/mcp"
```

**Grok Build / Cursor / Claude Desktop (`.grok/mcp.json` or `.cursor/mcp.json`):**
```json
{
  "mcpServers": {
    "capagraph": {
      "url": "https://capagraph.com/api/mcp"
    }
  }
}
```

**Test live via HTTP JSON-RPC (`curl`):**
```bash
curl -s -X POST https://capagraph.com/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

---

## Multi-Provider AI & Agentic Coding Integration

Capagraph is architected for cross-family verification and first-class agentic maintenance across **Anthropic Claude**, **OpenAI Codex / GPT**, and **xAI Grok** (`scripts/lib/llm_router.py` & `src/app/api/guide-chat/route.ts`):

| Ecosystem | Native Integration & Repository Guides | Environment Variables |
| :--- | :--- | :--- |
| **Anthropic Claude** | Messages API (`api.anthropic.com/v1/messages`) for Verbatim-Quote Critic & grounded Q&A, plus [`CLAUDE.md`](./CLAUDE.md) for Claude Code contributors and `/api/mcp` HTTP server. | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (`claude-sonnet-4-5`), `ANTHROPIC_PRIMARY=1` |
| **OpenAI Codex & GPT** | Structured JSON Chat Completions (`api.openai.com/v1/chat/completions` & Azure OpenAI), [`AGENTS.md`](./AGENTS.md) constitution for Codex PRs & security reviews, and Codex MCP support. | `OPENAI_API_KEY`, `OPENAI_MODEL` (`gpt-4o-mini`), `OPENAI_PRIMARY=1` |
| **xAI Grok** | 500K+ context long-document technical datasheet extraction (`api.x.ai/v1/chat/completions`), cross-family Critic failover, and Grok Build / Grok Bot MCP support. | `XAI_API_KEY`, `XAI_MODEL` (`grok-4-latest`), `XAI_PRIMARY=1` |

How model routing supports evidence review:
1. **Cross-Family Adversarial Critic:** Running capability extraction and independent Critic verification across distinct model families can help catch errors that a single model might repeat.
2. **Full-Manual Technical Extraction:** Long-context frontier models ingest 100+ page administration guides without passage-window truncation while still enforcing continuous 30–240 char verbatim quote verification (`scripts/lib/product_evidence.py`).
3. **Deterministic Offline Fallback:** In air-gapped CI or when no API keys are present, `llm_router.py` degrades gracefully to deterministic rule-based extraction (`0` external network assumptions in CI).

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
# 1. Compliance-as-Code Gate (85 vendor policies, 260+ HTTPS citations, 100% scope/ontology, EU AI Act Art. 50)
npm run check:compliance

# 2. Python Evidence, Discovery, LLM Router, Social & Time-Series Unit Tests (54 tests)
python3 -m unittest discover -s scripts/tests -v

# 3. 115-Question Microsoft 365 Licensing Ground-Truth Benchmark (100% pass gate)
npm run test:accuracy

# 4. 25-Scenario Piecewise-TUM MILP Global Optimality Proof (100% exact match)
npm run test:milp

# 5. TypeScript, ESLint & Next.js 16 Production Build (170 routes)
npx tsc --noEmit && npm run lint && npm run build
```

---

## Repository Structure

| Path | Responsibility |
| :--- | :--- |
| `src/app/` | Next.js 16 App Router (`170` static/dynamic routes including `/vs`, `/planner`, `/rfp`, `/trust`, `/mcp`, `/api/mcp`, `/llms.txt`) |
| `src/lib/milp-solver.ts` | Exact branch-and-bound / piecewise-TUM Mixed-Integer Linear Programming seat optimizer |
| `src/data/` | Typed M365 SKUs, Add-on rules, 97 enterprise products (`catalog.ts`), atomic sub-features, and 4-vertical PoC Evaluation Kits (`poc-criteria.ts`) |
| `scripts/capagraph_agent_pipeline.py` | Bounded SHA-256 Watcher, 1-hop + Sitemap Discovery, Extractor, Verbatim Critic & Per-Row Snapshot Guard |
| `scripts/lib/llm_router.py` | Zero-dependency structured JSON router (**Anthropic Claude**, **OpenAI**, **xAI Grok**, Azure OpenAI, configurable AI APIs + deterministic fallback) |
| `scripts/compliance_ci_gate.py` | Automated policy, copyright (`<= 550` chars), neutrality, ontology, EU AI Act Art. 50 & typography gate |
| `config/` | `vendor_registry.json` (`85` vendor policies), `product_scope.json`, `curated_datasheets.json`, `capability_synonyms.json`, `legal_jurisdictions.json` |
| `db/` | Canonical `ontology_v1.json`, verified facts ledger (`autonomous_verified_facts.json`), official M365 SKU & Roadmap snapshots, PostgreSQL 16 `schema.sql` |
| `AGENTS.md` / `CLAUDE.md` / `server.json` | Engineering and evidence guidance for OpenAI Codex, Claude Code, and MCP registries |

---

## Independence, Legal & License

- **Editorial Independence:** Capagraph is an independent engineering & research platform and is not affiliated with, endorsed by, or sponsored by Microsoft Corporation or any listed software vendor. Vendor payments never alter capability mappings or solver rankings.
- **License:** Source code is licensed under the **[Apache License 2.0](./LICENSE)**. All third-party product names and trademarks belong to their respective owners.
