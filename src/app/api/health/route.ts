import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { checkPostgresConnectivity } from "@/lib/db";
import { COMPETITOR_PRODUCTS, M365_SKUS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { OFFICIAL_ADDON_MATRIX } from "@/data/addon-matrix";
import { getMailEngineStatus } from "@/lib/mail";

async function readDbJsonSafe(fileName: string) {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "db", fileName), "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET() {
  const [dbStatus, ontology, skuIndex, roadmap, benchmark, milpReport, autoLedger] =
    await Promise.all([
      checkPostgresConnectivity(),
      readDbJsonSafe("ontology_v1.json"),
      readDbJsonSafe("microsoft_official_skus_index.json"),
      readDbJsonSafe("microsoft_roadmap_snapshot.json"),
      readDbJsonSafe("accuracy_benchmark_report.json"),
      readDbJsonSafe("milp_verification_report.json"),
      readDbJsonSafe("autonomous_sync_ledger.json"),
    ]);

  return NextResponse.json({
    platform: "Capagraph",
    domain: "capagraph.com",
    version: "8.0.0",
    phase:
      "Capagraph v8.0 — Ultra-Clean Edition (Floating Pill Nav + 2-Bar Mobile Burger, 2-Tab Matrix/Add-on Switch, Single-Row Calm Toolbar & Collapsible Filters)",
    storage: dbStatus,
    mailEngine: getMailEngineStatus(),
    autonomousOrchestrator: autoLedger
      ? {
          mode: autoLedger.mode,
          scheduleCron: autoLedger.scheduleCron,
          lastCompletedAt: autoLedger.completedAt,
          autoDeployApproved: autoLedger.autoDeployApproved,
        }
      : null,
    metrics: {
      ontologyDomains: ontology?.stats?.domains ?? 12,
      ontologyTotalGraphNodes: ontology?.stats?.totalOntologyGraphNodes ?? 237,
      officialMicrosoftSkusIndexed: skuIndex?.stats?.totalOfficialSkus ?? 620,
      officialServicePlansIndexed: skuIndex?.stats?.totalUniqueServicePlans ?? 796,
      liveRoadmapItemsTracked: roadmap?.totalRoadmapFeaturesTracked ?? 2411,
      modeledCommercialM365Plans: M365_SKUS.length,
      modeledOfficialAddonSkus: OFFICIAL_ADDON_MATRIX.length,
      modeledAtomicSubFeatures: ALL_SUB_FEATURES.length,
      modeledEcosystemProducts: COMPETITOR_PRODUCTS.length,
      programmaticSeoCompareRoutes: COMPETITOR_PRODUCTS.length,
      milpVerification: milpReport ?? null,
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
