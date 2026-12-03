import { NextRequest, NextResponse } from "next/server";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import {
  ensureMailTables,
  getMailConfig,
  isValidEmailAddress,
  sendGraphMail,
} from "@/lib/mail";
import { buildContactEmails } from "@/lib/email-templates";
import { FORM_CONSENT_POLICY_VERSION, getFormConsentError } from "@/lib/form-consent";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  sanitizeHeaderLine,
} from "@/lib/security";

const ALLOWED_TOPICS = new Set([
  "general",
  "enterprise",
  "correction",
  "partnership",
  "api",
  "licensing",
]);

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(req);
  const ipLimit = checkRateLimit(`contact:ip:${clientIp}`, 4, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many contact submissions. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      email?: string;
      company?: string;
      topic?: string;
      message?: string;
      locale?: string;
      consentAccepted?: unknown;
      policyVersion?: unknown;
    } | null;

    const locale = body?.locale === "tr" ? "tr" : "en";
    const consentError = getFormConsentError(body, locale);
    if (body === null || consentError) {
      return NextResponse.json({ ok: false, error: consentError }, { status: 400 });
    }
    const name = sanitizeHeaderLine(String(body.name || ""), 160);
    const email = String(body.email || "").trim().toLowerCase();
    const company = sanitizeHeaderLine(String(body.company || ""), 200);
    const rawTopic = sanitizeHeaderLine(String(body.topic || "general"), 64).toLowerCase();
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : "general";
    const message = String(body.message || "").trim().slice(0, 4000);

    if (name.length < 2 || !isValidEmailAddress(email) || message.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Lütfen adınızı, geçerli bir e-posta adresini ve en az 8 karakterlik mesajınızı girin."
              : "Please enter your name, a valid email address, and a message (at least 8 characters).",
        },
        { status: 400 }
      );
    }

    if (!isPostgresConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error: locale === "tr"
            ? "İletişim formu geçici olarak kullanılamıyor. Lütfen daha sonra tekrar deneyin."
            : "The contact form is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    const emailLimit = checkRateLimit(`contact:email:${email}`, 2, 60 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Bu e-posta adresinden kısa süre önce mesaj iletildi. Lütfen daha sonra tekrar deneyin."
              : "An inquiry from this email address was recently received. Please try again later.",
        },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSec) } }
      );
    }

    await ensureMailTables();
    const { rows: [savedMessage] } = await queryGraphDb<{ id: string }>(
      `INSERT INTO contact_messages (name, email, company, topic, message, locale, consent_at, policy_version)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
       RETURNING id`,
      [name, email, company || null, topic, message, locale, FORM_CONSENT_POLICY_VERSION]
    );

    const cfg = getMailConfig();
    const emails = buildContactEmails({
      name,
      email,
      company,
      topic,
      message,
      locale,
    });

    const adminSend = await sendGraphMail({
      to: cfg.contactInbox,
      fromAddress: cfg.updatesSender,
      replyTo: email,
      subject: emails.adminSubject,
      html: emails.adminHtml,
      template: "contact_admin_notify",
    });

    await sendGraphMail({
      to: email,
      fromAddress: cfg.contactInbox,
      subject: emails.replySubject,
      html: emails.replyHtml,
      template: "contact_auto_reply",
    });

    try {
      await queryGraphDb(
        "UPDATE contact_messages SET delivery_status = $2 WHERE id = $1",
        [savedMessage.id, adminSend.delivered ? "sent" : adminSend.mode]
      );
    } catch {
      console.error("Contact message saved, but its delivery status could not be updated.");
    }

    return NextResponse.json({
      ok: true,
      delivered: adminSend.delivered,
      mode: adminSend.mode,
      message:
        locale === "tr"
          ? adminSend.delivered
            ? "Mesajınız hello@capagraph.com adresine iletildi ve tarafınıza onay e-postası gönderildi."
            : "Mesajınız kaydedildi! Microsoft Graph mail anahtarları aktif edildiğinde hello@capagraph.com kutusuna otomatik yönlendirilecektir."
          : adminSend.delivered
          ? "Your message has been sent to hello@capagraph.com and a confirmation email is on its way."
          : "Your inquiry has been recorded. Email routing to hello@capagraph.com activates once Graph credentials are set.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Contact submission failed." },
      { status: 500 }
    );
  }
}
