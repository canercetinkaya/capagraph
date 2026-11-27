import { NextRequest, NextResponse } from "next/server";
import { isPostgresConfigured, queryGraphDb } from "@/lib/db";
import { ensureMailTables } from "@/lib/mail";

async function markUnsubscribed(token: string): Promise<boolean> {
  if (!token || !isPostgresConfigured()) return false;
  try {
    await ensureMailTables();
    const res = await queryGraphDb(
      `UPDATE newsletter_subscribers
       SET status = 'unsubscribed', unsubscribed_at = NOW()
       WHERE unsubscribe_token = $1`,
      [token]
    );
    return (res.rowCount || 0) > 0;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  const updated = await markUnsubscribed(token);
  return NextResponse.json(
    { ok: true, unsubscribed: updated },
    { status: 200 }
  );
}

export async function GET(req: NextRequest) {
  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  const updated = await markUnsubscribed(token);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Capagraph — Unsubscribe</title>
</head>
<body style="margin:0;padding:40px 16px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0F172A;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:28px;">
    <h1 style="margin:0 0 12px 0;font-size:20px;">${
      updated
        ? "Abonelikten çıkıldı · Unsubscribed"
        : "Abonelik bağlantısı · Unsubscribe"
    }</h1>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:1.55;color:#475569;">
      ${
        updated
          ? "E-posta adresiniz Capagraph bülten listesinden kaldırıldı. / Your email has been removed from Capagraph automated digests."
          : "Bağlantı geçersiz veya daha önce abonelikten çıkılmış. / This link is invalid or already unsubscribed."
      }
    </p>
    <a href="https://capagraph.com" style="display:inline-block;padding:9px 16px;background:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
      ← capagraph.com
    </a>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
