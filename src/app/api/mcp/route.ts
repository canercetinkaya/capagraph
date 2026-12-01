import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security";
import {
  CAPABILITIES,
  COMPETITOR_PRODUCTS,
  CompetitorAction,
  M365_SKUS,
  SCENARIO_PRESETS,
  WorkforcePersona,
} from "@/data/catalog";
import { AgreementMode, runDeterministicOptimizer } from "@/lib/optimizer";
import { solveMilpLicenseMix } from "@/lib/milp-solver";
import { analyzeNaturalLanguageAdvisory } from "@/lib/advisor-engine";
import {
  OfficialSkuCatalogEntry,
  SAMPLE_GRAPH_TENANTS,
  auditGraphTenantPayload,
  parseGraphOrCsvTenantInput,
} from "@/lib/graph-tenant-audit";
import { promises as fs } from "fs";
import path from "path";

const MCP_SERVER_INFO = {
  name: "capagraph-mcp-server",
  version: "1.3.0",
  protocolVersion: "2025-03-26",
  description:
    "Capagraph (capagraph.com) — Independent enterprise capability graph, MILP integer license solver, neuro-symbolic advisor, and Microsoft Graph subscribedSkus audit MCP server.",
};

const MCP_TOOLS = [
  {
    name: "optimize_m365_licensing",
    description:
      "Deterministically computes the lowest-cost compliant Microsoft 365 SKU + Add-on basket per workforce persona across EA, CSP Hybrid 300-seat cap, or Global MILP Multi-Regime mode.",
    inputSchema: {
      type: "object",
      properties: {
        presetId: {
          type: "string",
          description:
            "Optional preset scenario ID ('gtb-copilot-enterprise', 'smb-300-cap', 'frontline-heavy-okta', 'partner-coexistence-pitch').",
        },
        agreementMode: {
          type: "string",
          enum: ["ea_enterprise", "csp_hybrid_cap", "milp_global_optimal"],
          default: "milp_global_optimal",
        },
      },
    },
  },
  {
    name: "solve_milp_license_mix",
    description:
      "Runs the exact Capagraph Piecewise-TUM Integer Linear Solver over custom workforce personas and 3rd-party tool selections, returning the provably optimal SKU mix and MilpProofCertificate.",
    inputSchema: {
      type: "object",
      required: ["personas"],
      properties: {
        personas: {
          type: "array",
          description: "Array of WorkforcePersona objects with seat counts and workload flags.",
        },
        competitorSelections: {
          type: "object",
          description: "Map of competitorId -> 'keep' | 'migrate' | 'none'.",
        },
        requiredCapabilities: {
          type: "array",
          items: { type: "string" },
        },
      },
    },
  },
  {
    name: "ask_capagraph_advisor",
    description:
      "Parses natural language discovery notes (Turkish or English), executes the MILP solver across all 3 contract regimes, and returns official Microsoft SKU String IDs and vendor citations.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: { type: "string" },
        locale: { type: "string", enum: ["tr", "en"], default: "en" },
      },
    },
  },
  {
    name: "audit_graph_subscribed_skus",
    description:
      "Audits a read-only Microsoft Graph GET /v1.0/subscribedSkus payload or CSV against 620 official Microsoft SKU GUIDs, detecting unassigned shelfware, SPE_F1=F3 traps, and MILP renewal savings.",
    inputSchema: {
      type: "object",
      properties: {
        payload: {
          description:
            "Graph subscribedSkus JSON ({ value: [...] }) or CSV string. Defaults to sample 890-seat holding tenant if omitted.",
        },
      },
    },
  },
  {
    name: "compare_competitor_with_m365",
    description:
      "Returns official-citation-backed capability parity, ecosystem gains, and architectural watchouts between a 3rd-party product and Microsoft 365 (E3, Purview Suite, E5, E7).",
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
  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`mcp:ip:${clientIp}`, 60, 5 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32029, message: "Rate limit exceeded. Please retry later." },
      },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }
  if (isPayloadTooLarge(request, 262_144)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Request payload exceeds 256 KB limit." },
      },
      { status: 413 }
    );
  }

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
            content: [{ type: "text", text: JSON.stringify(M365_SKUS, null, 2) }],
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
          (cap) =>
            comp.capabilities[cap.id] ||
            cap.category === comp.category ||
            cap.isCriticalForCopilot
        ).map((cap) => ({
          capabilityId: cap.id,
          capability: cap.name.en,
          competitorSupport: comp.capabilities[cap.id]?.level || "none",
          competitorNote:
            comp.capabilities[cap.id]?.architectureNote.en || "Not supported natively.",
          competitorOfficialUrl: comp.capabilities[cap.id]?.citationUrl || comp.officialUrl,
          m365E3: cap.skuSupport["m365-e3"]?.level || "none",
          m365E3PlusPurviewSuite:
            cap.skuSupport["purview-suite"]?.level ||
            cap.skuSupport["m365-e3"]?.level ||
            "none",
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
        const mode: AgreementMode =
          args.agreementMode === "csp_hybrid_cap" ||
          args.agreementMode === "ea_enterprise" ||
          args.agreementMode === "milp_global_optimal"
            ? args.agreementMode
            : "milp_global_optimal";
        const result = runDeterministicOptimizer({
          personas: preset.personas,
          competitorSelections: preset.competitorSelections as Record<string, CompetitorAction>,
          requiredCapabilities: preset.requiredCapabilities,
          agreementMode: mode,
        });

        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          },
        });
      }

      if (toolName === "solve_milp_license_mix") {
        const rawPersonas: WorkforcePersona[] =
          Array.isArray(args.personas) && args.personas.length > 0
            ? args.personas.slice(0, 50).map((p: WorkforcePersona) => ({
                ...p,
                seats: Math.min(1_000_000, Math.max(0, Math.floor(Number(p?.seats) || 0))),
              }))
            : SCENARIO_PRESETS[0].personas;
        const milpOut = solveMilpLicenseMix({
          personas: rawPersonas,
          competitorSelections: (args.competitorSelections || {}) as Record<
            string,
            CompetitorAction
          >,
          requiredCapabilities: Array.isArray(args.requiredCapabilities)
            ? args.requiredCapabilities.slice(0, 100)
            : [],
        });

        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(milpOut, null, 2) }],
          },
        });
      }

      if (toolName === "ask_capagraph_advisor") {
        const prompt = String(args.prompt || "").trim();
        if (!prompt || prompt.length > 4000) {
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            error: {
              code: -32602,
              message: "Argument 'prompt' is required and must be <= 4000 characters",
            },
          });
        }
        const adv = analyzeNaturalLanguageAdvisory(
          prompt,
          args.locale === "tr" ? "tr" : "en"
        );
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(adv, null, 2) }],
          },
        });
      }

      if (toolName === "audit_graph_subscribed_skus") {
        const rawPayload = args.payload ?? SAMPLE_GRAPH_TENANTS[0].payload;
        if (typeof rawPayload === "string" && rawPayload.length > 262_144) {
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: "Payload exceeds maximum size (256 KB)" },
          });
        }
        const normalizedSkus = parseGraphOrCsvTenantInput(rawPayload).slice(0, 500);
        let officialCatalog: OfficialSkuCatalogEntry[] = [];
        try {
          const raw = await fs.readFile(
            path.join(process.cwd(), "db", "microsoft_official_skus_index.json"),
            "utf-8"
          );
          const parsed = JSON.parse(raw);
          officialCatalog = Array.isArray(parsed.skus) ? parsed.skus : [];
        } catch {}
        const report = auditGraphTenantPayload({
          normalizedSkus,
          officialCatalog,
        });
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
          },
        });
      }

      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${String(toolName).slice(0, 64)}` },
      });
    }

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unsupported JSON-RPC method: ${String(method).slice(0, 64)}` },
    });
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: "Invalid JSON-RPC payload",
        },
      },
      { status: 400 }
    );
  }
}
