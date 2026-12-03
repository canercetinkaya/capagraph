"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { useLocale } from "@/components/LocaleProvider";
import { FORM_CONSENT_POLICY_VERSION } from "@/lib/form-consent";
import PartnerConciergePanel from "@/components/PartnerConciergePanel";
import { showToast } from "@/lib/toast";

type TrackId = "pro" | "partner" | "api";

interface TrackSpec {
  id: TrackId;
  apiTopic: "licensing" | "partnership" | "api";
  badgeTr: string;
  badgeEn: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  bulletsTr: string[];
  bulletsEn: string[];
}

const TRACKS: TrackSpec[] = [
  {
    id: "pro",
    apiTopic: "licensing",
    badgeTr: "ERKEN ERİŞİM · MSP & KURUMSAL BT",
    badgeEn: "EARLY ACCESS · MSP & ENTERPRISE IT",
    titleTr: "Capagraph Pro (MSP & FinOps)",
    titleEn: "Capagraph Pro (MSP & FinOps)",
    descTr:
      "Müşteri veya kurum içi Microsoft 365 lisans optimizasyonu, beyaz etiketli CFO/RFP raporlaması ve yenileme öncesi bütçe öngörüsü.",
    descEn:
      "Customer or internal Microsoft 365 licensing optimization, white-label CFO/RFP briefs, and pre-renewal budget forecasting.",
    bulletsTr: [
      "Beyaz etiketli (white-label) PDF CFO brifingi & RFP ihale skorlama çıktısı",
      "Müşteri tenant CSV / Graph atıl lisans (shelfware) ve E3 → E5 konsolidasyon analizi",
      "TimesFM 2.5 tabanlı 12–36 aylık P10–P90 olasılıksal koltuk & TCO güven bandı (yol haritası)",
      "Otomatik resmi Microsoft SKU, fiyat ve rakip doküman değişim uyarıları",
    ],
    bulletsEn: [
      "White-label PDF CFO briefs & RFP vendor scorecard exports",
      "Tenant CSV / Graph shelfware detection & E3 → E5 consolidation modeling",
      "TimesFM 2.5 probabilistic 12–36 month P10–P90 seat & TCO bands (roadmap)",
      "Automated alerts on official Microsoft SKU, pricing, and vendor doc shifts",
    ],
  },
  {
    id: "partner",
    apiTopic: "partnership",
    badgeTr: "PİLOT · MICROSOFT PARTNER & LSP",
    badgeEn: "PILOT · MICROSOFT PARTNER & LSP",
    titleTr: "Onaylı Partner & Değerlendirme Ağı",
    titleEn: "Verified Partner & Evaluation Network",
    descTr:
      "EA / CSP yenileme, güvenlik konsolidasyonu ve RFP aşamasındaki kurumlara tarafsız mimari değerlendirme ve teklif desteği.",
    descEn:
      "Impartial architecture reviews and quoting support for enterprises actively evaluating EA / CSP renewals, consolidation, or RFPs.",
    bulletsTr: [
      "/planner, /stack ve /rfp üzerinden gelen yüksek niyetli kurumsal değerlendirme talepleri",
      "Türkiye, Avrupa (EEA) ve global bölgeler için doğrulanmış Microsoft Solutions Partner pilotu",
      "Sıfır çıkar çatışması: partnerlik hiçbir matris skorunu veya kanıt durumunu değiştirmez",
    ],
    bulletsEn: [
      "High-intent enterprise evaluation requests from /planner, /stack, and /rfp",
      "Verified Microsoft Solutions Partner pilot across EMEA (EEA), Turkey, and global markets",
      "Zero conflict of interest: partnerships never alter matrix scores or evidence status",
    ],
  },
  {
    id: "api",
    apiTopic: "api",
    badgeTr: "KURUMSAL · MCP / API & ÜRETİCİ",
    badgeEn: "ENTERPRISE · MCP / API & VENDOR",
    titleTr: "Kurumsal MCP / API & Tarafsız Vendor Doğrulama",
    titleEn: "Enterprise MCP / API & Neutral Vendor Verification",
    descTr:
      "Şirket içi AI ajanları için yüksek limitli /api/mcp erişimi ve üreticiler için resmi doküman doğrulama + anonim kategori talep analitiği.",
    descEn:
      "Higher-throughput /api/mcp access for internal AI agents, plus neutral official datasheet verification and anonymized category demand analytics for vendors.",
    bulletsTr: [
      "Claude, Copilot Studio ve Cursor için API anahtarlı, SLA’lı canlı M365 + rakip grafiği",
      "Üreticiler için resmi PDF datasheet doğrulama ve 12 aylık tazelik izleme süreci",
      "Sıralamayı etkilemeyen anonim kategori karşılaştırma yoğunluğu (intent) özetleri",
    ],
    bulletsEn: [
      "API-keyed, SLA-backed live M365 + vendor capability graph for Claude, Copilot Studio & Cursor",
      "Official PDF datasheet verification and 12-month freshness monitoring for vendors",
      "Ranking-neutral anonymized category comparison demand (intent) summaries",
    ],
  },
];

