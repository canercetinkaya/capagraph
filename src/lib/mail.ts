import crypto from "crypto";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import { sanitizeHeaderLine } from "@/lib/security";

export interface SendMailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  fromAddress?: string;
  replyTo?: string;
  unsubscribeUrl?: string;
  template: string;
}

export interface SendMailResult {
  ok: boolean;
  delivered: boolean;
  mode: "microsoft_graph_sent" | "queued_pending_graph_config" | "graph_error";
  sender: string;
  error?: string;
}

export interface MailEngineStatus {
  configured: boolean;
  provider: "microsoft_graph_oauth2";
  tenant: string;
  updatesSender: string;
  contactInbox: string;
}

const DEFAULT_UPDATES_SENDER = "updates@capagraph.com";
const DEFAULT_CONTACT_INBOX = "hello@capagraph.com";

export function getMailConfig() {
  const tenantId = (process.env.GRAPH_TENANT_ID || "").trim();
  const clientId = (process.env.GRAPH_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GRAPH_CLIENT_SECRET || "").trim();
  const updatesSender = (
    process.env.MAIL_SENDER_UPDATES || DEFAULT_UPDATES_SENDER
  ).trim();
  const contactInbox = (
    process.env.MAIL_CONTACT_TO || DEFAULT_CONTACT_INBOX
  ).trim();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://capagraph.com")
    .trim()
    .replace(/\/+$/, "");

  const configured = Boolean(tenantId && clientId && clientSecret);
  return {
    tenantId,
    clientId,
    clientSecret,
    updatesSender,
    contactInbox,
    siteUrl,
    configured,
  };
}

export function getMailEngineStatus(): MailEngineStatus {
  const cfg = getMailConfig();
  return {
    configured: cfg.configured,
    provider: "microsoft_graph_oauth2",
    tenant: cfg.tenantId ? "configured" : "pending_configuration",
    updatesSender: cfg.updatesSender,
    contactInbox: cfg.contactInbox,
  };
}

let cachedToken: { token: string; expiresAtMs: number } | null = null;

