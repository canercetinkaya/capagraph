import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

interface OntologyNode {
  id: string;
  domain: string;
  domainName: { tr: string; en: string };
  group: string;
  groupName: { tr: string; en: string };
  name: { tr: string; en: string };
  microsoftServicePlanHints: string[];
}

interface OntologyPayload {
  platform: string;
  ontologyVersion: string;
  generatedAt: string;
  stats: {
    domains: number;
    subcategories: number;
    atomicCapabilityNodes: number;
    totalOntologyGraphNodes: number;
  };
  domains: {
    order: number;
    slug: string;
    name: { tr: string; en: string };
    groupCount: number;
    capabilityNodeCount: number;
  }[];
  nodes: OntologyNode[];
}

let cachedOntology: OntologyPayload | null = null;

async function loadOntology(): Promise<OntologyPayload> {
  if (cachedOntology) return cachedOntology;
  const p = path.join(process.cwd(), "db", "ontology_v1.json");
  const raw = await fs.readFile(p, "utf-8");
  cachedOntology = JSON.parse(raw) as OntologyPayload;
  return cachedOntology;
}

export async function GET(request: NextRequest) {
  try {
    const ontology = await loadOntology();
    const domain = (request.nextUrl.searchParams.get("domain") || "").trim();
    const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    const filtered = ontology.nodes.filter((n) => {
      if (domain && domain !== "all" && n.domain !== domain) return false;
      if (!q) return true;
      return (
        n.id.toLowerCase().includes(q) ||
        n.name.tr.toLowerCase().includes(q) ||
        n.name.en.toLowerCase().includes(q) ||
        n.microsoftServicePlanHints.some((sp) => sp.toLowerCase().includes(q))
      );
    });

    return NextResponse.json({
      platform: ontology.platform,
      ontologyVersion: ontology.ontologyVersion,
      stats: ontology.stats,
      domains: ontology.domains,
      matchedCount: filtered.length,
      nodes: filtered.slice(0, 60),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Capagraph Ontology v1" },
      { status: 500 }
    );
  }
}
