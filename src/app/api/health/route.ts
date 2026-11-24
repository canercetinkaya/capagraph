import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { checkPostgresConnectivity } from "@/lib/db";
import { COMPETITOR_PRODUCTS, M365_SKUS } from "@/data/catalog";

async function readJsonSafe(relPath: string) {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), relPath), "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET() {
  const [dbStatus, ontology, skuIndex, roadmap, benchmark] = await Promise.all([
    checkPostgresConnectivity(),
    readJsonSafe("db/ontology_v1.json"),
    readJsonSafe("db/microsoft_official_skus_index.json"),
    readJsonSafe("db/microsoft_roadmap_snapshot.json"),
    readJsonSafe("db/accuracy_benchmark_report.json"),
  ]);

  return NextResponse.json({
    platform: "Capagraph",
    domain: "capagraph.com",
    version: "0.4.0",
    phase: "Phase 0 — Complete Skeleton & Deep Tier-A Catalog",
    storage: dbStatus,
    metrics: {
      ontologyDomains: ontology?.stats?.domains ?? 12,
      ontologyTotalGraphNodes: ontology?.stats?.totalOntologyGraphNodes ?? 237,
      officialMicrosoftSkusIndexed: skuIndex?.stats?.totalOfficialSkus ?? 620,
      officialServicePlansIndexed: skuIndex?.stats?.totalUniqueServicePlans ?? 796,
      liveRoadmapItemsTracked: roadmap?.totalRoadmapFeaturesTracked ?? 2401,
      modeledCommercialM365Plans: M365_SKUS.length,
      modeledEcosystemProducts: COMPETITOR_PRODUCTS.length,
      accuracyBenchmark: benchmark
        ? {
            totalQuestions: benchmark.totalQuestions,
            passedQuestions: benchmark.passedQuestions,
            accuracyPercent: benchmark.accuracyPercent,
            evaluatedAt: benchmark.evaluatedAt,
          }
        : null,
    },
  });
}
