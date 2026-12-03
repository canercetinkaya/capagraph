/**
 * Zero-Hallucination Multi-Language Executive Digest Summarizer (Gemini)
 * ======================================================================
 * Generates 1 concise executive brief per unique subscriber locale
 * (tr, en, de, fr, es, pt) from verified watchlist & M365 Roadmap items.
 *
 * Security & Zero-Hallucination Guarantees:
 * - Gemini NEVER generates free-form URLs; it references input items by index,
 *   and we resolve URLs strictly from the verified input arrays.
 * - Falls back gracefully to `null` (deterministic template) if Gemini is unavailable.
 */

export interface DigestSourceInput {
  vendor: string;
  topic: string;
  url: string;
}

export interface DigestRoadmapInput {
  id: number;
  title: string;
  status: string;
  url: string;
}

export interface DigestAiSectionItem {
  title: string;
  takeaway: string;
  badge: string;
  url: string;
}

export interface DigestAiSection {
  heading: string;
  items: DigestAiSectionItem[];
}

export interface DigestAiBrief {
  locale: string;
  headline: string;
  executiveSummary: string;
  sections: DigestAiSection[];
  actionChecklist: string[];
  model: string;
}

const LOCALE_NAMES: Record<string, string> = {
  tr: "Turkish (Türkçe)",
  en: "English",
  de: "German (Deutsch)",
  fr: "French (Français)",
  es: "Spanish (Español)",
  pt: "Portuguese (Português)",
};

const MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];

export async function generateLocalizedDigestBrief(opts: {
  locale: string;
  changedSources: DigestSourceInput[];
  roadmapHighlights: DigestRoadmapInput[];
}): Promise<DigestAiBrief | null> {
  const keys = [
    (process.env.GEMINI_API_KEY || "").trim(),
    (process.env.GEMINI_API_KEY_2 || "").trim(),
  ].filter(Boolean);

  if (keys.length === 0) return null;
  if (opts.changedSources.length === 0 && opts.roadmapHighlights.length === 0) {
    return null;
  }

  const langCode = (opts.locale || "en").toLowerCase().slice(0, 2);
  const langName = LOCALE_NAMES[langCode] || "English";

  const indexedSources = opts.changedSources.slice(0, 8).map((s, idx) => ({
    ref: `S${idx}`,
    vendor: s.vendor,
    topic: s.topic,
  }));
  const indexedRoadmap = opts.roadmapHighlights.slice(0, 6).map((r, idx) => ({
    ref: `R${idx}`,
    id: r.id,
    status: r.status,
    title: r.title,
  }));

  const refUrlMap = new Map<string, { url: string; fallbackBadge: string }>();
  opts.changedSources.slice(0, 8).forEach((s, idx) => {
    refUrlMap.set(`S${idx}`, { url: s.url, fallbackBadge: s.vendor });
  });
  opts.roadmapHighlights.slice(0, 6).forEach((r, idx) => {
    refUrlMap.set(`R${idx}`, { url: r.url, fallbackBadge: r.status });
  });

  const prompt = [
    `You are the Executive Editor of Capagraph (Enterprise Security & Microsoft 365 Intelligence).`,
    `Write a crisp, high-readability weekly executive briefing in ${langName}.`,
    `STRICT RULES:`,
    `1. Translate and summarize ONLY the verified items provided below into clear, natural ${langName} for CIOs, CISOs, and M365 Architects.`,
    `2. NEVER fabricate features, prices, dates, or URLs. Every item MUST cite its exact input "ref" (e.g. "S0", "R2").`,
    `3. Group the most important items into 2 or 3 logical sections (e.g. "Security, DLP & Identity", "Microsoft 365 & Copilot Updates", "Vendor Documentation Changes" — translated into ${langName}).`,
    `4. Keep each item's "takeaway" to 1 sharp sentence explaining WHY it matters.`,
    `5. Include 2 short, practical items in "actionChecklist" for IT/Security teams this week.`,
    `6. Return STRICT JSON ONLY matching:`,
    `{"headline":"string (max 85 chars)","executiveSummary":"string (2-3 crisp sentences)","sections":[{"heading":"string","items":[{"ref":"S0|R0","title":"string","badge":"string","takeaway":"string"}]}],"actionChecklist":["string","string"]}`,
    ``,
    `VERIFIED CHANGED VENDOR/MICROSOFT DOCS:`,
    JSON.stringify(indexedSources),
    ``,
    `VERIFIED MICROSOFT 365 ROADMAP ITEMS:`,
    JSON.stringify(indexedRoadmap),
  ].join("\n");

  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1400,
      responseMimeType: "application/json",
    },
  });

  for (const model of MODELS) {
    for (const apiKey of keys) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 18000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (!res.ok) continue;

        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as {
          headline?: string;
          executiveSummary?: string;
          sections?: Array<{
            heading?: string;
            items?: Array<{
              ref?: string;
              title?: string;
              badge?: string;
              takeaway?: string;
            }>;
          }>;
          actionChecklist?: string[];
        };

        const sections: DigestAiSection[] = (parsed.sections || [])
          .slice(0, 3)
          .map((sec) => {
            const validItems: DigestAiSectionItem[] = (sec.items || [])
              .slice(0, 5)
              .map((it) => {
                const refMeta = it.ref ? refUrlMap.get(String(it.ref).trim()) : undefined;
                if (!refMeta || !it.title || !it.takeaway) return null;
                return {
                  title: String(it.title).trim().slice(0, 140),
                  takeaway: String(it.takeaway).trim().slice(0, 260),
                  badge: String(it.badge || refMeta.fallbackBadge).trim().slice(0, 32),
                  url: refMeta.url,
                };
              })
              .filter((x): x is DigestAiSectionItem => Boolean(x));

            return {
              heading: String(sec.heading || "").trim().slice(0, 80),
              items: validItems,
            };
          })
          .filter((sec) => sec.heading && sec.items.length > 0);

        if (!parsed.executiveSummary || sections.length === 0) continue;

        return {
          locale: langCode,
          headline: String(parsed.headline || "").trim().slice(0, 100),
          executiveSummary: String(parsed.executiveSummary).trim().slice(0, 600),
          sections,
          actionChecklist: (parsed.actionChecklist || [])
            .map((x) => String(x).trim().slice(0, 200))
            .filter(Boolean)
            .slice(0, 3),
          model,
        };
      } catch {
        continue;
      }
    }
  }

  return null;
}
