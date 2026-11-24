import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

async function readDbJson(fileName: string) {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "db", fileName), "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET() {
  const [ledger, verifiedFacts, onboardedVendors, quarantineLog] = await Promise.all([
    readDbJson("autonomous_sync_ledger.json"),
    readDbJson("autonomous_verified_facts.json"),
    readDbJson("autonomous_onboarded_vendors.json"),
    readDbJson("autonomous_quarantine_log.json"),
  ]);

  return NextResponse.json({
    architecture: "Capagraph Zero-Touch Self-Validating Multi-Agent Pipeline v1.2",
    costProfile:
      "Best ROI: Native GitHub Models (gpt-4o-mini via built-in GITHUB_TOKEN = $0/mo) with seamless Gemini 2.5 Flash & Azure OpenAI auto-failover.",
    schedule: "Daily 03:15 UTC (06:15 TRT) via GitHub Actions Cron + On-Demand Dispatch",
    ledger,
    verifiedFacts,
    onboardedVendors,
    quarantineLog,
  });
}
