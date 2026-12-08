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

The public pilot is allowlisted to Veeam Data Cloud for Microsoft 365, Rubrik Microsoft 365 Backup, and Acronis Cyber Protect Cloud. Other categories and other Backup vendors stay off the public review during this release; their prepared evidence layer remains available for later rollout.

In the Planner Decision Brief, users explicitly mark mandatory checks and enter observed Microsoft/incumbent results for restore fidelity, retention-window shortening, and backup deletion. Results are client state, not a claim of Capagraph test execution, and are included only in a user's deliberate Markdown export. No price, score, Share URL, email, or PDF behavior changes in this release. The decision stays pending on material untested criteria. If both options fail the same mandatory test, report an unmet requirement instead of recommending retention or migration. A coexistence candidate still needs its combined design validated.


## Endpoint DLP release candidate

The Endpoint DLP pilot compares Netskope Endpoint DLP (the optional Netskope Client add-on) and Forcepoint DLP with Microsoft Purview Endpoint DLP. Keep USB content enforcement, physical printing, PDF printing, and browser uploads as separately selectable mandatory checks. Record OS, channel, licensed edition, test expectation, actual audit/warn/block outcome and event evidence. A required block cannot pass on audit alone. Browser protection on unmanaged devices is not assumed from this Endpoint DLP comparison. No EDR rollout is included in this candidate.
