import { sanitizeHeaderLine } from "@/lib/security";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeEmailHref(rawUrl: string, fallback = "https://capagraph.com"): string {
  const trimmed = (rawUrl || "").trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    if (
      process.env.NODE_ENV !== "production" &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall back to safe static URL
  }
  return fallback;
}

function wrapCapagraphEmailLayout(opts: {
  preheader: string;
  title: string;
  badge: string;
  bodyHtml: string;
  footerNote: string;
  unsubscribeUrl?: string;
  isTr: boolean;
}): string {
  const { title, badge, bodyHtml, footerNote, unsubscribeUrl, isTr } = opts;
  return `<!DOCTYPE html>
<html lang="${isTr ? "tr" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;">
          <tr>
            <td style="padding:18px 26px;background-color:#0F172A;color:#FFFFFF;border-radius:10px 10px 0 0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-right:10px;vertical-align:middle;">
                          <img src="https://capagraph.com/logo-email.png" width="28" height="28" alt="Capagraph" style="display:block;border:0;border-radius:6px;" />
                        </td>
                        <td style="vertical-align:middle;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#FFFFFF;">
                          Capagraph
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;font-size:12px;font-weight:600;color:#93C5FD;">
                    ${escapeHtml(badge)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:26px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.35;color:#0F172A;">
                ${escapeHtml(title)}
              </h1>
              ${bodyHtml}
            </td>
          </tr>

          <tr>
            <td style="padding:16px 26px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.55;color:#475569;border-radius:0 0 10px 10px;">
              <p style="margin:0 0 8px 0;">${escapeHtml(footerNote)}</p>
              <p style="margin:0 0 8px 0;font-size:11px;line-height:1.5;color:#64748B;">
                ${
                  isTr
                    ? "Bağımsız teknik referans platformudur. Microsoft, Microsoft 365 ve anılan tüm ürün/marka adları ilgili hak sahiplerinin tescilli ticari markalarıdır. TCO, RFP ve özet içerikler bilgilendirme amaçlıdır; bağlayıcı fiyat teklifi veya mali/hukuki danışmanlık değildir."
                    : "Independent technical reference platform. Microsoft, Microsoft 365, and all referenced product/vendor names are trademarks of their respective owners. TCO, RFP, and digest outputs are informational only — not binding quotes or legal/financial advice."
                }
              </p>
              <p style="margin:0;font-size:11px;color:#64748B;">
                Capagraph · <a href="mailto:hello@capagraph.com" style="color:#475569;text-decoration:none;">hello@capagraph.com</a>
                &nbsp;|&nbsp; <a href="https://capagraph.com/privacy" style="color:#475569;text-decoration:underline;">${isTr ? "Gizlilik & KVKK" : "Privacy & GDPR"}</a>
                &nbsp;|&nbsp; <a href="https://capagraph.com/terms" style="color:#475569;text-decoration:underline;">${isTr ? "Kullanım Koşulları" : "Terms"}</a>
                &nbsp;|&nbsp; <a href="https://capagraph.com/legal" style="color:#475569;text-decoration:underline;">${isTr ? "Marka & Yasal" : "Legal"}</a>${
                  unsubscribeUrl
                    ? ` &nbsp;|&nbsp; <a href="${escapeHtml(
                        safeEmailHref(unsubscribeUrl)
                      )}" style="color:#475569;text-decoration:underline;">${
                        isTr ? "Abonelikten Çık" : "Unsubscribe"
                      }</a>`
                    : ""
                }
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWelcomeEmail(opts: {
  email: string;
  locale: string;
  topics: string[];
  unsubscribeUrl: string;
}): { subject: string; html: string } {
  const isTr = opts.locale === "tr";
  const topicLabels: Record<string, { tr: string; en: string }> = {
    sku_changes: {
      tr: "Resmi Microsoft 365 SKU & Service Plan Değişiklikleri",
      en: "Official Microsoft 365 SKU & Service Plan Changes",
    },
    roadmap: {
      tr: "Canlı M365 Roadmap (Dağıtımda / Yeni Çıkanlar)",
      en: "Live M365 Roadmap (Rolling Out & Launched)",
    },
    vendors: {
      tr: "80 Kurumsal Yazılım & Rakip Güncellemeleri",
      en: "80 Enterprise Software & Competitor Updates",
    },
  };

  const listItems = (opts.topics.length ? opts.topics : ["sku_changes", "roadmap"])
    .map((k) => {
      const lbl = topicLabels[k]?.[isTr ? "tr" : "en"] || k;
      return `<li style="margin:0 0 6px 0;color:#334155;">${escapeHtml(lbl)}</li>`;
    })
    .join("");

  const subject = isTr
    ? "Capagraph Resmi M365 Bültenine Hoş Geldiniz"
    : "Welcome to Capagraph Official M365 Updates";

  const bodyHtml = isTr
    ? `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#334155;">
         Merhaba, <strong>Capagraph</strong> resmi kaynak izleme bültenine kaydınız onaylandı.
         Yalnızca resmi Microsoft dokümantasyonu, 620 SKU sözlüğü ve canlı Roadmap üzerinde gerçek değişiklik tespit edildiğinde özet bülten alacaksınız.
       </p>
       <div style="padding:14px 16px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;margin:0 0 18px 0;">
         <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">Takip Ettiğiniz Başlıklar</div>
         <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5;">${listItems}</ul>
       </div>
       <a href="https://capagraph.com/updates" style="display:inline-block;padding:10px 18px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
         Canlı Resmi Kaynak Merkezini Aç →
       </a>`
    : `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#334155;">
         Welcome to <strong>Capagraph</strong>. Your subscription to our source-verified Microsoft 365 intelligence brief is now active.
         We only send concise digests when official Microsoft SKU mappings, Service Plans, or Roadmap milestones change.
       </p>
       <div style="padding:14px 16px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;margin:0 0 18px 0;">
         <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">Subscribed Feeds</div>
         <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5;">${listItems}</ul>
       </div>
       <a href="https://capagraph.com/updates" style="display:inline-block;padding:10px 18px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
         Open Official Sources &amp; Roadmap →
       </a>`;

  return {
    subject,
    html: wrapCapagraphEmailLayout({
      preheader: subject,
      title: isTr
        ? "Resmi Microsoft 365 Takip Bülteniniz Aktif"
        : "Your Official Microsoft 365 Watch Brief is Active",
      badge: isTr ? "Resmi Bülten" : "Official Brief",
      bodyHtml,
      footerNote: isTr
        ? "Bu e-posta updates@capagraph.com üzerinden Microsoft 365 kaynak takip aboneliğiniz için gönderilmiştir."
        : "Sent from updates@capagraph.com for your Capagraph official source subscription.",
      unsubscribeUrl: opts.unsubscribeUrl,
      isTr,
    }),
  };
}

export function buildContactEmails(opts: {
  name: string;
  email: string;
  company?: string;
  topic: string;
  message: string;
  locale: string;
}): {
  adminSubject: string;
  adminHtml: string;
  replySubject: string;
  replyHtml: string;
} {
  const isTr = opts.locale === "tr";
  const cleanTopic = sanitizeHeaderLine(opts.topic, 64);
  const cleanName = sanitizeHeaderLine(opts.name, 120);
  const cleanCompany = opts.company ? sanitizeHeaderLine(opts.company, 120) : "";

  const adminSubject = sanitizeHeaderLine(
    `[Capagraph Contact · ${cleanTopic}] ${cleanName}${
      cleanCompany ? ` (${cleanCompany})` : ""
    }`,
    220
  );

  const adminBody = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;font-size:13px;">
      <tr><td style="padding:6px 0;color:#64748B;width:120px;"><strong>Sender</strong></td><td style="padding:6px 0;color:#0F172A;">${escapeHtml(cleanName)} (&lt;${escapeHtml(opts.email)}&gt;)</td></tr>
      <tr><td style="padding:6px 0;color:#64748B;"><strong>Company</strong></td><td style="padding:6px 0;color:#0F172A;">${escapeHtml(cleanCompany || "—")}</td></tr>
      <tr><td style="padding:6px 0;color:#64748B;"><strong>Topic</strong></td><td style="padding:6px 0;color:#0F172A;">${escapeHtml(cleanTopic)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748B;"><strong>Locale</strong></td><td style="padding:6px 0;color:#0F172A;">${escapeHtml(opts.locale.toUpperCase())}</td></tr>
    </table>
    <div style="padding:14px 16px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;font-size:14px;line-height:1.6;color:#0F172A;white-space:pre-wrap;">${escapeHtml(opts.message)}</div>
  `;

  const replySubject = isTr
    ? "Mesajınız Alındı — Capagraph (hello@capagraph.com)"
    : "We Received Your Message — Capagraph (hello@capagraph.com)";

  // Never echo unverified free-text message bodies back to an external email address
  // to prevent content-controlled auto-responder relay abuse.
  const replyBody = isTr
    ? `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#334155;">
         Merhaba, <strong>${escapeHtml(cleanTopic)}</strong> başlıklı iletişim talebiniz <strong>hello@capagraph.com</strong> ekibimize ulaştı. En kısa sürede dönüş yapacağız.
       </p>
       <p style="margin:0;font-size:12px;color:#64748B;">
         Bu isteği siz göndermediyseniz bu mesajı dikkate almayabilirsiniz.
       </p>`
    : `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#334155;">
         Thank you for reaching out to <strong>Capagraph</strong>. Your inquiry regarding <strong>${escapeHtml(cleanTopic)}</strong> has been routed to <strong>hello@capagraph.com</strong> and our team will respond shortly.
       </p>
       <p style="margin:0;font-size:12px;color:#64748B;">
         If you did not submit this inquiry, you can safely ignore this email.
       </p>`;

  return {
    adminSubject,
    adminHtml: wrapCapagraphEmailLayout({
      preheader: adminSubject,
      title: "New Contact Form Submission",
      badge: "hello@capagraph.com",
      bodyHtml: adminBody,
      footerNote: "Reply directly to this email to answer the sender.",
      isTr: false,
    }),
    replySubject,
    replyHtml: wrapCapagraphEmailLayout({
      preheader: replySubject,
      title: isTr ? "Mesajınız Başarıyla İletildi" : "Message Received",
      badge: isTr ? "İletişim Onayı" : "Confirmation",
      bodyHtml: replyBody,
      footerNote: isTr
        ? "Bu otomatik onay mesajı hello@capagraph.com üzerinden gönderilmiştir."
        : "Automated confirmation from hello@capagraph.com.",
      isTr,
    }),
  };
}

