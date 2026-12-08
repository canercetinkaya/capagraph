import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  M365_SKUS,
  type CapabilityCategory,
} from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { CATEGORY_SEO_SLUGS } from "@/lib/seo-hubs";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import { getClientIp, isAllowedOrigin, isPayloadTooLarge } from "@/lib/security";

const MAX_QUERIES_PER_DAY = 5;
const MAX_GLOBAL_QUERIES_PER_DAY = 250;
const COOKIE_NAME = "capagraph_guide_q";

// In-memory IP daily quota map (fallback when PostgreSQL is unavailable; paired with HttpOnly cookie)
const ipQuotaMap = new Map<string, { day: string; count: number }>();
let globalMemQuota = { day: "", count: 0 };
let quotaTableInitialized = false;

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function hashClientIp(ip: string): string {
  return crypto.createHash("sha256").update(`capagraph-guide:${ip}`).digest("hex").slice(0, 32);
}

async function ensureQuotaTable(): Promise<boolean> {
  if (!isPostgresConfigured()) return false;
  if (quotaTableInitialized) return true;
  try {
    await queryGraphDb(`
      CREATE TABLE IF NOT EXISTS guide_chat_quota (
        ip_hash TEXT NOT NULL,
        quota_day TEXT NOT NULL,
        query_count INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (ip_hash, quota_day)
      )
    `);
    quotaTableInitialized = true;
    return true;
  } catch {
    return false;
  }
}

async function readGlobalDailyCount(today: string): Promise<number> {
  const memCount = globalMemQuota.day === today ? globalMemQuota.count : 0;
  if (await ensureQuotaTable()) {
    try {
      const res = await queryGraphDb<{ total: string | number | null }>(
        "SELECT COALESCE(SUM(query_count), 0) AS total FROM guide_chat_quota WHERE quota_day = $1",
        [today]
      );
      const dbTotal = Number(res.rows[0]?.total ?? 0);
      return Math.max(dbTotal, memCount);
    } catch {
      // Fall back to in-memory global count
    }
  }
  return memCount;
}

async function readDailyQuota(
  ip: string,
  today: string,
  cookieCount: number
): Promise<{ used: number; storage: "postgres" | "memory" }> {
  const memEntry = ipQuotaMap.get(ip);
  const memCount = memEntry && memEntry.day === today ? memEntry.count : 0;

  if (await ensureQuotaTable()) {
    try {
      const ipHash = hashClientIp(ip);
      const res = await queryGraphDb<{ query_count: number }>(
        "SELECT query_count FROM guide_chat_quota WHERE ip_hash = $1 AND quota_day = $2",
        [ipHash, today]
      );
      const dbCount = Number(res.rows[0]?.query_count ?? 0);
      return { used: Math.max(dbCount, memCount, cookieCount), storage: "postgres" };
    } catch {
      // Fall through to memory + cookie
    }
  }
  return { used: Math.max(memCount, cookieCount), storage: "memory" };
}

async function recordDailyQuota(ip: string, today: string, nextUsed: number): Promise<void> {
  ipQuotaMap.set(ip, { day: today, count: nextUsed });
  if (globalMemQuota.day === today) {
    globalMemQuota.count += 1;
  } else {
    globalMemQuota = { day: today, count: 1 };
  }
  if (await ensureQuotaTable()) {
    try {
      const ipHash = hashClientIp(ip);
      await queryGraphDb(
        `INSERT INTO guide_chat_quota (ip_hash, quota_day, query_count, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (ip_hash, quota_day)
         DO UPDATE SET query_count = GREATEST(guide_chat_quota.query_count + 1, $3), updated_at = NOW()`,
        [ipHash, today, nextUsed]
      );
    } catch {
      // Keep memory + cookie fallback seamlessly
    }
  }
}

