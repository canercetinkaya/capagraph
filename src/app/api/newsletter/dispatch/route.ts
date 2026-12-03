import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import { ensureMailTables, getMailConfig, sendGraphMail } from "@/lib/mail";
import { buildDigestNewsletterEmail } from "@/lib/email-templates";
import {
  generateLocalizedDigestBrief,
  type DigestAiBrief,
} from "@/lib/newsletter-digest-ai";
import {
  checkRateLimit,
  getClientIp,
  verifySecretConstantTime,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const ipLimit = checkRateLimit(`newsletter-dispatch:ip:${clientIp}`, 5, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many dispatch attempts." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  const secret = (process.env.ADMIN_DISPATCH_SECRET || "").trim();
  const provided = (req.headers.get("x-capagraph-dispatch-secret") || "").trim();

  if (!verifySecretConstantTime(provided, secret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized dispatch request." },
      { status: 401 }
    );
  }

  if (!isPostgresConfigured()) {
    return NextResponse.json(
      { ok: false, error: "PostgreSQL is not configured." },
      { status: 503 }
    );
  }

  try {
    await ensureMailTables();
    const subs = await queryGraphDb<{
      email: string;
      locale: string;
      unsubscribe_token: string;
    }>(
      `SELECT email, locale, unsubscribe_token
       FROM newsletter_subscribers
       WHERE status = 'active'
       ORDER BY created_at ASC`
    );

    if (subs.rows.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, message: "No active subscribers." });
    }

    const [watchlistRaw, roadmapRaw] = await Promise.all([
      fs
        .readFile(
          path.join(process.cwd(), "db", "official_watchlist_snapshot.json"),
          "utf-8"
        )
        .then((s) => JSON.parse(s))
        .catch(() => ({ sources: [] })),
      fs
        .readFile(
          path.join(process.cwd(), "db", "microsoft_roadmap_snapshot.json"),
          "utf-8"
        )
        .then((s) => JSON.parse(s))
        .catch(() => ({ items: [] })),
    ]);

    const changedSources = (
      (watchlistRaw.sources || []) as {
        vendor: string;
        topic: string;
        url: string;
        changed_since_last_run?: boolean;
      }[]
    )
      .filter((s) => s.changed_since_last_run)
      .slice(0, 8);

    const roadmapHighlights = (
      (roadmapRaw.items || []) as {
        id: number;
        title: string;
        status: string;
        officialUrl: string;
      }[]
    )
      .filter((r) => {
        const st = (r.status || "").toLowerCase();
        return st.includes("rolling") || st.includes("launch");
      })
      .slice(0, 6)
      .map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        url: r.officialUrl || `https://www.microsoft.com/microsoft-365/roadmap?featureid=${r.id}`,
      }));

    // Generate 1 concise Gemini executive brief per unique active subscriber locale
    const uniqueLocales = Array.from(
      new Set(subs.rows.map((s) => (s.locale || "en").toLowerCase().slice(0, 2)))
    );
    const briefByLocale = new Map<string, DigestAiBrief | null>();
    await Promise.all(
      uniqueLocales.map(async (loc) => {
        const brief = await generateLocalizedDigestBrief({
          locale: loc,
          changedSources,
          roadmapHighlights,
        });
        briefByLocale.set(loc, brief);
      })
    );

    const cfg = getMailConfig();
    let sentCount = 0;
    let queuedCount = 0;
    let errorCount = 0;

    for (const sub of subs.rows) {
      const subLoc = (sub.locale || "en").toLowerCase().slice(0, 2);
      const unsubscribeUrl = `${cfg.siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(
        sub.unsubscribe_token
      )}`;
      const digest = buildDigestNewsletterEmail({
        locale: subLoc,
        changedSources,
        roadmapHighlights,
        unsubscribeUrl,
        aiBrief: briefByLocale.get(subLoc) ?? null,
      });

      const res = await sendGraphMail({
        to: sub.email,
        fromAddress: cfg.updatesSender,
        subject: digest.subject,
        html: digest.html,
        unsubscribeUrl,
        template: "newsletter_digest",
      });

      if (res.delivered) sentCount++;
      else if (res.mode === "queued_pending_graph_config") queuedCount++;
      else errorCount++;
    }

    const aiSummarizedLocales = Array.from(briefByLocale.entries())
      .filter(([, b]) => Boolean(b))
      .map(([loc]) => loc);

    return NextResponse.json({
      ok: true,
      totalActiveSubscribers: subs.rows.length,
      sent: sentCount,
      queued: queuedCount,
      errors: errorCount,
      aiSummarizedLocales,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Newsletter dispatch failed." },
      { status: 500 }
    );
  }
}
