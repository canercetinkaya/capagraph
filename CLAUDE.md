# CLAUDE.md — Claude Code & Anthropic Agent Guide for Capagraph

Welcome to **Capagraph** (`https://capagraph.com`), an open-source (`Apache-2.0`) Zero-Hallucination Enterprise Security Capability Graph, Exact Piecewise-TUM MILP License Optimizer, and Live JSON-RPC 2.0 Model Context Protocol (MCP) Server (`https://capagraph.com/api/mcp`).

Read [`AGENTS.md`](./AGENTS.md) and [`DESIGN.md`](./DESIGN.md) alongside this file for full platform rules.

## Quick Verification Commands (Run Before Every Commit / PR)

```bash
# 1. Compliance-as-Code Gate (73 vendor policies, 230+ HTTPS citations, 100% scope/ontology, EU AI Act Art. 50, Typography Lock)
npm run check:compliance

# 2. Python Evidence, Discovery, Social & Time-Series Unit Suite (50+ tests)
python3 -m unittest discover -s scripts/tests -v

# 3. 115-Question Licensing Ground-Truth & 25-Scenario Exact MILP Optimality Proofs
npm run test:accuracy && npm run test:milp

# 4. TypeScript, ESLint & Next.js 16 Production Build (153 routes)
npx tsc --noEmit && npm run lint && npm run build
```

## Key Architectural Invariants

1. **Zero Hallucination:** Never invent vendor capability claims, edition limits, or pricing. Every claim in `db/autonomous_verified_facts.json` must pass `scripts/lib/product_evidence.py` (verbatim 30–240 char continuous quote + independent Critic + `<12`-month PDF freshness gate + live `robots.txt` permission).
2. **100% Scope & Ontology Binding:** Every product in `src/data/catalog.ts` (`COMPETITOR_PRODUCTS`) must be scoped in `config/product_scope.json`; every atomic sub-feature must bind to a canonical `ontologyId` in `db/ontology_v1.json`. Never hardcode product or capability counts.
3. **Typography & Design System:** Use only semantic CSS tokens in `src/app/globals.css` (`--bg-surface`, `--ink-primary`, `--border-subtle`) and the three canonical fonts (`Instrument Sans`, `Red Hat Text`, `Red Hat Mono`). Maintain `0px` horizontal overflow at `390×844`.
4. **Multi-Provider AI Routing:** `scripts/lib/llm_router.py` and `src/app/api/guide-chat/route.ts` support **Anthropic Claude (`ANTHROPIC_API_KEY`)**, **xAI Grok (`XAI_API_KEY`)**, **OpenAI (`OPENAI_API_KEY` / `AZURE_OPENAI_*`)**, and **Google Gemini (`GEMINI_API_KEY`)** with deterministic offline fallback.
5. **MCP Server (`src/app/api/mcp/route.ts`):** Exposes stateless JSON-RPC 2.0 tools (`tools/list`, `tools/call`) for Claude Desktop, Claude Code, Codex, Grok Build, Cursor, and VS Code.
