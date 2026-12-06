# Contributing to Capagraph

Thank you for helping keep **Capagraph** (`https://capagraph.com`) accurate, vendor-neutral, and hallucination-free.

## Core Non-Negotiable Principles

1. **Zero Hallucination & Verbatim Evidence:** Every vendor capability claim, edition boundary, or Microsoft 365 licensing rule must cite a live, publicly accessible official `https://` documentation URL registered in [`config/vendor_registry.json`](./config/vendor_registry.json).
2. **Strict `robots.txt` & Access Compliance:** Never bypass `robots.txt`, WAFs, CAPTCHAs, or login walls. PDF datasheets must satisfy the 12-month freshness gate.
3. **Vendor Neutrality:** Payments or partnerships never alter capability scores, MILP solver outputs, or comparison rankings (`VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING`).
4. **100% Scope & Ontology Binding:** Every product in `COMPETITOR_PRODUCTS` must declare explicit domain scope in [`config/product_scope.json`](./config/product_scope.json), and every atomic sub-feature must bind to a canonical `ontologyId` in [`db/ontology_v1.json`](./db/ontology_v1.json).

## Local Setup & Pre-PR Verification

Requirements: **Node.js 22+** and **Python 3.12+**.

```bash
npm ci
pip install pypdf

# 1. Compliance-as-Code Gate (73 vendor policies, HTTPS citations, scope, ontology, EU AI Act & typography)
npm run check:compliance

# 2. Python Evidence, Discovery & Pipeline Unit Tests
python3 -m unittest discover -s scripts/tests -v

# 3. 115-Question Licensing Accuracy & 25-Scenario Exact MILP Optimality Suite
npm run test:accuracy && npm run test:milp

# 4. TypeScript, ESLint & Production Next.js Build
npx tsc --noEmit && npm run lint && npm run build
```

## Submitting Evidence Corrections or Vendor Updates

- **Via Web UI:** Use the Dispute / Evidence submission flow on `/trust` or `/contact`.
- **Via Pull Request:** Open a PR citing the exact official vendor documentation URL and passage. All PRs automatically run the full Compliance, Accuracy, MILP, and Next.js CI suite.