const SEAT_BANDS = [
  "1–250",
  "251–1,000",
  "1,001–5,000",
  "5,000+",
  "MSP / Partner (Multi-Tenant)",
];

function resolveInitialTrack(rawTrack: string, rawContext: string): TrackId {
  if (rawTrack === "partner" || rawTrack === "partnership") return "partner";
  if (rawTrack === "api" || rawTrack === "mcp" || rawTrack === "vendor") return "api";
  if (rawTrack === "pro" || rawTrack === "licensing") return "pro";
  if (rawContext === "rfp" || rawContext === "planner") return "pro";
  return "pro";
}

export default function ProPartnerPageClient() {
  const { uiLocale, dataLocale } = useLocale();
  const isTr = dataLocale === "tr";
  const searchParams = useSearchParams();

  const rawTrack = (searchParams.get("track") ?? "").trim().toLowerCase();
  const rawContext = (searchParams.get("context") ?? "").trim().toLowerCase();
  const initialTrack = resolveInitialTrack(rawTrack, rawContext);

  const initialNotes =
    rawContext === "rfp"
      ? isTr
        ? "RFP puanlama çıktımız için tarafsız lisans/partner değerlendirmesi veya Capagraph Pro erken erişim bilgisi almak istiyoruz."
        : "We would like an impartial licensing/partner review for our RFP scorecard or Capagraph Pro early access."
      : rawContext === "planner"
      ? isTr
        ? "M365 planlayıcı / 3 yıllık TCO senaryomuz için yenileme değerlendirmesi veya Pro erken erişim talep ediyoruz."
        : "We would like a renewal review for our M365 planner / 3-year TCO scenario or Pro early access."
      : "";

  const [selectedTrack, setSelectedTrack] = useState<TrackId>(initialTrack);
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [company, setCompany] = useState<string>("");
  const [seatBand, setSeatBand] = useState<string>("251–1,000");
  const [notes, setNotes] = useState<string>(initialNotes);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(false);
  const [partnerShareOptIn, setPartnerShareOptIn] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const activeTrack = TRACKS.find((item) => item.id === selectedTrack) ?? TRACKS[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!privacyAccepted) return;
    setSending(true);
    setFeedback(null);

    const structuredMessage = [
      `[Program]: ${activeTrack.titleEn}`,
      `[Organization Scale]: ${seatBand}`,
      `[Privacy Notice Accepted]: yes (policy ${FORM_CONSENT_POLICY_VERSION})`,
      `[Partner Evaluation Opt-In]: ${partnerShareOptIn ? "yes" : "no"}`,
      rawContext ? `[Origin Context]: /${rawContext}` : null,
      "",
      notes.trim(),
    ]
      .filter((line) => line !== null)
      .join("\n");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          company,
          topic: activeTrack.apiTopic,
          message: structuredMessage,
          locale: uiLocale,
          consentAccepted: privacyAccepted,
          policyVersion: FORM_CONSENT_POLICY_VERSION,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        const okMsg =
          data.message ||
          (isTr
            ? "Talebiniz alındı ve hello@capagraph.com ekibine iletildi."
            : "Your request has been received and routed to hello@capagraph.com.");
        setFeedback({ ok: true, text: okMsg });
        showToast(okMsg, "success");
        setName("");
        setEmail("");
        setCompany("");
        setNotes("");
        setPrivacyAccepted(false);
        setPartnerShareOptIn(false);
      } else {
        const errMsg =
          data.error ||
          (isTr ? "Gönderim sırasında bir hata oluştu." : "Submission failed.");
        setFeedback({ ok: false, text: errMsg });
        showToast(errMsg, "info");
      }
    } catch {
      const netErr = isTr
        ? "Bağlantı hatası, lütfen tekrar deneyin."
        : "Network error, please try again.";
      setFeedback({ ok: false, text: netErr });
      showToast(netErr, "info");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="main-shell">
      <div className="v3-top-intro" style={{ marginBottom: "1rem" }}>
        <div>
          <h1 style={{ marginBottom: "0.3rem" }}>
            {isTr ? "Capagraph Pro, Partner & Kurumsal API" : "Capagraph Pro, Partner & Enterprise API"}
          </h1>
          <p className="panel-subtitle" style={{ margin: 0, maxWidth: "68ch" }}>
            {isTr
              ? `${COMPETITOR_PRODUCTS.length} kurumsal ürün ve ${ALL_SUB_FEATURES.length} doğrulanmış atomik yetenek üzerinde MSP’ler, kurumsal BT/FinOps ekipleri ve Microsoft iş ortakları için erken erişim ve pilot programları.`
              : `Early access and pilot programs for MSPs, enterprise IT/FinOps teams, and Microsoft Solutions Partners built on ${COMPETITOR_PRODUCTS.length} enterprise products and ${ALL_SUB_FEATURES.length} verified atomic capabilities.`}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/planner" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Planlayıcıya Dön" : "Open Planner"}
          </Link>
          <Link href="/trust" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Veri Şeffaflığı (Trust)" : "Trust Center"}
          </Link>
        </div>
      </div>

      {/* 3 Selectable Program Tracks */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "0.9rem",
          marginBottom: "1.15rem",
        }}
      >
        {TRACKS.map((track) => {
          const isSelected = track.id === selectedTrack;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => setSelectedTrack(track.id)}
              className="panel"
              aria-pressed={isSelected}
              style={{
                marginBottom: 0,
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: "0.55rem",
                borderColor: isSelected ? "var(--accent-primary)" : "var(--border-subtle)",
                boxShadow: isSelected
                  ? "0 0 0 1px var(--accent-primary)"
                  : "none",
                transition: "border-color 180ms var(--ease-spring), box-shadow 180ms var(--ease-spring)",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                  color: isSelected ? "var(--accent-primary)" : "var(--ink-muted)",
                }}
              >
                {isTr ? track.badgeTr : track.badgeEn}
              </span>
              <strong style={{ fontSize: "1rem", color: "var(--ink-primary)" }}>
                {isTr ? track.titleTr : track.titleEn}
              </strong>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.82rem",
                  lineHeight: 1.5,
                  color: "var(--ink-muted)",
                }}
              >
                {isTr ? track.descTr : track.descEn}
              </p>
              <ul
                style={{
                  margin: "0.2rem 0 0",
                  paddingLeft: "1.1rem",
                  display: "grid",
                  gap: "0.35rem",
                  fontSize: "0.79rem",
                  color: "var(--ink-secondary, var(--ink-primary))",
                }}
              >
                {(isTr ? track.bulletsTr : track.bulletsEn).map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Deterministic Interactive Partner & Collaboration Concierge */}
      <PartnerConciergePanel
        isTr={isTr}
        onApplyBrief={({ track, briefText }) => {
          setSelectedTrack(track);
          setNotes(briefText);
          formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {/* Intake Form + Impartiality Constitution */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1rem",
          alignItems: "start",
        }}
      >
        <section ref={formSectionRef} className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                {isTr
                  ? `Başvuru & Değerlendirme Talebi — ${activeTrack.titleTr}`
                  : `Request Early Access / Pilot — ${activeTrack.titleEn}`}
              </h2>
              <p className="panel-subtitle">
                {isTr
                  ? "Talebiniz doğrudan Capagraph ekibine (hello@capagraph.com) yönlendirilir; otomatik spam veya üçüncü parti paylaşım yapılmaz."
                  : "Routed directly to the Capagraph team (hello@capagraph.com) — zero spam, zero unconsented third-party sharing."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.65rem",
              }}
            >
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isTr ? "Ad Soyad *" : "Full Name *"}
                className="search-input"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isTr ? "Kurumsal E-Posta *" : "Work Email *"}
                className="search-input"
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.65rem",
              }}
            >
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={isTr ? "Kurum / MSP Adı *" : "Company / MSP Name *"}
                className="search-input"
              />
              <select
                value={seatBand}
                onChange={(e) => setSeatBand(e.target.value)}
                className="search-input"
                aria-label={isTr ? "Kullanıcı / Koltuk Ölçeği" : "Seat / Organization Scale"}
              >
                {SEAT_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {isTr ? `Koltuk Ölçeği: ${band}` : `Seat Scale: ${band}`}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              required
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isTr
                  ? "Yenileme takviminiz, ilgilendiğiniz M365 paketleri veya partner/API ihtiyacınızı kısaca yazın..."
                  : "Briefly share your renewal timeline, target M365 suites, or partner/API use case..."
              }
              className="search-input"
              style={{ resize: "vertical", fontFamily: "inherit" }}
            />

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
                fontSize: "0.78rem",
                color: "var(--ink-muted)",
                lineHeight: 1.45,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                required
                checked={privacyAccepted}
                onChange={(e) => setPrivacyAccepted(e.target.checked)}
                style={{ marginTop: "0.2rem" }}
              />
              <span>
                {isTr ? (
                  <>
                    <Link href="/privacy" style={{ color: "var(--accent-primary)" }}>
                      Gizlilik Politikası & KVKK Metni
                    </Link>{" "}
                    ile{" "}
                    <Link href="/terms" style={{ color: "var(--accent-primary)" }}>
                      Kullanım Koşulları
                    </Link>
                    ’nı okudum ve talebimin yanıtlanması için bilgilerimin işlenmesini onaylıyorum. *
                  </>
                ) : (
                  <>
                    I have read the{" "}
                    <Link href="/privacy" style={{ color: "var(--accent-primary)" }}>
                      Privacy Policy (GDPR / KVKK)
                    </Link>{" "}
                    and{" "}
                    <Link href="/terms" style={{ color: "var(--accent-primary)" }}>
                      Terms of Use
                    </Link>
                    , and consent to processing my details to respond to this request. *
                  </>
                )}
              </span>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
                fontSize: "0.76rem",
                color: "var(--ink-muted)",
                lineHeight: 1.45,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={partnerShareOptIn}
                onChange={(e) => setPartnerShareOptIn(e.target.checked)}
                style={{ marginTop: "0.2rem" }}
              />
              <span>
                {isTr
                  ? "(Opsiyonel) Talebimin yalnızca bağımsız değerlendirme/teklif amacıyla onaylı bir Microsoft Solutions Partner ile paylaşılmasına açık rıza veriyorum."
                  : "(Optional) I explicitly consent to sharing this request with a verified Microsoft Solutions Partner solely for an impartial review/quote."}
              </span>
            </label>

            <button
              type="submit"
              disabled={sending || !privacyAccepted}
              className="btn-primary"
              style={{ justifySelf: "start" }}
            >
              {sending
                ? isTr
                  ? "Gönderiliyor..."
                  : "Submitting..."
                : isTr
                ? "Talebi Gönder →"
                : "Submit Request →"}
            </button>

            {feedback && (
              <div
                className={`callout ${feedback.ok ? "emerald" : ""}`}
                style={{ margin: 0, fontSize: "0.82rem" }}
              >
                {feedback.text}
              </div>
            )}
          </form>
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">
              {isTr ? "Tarafsızlık & Sıfır Halüsinasyon Taahhüdü" : "Neutrality & Zero-Hallucination Pledge"}
            </h2>
          </div>
          <div style={{ display: "grid", gap: "0.75rem", fontSize: "0.84rem" }}>
            <div className="delta-row">
              <strong>{isTr ? "1. Sponsorlu Sıralama Yoktur" : "1. No Pay-to-Play Rankings"}</strong>
              <p className="rationale-text" style={{ margin: "0.25rem 0 0" }}>
                {isTr
                  ? "Hiçbir üretici veya iş ortağı ücret karşılığında matris sıralamasını, özellik skorunu veya kanıt statüsünü değiştiremez."
                  : "No vendor or partner can pay to alter matrix rankings, capability scores, or evidence verification status."}
              </p>
            </div>
            <div className="delta-row">
              <strong>{isTr ? "2. Yalnızca Resmi Kaynaklar" : "2. Official Publisher Evidence Only"}</strong>
              <p className="rationale-text" style={{ margin: "0.25rem 0 0" }}>
                {isTr
                  ? "Tüm yetenek iddiaları canlı resmi HTTPS dokümanları veya 12 aylık güncellik kontrolünden geçen resmi PDF datasheet’lerle doğrulanır."
                  : "Every capability claim is backed by live official HTTPS documentation or official PDF datasheets passing a 12-month freshness gate."}
              </p>
            </div>
            <div className="delta-row">
              <strong>{isTr ? "3. KVKK & GDPR Öncelikli Gizlilik" : "3. Privacy-First (GDPR / KVKK)"}</strong>
              <p className="rationale-text" style={{ margin: "0.25rem 0 0" }}>
                {isTr
                  ? "CSV analizinde e-posta/UPN içeren kişisel veriler tarayıcıda engellenir ve yalnızca anonim SKU adetleri işlenir; açık onayınız olmadan hiçbir iletişim bilgisi üçüncü taraflarla paylaşılmaz."
                  : "Tenant CSV audits block emails/UPNs locally in your browser and process only anonymous SKU counts; contact details are never shared with third parties without your explicit opt-in."}
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