async function acquireGraphToken(): Promise<string> {
  const cfg = getMailConfig();
  if (!cfg.configured) {
    throw new Error("Microsoft Graph Mail credentials are not configured.");
  }
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAtMs > now + 60_000) {
    return cachedToken.token;
  }

  const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(
    cfg.tenantId
  )}/oauth2/v2.0/token`;

  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    grant_type: "client_credentials",
    scope: "https://graph.microsoft.com/.default",
  });

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  const payload = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };

  if (!res.ok || !payload.access_token) {
    throw new Error(
      payload.error_description ||
        payload.error ||
        `Entra token acquisition failed (HTTP ${res.status})`
    );
  }

  const expiresInSec = Number(payload.expires_in) || 3599;
  cachedToken = {
    token: payload.access_token,
    expiresAtMs: now + expiresInSec * 1000,
  };
  return payload.access_token;
}

let mailTablesBootstrap: Promise<void> | undefined;

export async function ensureMailTables(): Promise<void> {
  if (!isPostgresConfigured()) return;
  mailTablesBootstrap ??= bootstrapMailTables().catch((error: unknown) => {
    mailTablesBootstrap = undefined;
    throw error;
  });
  await mailTablesBootstrap;
}

async function bootstrapMailTables(): Promise<void> {
  // The deployed application role may have DML privileges only. The deployment
  // applies schema.sql as the owner, so skip DDL when the consent columns exist.
  if (await mailConsentColumnsExist()) return;

  await queryGraphDb(`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(320) NOT NULL UNIQUE,
        locale VARCHAR(8) NOT NULL DEFAULT 'en',
        topics JSONB NOT NULL DEFAULT '["sku_changes","roadmap","vendors"]'::jsonb,
        unsubscribe_token VARCHAR(96) NOT NULL UNIQUE,
        status VARCHAR(24) NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        unsubscribed_at TIMESTAMPTZ,
        consent_at TIMESTAMPTZ,
        policy_version VARCHAR(32)
      );
    `);
  await queryGraphDb(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(160) NOT NULL,
        email VARCHAR(320) NOT NULL,
        company VARCHAR(200),
        topic VARCHAR(64) NOT NULL DEFAULT 'general',
        message TEXT NOT NULL,
        locale VARCHAR(8) NOT NULL DEFAULT 'en',
        delivery_status VARCHAR(32) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        consent_at TIMESTAMPTZ,
        policy_version VARCHAR(32)
      );
    `);
  await queryGraphDb(`
      CREATE TABLE IF NOT EXISTS email_delivery_log (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        template VARCHAR(64) NOT NULL,
        recipient VARCHAR(320) NOT NULL,
        sender VARCHAR(320) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        provider VARCHAR(32) NOT NULL DEFAULT 'microsoft_graph',
        status VARCHAR(32) NOT NULL,
        error_message TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  await queryGraphDb(`
      ALTER TABLE newsletter_subscribers
        ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS policy_version VARCHAR(32);
      ALTER TABLE contact_messages
        ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS policy_version VARCHAR(32);
    `);
}

async function mailConsentColumnsExist(): Promise<boolean> {
  try {
    await queryGraphDb("SELECT consent_at, policy_version FROM newsletter_subscribers LIMIT 0");
    await queryGraphDb("SELECT consent_at, policy_version FROM contact_messages LIMIT 0");
    await queryGraphDb("SELECT id FROM email_delivery_log LIMIT 0");
    return true;
  } catch (error) {
    // undefined_table / undefined_column are the only errors a migration can fix.
    const code = (error as { code?: string } | null)?.code;
    if (code === "42P01" || code === "42703") return false;
    throw error;
  }
}

async function logEmailDelivery(
  template: string,
  recipient: string,
  sender: string,
  subject: string,
  status: string,
  errorMessage?: string
) {
  if (!isPostgresConfigured()) return;
  try {
    await ensureMailTables();
    await queryGraphDb(
      `INSERT INTO email_delivery_log (template, recipient, sender, subject, provider, status, error_message)
       VALUES ($1, $2, $3, $4, 'microsoft_graph', $5, $6)`,
      [
        template.slice(0, 64),
        recipient.slice(0, 320),
        sender.slice(0, 320),
        subject.slice(0, 255),
        status.slice(0, 32),
        errorMessage ? errorMessage.slice(0, 1000) : null,
      ]
    );
  } catch {
    // Never break user response on audit log write failure
  }
}

export function isValidEmailAddress(raw: string): boolean {
  const v = raw.trim();
  if (v.length < 5 || v.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}

export function generateUnsubscribeToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Sends a branded HTML email via Microsoft Graph API (/users/{sender}/sendMail)
 * using OAuth2 Client Credentials scoped to authorized Capagraph mailboxes.
 */
export async function sendGraphMail(input: SendMailInput): Promise<SendMailResult> {
  const cfg = getMailConfig();
  const sender = (input.fromAddress || cfg.updatesSender).trim();
  const safeSubject = sanitizeHeaderLine(input.subject, 240);
  const recipients = (Array.isArray(input.to) ? input.to : [input.to])
    .map((x) => x.trim())
    .filter(isValidEmailAddress);

  if (recipients.length === 0) {
    return {
      ok: false,
      delivered: false,
      mode: "graph_error",
      sender,
      error: "No valid recipient email address provided.",
    };
  }

  if (!cfg.configured) {
    await logEmailDelivery(
      input.template,
      recipients.join(", "),
      sender,
      safeSubject,
      "queued_pending_graph_config",
      "GRAPH_TENANT_ID / GRAPH_CLIENT_ID / GRAPH_CLIENT_SECRET not configured yet"
    );
    return {
      ok: true,
      delivered: false,
      mode: "queued_pending_graph_config",
      sender,
    };
  }

  try {
    const token = await acquireGraphToken();
    const graphUrl = `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(
      sender
    )}/sendMail`;

    const messagePayload: Record<string, unknown> = {
      subject: safeSubject,
      body: {
        contentType: "HTML",
        content: input.html,
      },
      toRecipients: recipients.map((address) => ({
        emailAddress: { address },
      })),
    };

    if (input.replyTo && isValidEmailAddress(input.replyTo)) {
      messagePayload.replyTo = [{ emailAddress: { address: input.replyTo.trim() } }];
    }

    // Microsoft Graph's internetMessageHeaders rejects non-"X-" header names with HTTP 400.
    // The supported Graph mechanism for RFC 2369 List-Unsubscribe is MAPI PR_LIST_UNSUBSCRIBE (String 0x1045).
    const cleanUnsubscribeUrl = (input.unsubscribeUrl || "")
      .replace(/[\r\n<>]/g, "")
      .trim();
    if (cleanUnsubscribeUrl && /^https?:\/\//i.test(cleanUnsubscribeUrl)) {
      messagePayload.singleValueExtendedProperties = [
        {
          id: "String 0x1045",
          value: `<mailto:${sender}?subject=unsubscribe>, <${cleanUnsubscribeUrl}>`,
        },
      ];
    }

    const res = await fetch(graphUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: messagePayload,
        saveToSentItems: true,
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      await logEmailDelivery(
        input.template,
        recipients.join(", "),
        sender,
        input.subject,
        "graph_error",
        `HTTP ${res.status}: ${errText.slice(0, 500)}`
      );
      return {
        ok: false,
        delivered: false,
        mode: "graph_error",
        sender,
        error: `Microsoft Graph sendMail failed (HTTP ${res.status})`,
      };
    }

    await logEmailDelivery(
      input.template,
      recipients.join(", "),
      sender,
      input.subject,
      "sent"
    );

    return {
      ok: true,
      delivered: true,
      mode: "microsoft_graph_sent",
      sender,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown Graph mail error";
    await logEmailDelivery(
      input.template,
      recipients.join(", "),
      sender,
      input.subject,
      "graph_error",
      msg
    );
    return {
      ok: false,
      delivered: false,
      mode: "graph_error",
      sender,
      error: msg,
    };
  }
}
