# Competitor differentiation: editorial and rollout standard

The Microsoft matrix answers what the target stack covers. The migration review answers what an incumbent workflow risks losing. Keep the layers independent: do not feed editorial comparisons into rank, coverage metrics, pricing, or MILP.

## Coverage and sourcing

- Apply the same review to **every catalog product**, across all ten categories. Category-specific PoC questions always render. Up to five product-level rows show when evidence is available. A product with no qualifying row shows an explicit gap; category questions never become product claims.
- Start editorial curation in four existing procurement verticals: Backup (Veeam), EDR/XDR (CrowdStrike), Endpoint DLP (Netskope add-on), and Email Security (Proofpoint). The first pass gives one reviewed comparison per anchor, not exhaustive per-product research.
- Prioritize workflows the buyer cannot lose, differences in supported OS/region/edition, recovery or enforcement semantics, deployment dependencies, and operational evidence. Do not publish feature counts, vendor marketing superlatives, or claims of exclusivity based on missing Microsoft documentation.
- Editorial case: exact product and edition, scoped workflow and business relevance, separate official vendor and Microsoft sources, review date, expected PoC evidence. Both URLs must be registered HTTPS publisher hosts. A related catalog fact or partner page cannot substitute for an in-scope exact source.
- Status meanings: native to the named Microsoft product (not automatically licensed), optional or separately licensed Microsoft product/SKU if the customer's plan lacks it, partial in the matched workload, explicit gap in the named product’s documented scope, or unverified. A doc reference for one side never implies parity. Use the current SKU matrix separately for rights.
- Existing positive ledger evidence can seed research candidates, not differentiate products by itself. Related facts, conflicts, absence and unrestricted off-scope claims are excluded. No change to the existing ledger or its verified totals.
- Documented is not lab-verified. Promote to lab-verified only after reproducing with a dated fixture, edition and version, scope, expected control case, negative control, and artifact.

## Screen and decision rules

- Compare detail: show curated comparisons first, then qualifying ledger candidates and category PoC checks. Do not pad to a minimum with unverifiable claims.
- Planner Decision Brief: carry selected products and their review into on-screen and copied Markdown output. Selection is the user's scenario, not an independently endorsed recommendation.
- Migrate only after all mandatory workflows pass; run both products for an intentionally retained subset; retain the incumbent when a mandatory workflow fails or is unresolved. Outputs are conditional and never modify a proposed license mix.

## Editorial backlog

For each category, use customer prerequisites and source-access/coverage gaps to choose the next products. Collect one high-impact sourced comparison first, aiming for three to five only where the evidence supports it. Keep unresolved items in the PoC list, not the verified coverage numerator. Review on an official revision or package change and before using the case in a real proposal. Track products with a reviewed case, only a ledger candidate, and no product evidence separately.


## First production release: Backup only

The original public pilot was allowlisted to Veeam Data Cloud for Microsoft 365, Rubrik Microsoft 365 Backup, and Acronis Cyber Protect Cloud. The initial release excluded the other categories and Backup vendors.

In the Planner Decision Brief, users explicitly mark mandatory checks and enter observed Microsoft/incumbent results for restore fidelity, retention-window shortening, and backup deletion. Results are client state, not a claim of Capagraph test execution, and are included only in a user's deliberate Markdown export. No price, score, Share URL, email, or PDF behavior changes in this release. The decision stays pending on material untested criteria. If both options fail the same mandatory test, report an unmet requirement instead of recommending retention or migration. A coexistence candidate still needs its combined design validated.

## Documentation-first release standard

Publish editorially paired vendor and Microsoft documentation for each migration claim. Keep unpaired ledger candidates out of the public migration review; this does not change matrix coverage. Record edition, version, deployment conditions and review date where applicable. Silence or conflicting evidence is unverified, not absent; an explicit scope exclusion is different. Capagraph does not claim lab verification. Users can optionally record observations in their own Planner PoC; those results are not a publication gate.

### Email Security / BEC pilot

- Cohort: Proofpoint Core Email Protection and Mimecast Email Security against Microsoft Defender for Office 365.
- Separate payloadless BEC / impersonation from click-time URL protection and post-delivery response. Use synthetic fixtures and capture the legitimate controls; avoid real recipients and live malicious links.
- Record the actual gateway/MX or API deployment, policy, supported mail clients and package. Mimecast's service description limits click-time URL rewriting to MX deployments; this is not a claim that API mode does no URL inspection. A delivery-time verdict or rewritten URL alone is not click-time evidence.
- Compare post-delivery action, recovery (when required) and audit evidence separately. Coverage and workflow equivalence are not implied by documenting a related feature. The decision does not cover continuity, archiving or non-Microsoft mailboxes unless these are separately validated.

### EDR/XDR pilot

The EDR pilot adds CrowdStrike Falcon Insight XDR and SentinelOne Singularity Endpoint alongside Microsoft Defender for Endpoint. It reuses the conditional Decision Brief logic with EDR-only checkpoints: analyst context, telemetry retention/export, and role/audit evidence. Official product docs support the stated features but not feature-for-feature equivalence. Test only in a permitted pilot with harmless synthetic events. Keep documented scope separate from user-entered test results. The three Backup pages and the licensing calculations remain unchanged.

### Endpoint DLP pilot

The Endpoint DLP pilot compares Netskope Endpoint DLP (the optional Netskope Client add-on) and Forcepoint DLP with Microsoft Purview Endpoint DLP. Keep USB content enforcement, physical printing, PDF printing, and browser uploads as separately selectable mandatory checks. Record OS, channel, licensed edition, test expectation, actual audit/warn/block outcome and event evidence. A required block cannot pass on audit alone. Browser protection on unmanaged devices is not assumed from this Endpoint DLP comparison.

## Catalog-wide source coverage

A product comparison enumerates all configured in-scope ontology leaves, independent of catalog parent mappings and whether evidence exists. It never promotes the automated matrix ledger into editorial feature evidence. Unreviewed rows are visible as Unverified; the main licensing matrix, pricing and optimizer are not changed by this rule. Public feature notes are backed by `config/catalog_editorial_evidence.json`, including the exact product/leaf, both source passages or an explicit unknown Microsoft mapping, bilingual scope and review date.

Run `node scripts/catalog-evidence-report.mjs --check` for a deterministic, offline summary, or add `--format csv` for a per-row queue. JSON includes all rows and category totals. The report separates legacy matrix labels and candidate links from editorial decisions. Update `config/catalog_scope_baseline.json` with `--format baseline` in a reviewed change when intentionally growing or correcting scope. Do not rebaseline to conceal a drop. CI checks schema and registered HTTPS provenance; it does not determine whether a technical passage actually entails a claim. Reopen both sources and review the claim at the exact edition/deployment level before adding a row.

An exactly scoped feature may be `unverified_after_review` when the available official documents do not establish support or explicit exclusion. It publishes a review date and linked rationale without treating neighboring products as included. Keep it separate from pending review and from confirmed support; report `reviewedUnverified` separately.
