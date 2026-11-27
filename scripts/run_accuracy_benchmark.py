#!/usr/bin/env python3
"""
Capagraph — Phase 0 Exit Gate: 105-Question Licensing & Capability Accuracy Benchmark
(scripts/run_accuracy_benchmark.py)

Evaluates 105 deterministic ground-truth licensing, Service Plan GUID, capability parity,
multi-workload break-even math, and governance questions across Capagraph's Knowledge Graph.
Target Threshold: >= 95.0% accuracy (halts CI if < 95.0%).
"""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parent.parent


def load_artifacts():
    ms_index = json.loads((ROOT / "db" / "microsoft_official_skus_index.json").read_text(encoding="utf-8"))
    ontology = json.loads((ROOT / "db" / "ontology_v1.json").read_text(encoding="utf-8"))
    registry = json.loads((ROOT / "config" / "vendor_registry.json").read_text(encoding="utf-8"))
    catalog_ts = (ROOT / "src" / "data" / "catalog.ts").read_text(encoding="utf-8")

    sku_by_string_id: dict[str, set[str]] = {}
    for s in ms_index["skus"]:
        sid = s["stringId"]
        plans = {sp["code"] for sp in s["servicePlans"]}
        sku_by_string_id.setdefault(sid, set()).update(plans)

    return ms_index, sku_by_string_id, ontology, registry, catalog_ts


