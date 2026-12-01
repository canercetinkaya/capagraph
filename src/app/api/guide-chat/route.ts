import { NextRequest, NextResponse } from "next/server";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  M365_SKUS,
  type CapabilityCategory,
} from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { CATEGORY_SEO_SLUGS } from "@/lib/seo-hubs";
import { getProductFeatureEvidence } from "@/lib/product-feature-evidence";

const MAX_QUERIES_PER_DAY = 5;
const COOKIE_NAME = "capagraph_guide_q";

// In-memory IP daily quota map (paired with HttpOnly cookie for dual-layer protection)
const ipQuotaMap = new Map<string, { day: string; count: number }>();

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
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

function retrieveCapagraphContext(question: string, locale: "tr" | "en") {
  const q = question.toLowerCase();
  const tokens = q
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  // 1. Score matching products
  const scoredProducts = COMPETITOR_PRODUCTS.map((c) => {
    const hay = `${c.id} ${c.vendor} ${c.productName} ${c.summary.tr} ${c.summary.en} ${CATEGORY_LABELS[c.category].tr} ${CATEGORY_LABELS[c.category].en}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (c.vendor.toLowerCase().includes(tok) || c.productName.toLowerCase().includes(tok)) {
        score += 5;
      } else if (hay.includes(tok)) {
        score += 1;
      }
    }
    return { comp: c, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  // 2. Score matching atomic sub-features
  const scoredFeatures = ALL_SUB_FEATURES.map((sf) => {
    const hay = `${sf.name.tr} ${sf.name.en} ${sf.servicePlanCode ?? ""} ${sf.subcategory?.tr ?? ""} ${sf.subcategory?.en ?? ""}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 2;
    }
    return { sf, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  // 3. Score matching categories
  const matchedCategories = (Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).filter((cat) => {
    const hay = `${cat} ${CATEGORY_LABELS[cat].tr} ${CATEGORY_LABELS[cat].en}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });

  // 4. Build verified navigation links
  const links: GuideLink[] = [];
  for (const { comp } of scoredProducts.slice(0, 2)) {
    links.push({
      label: `${comp.productName.split("(")[0].trim()} vs M365`,
      href: `/compare/${getComparisonSlug(comp)}`,
    });
  }
  if (scoredProducts.length >= 2) {
    links.push({
      label: locale === "tr" ? "Yan Yana Kıyasla (VS)" : "Compare Side-by-Side (VS)",
      href: `/vs?a=${scoredProducts[0].comp.id}&b=${scoredProducts[1].comp.id}&m365=m365-e5`,
    });
  }
  if (matchedCategories[0]) {
    links.push({
      label: CATEGORY_LABELS[matchedCategories[0]][locale],
      href: `/compare/category/${CATEGORY_SEO_SLUGS[matchedCategories[0]]}`,
    });
  }
  if (/\b(rfp|poc|ihale|şartname|sartname|skor|score)\b/i.test(q)) {
    links.push({
      label: locale === "tr" ? "RFP / POC Skorlayıcı" : "RFP / POC Scorecard",
      href: "/rfp",
    });
  }
  if (/\b(tco|fiyat|maliyet|bütçe|butce|plan|lisans|e3|e5|e7|f1|f3|add-on|eklenti|koltuk|kullanıcı|seat|cost|budget)\b/i.test(q)) {
    links.push({
      label: locale === "tr" ? "Lisans Planlayıcı & TCO" : "License Planner & TCO",
      href: "/planner",
    });
  }
  if (links.length === 0) {
    links.push(
      { label: locale === "tr" ? "80 Ürün Karşılaştırma" : "80 Vendor Comparisons", href: "/compare" },
      { label: locale === "tr" ? "Yan Yana Stüdyo (VS)" : "VS Studio", href: "/vs" },
      { label: locale === "tr" ? "Lisans Planlayıcı" : "License Planner", href: "/planner" }
    );
  }

  // 5. Build grounded context text for Gemini
  const contextLines: string[] = [
    `Capagraph Platform Summary: 80 enterprise products, 223 atomic capabilities, 620 official Microsoft SKUs, 54 Add-on rules.`,
    `Core Routes: / (Matrix), /compare (80 Products), /vs (2-3 Products Side-by-Side), /rfp (RFP/POC Scorecard), /planner (MILP License Planner & 3Y TCO), /updates (Live Change Radar & Roadmap).`,
  ];

  if (scoredProducts.length > 0) {
    contextLines.push("Matched Products:");
    for (const { comp } of scoredProducts) {
      const sampleEvidence = scoredFeatures
        .map((f) => {
          const ev = getProductFeatureEvidence(comp.id, f.sf.ontologyId);
          return ev.level !== "unverified" ? `${f.sf.name.en}=${ev.level}` : null;
        })
        .filter(Boolean)
        .slice(0, 3)
        .join(", ");
      contextLines.push(
        `- ${comp.productName} (${comp.vendor}) | Category: ${CATEGORY_LABELS[comp.category].en} | Relationship: ${comp.relationship} | M365 Overlap: ${comp.overlapsM365Suite} | Summary: ${comp.summary[locale]} | Pitch: ${comp.partnerPitchBrief[locale]}${sampleEvidence ? ` | Verified: ${sampleEvidence}` : ""} | URL: /compare/${getComparisonSlug(comp)}`
      );
    }
  }

  if (scoredFeatures.length > 0) {
    contextLines.push("Matched Atomic Capabilities:");
    for (const { sf } of scoredFeatures) {
      const cap = CAPABILITIES.find((c) => c.id === sf.parentCapabilityId);
      contextLines.push(
        `- ${sf.name[locale]} | M365 BP: ${sf.basePlanSupport["m365-bp"] ?? "none"}, E3: ${sf.basePlanSupport["m365-e3"] ?? "none"}, E5: ${sf.basePlanSupport["m365-e5"] ?? "none"} | Code: ${sf.servicePlanCode ?? "N/A"} | Provenance: ${sf.provenance ?? "curated"} | Guide: /capabilities/${cap?.id ?? sf.parentCapabilityId}`
      );
    }
  }

  const m365Mentioned = M365_SKUS.filter((s) =>
    q.includes(s.shortName.toLowerCase()) || q.includes(s.officialStringId.toLowerCase())
  ).slice(0, 3);
  if (m365Mentioned.length > 0) {
    contextLines.push("Matched M365 SKUs:");
    for (const sku of m365Mentioned) {
      contextLines.push(`- ${sku.name} [${sku.officialStringId}]: ${sku.summary[locale]}`);
    }
  }

  const isInDomain =
    scoredProducts.length > 0 ||
    scoredFeatures.length > 0 ||
    matchedCategories.length > 0 ||
    m365Mentioned.length > 0 ||
    /\b(m365|microsoft|365|e3|e5|e7|f1|f3|purview|defender|intune|entra|copilot|dlp|dspm|edr|xdr|email|e-posta|backup|yedek|lisans|license|sku|add-on|eklenti|rfp|poc|tco|rakip|vendor|capagraph|kıyas|karşılaştır|compare)\b/i.test(
      q
    );

  return {
    isInDomain,
    contextText: contextLines.join("\n"),
    scoredProducts,
    scoredFeatures,
    links: links.slice(0, 4),
  };
}

function buildLocalFallbackAnswer(
  locale: "tr" | "en",
  isInDomain: boolean,
  scoredProducts: { comp: (typeof COMPETITOR_PRODUCTS)[number] }[],
  scoredFeatures: { sf: (typeof ALL_SUB_FEATURES)[number] }[]
): string {
  if (!isInDomain) {
    return locale === "tr"
      ? "Ben yalnızca Capagraph platformundaki Microsoft 365 lisanslama, 80 kurumsal yazılım karşılaştırması (EDR, E-Posta, DLP/DSPM, Zero Trust, Yedekleme), RFP skorlama ve TCO konularında yardımcı olabilirim. Aşağıdaki araçlardan birini seçerek hemen başlayabilirsiniz."
      : "I can only assist with Capagraph platform topics: Microsoft 365 licensing, 80 enterprise software comparisons (EDR, Email Security, DLP/DSPM, Zero Trust, Backup), RFP scoring, and TCO planning. Use the links below to jump right in.";
  }

  const parts: string[] = [];
  if (scoredProducts.length > 0) {
    const p = scoredProducts[0].comp;
    parts.push(
      locale === "tr"
        ? `**${p.productName}**: ${p.summary.tr} ${p.partnerPitchBrief.tr}`
        : `**${p.productName}**: ${p.summary.en} ${p.partnerPitchBrief.en}`
    );
  }
  if (scoredFeatures.length > 0) {
    const sf = scoredFeatures[0].sf;
    const e3 = sf.basePlanSupport["m365-e3"] ?? "none";
    const e5 = sf.basePlanSupport["m365-e5"] ?? "none";
    parts.push(
      locale === "tr"
        ? `İlgili yetenek (**${sf.name.tr}**): M365 E3 → ${e3}, M365 E5 → ${e5}.`
        : `Relevant capability (**${sf.name.en}**): M365 E3 → ${e3}, M365 E5 → ${e5}.`
    );
  }
  if (parts.length === 0) {
    parts.push(
      locale === "tr"
        ? "Capagraph üzerinde 80 kurumsal ürünü 223 atomik yetenek üzerinden Microsoft 365 ile kıyaslayabilir, `/vs` ekranında 2–3 ürünü yan yana açabilir veya `/planner` ile 3 yıllık TCO ve lisans reçetesi çıkarabilirsiniz."
        : "On Capagraph you can compare 80 enterprise products across 223 atomic capabilities against Microsoft 365, open 2–3 vendors side-by-side in `/vs`, or build a 3-year TCO and SKU plan in `/planner`."
    );
  }
  return parts.join(" ");
}

async function callFreeGemini(
  apiKey: string,
  question: string,
  contextText: string,
  locale: "tr" | "en"
): Promise<string | null> {
  const sysInstruction =
    locale === "tr"
      ? "Sen Capagraph platformunun resmi yönlendirici yapay zeka asistanısın. SADECE aşağıda verilen doğrulanmış Capagraph verilerini kullanarak kısa, net, profesyonel Türkçe yanıt ver (maksimum 4-5 cümle). Veride olmayan bir özellik veya fiyat uydurma. Soru Capagraph/Microsoft 365/kurumsal güvenlik/yazılım karşılaştırması dışındaysa kibarca sadece Capagraph verileri hakkında yanıt verebildiğini söyle."
      : "You are the official Capagraph platform guide assistant. Answer concisely and accurately (max 4-5 sentences) using ONLY the verified Capagraph context provided below. Never fabricate features or prices. If the question is outside Capagraph / Microsoft 365 / enterprise software comparison, politely decline and steer the user back to Capagraph tools.";

  const payload = {
    system_instruction: { parts: [{ text: sysInstruction }] },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `VERIFIED CAPAGRAPH CONTEXT:\n${contextText}\n\nUSER QUESTION:\n${question}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 320,
    },
  };

  for (const model of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === "string" && text.trim().length > 10) {
        return text.trim();
      }
    } catch {
      continue;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  const today = getTodayUtc();
  const ip = getClientIp(req);
  const ipEntry = ipQuotaMap.get(ip);
  const ipCount = ipEntry && ipEntry.day === today ? ipEntry.count : 0;
  const cookieCount = parseCookieCount(req, today);
  const used = Math.max(ipCount, cookieCount);
  return NextResponse.json({
    limit: MAX_QUERIES_PER_DAY,
    used,
    remaining: Math.max(0, MAX_QUERIES_PER_DAY - used),
  });
}

export async function POST(req: NextRequest) {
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
    const ipEntry = ipQuotaMap.get(ip);
    const ipCount = ipEntry && ipEntry.day === today ? ipEntry.count : 0;
    const cookieCount = parseCookieCount(req, today);
    const used = Math.max(ipCount, cookieCount);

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

    const retrieved = retrieveCapagraphContext(question, locale);
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

    let answer: string | null = null;
    let source: "gemini" | "local-grounding" = "local-grounding";

    if (apiKey && retrieved.isInDomain) {
      answer = await callFreeGemini(apiKey, question, retrieved.contextText, locale);
      if (answer) source = "gemini";
    }

    if (!answer) {
      answer = buildLocalFallbackAnswer(
        locale,
        retrieved.isInDomain,
        retrieved.scoredProducts,
        retrieved.scoredFeatures
      );
    }

    const nextUsed = used + 1;
    ipQuotaMap.set(ip, { day: today, count: nextUsed });

    const res = NextResponse.json({
      answer,
      links: retrieved.links,
      limit: MAX_QUERIES_PER_DAY,
      used: nextUsed,
      remaining: Math.max(0, MAX_QUERIES_PER_DAY - nextUsed),
      source,
    });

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
