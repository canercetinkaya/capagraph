import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security";
import { promises as fs } from "fs";
import path from "path";
import { analyzeNaturalLanguageAdvisory } from "@/lib/advisor-engine";
import { Locale } from "@/data/catalog";

export const SAMPLE_ADVISOR_PROMPTS = [
  {
    id: "hybrid-gtb-crowdstrike-copilot",
    title: {
      tr: "Karma Profil + GTB DLP Geçişi + CrowdStrike Koruma + Copilot",
      en: "Mixed Personas + GTB DLP Migration + CrowdStrike Keep + Copilot",
    },
    prompt: {
      tr: "450 merkez ofis kullanıcımız M365 E3'te, 180 eski şube kullanıcımız O365 E1 + On-Prem Office kullanıyor, 320 saha çalışanımız F1'de. 120 yöneticide Copilot açacağız. Ortamda CrowdStrike Falcon ve Trend Micro Email korunacak, GTB DLP yerine Purview'a geçilecek. En uygun resmi lisans kurgusu nedir?",
      en: "We have 450 corporate office users on M365 E3, 180 legacy branch users on O365 E1 + On-Prem Office, and 320 frontline workers on F1. Adding Copilot for 120 executives. Keeping CrowdStrike Falcon and Trend Micro Email, migrating off GTB DLP to Microsoft Purview. What is the optimal verified license mix?",
    },
  },
  {
    id: "ea-2600-tier-b-milp",
    title: {
      tr: "2.600 Koltuk EA Seviye B İndirimi + Zoom & Tableau Konsolidasyonu",
      en: "2,600-Seat EA Level B Volume Tier + Zoom & Tableau Consolidation",
    },
    prompt: {
      tr: "2600 kurumsal bilgi çalışanımız var. Zoom Phone ve Tableau Cloud sözleşmelerinden Microsoft 365'e konsolide olmak istiyoruz, Veeam M365 Backup kalacak. MILP çözücü ile EA indirim kademesini bozmadan en uygun paket karışımını hesapla.",
      en: "We have 2,600 corporate knowledge workers. Consolidating Zoom Phone and Tableau Cloud into Microsoft 365 while keeping Veeam M365 Backup. Compute the optimal EA vs CSP mix without losing our EA Level B volume discount.",
    },
  },
  {
    id: "partner-380-coexistence",
    title: {
      tr: "380 Koltuk Partner Birlikte Yaşam (Jamf + DocuSign + Veeam)",
      en: "380-Seat Partner Co-Existence (Jamf + DocuSign + Veeam)",
    },
    prompt: {
      tr: "220 merkez ofis çalışanı ve 160 depo saha çalışanı var. Jamf Pro, DocuSign ve Veeam yedekleme korunacak; Slack Pro ve Forcepoint DLP Microsoft 365'e taşınacak. 300 koltuk kotasını en verimli nasıl kullanırız?",
      en: "220 corporate office users and 160 warehouse frontline staff. Keeping Jamf Pro, DocuSign, and Veeam M365 Backup; migrating Slack Pro and Forcepoint DLP to Microsoft 365. Show optimal 300-seat cap allocation and official citations.",
    },
  },
  {
    id: "e7-frontier-intune-backup-proof",
    title: {
      tr: "Mayıs 2026 M365 E7 Kapsam & Resmi SKU GUID Kanıt Sorgusu",
      en: "May 2026 M365 E7 Scope & Official SKU GUID Verification",
    },
    prompt: {
      tr: "Mayıs 2026 M365 E7 Frontier Suite içinde Intune Suite ve fidye yazılımı yedeklemesi (SaaS Backup) var mı? Resmi Microsoft SKU String ID ve doküman kanıtlarıyla açıkla.",
      en: "Does May 2026 M365 E7 Frontier Suite include Microsoft Intune Suite and immutable SaaS Backup? Prove with official Microsoft SKU String IDs and documentation citations.",
    },
  },
];

async function lookupOfficialMicrosoftCatalogMatches(stringIds: string[]) {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), "db", "microsoft_official_skus_index.json"),
      "utf-8"
    );
    const parsed = JSON.parse(raw);
    const skus: Array<{
      productDisplayName: string;
      stringId: string;
      guid: string;
      servicePlansCount: number;
      sampleServicePlans: string[];
    }> = [];

    const wanted = new Set(stringIds.map((s) => s.toUpperCase()));
    for (const item of parsed.skus || []) {
      if (wanted.has(String(item.stringId || "").toUpperCase())) {
        skus.push({
          productDisplayName: item.productName || item.productDisplayName || item.stringId,
          stringId: item.stringId,
          guid: item.guid,
          servicePlansCount: Array.isArray(item.servicePlans) ? item.servicePlans.length : 0,
          sampleServicePlans: Array.isArray(item.servicePlans)
            ? item.servicePlans
                .slice(0, 5)
                .map(
                  (sp: { friendlyName?: string; code?: string; servicePlanName?: string }) =>
                    sp.friendlyName || sp.code || sp.servicePlanName || ""
                )
                .filter(Boolean)
            : [],
        });
      }
    }
    return skus;
  } catch {
    return [];
  }
}

export async function GET() {
  return NextResponse.json({
    engine: "Capagraph Neuro-Symbolic Grounded Advisor v1.0",
    guarantee:
      "Every numerical figure is computed deterministically by the Capagraph MILP Solver; every capability claim links to a verified official documentation URL and SKU String ID.",
    samplePrompts: SAMPLE_ADVISOR_PROMPTS,
  });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`advisor:ip:${clientIp}`, 20, 5 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many advisor requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }
  if (isPayloadTooLarge(request, 262_144)) {
    return NextResponse.json(
      { error: "Request payload exceeds 256 KB limit." },
      { status: 413 }
    );
  }

  try {
    const body = await request.json();
    const prompt = String(body?.prompt || "").trim();
    const locale: Locale = body?.locale === "en" ? "en" : "tr";

    if (prompt.length < 6 || prompt.length > 4000) {
      return NextResponse.json(
        { error: "Prompt must be between 6 and 4000 characters." },
        { status: 400 }
      );
    }

    const advisory = analyzeNaturalLanguageAdvisory(prompt, locale);
    const officialStringIds = advisory.citations
      .map((c) => c.officialStringId)
      .filter((x): x is string => Boolean(x));

    const officialCatalogRecords = await lookupOfficialMicrosoftCatalogMatches(
      officialStringIds
    );

    return NextResponse.json({
      ...advisory,
      officialCatalogRecords,
      provenance: {
        engineType: "deterministic_rule_based",
        isGenerativeAi: false,
      },
      disclaimer:
        "Indicative licensing simulation based on public list prices and official documentation; not a binding vendor quote or legal/financial advice.",
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to evaluate advisory prompt." },
      { status: 500 }
    );
  }
}
