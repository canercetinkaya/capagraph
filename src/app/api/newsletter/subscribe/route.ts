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

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      locale?: string;
      topics?: string[];
    };

    const email = (body.email || "").trim().toLowerCase();
    const locale = (body.locale || "en").trim().slice(0, 8);
    const allowedTopics = new Set(["sku_changes", "roadmap", "vendors"]);
    const topics = Array.isArray(body.topics)
      ? body.topics.filter((t) => allowedTopics.has(t))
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

    let unsubscribeToken = generateUnsubscribeToken();

    if (isPostgresConfigured()) {
      await ensureMailTables();
      const res = await queryGraphDb<{ unsubscribe_token: string }>(
        `INSERT INTO newsletter_subscribers (email, locale, topics, unsubscribe_token, status, unsubscribed_at)
         VALUES ($1, $2, $3::jsonb, $4, 'active', NULL)
         ON CONFLICT (email)
         DO UPDATE SET
           locale = EXCLUDED.locale,
           topics = EXCLUDED.topics,
           status = 'active',
           unsubscribed_at = NULL
         RETURNING unsubscribe_token`,
        [email, locale, JSON.stringify(finalTopics), unsubscribeToken]
      );
      if (res.rows[0]?.unsubscribe_token) {
        unsubscribeToken = res.rows[0].unsubscribe_token;
      }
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
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Subscription failed",
      },
      { status: 500 }
    );
  }
}
