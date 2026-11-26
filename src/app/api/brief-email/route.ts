import { NextRequest, NextResponse } from "next/server";
import { getMailConfig, isValidEmailAddress, sendGraphMail } from "@/lib/mail";
import { buildExecutiveBriefEmail } from "@/lib/email-templates";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      to?: string;
      locale?: string;
      totalSeats?: number;
      regimeLabel?: string;
      bomRows?: { name: string; code: string; seats: number; docUrl: string }[];
      capabilityNames?: string[];
      senderNote?: string;
    };

    const recipient = (body.to || "").trim().toLowerCase();
    const locale = (body.locale || "en").trim().slice(0, 8);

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

    const bomRows = Array.isArray(body.bomRows) ? body.bomRows.slice(0, 30) : [];
    const capabilityNames = Array.isArray(body.capabilityNames)
      ? body.capabilityNames.slice(0, 20)
      : [];

    const briefMail = buildExecutiveBriefEmail({
      locale,
      totalSeats: Number(body.totalSeats) || 0,
      regimeLabel: (body.regimeLabel || "Commercial").slice(0, 80),
      bomRows,
      capabilityNames,
      senderNote: (body.senderNote || "").trim().slice(0, 500),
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
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to email brief",
      },
      { status: 500 }
    );
  }
}
