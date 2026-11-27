import { NextRequest, NextResponse } from "next/server";
import { CAPABILITIES, M365_SKUS } from "@/data/catalog";
import { OFFICIAL_ADDON_MATRIX } from "@/data/addon-matrix";
import { getMailConfig, isValidEmailAddress, sendGraphMail } from "@/lib/mail";
import { buildExecutiveBriefEmail } from "@/lib/email-templates";
import { checkRateLimit, getClientIp, isAllowedOrigin } from "@/lib/security";

const ALLOWED_REGIME_LABELS = new Set([
  "Commercial",
  "Commercial / Enterprise",
  "Kurumsal / Ticari",
  "CSP / List Tier",
  "Enterprise Agreement (EA)",
  "MILP Global Optimal",
]);

function buildTrustedCatalogMap() {
  const map = new Map<string, { name: string; code: string; docUrl: string }>();
  for (const sku of M365_SKUS) {
    map.set(sku.officialStringId.toUpperCase(), {
      name: sku.name,
      code: sku.officialStringId,
      docUrl: sku.officialDocUrl,
    });
  }
  for (const addon of OFFICIAL_ADDON_MATRIX) {
    map.set(addon.officialStringId.toUpperCase(), {
      name: addon.name,
      code: addon.officialStringId,
      docUrl: addon.officialDocUrl,
    });
  }
  return map;
}

const TRUSTED_CATALOG_BY_CODE = buildTrustedCatalogMap();
const TRUSTED_CAPABILITY_NAMES = new Set<string>(
  CAPABILITIES.flatMap((c) => [c.name.en, c.name.tr])
);

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(req);
  const ipLimit = checkRateLimit(`brief-email:ip:${clientIp}`, 3, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many brief email requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      to?: string;
      locale?: string;
      totalSeats?: number;
      regimeLabel?: string;
      bomRows?: { name?: string; code?: string; seats?: number; docUrl?: string }[];
      capabilityNames?: string[];
    };

    const recipient = (body.to || "").trim().toLowerCase();
    const locale = body.locale === "tr" ? "tr" : "en";

    if (!isValidEmailAddress(recipient)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Lütfen geçerli bir alıcı e-posta adresi girin."
              : "Please enter a valid recipient email address.",
        },
        { status: 400 }
      );
    }

    const recipientLimit = checkRateLimit(
      `brief-email:to:${recipient}`,
      2,
      60 * 60 * 1000
    );
    if (!recipientLimit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Bu alıcı adresine kısa süre önce özet gönderildi. Lütfen daha sonra tekrar deneyin."
              : "A decision brief was recently sent to this recipient. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(recipientLimit.retryAfterSec) },
        }
      );
    }

    // Only accept SKU rows that match verified server-side Microsoft String IDs
    // so arbitrary attacker-controlled strings cannot be relayed via email.
    const rawRows = Array.isArray(body.bomRows) ? body.bomRows.slice(0, 30) : [];
    const verifiedBomRows: { name: string; code: string; seats: number; docUrl: string }[] = [];
    for (const row of rawRows) {
      const codeKey = String(row?.code || "").trim().toUpperCase();
      const trusted = TRUSTED_CATALOG_BY_CODE.get(codeKey);
      const seats = Math.min(1_000_000, Math.max(1, Math.floor(Number(row?.seats) || 0)));
      if (trusted && seats > 0) {
        verifiedBomRows.push({
          name: trusted.name,
          code: trusted.code,
          seats,
          docUrl: trusted.docUrl,
        });
      }
    }

    if (verifiedBomRows.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            locale === "tr"
              ? "Gönderilecek doğrulanmış Microsoft 365 SKU satırı bulunamadı."
              : "No verified Microsoft 365 SKU lines provided for the brief.",
        },
        { status: 400 }
      );
    }

    const capabilityNames = Array.isArray(body.capabilityNames)
      ? body.capabilityNames
          .filter((name): name is string => typeof name === "string" && TRUSTED_CAPABILITY_NAMES.has(name))
          .slice(0, 20)
      : [];

    const rawRegime = String(body.regimeLabel || "").trim();
    const regimeLabel = ALLOWED_REGIME_LABELS.has(rawRegime)
      ? rawRegime
      : locale === "tr"
      ? "Kurumsal / Ticari"
      : "Commercial / Enterprise";

    const totalSeats = Math.min(
      1_000_000,
      Math.max(1, Math.floor(Number(body.totalSeats) || 0))
    );

    const briefMail = buildExecutiveBriefEmail({
      locale,
      totalSeats,
      regimeLabel,
      bomRows: verifiedBomRows,
      capabilityNames,
    });

    const cfg = getMailConfig();
    const sendRes = await sendGraphMail({
      to: recipient,
      fromAddress: cfg.updatesSender,
      subject: briefMail.subject,
      html: briefMail.html,
      template: "executive_decision_brief",
    });

    return NextResponse.json({
      ok: sendRes.ok,
      delivered: sendRes.delivered,
      mode: sendRes.mode,
      message:
        locale === "tr"
          ? sendRes.delivered
            ? `Karar özeti ${recipient} adresine gönderildi.`
            : `Karar özeti hazırlandı (Microsoft Graph mail anahtarları eklendiğinde ${recipient} adresine otomatik gönderilecek).`
          : sendRes.delivered
          ? `Executive Decision Brief sent to ${recipient}.`
          : `Brief queued — live delivery to ${recipient} activates once Microsoft Graph mail secrets are configured.`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to process decision brief email request." },
      { status: 500 }
    );
  }
}
