import { NextRequest, NextResponse } from "next/server";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import {
  ensureMailTables,
  generateUnsubscribeToken,
  getMailConfig,
  isValidEmailAddress,
  sendGraphMail,
} from "@/lib/mail";
import { buildWelcomeEmail } from "@/lib/email-templates";
import { checkRateLimit, getClientIp, isAllowedOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(req);
  const ipLimit = checkRateLimit(`newsletter-sub:ip:${clientIp}`, 5, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many subscription requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      locale?: string;
      topics?: string[];
    };

    const email = String(body.email || "").trim().toLowerCase();
    const locale = body.locale === "tr" ? "tr" : "en";
    const allowedTopics = new Set(["sku_changes", "roadmap", "vendors"]);
    const topics = Array.isArray(body.topics)
      ? body.topics.filter((t): t is string => typeof t === "string" && allowedTopics.has(t))
      : ["sku_changes", "roadmap", "vendors"];
    const finalTopics = topics.length ? topics : ["sku_changes", "roadmap"];

    if (!isValidEmailAddress(email)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Lütfen geçerli bir kurumsal veya kişisel e-posta adresi girin."
              : "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    const emailLimit = checkRateLimit(`newsletter-sub:email:${email}`, 1, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Bu e-posta adresi için yakın zamanda abonelik işlemi yapıldı. Lütfen daha sonra tekrar deneyin."
              : "A subscription request for this email was processed recently. Please try again later.",
        },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSec) } }
      );
    }

    let unsubscribeToken = generateUnsubscribeToken();
    let alreadyActive = false;

    if (isPostgresConfigured()) {
      await ensureMailTables();
      const existing = await queryGraphDb<{
        status: string;
        unsubscribe_token: string;
      }>(
        `SELECT status, unsubscribe_token
         FROM newsletter_subscribers
         WHERE LOWER(email) = $1
         LIMIT 1`,
        [email]
      );

      if (existing.rows[0]?.status === "active") {
        alreadyActive = true;
        unsubscribeToken = existing.rows[0].unsubscribe_token;
        await queryGraphDb(
          `UPDATE newsletter_subscribers
           SET locale = $2, topics = $3::jsonb
           WHERE LOWER(email) = $1`,
          [email, locale, JSON.stringify(finalTopics)]
        );
      } else {
        const res = await queryGraphDb<{ unsubscribe_token: string }>(
          `INSERT INTO newsletter_subscribers (email, locale, topics, unsubscribe_token, status, unsubscribed_at)
           VALUES ($1, $2, $3::jsonb, $4, 'active', NULL)
           ON CONFLICT (email)
           DO UPDATE SET
             locale = EXCLUDED.locale,
             topics = EXCLUDED.topics,
             unsubscribe_token = EXCLUDED.unsubscribe_token,
             status = 'active',
             unsubscribed_at = NULL
           RETURNING unsubscribe_token`,
          [email, locale, JSON.stringify(finalTopics), unsubscribeToken]
        );
        if (res.rows[0]?.unsubscribe_token) {
          unsubscribeToken = res.rows[0].unsubscribe_token;
        }
      }
    }

    // Avoid sending duplicate welcome emails when an already-active subscriber updates topics
    if (alreadyActive) {
      return NextResponse.json({
        ok: true,
        email,
        delivered: false,
        mode: "already_active_updated",
        message:
          locale === "tr"
            ? "Abonelik tercihleriniz güncellendi."
            : "Your subscription preferences have been updated.",
      });
    }

    const cfg = getMailConfig();
    const unsubscribeUrl = `${cfg.siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(
      unsubscribeToken
    )}`;
    const welcome = buildWelcomeEmail({
      email,
      locale,
      topics: finalTopics,
      unsubscribeUrl,
    });

    const mailRes = await sendGraphMail({
      to: email,
      fromAddress: cfg.updatesSender,
      subject: welcome.subject,
      html: welcome.html,
      unsubscribeUrl,
      template: "newsletter_welcome",
    });

    return NextResponse.json({
      ok: true,
      email,
      delivered: mailRes.delivered,
      mode: mailRes.mode,
      message:
        locale === "tr"
          ? mailRes.delivered
            ? "Aboneliğiniz onaylandı! Hoş geldiniz e-postası gönderildi."
            : "Aboneliğiniz veritabanına kaydedildi (Microsoft Graph mail anahtarları tanımlandığında hoş geldiniz e-postası otomatik gidecektir)."
          : mailRes.delivered
          ? "Subscribed! A confirmation email has been sent from updates@capagraph.com."
          : "Subscription saved! Automated welcome email will activate once Microsoft Graph credentials are connected.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Subscription failed." },
      { status: 500 }
    );
  }
}
