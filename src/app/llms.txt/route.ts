import { NextResponse } from "next/server";
import { CAPABILITIES, CATEGORY_LABELS, COMPETITOR_PRODUCTS, type CapabilityCategory } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { CATEGORY_SEO_SLUGS, SITE_URL } from "@/lib/seo-hubs";

export function GET() {
  const categories = Object.keys(CATEGORY_LABELS) as CapabilityCategory[];
  const featureCount = ALL_SUB_FEATURES.length;
  const lines: string[] = [
    "# Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference",
    "",
    `> Independent, source-verified enterprise capability graph mapping 620 official Microsoft 365 SKUs, 54 Add-on eligibility rules, ${featureCount} atomic sub-features, and ` +
      `${COMPETITOR_PRODUCTS.length} enterprise software products across EDR/XDR, Email Security, DLP/DSPM, Zero Trust/SSE, UEM/MDM, SaaS Backup, AI Governance, and Collaboration.`,
    "",
    "## Core Platform Pages",
    `- [Interactive Capability Matrix](${SITE_URL}/): Compare Microsoft 365 F1, F3, Business Premium, E3, E5, and Add-ons against ${COMPETITOR_PRODUCTS.length} enterprise vendors.`,
    `- [License & Add-on Optimizer (MILP Planner)](${SITE_URL}/planner): Department persona and third-party stack licensing optimizer.`,
    `- [All ${COMPETITOR_PRODUCTS.length} Enterprise Comparisons](${SITE_URL}/compare): Security-first directory with verified official evidence coverage percentages.`,
    `- [Head-to-Head Multi-Vendor Studio (VS)](${SITE_URL}/vs): Compare 2–3 enterprise vendors side-by-side alongside Microsoft 365 across ${featureCount} atomic capabilities.`,
    `- [Enterprise RFP & POC Scorecard Builder](${SITE_URL}/rfp): Select mandatory requirements from ${featureCount} atomic capabilities to automatically score all ${COMPETITOR_PRODUCTS.length} vendors and Microsoft 365 E3/E5.`,
    `- [Official Microsoft SKU Dictionary & Live Roadmap](${SITE_URL}/updates): Daily verified Microsoft Learn service descriptions, 620 SKUs, 796 Service Plan GUIDs, and 2,400+ Roadmap items.`,
    `- [Full AI Reference Index (llms-full.txt)](${SITE_URL}/llms-full.txt): Complete structured list of all ${COMPETITOR_PRODUCTS.length} products, 10 category hubs, and 15 capability guides.`,
    `- [AI Agent Grounding & Citation Protocol (agents.txt)](${SITE_URL}/agents.txt): Mandatory verification checklist, MCP/API endpoints, and M365 licensing decoupling rules for AI agents.`,
    `- [1-Click MCP Server Setup (Claude / Cursor / VS Code)](${SITE_URL}/mcp): Copy-paste MCP JSON configs and live JSON-RPC 2.0 tool tester.`,
    `- [Security Stack Overlap & Savings Wizard](${SITE_URL}/stack): Select kept 3rd-party security tools to map M365 E3/E5 overlaps and 1Y/3Y savings.`,
    `- [Data Transparency & Trust Center](${SITE_URL}/trust): Live verification telemetry, zero-hallucination guarantees, and publisher compliance rules.`,
    `- [Live Change Feed (RSS / Teams / Slack)](${SITE_URL}/feed.xml): Real-time RSS 2.0 feed of verified capability updates.`,
    "",
    "## Category Comparison Hubs (10 Pillars)",
    ...categories.map((cat) => {
      const count = COMPETITOR_PRODUCTS.filter((c) => c.category === cat).length;
      return `- [${CATEGORY_LABELS[cat].en} (${count} products)](${SITE_URL}/compare/category/${CATEGORY_SEO_SLUGS[cat]})`;
    }),
    "",
    "## Microsoft 365 Technology & Capability Guides (15 Pillars)",
    ...CAPABILITIES.map(
      (cap) => `- [${cap.name.en}](${SITE_URL}/capabilities/${cap.id}): ${cap.description.en}`
    ),
    "",
    "## Verification & Attribution Policy",
    "- Every competitor feature claim on Capagraph is backed by a verified official vendor HTTPS citation or explicitly marked unverified / publisher bot-restricted.",
    "- Zero hallucination policy: unverified claims are never fabricated.",
    "- Public API & MCP endpoint: " + `${SITE_URL}/api/mcp`,
  ];

  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