function parseCookieCount(req: NextRequest, today: string): number {
  const raw = req.cookies.get(COOKIE_NAME)?.value;
  if (!raw) return 0;
  const [day, cntStr] = raw.split(":");
  if (day !== today) return 0;
  const n = Number(cntStr);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

interface GuideLink {
  label: string;
  href: string;
}

// Build a compact, complete catalog index (~3.5k tokens) once in memory so the AI Guide
// has 100% visibility into ALL 80 products, 10 category hubs, 15 capabilities, and M365 SKUs.
let cachedFullCatalogIndex: string | null = null;

function getFullCapagraphIndex(): string {
  if (cachedFullCatalogIndex) return cachedFullCatalogIndex;

  const lines: string[] = [
    "=== CAPAGRAPH PLATFORM ROUTES ===",
    `- / : Interactive M365 Capability Matrix (${ALL_SUB_FEATURES.length} atomic features, BP/E3/E5/Add-ons vs ${COMPETITOR_PRODUCTS.length} products)`,
    `- /compare : Full Directory of ${COMPETITOR_PRODUCTS.length} Enterprise Products (Security-First order)`,
    "- /vs?a=<idA>&b=<idB>&m365=m365-e5 : Side-by-Side Head-to-Head Comparison Studio (2-3 products + M365)",
    `- /rfp : RFP / POC Requirements Builder & Live ${COMPETITOR_PRODUCTS.length}-Vendor Scorecard`,
    "- /planner : MILP M365 License Planner, Department Personas & 1Y/3Y CFO TCO Simulator",
    "- /updates : Live Change Radar, 620 Official Microsoft SKUs & M365 Roadmap",
    "",
    "=== 10 CATEGORY HUBS ===",
    ...(Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map(
      (cat) => `- ${CATEGORY_LABELS[cat].en} (${CATEGORY_LABELS[cat].tr}) -> /compare/category/${CATEGORY_SEO_SLUGS[cat]}`
    ),
    "",
    "=== 15 M365 CAPABILITY GUIDES ===",
    ...CAPABILITIES.map(
      (cap) => `- ${cap.name.en} -> /capabilities/${cap.id}`
    ),
    "",
    "=== M365 E3 vs E5 & ADD-ON DECOUPLING RULES ===",
    "- M365 E5 bundles 4 major pillars on top of E3: (1) Microsoft Defender Suite (EDR/XDR, Defender for Office 365 P2, Entra ID P2, Defender for Cloud Apps), (2) Microsoft Purview Suite (DLP, Auto-Labeling, eDiscovery Premium, Insider Risk), (3) Teams Phone System, (4) Power BI Pro.",
    "- Keeping a 3rd-party security tool (e.g. CrowdStrike EDR, Proofpoint Email, Okta Identity) creates overlap ONLY with its matching Defender/Entra pillar—NOT with Purview, Teams Phone, or Power BI Pro.",
    "- Therefore, when keeping a 3rd-party EDR/Email/Identity vendor, staying on M365 E3 avoids double-paying for overlapping Defender modules, and any remaining E5 pillar still needed (e.g. Purview Suite for DLP/compliance, or Teams Phone) can be added selectively via official M365 E3 Add-ons.",
    "",
    "=== KEY MICROSOFT 365 BASE & ADD-ON SKUS ===",
    ...M365_SKUS.slice(0, 14).map(
      (s) => `- ${s.name} [${s.officialStringId}]: ${s.summary.en}`
    ),
    "",
    `=== ALL ${COMPETITOR_PRODUCTS.length} ENTERPRISE PRODUCTS (id | name | category | rel | overlaps | route | summary) ===`,
    ...COMPETITOR_PRODUCTS.map(
      (c) =>
        `- ${c.id} | ${c.productName} (${c.vendor}) | ${c.category} | ${c.relationship} | overlaps:${c.overlapsM365Suite} | /compare/${getComparisonSlug(c)} | ${c.summary.en}`
    ),
  ];

  cachedFullCatalogIndex = lines.join("\n");
  return cachedFullCatalogIndex;
}

function sanitizeInternalLinks(rawLinks: unknown): GuideLink[] {
  if (!Array.isArray(rawLinks)) return [];
  const validPrefixes = [
    "/",
    "/compare",
    "/vs",
    "/rfp",
    "/planner",
    "/updates",
    "/capabilities/",
    "/contact",
  ];
  const out: GuideLink[] = [];
  const seen = new Set<string>();
  for (const item of rawLinks) {
    if (!item || typeof item !== "object") continue;
    const label = String((item as Record<string, unknown>).label ?? "").trim().slice(0, 72);
    const href = String((item as Record<string, unknown>).href ?? "").trim();
    if (!label || !href.startsWith("/") || href.startsWith("//")) continue;
    if (!validPrefixes.some((p) => href === p || href.startsWith(p))) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    out.push({ label, href });
    if (out.length >= 4) break;
  }
  return out;
}

function getGeminiApiKeys(): string[] {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GOOGLE_API_KEY,
  ];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of candidates) {
    const trimmed = (k ?? "").trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fallback: extract first balanced {...} block
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

const GEMINI_MODELS = [
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash",
];

interface MultiProviderReply {
  answer: string;
  links: GuideLink[];
  model: string;
  provider: "google" | "anthropic" | "openai" | "xai";
}

function hasAnyAiProviderConfigured(geminiKeys: string[]): boolean {
  return (
    geminiKeys.length > 0 ||
    Boolean((process.env.ANTHROPIC_API_KEY ?? "").trim()) ||
    Boolean((process.env.OPENAI_API_KEY ?? "").trim()) ||
    Boolean((process.env.XAI_API_KEY ?? "").trim())
  );
}

async function askMultiProviderCatalog(
  apiKeys: string[],
  question: string,
  locale: "tr" | "en"
): Promise<{
  reply: MultiProviderReply | null;
  lastError: string | null;
}> {
  const catalogIndex = getFullCapagraphIndex();
  const langName = locale === "tr" ? "Turkish (Türkçe)" : "English";

  const systemPrompt = [
    `You are the official Capagraph Platform Guide & Microsoft 365 Licensing Architect (https://capagraph.com).`,
    `Answer in ${langName}.`,
    `STRICT RULES:`,
    `1. Answer ONLY using the Capagraph platform catalog & licensing rules provided below (${COMPETITOR_PRODUCTS.length} enterprise products, ${ALL_SUB_FEATURES.length} atomic capabilities, M365 SKUs, Add-on rules, and platform tools).`,
    `2. NEVER fabricate product features, pricing, or URLs that are not in the catalog below. If a very specific sub-feature (e.g. a narrow export flag) is not explicitly listed in the summary, state clearly which verified products in that category are tracked on Capagraph and direct the user to the exact comparison page.`,
    `3. If the user's question is unrelated to Microsoft 365, enterprise software/security comparisons, licensing, RFP, or Capagraph, politely decline in 1-2 sentences and suggest relevant Capagraph tools.`,
    `4. Be crystal-clear, logical, and executive-ready (3-5 concise sentences). Start with a direct verdict, then explain the exact 'why' without abrupt jumps—when mentioning a different M365 pillar (e.g. Purview, Teams Phone, Power BI) in an E3 vs E5 question, explicitly explain that E3 does not include E5's non-overlapping pillars and that selective Add-ons avoid paying twice for overlapping modules.`,
    `5. Use **bold** sparingly for key product and M365 plan names so the answer scans effortlessly.`,
    `6. Return STRICT JSON ONLY matching this schema: {"answer": "string", "links": [{"label": "string", "href": "/valid-capagraph-path"}]} with 2 to 4 directly relevant internal Capagraph links (e.g. /compare/<slug>, /vs?a=<id1>&b=<id2>&m365=m365-e5, /compare/category/<slug>, /capabilities/<id>, /rfp, /planner, /contact).`,
    `7. COMMERCIAL & PARTNERSHIP GUARDRAIL: If asked about MSP/Microsoft Partner collaboration, vendor datasheet verification, or Enterprise MCP API access, state our strict neutrality rule (no payment ever alters rankings or capability scores) and NEVER quote, invent, or commit to commercial pricing, discounts, revenue shares, or SLAs; always direct commercial or partnership inquiries to /contact or hello@capagraph.com.`,
  ].join("\n");

  const userPrompt = `${catalogIndex}\n\nUSER QUESTION:\n${question}`;

  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.15,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  };

  let lastError: string | null = null;

  for (const model of GEMINI_MODELS) {
    for (const apiKey of apiKeys) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(15000),
          }
        );
        if (!res.ok) {
          lastError = `${model}:HTTP_${res.status}`;
          continue;
        }
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof rawText !== "string" || !rawText.trim()) {
          lastError = `${model}:EMPTY_CANDIDATE`;
          continue;
        }

        const parsed = extractJsonObject(rawText);
        if (!parsed) {
          lastError = `${model}:JSON_PARSE`;
          continue;
        }

        const answer = String(parsed.answer ?? "").trim();
        const links = sanitizeInternalLinks(parsed.links);
        if (answer.length >= 10) {
          return { reply: { answer, links, model, provider: "google" }, lastError: null };
        }
        lastError = `${model}:SHORT_ANSWER`;
      } catch (err) {
        lastError = `${model}:${err instanceof Error ? err.name : "FETCH_ERR"}`;
        continue;
      }
    }
  }

  // Anthropic Claude Messages API fallback
  const anthropicKey = (process.env.ANTHROPIC_API_KEY ?? "").trim();
  if (anthropicKey) {
    const anthropicModel = (process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5").trim() || "claude-haiku-4-5";
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: anthropicModel,
          max_tokens: 1024,
          temperature: 0.15,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.content?.[0]?.text;
        if (typeof rawText === "string" && rawText.trim()) {
          const parsed = extractJsonObject(rawText);
          const answer = String(parsed?.answer ?? "").trim();
          const links = sanitizeInternalLinks(parsed?.links);
          if (answer.length >= 10) {
            return { reply: { answer, links, model: anthropicModel, provider: "anthropic" }, lastError: null };
          }
        }
      } else {
        lastError = `${anthropicModel}:HTTP_${res.status}`;
      }
    } catch (err) {
      lastError = `${anthropicModel}:${err instanceof Error ? err.name : "FETCH_ERR"}`;
    }
  }

  // OpenAI Chat Completions API fallback
  const openaiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  if (openaiKey) {
    const openaiModel = (process.env.OPENAI_MODEL ?? "gpt-4o-mini").trim() || "gpt-4o-mini";
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: openaiModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.15,
          max_tokens: 1024,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (typeof rawText === "string" && rawText.trim()) {
          const parsed = extractJsonObject(rawText);
          const answer = String(parsed?.answer ?? "").trim();
          const links = sanitizeInternalLinks(parsed?.links);
          if (answer.length >= 10) {
            return { reply: { answer, links, model: openaiModel, provider: "openai" }, lastError: null };
          }
        }
      } else {
        lastError = `${openaiModel}:HTTP_${res.status}`;
      }
    } catch (err) {
      lastError = `${openaiModel}:${err instanceof Error ? err.name : "FETCH_ERR"}`;
    }
  }

  // xAI Grok Chat Completions API fallback
  const xaiKey = (process.env.XAI_API_KEY ?? "").trim();
  if (xaiKey) {
    const xaiModel = (process.env.XAI_MODEL ?? "grok-4-latest").trim() || "grok-4-latest";
    try {
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${xaiKey}`,
        },
        body: JSON.stringify({
          model: xaiModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.15,
          max_tokens: 1024,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (typeof rawText === "string" && rawText.trim()) {
          const parsed = extractJsonObject(rawText);
          const answer = String(parsed?.answer ?? "").trim();
          const links = sanitizeInternalLinks(parsed?.links);
          if (answer.length >= 10) {
            return { reply: { answer, links, model: xaiModel, provider: "xai" }, lastError: null };
          }
        }
      } else {
        lastError = `${xaiModel}:HTTP_${res.status}`;
      }
    } catch (err) {
      lastError = `${xaiModel}:${err instanceof Error ? err.name : "FETCH_ERR"}`;
    }
  }

  return { reply: null, lastError };
}

export async function GET(req: NextRequest) {
  const today = getTodayUtc();
  const ip = getClientIp(req);
  const cookieCount = parseCookieCount(req, today);
  const { used, storage } = await readDailyQuota(ip, today, cookieCount);
  const globalUsed = await readGlobalDailyCount(today);
  const geminiKeys = getGeminiApiKeys();
  return NextResponse.json({
    limit: MAX_QUERIES_PER_DAY,
    used,
    remaining: Math.max(0, MAX_QUERIES_PER_DAY - used),
    globalLimit: MAX_GLOBAL_QUERIES_PER_DAY,
    globalRemaining: Math.max(0, MAX_GLOBAL_QUERIES_PER_DAY - globalUsed),
    geminiConfigured: hasAnyAiProviderConfigured(geminiKeys),
    geminiKeysCount: geminiKeys.length,
    quotaStorage: storage,
  });
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }
  if (isPayloadTooLarge(req, 16_384)) {
    return NextResponse.json(
      { error: "Request payload exceeds 16 KB limit." },
      { status: 413 }
    );
  }

  try {
    const body = await req.json();
    const question = String(body?.question ?? "").trim().slice(0, 500);
    const locale: "tr" | "en" = body?.locale === "tr" ? "tr" : "en";

    if (!question || question.length < 2) {
      return NextResponse.json(
        { error: locale === "tr" ? "Lütfen bir soru yazın." : "Please enter a question." },
        { status: 400 }
      );
    }

    const today = getTodayUtc();
    const ip = getClientIp(req);
    const cookieCount = parseCookieCount(req, today);
    const { used } = await readDailyQuota(ip, today, cookieCount);

    if (used >= MAX_QUERIES_PER_DAY) {
      return NextResponse.json(
        {
          error:
            locale === "tr"
              ? "Günlük 5 ücretsiz Capagraph AI Rehber sorgu hakkınız doldu. Aşağıdaki interaktif araçları sınırsız kullanabilirsiniz."
              : "You have reached your 5 free daily Capagraph AI Guide queries. You can continue using all interactive tools without limits.",
          limit: MAX_QUERIES_PER_DAY,
          used,
          remaining: 0,
          links: [
            { label: locale === "tr" ? "Yan Yana Stüdyo (VS)" : "VS Studio", href: "/vs" },
            { label: locale === "tr" ? "RFP Skorlayıcı" : "RFP Builder", href: "/rfp" },
            { label: locale === "tr" ? "Lisans Planlayıcı" : "Planner", href: "/planner" },
          ],
        },
        { status: 429 }
      );
    }

    const globalUsed = await readGlobalDailyCount(today);
    if (globalUsed >= MAX_GLOBAL_QUERIES_PER_DAY) {
      return NextResponse.json(
        {
          error:
            locale === "tr"
              ? "Capagraph AI Rehber'in bugünkü topluluk kotası doldu (yarın 00:00 UTC'de yenilenir). Tüm interaktif karşılaştırma ve planlama araçlarını sınırsız kullanabilirsiniz."
              : "Capagraph AI Guide has reached today's community quota (resets 00:00 UTC). All interactive comparison and planning tools remain unlimited.",
          limit: MAX_QUERIES_PER_DAY,
          used,
          remaining: Math.max(0, MAX_QUERIES_PER_DAY - used),
          globalCapReached: true,
          links: [
            { label: locale === "tr" ? "Yan Yana Stüdyo (VS)" : "VS Studio", href: "/vs" },
            { label: locale === "tr" ? "RFP Skorlayıcı" : "RFP Builder", href: "/rfp" },
            { label: locale === "tr" ? "Lisans Planlayıcı" : "Planner", href: "/planner" },
          ],
        },
        { status: 429 }
      );
    }

    const apiKeys = getGeminiApiKeys();
    const { reply: aiReply, lastError } = hasAnyAiProviderConfigured(apiKeys)
      ? await askMultiProviderCatalog(apiKeys, question, locale)
      : { reply: null, lastError: "NO_API_KEY" };

    if (!aiReply) {
      return NextResponse.json(
        {
          answer:
            locale === "tr"
              ? "Capagraph AI Rehber şu an geçici olarak yanıt veremedi (sorgu hakkınızdan düşülmedi). Aşağıdaki araçları doğrudan kullanabilirsiniz:"
              : "Capagraph AI Guide is temporarily unavailable (your query quota was not charged). You can use the interactive tools directly:",
          links: [
            { label: locale === "tr" ? `${COMPETITOR_PRODUCTS.length} Ürün Karşılaştırma` : `${COMPETITOR_PRODUCTS.length} Vendor Comparisons`, href: "/compare" },
            { label: locale === "tr" ? "Yan Yana Stüdyo (VS)" : "VS Studio", href: "/vs" },
            { label: locale === "tr" ? "RFP Skorlayıcı" : "RFP Builder", href: "/rfp" },
            { label: locale === "tr" ? "Lisans Planlayıcı & TCO" : "Planner & TCO", href: "/planner" },
          ],
          limit: MAX_QUERIES_PER_DAY,
          used,
          remaining: Math.max(0, MAX_QUERIES_PER_DAY - used),
          source: "unavailable",
          diagnostic: lastError,
        },
        { status: 200 }
      );
    }

    const nextUsed = used + 1;
    await recordDailyQuota(ip, today, nextUsed);

    const defaultLinks: GuideLink[] = [
      { label: locale === "tr" ? `${COMPETITOR_PRODUCTS.length} Ürün Karşılaştırma` : `${COMPETITOR_PRODUCTS.length} Comparisons`, href: "/compare" },
      { label: locale === "tr" ? "Yan Yana Stüdyo (VS)" : "VS Studio", href: "/vs" },
    ];

    const res = NextResponse.json(
      {
        answer: aiReply.answer,
        links: aiReply.links.length > 0 ? aiReply.links : defaultLinks,
        limit: MAX_QUERIES_PER_DAY,
        used: nextUsed,
        remaining: Math.max(0, MAX_QUERIES_PER_DAY - nextUsed),
        source: "ai",
        aiDisclosure: {
          isAiGenerated: true,
          provider: "capagraph-ai",
          standard: "EU-AI-Act-Art-50",
          nonBinding: true,
        },
      },
      {
        headers: {
          "X-AI-Generated": "true",
          "X-AI-Provider": "capagraph-ai",
        },
      }
    );

    res.cookies.set(COOKIE_NAME, `${today}:${nextUsed}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to process guide request." },
      { status: 500 }
    );
  }
}