export function buildExecutiveBriefEmail(opts: {
  locale: string;
  totalSeats: number;
  regimeLabel: string;
  bomRows: { name: string; code: string; seats: number; docUrl: string }[];
  capabilityNames: string[];
  senderNote?: string;
}): { subject: string; html: string } {
  const isTr = opts.locale === "tr";
  const subject = isTr
    ? `Capagraph Yönetici Lisans Karar Özeti (${opts.totalSeats} Kullanıcı)`
    : `Capagraph Executive Licensing Decision Brief (${opts.totalSeats} Seats)`;

  const rowsHtml = opts.bomRows
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-weight:600;color:#0F172A;">${escapeHtml(r.name)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-family:monospace;font-size:12px;color:#1E40AF;">${escapeHtml(r.code)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#0F172A;">${r.seats}</td>
      </tr>`
    )
    .join("");

  const capsHtml = opts.capabilityNames
    .slice(0, 12)
    .map(
      (c) =>
        `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 8px;border-radius:6px;background-color:#EFF6FF;color:#1E40AF;font-size:12px;font-weight:600;">${escapeHtml(c)}</span>`
    )
    .join("");

  const bodyHtml = `
    ${
      opts.senderNote
        ? `<div style="margin:0 0 16px 0;padding:12px 14px;background-color:#EFF6FF;border-left:3px solid #2563EB;font-size:13px;color:#1E3A8A;">${escapeHtml(opts.senderNote)}</div>`
        : ""
    }
    <p style="margin:0 0 14px 0;font-size:13px;color:#475569;">
      <strong>${isTr ? "Toplam Kapsam" : "Total Scope"}:</strong> ${opts.totalSeats} ${isTr ? "kullanıcı" : "seats"} &nbsp;·&nbsp;
      <strong>${isTr ? "Lisans Rejimi" : "Regime"}:</strong> ${escapeHtml(opts.regimeLabel)}
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;margin-bottom:18px;font-size:13px;">
      <thead>
        <tr style="background-color:#F1F5F9;">
          <th align="left" style="padding:8px 10px;color:#334155;border-bottom:1px solid #CBD5E1;">${isTr ? "Microsoft 365 SKU / Eklenti" : "Microsoft 365 SKU / Add-on"}</th>
          <th align="left" style="padding:8px 10px;color:#334155;border-bottom:1px solid #CBD5E1;">String ID</th>
          <th align="right" style="padding:8px 10px;color:#334155;border-bottom:1px solid #CBD5E1;">${isTr ? "Adet" : "Seats"}</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-bottom:18px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">
        ${isTr ? "Karşılanan Temel Yetenekler" : "Covered Capabilities"}
      </div>
      <div>${capsHtml}</div>
    </div>
    <a href="https://capagraph.com/planner" style="display:inline-block;padding:10px 18px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
      ${isTr ? "Capagraph Planlayıcıda Aç →" : "Open in Capagraph Planner →"}
    </a>
  `;

  return {
    subject,
    html: wrapCapagraphEmailLayout({
      preheader: subject,
      title: isTr
        ? "Yönetici & Satınalma Lisans Karar Özeti"
        : "Executive Procurement & Licensing Decision Brief",
      badge: "Decision Brief",
      bodyHtml,
      footerNote: isTr
        ? "Resmi Microsoft SKU ve Service Plan verileriyle Capagraph üzerinden oluşturuldu."
        : "Generated via Capagraph using official Microsoft SKU & Service Plan mappings.",
      isTr,
    }),
  };
}

