import { NextRequest, NextResponse } from "next/server";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import { ensureMailTables } from "@/lib/mail";
import { checkRateLimit, getClientIp } from "@/lib/security";

const VALID_TOKEN_RE = /^[a-f0-9]{32,96}$/i;

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function markUnsubscribed(token: string): Promise<boolean> {
  if (!VALID_TOKEN_RE.test(token) || !isPostgresConfigured()) return false;
  try {
    await ensureMailTables();
    const res = await queryGraphDb(
      `UPDATE newsletter_subscribers
       SET status = 'unsubscribed', unsubscribed_at = NOW()
       WHERE unsubscribe_token = $1 AND status = 'active'`,
      [token]
    );
    return (res.rowCount || 0) > 0;
  } catch {
    return false;
  }
}

function renderUnsubscribePage(opts: {
  mode: "confirm" | "completed" | "invalid";
  token?: string;
}): NextResponse {
  const { mode, token = "" } = opts;
  const safeToken = escapeHtmlAttr(token);

  const heading =
    mode === "completed"
      ? "Abonelikten çıkıldı · Unsubscribed"
      : mode === "confirm"
      ? "Aboneliği Sonlandır · Confirm Unsubscribe"
      : "Geçersiz Bağlantı · Invalid Link";

  const bodyHtml =
    mode === "completed"
      ? `<p style="margin:0 0 18px 0;font-size:14px;line-height:1.55;color:#475569;">
           E-posta adresiniz Capagraph bülten listesinden kaldırıldı. / Your email has been removed from Capagraph automated digests.
         </p>
         <a href="https://capagraph.com" style="display:inline-block;padding:9px 16px;background:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
           ← capagraph.com
         </a>`
      : mode === "confirm"
      ? `<p style="margin:0 0 18px 0;font-size:14px;line-height:1.55;color:#475569;">
           Capagraph resmi Microsoft 365 değişiklik bülteninden çıkmak için aşağıdaki düğmeyi onaylayın. / Click below to confirm unsubscribing from Capagraph official digests.
         </p>
         <form method="POST" action="/api/newsletter/unsubscribe?token=${safeToken}" style="margin:0;">
           <button type="submit" style="cursor:pointer;border:none;padding:10px 18px;background:#DC2626;color:#FFFFFF;border-radius:8px;font-size:14px;font-weight:600;">
             Abonelikten Çık · Unsubscribe
           </button>
         </form>`
      : `<p style="margin:0 0 18px 0;font-size:14px;line-height:1.55;color:#475569;">
           Bağlantı geçersiz veya daha önce abonelikten çıkılmış. / This link is invalid or already unsubscribed.
         </p>
         <a href="https://capagraph.com" style="display:inline-block;padding:9px 16px;background:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
           ← capagraph.com
         </a>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Capagraph — Unsubscribe</title>
</head>
<body style="margin:0;padding:40px 16px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0F172A;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:28px;">
    <h1 style="margin:0 0 12px 0;font-size:20px;">${heading}</h1>
    ${bodyHtml}
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: mode === "invalid" ? 400 : 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function GET(req: NextRequest) {
  // Never mutate subscription state on GET so enterprise link scanners (Safe Links)
  // do not inadvertently unsubscribe users during inbound email inspection.
  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  if (!VALID_TOKEN_RE.test(token)) {
    return renderUnsubscribePage({ mode: "invalid" });
  }
  return renderUnsubscribePage({ mode: "confirm", token });
}

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const ipLimit = checkRateLimit(`newsletter-unsub:ip:${clientIp}`, 15, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  const updated = await markUnsubscribed(token);

  const accept = req.headers.get("accept") || "";
  if (accept.includes("text/html")) {
    return renderUnsubscribePage({ mode: updated ? "completed" : "invalid" });
  }

  return NextResponse.json(
    { ok: true, unsubscribed: updated },
    { status: 200 }
  );
}