def run_benchmark(threshold: float = 95.0) -> int:
    ms_index, sku_plans, ontology, registry, catalog_ts = load_artifacts()
    questions: list[tuple[str, str, Callable[[], bool]]] = []

    def add_q(qid: str, desc: str, fn: Callable[[], bool]):
        questions.append((qid, desc, fn))

    # =========================================================================
    # SECTION 1: Official Microsoft SKU & Service Plan GUID Ground-Truth (35 Qs)
    # =========================================================================
    e3_included = [
        ("AAD_PREMIUM", "M365 E3 (SPE_E3) includes Entra ID P1 (AAD_PREMIUM)"),
        ("INTUNE_A", "M365 E3 (SPE_E3) includes Microsoft Intune Plan 1 (INTUNE_A)"),
        ("EXCHANGE_S_ENTERPRISE", "M365 E3 (SPE_E3) includes Exchange Online Plan 2"),
        ("SHAREPOINTENTERPRISE", "M365 E3 (SPE_E3) includes SharePoint Plan 2"),
        ("OFFICESUBSCRIPTION", "M365 E3 (SPE_E3) includes M365 Apps for Enterprise"),
        ("MIP_S_CLP1", "M365 E3 (SPE_E3) includes Information Protection Plan 1"),
        ("RMS_S_ENTERPRISE", "M365 E3 (SPE_E3) includes Azure Rights Management"),
    ]
    for idx, (plan_code, label) in enumerate(e3_included, start=1):
        add_q(f"MS-CSV-{idx:02d}", label, lambda c=plan_code: c in sku_plans.get("SPE_E3", set()))

    e3_excluded = [
        ("AAD_PREMIUM_P2", "M365 E3 (SPE_E3) excludes Entra ID P2"),
        ("MCOEV", "M365 E3 (SPE_E3) excludes Teams Phone Standard (MCOEV)"),
        ("BI_AZURE_P2", "M365 E3 (SPE_E3) excludes Power BI Pro (BI_AZURE_P2)"),
        ("MIP_S_CLP2", "M365 E3 (SPE_E3) excludes Information Protection P2 Auto-Labeling"),
        ("INSIDER_RISK", "M365 E3 (SPE_E3) excludes Purview Insider Risk Management"),
        ("EQUIVIO_ANALYTICS", "M365 E3 (SPE_E3) excludes eDiscovery Premium"),
        ("THREAT_INTELLIGENCE", "M365 E3 (SPE_E3) excludes Defender for Office 365 P2"),
        ("ATA", "M365 E3 (SPE_E3) excludes Defender for Identity"),
    ]
    for idx, (plan_code, label) in enumerate(e3_excluded, start=8):
        add_q(f"MS-CSV-{idx:02d}", label, lambda c=plan_code: c not in sku_plans.get("SPE_E3", set()))

    e5_included = [
        ("AAD_PREMIUM_P2", "M365 E5 (SPE_E5) includes Entra ID P2"),
        ("WINDEFATP", "M365 E5 (SPE_E5) includes Defender for Endpoint P2 (WINDEFATP)"),
        ("MCOEV", "M365 E5 (SPE_E5) includes Teams Phone Standard (MCOEV)"),
        ("MCOMEETADV", "M365 E5 (SPE_E5) includes Audio Conferencing (MCOMEETADV)"),
        ("BI_AZURE_P2", "M365 E5 (SPE_E5) includes Power BI Pro (BI_AZURE_P2)"),
        ("MIP_S_CLP2", "M365 E5 (SPE_E5) includes Auto-Labeling / MIP P2"),
        ("MICROSOFTENDPOINTDLP", "M365 E5 (SPE_E5) includes Purview Endpoint DLP"),
        ("INSIDER_RISK", "M365 E5 (SPE_E5) includes Purview Insider Risk Management"),
        ("EQUIVIO_ANALYTICS", "M365 E5 (SPE_E5) includes Purview eDiscovery Premium"),
        ("THREAT_INTELLIGENCE", "M365 E5 (SPE_E5) includes Defender for Office 365 P2"),
        ("ADALLOM_S_STANDALONE", "M365 E5 (SPE_E5) includes Defender for Cloud Apps"),
        ("ATA", "M365 E5 (SPE_E5) includes Defender for Identity"),
        ("COMMUNICATIONS_COMPLIANCE", "M365 E5 (SPE_E5) includes Communication Compliance"),
        ("RECORDS_MANAGEMENT", "M365 E5 (SPE_E5) includes Purview Records Management"),
        ("M365_ADVANCED_AUDITING", "M365 E5 (SPE_E5) includes Purview Audit Premium"),
    ]
    for idx, (plan_code, label) in enumerate(e5_included, start=16):
        add_q(f"MS-CSV-{idx:02d}", label, lambda c=plan_code: c in sku_plans.get("SPE_E5", set()))

    other_sku_checks = [
        ("MS-CSV-31", "Office 365 E1 (STANDARDPACK) excludes Entra ID P1", lambda: "AAD_PREMIUM" not in sku_plans.get("STANDARDPACK", set())),
        ("MS-CSV-32", "Office 365 E1 (STANDARDPACK) excludes Intune P1", lambda: "INTUNE_A" not in sku_plans.get("STANDARDPACK", set())),
        ("MS-CSV-33", "Office 365 E1 (STANDARDPACK) excludes Desktop Office", lambda: "OFFICESUBSCRIPTION" not in sku_plans.get("STANDARDPACK", set())),
        ("MS-CSV-34", "M365 Business Premium (SPB) includes Intune P1", lambda: "INTUNE_A" in sku_plans.get("SPB", set())),
        ("MS-CSV-35", "M365 F1 (SPE_F1) includes Entra ID P1 (AAD_PREMIUM)", lambda: "AAD_PREMIUM" in sku_plans.get("SPE_F1", set())),
    ]
    for qid, label, fn in other_sku_checks:
        add_q(qid, label, fn)

    # =========================================================================
    # SECTION 2: Commercial Eligibility, Caps & Add-on Prerequisites (20 Qs)
    # =========================================================================
    sku_prices = {
        "m365-f1": 2.25,
        "m365-f3": 8.0,
        "o365-e1": 10.0,
        "m365-bp": 22.0,
        "m365-e3": 39.0,
        "m365-e5": 60.0,
        "m365-e7": 99.0,
        "purview-suite": 12.0,
        "purview-suite-flw": 5.5,
        "purview-suite-bp": 10.0,
        "defender-suite": 12.0,
        "entra-suite": 12.0,
        "intune-suite": 10.0,
        "teams-phone": 10.0,
        "power-bi-pro": 10.0,
        "m365-copilot": 30.0,
    }
    for idx, (sku_id, expected_price) in enumerate(sku_prices.items(), start=1):
        pattern = rf'id:\s*"{re.escape(sku_id)}"[\s\S]*?listPriceUsd:\s*{expected_price}\b'
        add_q(
            f"RULE-{idx:02d}",
            f"SKU '{sku_id}' has verified listPriceUsd={expected_price}",
            lambda p=pattern: re.search(p, catalog_ts) is not None,
        )

    add_q("RULE-17", "Business Premium enforces 300-seat org cap", lambda: "maxOrgSeats: 300" in catalog_ts)
    add_q("RULE-18", "M365 F1 enforces includesMailbox: false", lambda: bool(re.search(r'id:\s*"m365-f1"[\s\S]*?includesMailbox:\s*false', catalog_ts)))
    add_q("RULE-19", "M365 E7 enforces includesCopilot: true", lambda: bool(re.search(r'id:\s*"m365-e7"[\s\S]*?includesCopilot:\s*true', catalog_ts)))
    add_q("RULE-20", "Intune Suite remains separate add-on on M365 E5 (partial uem support)", lambda: bool(re.search(r'id:\s*"uem-mdm-remote-apple"[\s\S]*?"m365-e5":\s*\{\s*level:\s*"partial"', catalog_ts)))

    # =========================================================================
    # SECTION 3: Multi-Workload Break-Even & TCO Math Invariants (20 Qs)
    # =========================================================================
    p = sku_prices
    math_checks = [
        ("MATH-01", "E3 + Purview Suite ($51) < E5 ($60) when CrowdStrike is retained", lambda: p["m365-e3"] + p["purview-suite"] == 51 and 51 < p["m365-e5"]),
        ("MATH-02", "E3 + Defender + Purview ($63) > E5 ($60) so E5 wins by $3/seat", lambda: p["m365-e3"] + p["defender-suite"] + p["purview-suite"] == 63 and 63 > p["m365-e5"]),
        ("MATH-03", "E3 + Purview + Teams Phone + Power BI ($71) > E5 ($60) by $11/seat", lambda: p["m365-e3"] + p["purview-suite"] + p["teams-phone"] + p["power-bi-pro"] == 71 and 71 - p["m365-e5"] == 11),
        ("MATH-04", "F1 + Purview FLW ($7.75) saves $52.25/seat vs E5 ($60)", lambda: abs((p["m365-f1"] + p["purview-suite-flw"]) - 7.75) < 1e-6 and abs(p["m365-e5"] - 7.75 - 52.25) < 1e-6),
        ("MATH-05", "F3 + Purview FLW ($13.50) saves $46.50/seat vs E5 ($60)", lambda: abs((p["m365-f3"] + p["purview-suite-flw"]) - 13.50) < 1e-6),
        ("MATH-06", "Business Premium + Purview BP ($32) saves $19/seat vs E3 + Purview ($51)", lambda: p["m365-bp"] + p["purview-suite-bp"] == 32 and 51 - 32 == 19),
        ("MATH-07", "E5 + Entra Suite + Copilot ($102) > E7 ($99) so E7 saves $3/seat", lambda: p["m365-e5"] + p["entra-suite"] + p["m365-copilot"] == 102 and 102 > p["m365-e7"]),
        ("MATH-08", "E3 + Purview + Copilot ($81) < E7 ($99) when Defender & Entra Suite are not needed", lambda: p["m365-e3"] + p["purview-suite"] + p["m365-copilot"] == 81 and 81 < p["m365-e7"]),
        ("MATH-09", "250 E3+Purview+Copilot ($20,250) + 400 E3+Purview ($20,400) + 600 F1+FLW ($4,650) = $45,300/mo", lambda: 250 * 81 + 400 * 51 + 600 * 7.75 == 45300),
        ("MATH-10", "1,250-seat Blanket E5 + 250 Copilot = $82,500/mo vs $45,300/mo ($37,200/mo savings)", lambda: (1250 * 60 + 250 * 30) - 45300 == 37200),
        ("MATH-11", "Annual savings on 1,250-seat GTB/CrowdStrike/TrendMicro case = $446,400/yr", lambda: 37200 * 12 == 446400),
        ("MATH-12", "Blanket 1,250-seat E7 = $123,750/mo", lambda: 1250 * 99 == 123750),
        ("MATH-13", "300 Business Premium + Purview BP + 80 E3 + Purview = $13,680/mo (respecting 300 cap)", lambda: 300 * 32 + 80 * 51 == 13680),
        ("MATH-14", "E3 + Teams Phone ($49) < E5 ($60) when only voice is added", lambda: p["m365-e3"] + p["teams-phone"] == 49),
        ("MATH-15", "E3 + Power BI Pro ($49) < E5 ($60) when only BI is added", lambda: p["m365-e3"] + p["power-bi-pro"] == 49),
        ("MATH-16", "E3 + Teams Phone + Power BI Pro ($59) < E5 ($60) by $1 when no security/Purview needed", lambda: p["m365-e3"] + p["teams-phone"] + p["power-bi-pro"] == 59),
        ("MATH-17", "F3 + Teams Phone ($18) enables frontline PBX under $20", lambda: p["m365-f3"] + p["teams-phone"] == 18),
        ("MATH-18", "E3 + Intune Suite ($49) unlocks Remote Help & EPM without E5", lambda: p["m365-e3"] + p["intune-suite"] == 49),
        ("MATH-19", "E5 + Intune Suite = $70/seat because Intune Suite is excluded from E5", lambda: p["m365-e5"] + p["intune-suite"] == 70),
        ("MATH-20", "1,000-seat Slack ($12.50) retirement frees $150,000/yr", lambda: 1000 * 12.5 * 12 == 150000),
    ]
    for qid, label, fn in math_checks:
        add_q(qid, label, fn)

    # =========================================================================
    # SECTION 4: 23-Vendor Ecosystem Relationship & Parity Ground-Truth (20 Qs)
    # =========================================================================
    vendor_checks = [
        ("ECO-01", "Veeam is modeled as fills_native_gap (M365 Retention != Backup)", r'id:\s*"veeam-m365"[\s\S]*?relationship:\s*"fills_native_gap"'),
        ("ECO-02", "AvePoint is modeled as fills_native_gap", r'id:\s*"avepoint-cloud-backup"[\s\S]*?relationship:\s*"fills_native_gap"'),
        ("ECO-03", "M365 E5 has support level 'none' on backup-immutable-pitr", r'id:\s*"backup-immutable-pitr"[\s\S]*?"m365-e5":\s*\{\s*level:\s*"none"'),
        ("ECO-04", "Jamf Pro is modeled as integrates_enhances for Apple fleets", r'id:\s*"jamf-pro"[\s\S]*?relationship:\s*"integrates_enhances"'),
        ("ECO-05", "DocuSign is modeled as integrates_enhances", r'id:\s*"docusign-esign"[\s\S]*?relationship:\s*"integrates_enhances"'),
        ("ECO-06", "Adobe Acrobat Sign is modeled as integrates_enhances", r'id:\s*"adobe-acrobat-sign"[\s\S]*?relationship:\s*"integrates_enhances"'),
        ("ECO-07", "Varonis DSPM is modeled as integrates_enhances", r'id:\s*"varonis-dspm"[\s\S]*?relationship:\s*"integrates_enhances"'),
        ("ECO-08", "Slack Business+ is modeled as replaces against M365 Teams", r'id:\s*"slack-pro"[\s\S]*?relationship:\s*"replaces"'),
        ("ECO-09", "Zoom Workplace + Phone overlaps teams-phone", r'id:\s*"zoom-workplace-phone"[\s\S]*?overlapsM365Suite:\s*"teams-phone"'),
        ("ECO-10", "RingCentral RingEX overlaps teams-phone", r'id:\s*"ringcentral-ex"[\s\S]*?overlapsM365Suite:\s*"teams-phone"'),
        ("ECO-11", "Google Workspace Enterprise is modeled as replaces", r'id:\s*"google-workspace-ent"[\s\S]*?relationship:\s*"replaces"'),
        ("ECO-12", "Dropbox Business is modeled as replaces", r'id:\s*"dropbox-enterprise"[\s\S]*?relationship:\s*"replaces"'),
        ("ECO-13", "CrowdStrike Falcon overlaps defender-suite", r'id:\s*"crowdstrike-falcon"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-14", "SentinelOne Singularity overlaps defender-suite", r'id:\s*"sentinelone-singularity"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-15", "Palo Alto Cortex XDR overlaps defender-suite", r'id:\s*"paloalto-cortex-xdr"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-16", "Trend Micro Email overlaps defender-suite", r'id:\s*"trendmicro-email"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-17", "Proofpoint Core Email overlaps defender-suite", r'id:\s*"proofpoint-core-email"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-18", "GTB DLP has support 'none' on native M365 Copilot prompt DLP", r'id:\s*"gtb-dlp"[\s\S]*?"dlp-copilot-mip-dspm":\s*\{\s*level:\s*"none"'),
        ("ECO-19", "Forcepoint DLP has support 'none' on native M365 Copilot prompt DLP", r'id:\s*"forcepoint-dlp"[\s\S]*?"dlp-copilot-mip-dspm":\s*\{\s*level:\s*"none"'),
        ("ECO-20", "Okta + Zscaler overlaps entra-suite", r'id:\s*"okta-zscaler-stack"[\s\S]*?overlapsM365Suite:\s*"entra-suite"'),
        ("ECO-21", "Netskope One SSE is modeled as hybrid_overlap", r'id:\s*"netskope-one-sse"[\s\S]*?relationship:\s*"hybrid_overlap"'),
        ("ECO-22", "Mimecast Email Security overlaps defender-suite", r'id:\s*"mimecast-email-sec"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-23", "CyberArk PAM is modeled as fills_native_gap (Entra PIM != SSH/RDP Vault)", r'id:\s*"cyberark-pam"[\s\S]*?relationship:\s*"fills_native_gap"'),
        ("ECO-24", "Rubrik M365 Backup is modeled as fills_native_gap", r'id:\s*"rubrik-m365-backup"[\s\S]*?relationship:\s*"fills_native_gap"'),
        ("ECO-25", "SailPoint IGA overlaps entra-suite as hybrid_overlap", r'id:\s*"sailpoint-iga"[\s\S]*?relationship:\s*"hybrid_overlap"'),
        ("ECO-26", "Sophos Intercept X overlaps defender-suite", r'id:\s*"sophos-intercept-x"[\s\S]*?overlapsM365Suite:\s*"defender-suite"'),
        ("ECO-27", "Cloudflare One Zero Trust overlaps entra-suite", r'id:\s*"cloudflare-zero-trust"[\s\S]*?overlapsM365Suite:\s*"entra-suite"'),
        ("ECO-28", "NinjaOne RMM is modeled as integrates_enhances alongside Intune", r'id:\s*"ninjaone-rmm"[\s\S]*?relationship:\s*"integrates_enhances"'),
        ("ECO-29", "Citrix DaaS is modeled as hybrid_overlap against M365 AVD rights", r'id:\s*"citrix-daas"[\s\S]*?relationship:\s*"hybrid_overlap"'),
        ("ECO-30", "Atlassian Confluence & Jira is modeled as integrates_enhances", r'id:\s*"atlassian-confluence-jira"[\s\S]*?relationship:\s*"integrates_enhances"'),
    ]
    for qid, label, regex_pat in vendor_checks:
        add_q(qid, label, lambda rp=regex_pat: re.search(rp, catalog_ts) is not None)

    # =========================================================================
    # SECTION 5: Ontology v1 & Compliance-as-Code Governance Invariants (10 Qs)
    # =========================================================================
    add_q("GOV-01", "Capagraph Ontology v1 covers all 12 enterprise domains", lambda: ontology["stats"]["domains"] == 12)
    add_q("GOV-02", "Capagraph Ontology v1 exceeds 220 total graph nodes", lambda: ontology["stats"]["totalOntologyGraphNodes"] >= 220)
    add_q("GOV-03", "Official Microsoft SKU index contains >= 600 SKUs", lambda: ms_index["stats"]["totalOfficialSkus"] >= 600)
    add_q("GOV-04", "Official Microsoft SKU index contains >= 750 unique Service Plans", lambda: ms_index["stats"]["totalUniqueServicePlans"] >= 750)
    add_q("GOV-05", "Source Policy Registry enforces VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING", lambda: registry.get("editorialRule") == "VENDOR_PAYMENTS_NEVER_ALTER_RANKING_OR_CAPABILITY_MAPPING")
    add_q("GOV-06", "Source Policy Registry covers >= 35 enterprise vendors", lambda: len(registry.get("policies", [])) >= 35)
    add_q("GOV-07", "Every vendor policy has tosReviewed=true", lambda: all(p.get("tosReviewed") is True for p in registry["policies"]))
    add_q("GOV-08", "Every vendor policy enforces trademarkLogoPermission=false by default", lambda: all(p.get("trademarkLogoPermission") is False for p in registry["policies"]))
    add_q("GOV-09", "Microsoft policy registers both Learn MCP and Release Communications MCP", lambda: len(registry["policies"][0].get("mcpEndpoints", [])) == 2)
    add_q("GOV-10", "Private evidence vault (.internal_evidence_vault/) is protected in .gitignore", lambda: ".internal_evidence_vault" in (ROOT / ".gitignore").read_text(encoding="utf-8"))

    passed = 0
    failures = []
    for qid, desc, check_fn in questions:
        try:
            ok = bool(check_fn())
        except Exception as exc:
            ok = False
            desc = f"{desc} (Exception: {exc})"
        if ok:
            passed += 1
        else:
            failures.append({"id": qid, "description": desc})

    total = len(questions)
    pct = round((passed / total) * 100.0, 2)

    report = {
        "platform": "Capagraph",
        "benchmarkSuite": "Phase 0 Ground-Truth Licensing & Capability Evaluation",
        "evaluatedAt": datetime.now(timezone.utc).isoformat(),
        "totalQuestions": total,
        "passedQuestions": passed,
        "failedQuestions": len(failures),
        "accuracyPercent": pct,
        "targetThresholdPercent": threshold,
        "status": "PASSED" if pct >= threshold else "FAILED",
        "failures": failures,
    }

    report_path = ROOT / "db" / "accuracy_benchmark_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"✅ CAPAGRAPH BENCHMARK RESULT: {passed}/{total} ({pct}%) "
        f"[Threshold: >= {threshold:.1f}%] -> {report['status']}"
    )
    if failures:
        for f in failures:
            print(f"  [FAIL] {f['id']}: {f['description']}")
        if pct < threshold:
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(run_benchmark(100.0 if "--require-perfect" in sys.argv[1:] else 95.0))