export function buildDigestNewsletterEmail(opts: {
  locale: string;
  changedSources: { vendor: string; topic: string; url: string }[];
  roadmapHighlights: { id: number; title: string; status: string; url: string }[];
  unsubscribeUrl: string;
  aiBrief?: {
    headline: string;
    executiveSummary: string;
    sections: {
      heading: string;
      items: { title: string; takeaway: string; badge: string; url: string }[];
    }[];
    actionChecklist: string[];
  } | null;
}): { subject: string; html: string } {
  const isTr = opts.locale === "tr";
  const ai = opts.aiBrief;

  const subject = ai?.headline
    ? sanitizeHeaderLine(`Capagraph · ${ai.headline}`, 160)
    : isTr
    ? `Capagraph M365 Resmi Güncelleme Özeti (${opts.changedSources.length} Kaynak · ${opts.roadmapHighlights.length} Roadmap)`
    : `Capagraph Official M365 Update Digest (${opts.changedSources.length} Sources · ${opts.roadmapHighlights.length} Roadmap)`;

  let bodyHtml = "";

  if (ai && ai.sections.length > 0) {
    const sectionsHtml = ai.sections
      .map((sec) => {
        const cards = sec.items
          .map(
            (item) => `
              <div style="padding:12px 14px;margin-bottom:10px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">
                <div style="margin-bottom:4px;">
                  <span style="display:inline-block;padding:2px 7px;border-radius:4px;background-color:#EFF6FF;color:#1D4ED8;font-size:11px;font-weight:700;margin-right:6px;">${escapeHtml(item.badge)}</span>
                  <a href="${escapeHtml(safeEmailHref(item.url, "https://capagraph.com/updates"))}" style="color:#0F172A;font-size:14px;font-weight:700;text-decoration:none;">${escapeHtml(item.title)}</a>
                </div>
                <p style="margin:4px 0 6px 0;font-size:13px;line-height:1.55;color:#334155;">${escapeHtml(item.takeaway)}</p>
                <a href="${escapeHtml(safeEmailHref(item.url, "https://capagraph.com/updates"))}" style="font-size:12px;font-weight:600;color:#2563EB;text-decoration:none;">
                  ${isTr ? "Resmî Kaynağı İncele ↗" : "View Official Source ↗"}
                </a>
              </div>`
          )
          .join("");

        return `
          <div style="margin-bottom:20px;">
            <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#475569;margin-bottom:10px;border-bottom:1px solid #E2E8F0;padding-bottom:6px;">
              ${escapeHtml(sec.heading)}
            </div>
            ${cards}
          </div>`;
      })
      .join("");

    const checklistHtml =
      ai.actionChecklist.length > 0
        ? `
          <div style="margin:0 0 22px 0;padding:14px 16px;background-color:#F0FDF4;border:1px solid #BBF7D0;border-radius:8px;">
            <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#166534;margin-bottom:8px;">
              ${isTr ? "Bu Hafta BT & Güvenlik Ekibi Kontrol Listesi" : "This Week's IT & Security Action Checklist"}
            </div>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.6;color:#14532D;">
              ${ai.actionChecklist.map((a) => `<li style="margin-bottom:4px;">${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>`
        : "";

    bodyHtml = `
      <div style="margin:0 0 20px 0;padding:14px 16px;background-color:#EFF6FF;border-left:4px solid #2563EB;border-radius:6px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#1E40AF;margin-bottom:6px;">
          ${isTr ? "Haftanın Yönetici Özeti" : "Weekly Executive Summary"}
        </div>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#0F172A;">
          ${escapeHtml(ai.executiveSummary)}
        </p>
      </div>
      ${sectionsHtml}
      ${checklistHtml}
      <div style="margin-bottom:14px;">
        <a href="https://capagraph.com/updates" style="display:inline-block;padding:10px 18px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;margin-right:8px;">
          ${isTr ? "Tüm Değişiklikleri İncele →" : "Explore Full Update Center →"}
        </a>
        <a href="https://capagraph.com/rfp" style="display:inline-block;padding:10px 16px;background-color:#F1F5F9;color:#0F172A;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;border:1px solid #CBD5E1;">
          ${isTr ? "PoC & RFP Setleri" : "PoC & RFP Kits"}
        </a>
      </div>
      <p style="margin:0;font-size:11px;line-height:1.5;color:#64748B;">
        ${
          isTr
            ? "AI Şeffaflık Notu (EU AI Act m. 50): Bu yönetici özeti yalnızca Capagraph’ın doğruladığı resmî dokümanlardan yapay zekâ ile derlenmiştir; tüm bağlantılar doğrudan resmî yayıncı kaynaklarına gider."
            : "AI Transparency Notice (EU AI Act Art. 50): This executive brief was summarized with generative AI strictly from Capagraph-verified official sources; all links resolve directly to official publisher documentation."
        }
      </p>
    `;
  } else {
    const sourcesHtml = opts.changedSources
      .slice(0, 8)
      .map(
        (s) =>
          `<li style="margin:0 0 8px 0;font-size:13px;color:#334155;">
            <strong style="text-transform:capitalize;color:#0F172A;">${escapeHtml(s.vendor)}</strong> — ${escapeHtml(s.topic)}
            (<a href="${escapeHtml(safeEmailHref(s.url, "https://capagraph.com/updates"))}" style="color:#2563EB;text-decoration:none;">Docs ↗</a>)
          </li>`
      )
      .join("");

    const roadmapHtml = opts.roadmapHighlights
      .slice(0, 6)
      .map(
        (r) =>
          `<li style="margin:0 0 8px 0;font-size:13px;color:#334155;">
            <span style="display:inline-block;padding:2px 6px;border-radius:4px;background-color:#EFF6FF;color:#1E40AF;font-size:11px;font-weight:700;margin-right:6px;">${escapeHtml(r.status)}</span>
            <a href="${escapeHtml(safeEmailHref(r.url, "https://capagraph.com/updates"))}" style="color:#0F172A;font-weight:600;text-decoration:none;">#${Number(r.id) || 0} · ${escapeHtml(r.title)}</a>
          </li>`
      )
      .join("");

    bodyHtml = `
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#334155;">
        ${
          isTr
            ? "Capagraph otonom doğrulama motorunun resmi Microsoft Learn ve kurumsal yazılım kaynaklarında yakaladığı en güncel değişiklikler:"
            : "Latest verified updates detected by Capagraph's autonomous official-source watch across Microsoft Learn and enterprise vendor documentation:"
        }
      </p>
      ${
        sourcesHtml
          ? `<div style="margin-bottom:18px;">
               <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">
                 ${isTr ? "Değişiklik Tespit Edilen Resmi Kaynaklar" : "Updated Official Documentation Sources"}
               </div>
               <ul style="margin:0;padding-left:18px;">${sourcesHtml}</ul>
             </div>`
          : ""
      }
      ${
        roadmapHtml
          ? `<div style="margin-bottom:20px;">
               <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">
                 ${isTr ? "Öne Çıkan M365 Roadmap Maddeleri" : "Highlighted M365 Roadmap Items"}
               </div>
               <ul style="margin:0;padding-left:0;list-style:none;">${roadmapHtml}</ul>
             </div>`
          : ""
      }
      <a href="https://capagraph.com/updates" style="display:inline-block;padding:10px 18px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
        ${isTr ? "Tüm Değişiklikleri İncele →" : "Explore Full Update Center →"}
      </a>
    `;
  }

  return {
    subject,
    html: wrapCapagraphEmailLayout({
      preheader: ai?.executiveSummary || subject,
      title: isTr ? "Haftalık M365 & Güvenlik Yönetici Özeti" : "Weekly M365 & Security Executive Brief",
      badge: isTr ? "Haftalık Özet" : "Weekly Brief",
      bodyHtml,
      footerNote: isTr
        ? "Capagraph resmi kaynak izleme aboneliğiniz kapsamında updates@capagraph.com tarafından gönderilmiştir."
        : "Sent by updates@capagraph.com as part of your Capagraph official source watch subscription.",
      unsubscribeUrl: opts.unsubscribeUrl,
      isTr,
    }),
  };
}
