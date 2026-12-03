"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";
import NewsletterSubscribeStrip from "@/components/NewsletterSubscribeStrip";
import { FORM_CONSENT_POLICY_VERSION } from "@/lib/form-consent";

const VALID_TOPICS = new Set([
  "enterprise",
  "licensing",
  "partnership",
  "api",
  "correction",
  "general",
]);

export default function ContactPageClient() {
  const { uiLocale, dataLocale, t } = useLocale();
  const isTr = dataLocale === "tr";
  const searchParams = useSearchParams();

  const urlTopic = searchParams.get("topic")?.trim().toLowerCase() ?? "";
  const urlContext = searchParams.get("context")?.trim().toLowerCase() ?? "";
  const defaultTopic = VALID_TOPICS.has(urlTopic) ? urlTopic : "enterprise";
  const defaultMessage =
    urlContext === "rfp"
      ? isTr
        ? "RFP puanlama çıktımız için tarafsız lisans/partner değerlendirmesi veya Capagraph Pro erken erişim bilgisi almak istiyoruz."
        : "We would like an impartial licensing/partner evaluation for our RFP scorecard or Capagraph Pro early access details."
      : urlContext === "planner"
      ? isTr
        ? "M365 planlayıcı / 3 yıllık TCO senaryomuz için kurumsal değerlendirme veya MSP/Pro erken erişim bilgisi talep ediyoruz."
        : "We would like an enterprise review for our M365 planner / 3-year TCO scenario or MSP/Pro early access details."
      : "";

  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [company, setCompany] = useState<string>("");
  const [topic, setTopic] = useState<string>(defaultTopic);
  const [message, setMessage] = useState<string>(defaultMessage);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [sending, setSending] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consentAccepted) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          company,
          topic,
          message,
          locale: uiLocale,
          consentAccepted,
          policyVersion: FORM_CONSENT_POLICY_VERSION,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setName("");
        setEmail("");
        setCompany("");
        setMessage("");
        setConsentAccepted(false);
        setFeedback({
          ok: true,
          text:
            data.message ||
            (isTr
              ? "Mesajınız hello@capagraph.com adresine iletildi."
              : "Message sent to hello@capagraph.com."),
        });
      } else {
        setFeedback({
          ok: false,
          text:
            data.error ||
            (isTr ? "Gönderim başarısız oldu." : "Failed to send message."),
        });
      }
    } catch {
      setFeedback({
        ok: false,
        text: isTr
          ? "Bağlantı hatası, lütfen tekrar deneyin."
          : "Network error, please try again.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="main-shell">
      <div className="v3-top-intro" style={{ marginBottom: "0.9rem" }}>
        <div>
          <h1 style={{ marginBottom: 0 }}>
            {isTr ? "İletişim & Resmi Bülten" : "Contact & Official Newsletter"}
          </h1>
        </div>
        <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
          {t.common.backToMatrix}
        </Link>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1.1rem",
          alignItems: "start",
        }}
      >
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                {isTr
                  ? "Mesaj Gönder (hello@capagraph.com)"
                  : "Send a Message (hello@capagraph.com)"}
              </h2>
              <p className="panel-subtitle">
                {isTr
                  ? "Kurumsal lisans mimarisi, üretici veri düzeltmesi, iş birliği veya API erişimi için yazın."
                  : "Reach out for enterprise licensing architecture, vendor data corrections, partnerships, or API access."}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: "grid", gap: "0.75rem" }}
          >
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
                placeholder={isTr ? "E-Posta Adresiniz *" : "Work Email *"}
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
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={isTr ? "Şirket / Kurum (Opsiyonel)" : "Company (Optional)"}
                className="search-input"
              />
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="search-input"
              >
                <option value="enterprise">
                  {isTr ? "Kurumsal M365 Mimarisi" : "Enterprise M365 Architecture"}
                </option>
                <option value="licensing">
                  {isTr ? "Partner Değerlendirmesi / Pro Erken Erişim" : "Partner Evaluation / Pro Early Access"}
                </option>
                <option value="partnership">
                  {isTr ? "MSP / İş Birliği & Partnerlik" : "MSP / Partnership"}
                </option>
                <option value="api">
                  {isTr ? "Kurumsal MCP / API Erişimi" : "Enterprise MCP / API Access"}
                </option>
                <option value="correction">
                  {isTr ? "Üretici / Veri Doğrulama" : "Vendor / Fact Correction"}
                </option>
                <option value="general">
                  {isTr ? "Genel İletişim" : "General Inquiry"}
                </option>
              </select>
            </div>

            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isTr
                  ? "Mesajınızı veya talebinizi yazın..."
                  : "Write your inquiry or feedback..."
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
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                style={{ marginTop: "0.2rem" }}
              />
              <span>
                {isTr ? (
                  <>
                    <Link href="/privacy" style={{ color: "var(--accent-primary)" }}>
                      Gizlilik Politikası & KVKK Aydınlatma Metni
                    </Link>{" "}
                    ile{" "}
                    <Link href="/terms" style={{ color: "var(--accent-primary)" }}>
                      Kullanım Koşulları
                    </Link>
                    ’nı okudum ve talebimin yanıtlanması amacıyla iletişim bilgilerimin işlenmesini onaylıyorum. *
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
                    , and consent to processing my contact details to respond to this inquiry. *
                  </>
                )}
              </span>
            </label>

            <button
              type="submit"
              disabled={sending || !consentAccepted}
              className="btn-primary"
              style={{ justifySelf: "start" }}
            >
              {sending
                ? isTr
                  ? "Gönderiliyor..."
                  : "Sending..."
                : isTr
                ? "Mesajı Gönder →"
                : "Send Message →"}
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
              {isTr ? "Doğrudan E-Posta Kanalları" : "Direct Email Channels"}
            </h2>
          </div>
          <div style={{ display: "grid", gap: "0.75rem", fontSize: "0.85rem" }}>
            <div className="delta-row">
              <strong>hello@capagraph.com</strong>
              <p className="rationale-text" style={{ margin: "0.25rem 0 0" }}>
                {isTr
                  ? "Genel iletişim, kurumsal danışmanlık ve üretici kaynak bildirimleri."
                  : "General inquiries, enterprise architecture, and vendor evidence submissions."}
              </p>
            </div>
            <div className="delta-row">
              <strong>updates@capagraph.com</strong>
              <p className="rationale-text" style={{ margin: "0.25rem 0 0" }}>
                {isTr
                  ? "Otomatik M365 SKU & Roadmap değişiklik bültenleri ve Yönetici Karar Özeti gönderimleri."
                  : "Automated M365 SKU & Roadmap digests and Executive Decision Brief email exports."}
              </p>
            </div>
          </div>
        </section>
      </div>

      <NewsletterSubscribeStrip />
    </main>
  );
}
