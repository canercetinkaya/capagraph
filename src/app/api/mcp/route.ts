import { NextRequest, NextResponse } from "next/server";
import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  M365_SKUS,
  SCENARIO_PRESETS,
} from "@/data/catalog";
import { runDeterministicOptimizer } from "@/lib/optimizer";

const MCP_SERVER_INFO = {
  name: "capagraph-mcp-server",
  version: "1.0.0",
  protocolVersion: "2025-03-26",
  description:
    "Capagraph (capagraph.com) — Independent, official-fact-grounded enterprise software capability graph and licensing optimization MCP server.",
};

const MCP_TOOLS = [
  {
    name: "optimize_m365_licensing",
    description:
      "Deterministically computes the lowest-cost compliant Microsoft 365 SKU + Add-on basket per workforce persona while accounting for retained or migrating 3rd-party tools (CrowdStrike, GTB DLP, Trend Micro, Forcepoint, SentinelOne, Proofpoint, Okta).",
    inputSchema: {
      type: "object",
      properties: {
        presetId: {
          type: "string",
          description:
            "Optional preset scenario ID ('gtb-copilot-enterprise', 'smb-300-cap', 'frontline-heavy-okta').",
        },
        agreementMode: {
          type: "string",
          enum: ["ea_enterprise", "csp_hybrid_cap"],
          default: "ea_enterprise",
        },
      },
    },
  },
  {
    name: "compare_competitor_with_m365",
    description:
      "Returns official-citation-backed capability parity, ecosystem gains, and architectural watchouts between a 3rd-party product (e.g., 'gtb-dlp', 'crowdstrike-falcon', 'trendmicro-email') and Microsoft 365 (E3, Purview Suite, E5, E7).",
    inputSchema: {
      type: "object",
      required: ["competitorId"],
      properties: {
        competitorId: {
          type: "string",
          enum: COMPETITOR_PRODUCTS.map((c) => c.id),
        },
      },
    },
  },
  {
    name: "list_m365_2026_skus",
    description:
      "Lists verified 2026 Microsoft 365 base plans and modular add-on suites (including May 2026 M365 E7, Purview Suite, Purview Suite FLW, and Defender Suite) with official documentation links.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

export async function GET() {
  return NextResponse.json({
    server: MCP_SERVER_INFO,
    transport: "Streamable HTTP JSON-RPC 2.0",
    tools: MCP_TOOLS,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id = 1, method, params = {} } = body;

    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_SERVER_INFO.protocolVersion,
          serverInfo: MCP_SERVER_INFO,
          capabilities: { tools: {} },
        },
      });
    }

    if (method === "tools/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: { tools: MCP_TOOLS },
      });
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === "list_m365_2026_skus") {
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(M365_SKUS, null, 2),
              },
            ],
          },
        });
      }

      if (toolName === "compare_competitor_with_m365") {
        const comp = COMPETITOR_PRODUCTS.find((c) => c.id === args.competitorId);
        if (!comp) {
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Unknown competitorId: ${args.competitorId}` },
          });
        }
        const rows = CAPABILITIES.filter(
          (cap) => comp.capabilities[cap.id] || cap.category === comp.category || cap.isCriticalForCopilot
        ).map((cap) => ({
          capabilityId: cap.id,
          capability: cap.name.en,
          competitorSupport: comp.capabilities[cap.id]?.level || "none",
          competitorNote: comp.capabilities[cap.id]?.architectureNote.en || "Not supported natively.",
          competitorOfficialUrl: comp.capabilities[cap.id]?.citationUrl || comp.officialUrl,
          m365E3: cap.skuSupport["m365-e3"]?.level || "none",
          m365E3PlusPurviewSuite:
            cap.skuSupport["purview-suite"]?.level || cap.skuSupport["m365-e3"]?.level || "none",
          m365E5: cap.skuSupport["m365-e5"]?.level || "none",
          microsoftOfficialUrl:
            cap.skuSupport["purview-suite"]?.citationUrl ||
            cap.skuSupport["m365-e5"]?.citationUrl ||
            "",
        }));

        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    competitor: `${comp.vendor} — ${comp.productName}`,
                    officialVendorUrl: comp.officialUrl,
                    overlapsM365Suite: comp.overlapsM365Suite,
                    comparison: rows,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        });
      }

      if (toolName === "optimize_m365_licensing") {
        const preset =
          SCENARIO_PRESETS.find((p) => p.id === args.presetId) || SCENARIO_PRESETS[0];
        const result = runDeterministicOptimizer({
          personas: preset.personas,
          competitorSelections: preset.competitorSelections as Record<string, CompetitorAction>,
          requiredCapabilities: preset.requiredCapabilities,
          agreementMode: args.agreementMode === "csp_hybrid_cap" ? "csp_hybrid_cap" : "ea_enterprise",
        });

        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(result, null, 2),
              },
            ],
          },
        });
      }

      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      });
    }

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unsupported JSON-RPC method: ${method}` },
    });
  } catch (err) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: err instanceof Error ? err.message : "Invalid JSON-RPC payload",
        },
      },
      { status: 400 }
    );
  }
}
