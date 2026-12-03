"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { FORM_CONSENT_POLICY_VERSION } from "@/lib/form-consent";

interface Props {
  compact?: boolean;
}

export default function NewsletterSubscribeStrip({ compact = false }: Props) {
  const { uiLocale, dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const [email, setEmail] = useState<string>("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [topics, setTopics] = useState<string[]>([
    "sku_changes",
    "roadmap",
    "vendors",
  ]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  function toggleTopic(key: string) {
    setTopics((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((x) => x !== key)
          : prev
        : [...prev, key]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consentAccepted) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          locale: uiLocale,
          topics,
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
        setEmail("");
        setConsentAccepted(false);
        setFeedback({
          ok: true,
          text:
            data.message ||
            (isTr ? "Aboneliğiniz onaylandı." : "Subscription confirmed."),
        });
      } else {
        setFeedback({
          ok: false,
          text:
            data.error ||
            (isTr ? "Kayıt sırasında hata oluştu." : "Subscription failed."),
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
      setSubmitting(false);
    }
  }

  return (
    <section
      className="panel"
      style={{
        marginTop: compact ? "1rem" : "1.25rem",
        background: "var(--bg-surface)",
        borderColor: "var(--border-strong)",
      }}
      aria-label={isTr ? "Resmi M365 Bülten Aboneliği" : "Official M365 Updates Newsletter"}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: "1 1 280px" }}>
          <h2
            className="panel-title"
            style={{ fontSize: "0.98rem", marginBottom: "0.2rem" }}
          >
            {isTr
              ? "Resmi Microsoft 365 Değişiklik Bülteni (updates@capagraph.com)"
              : "Official Microsoft 365 Change Brief (updates@capagraph.com)"}
          </h2>
          <p
            className="panel-subtitle"
            style={{ margin: 0, fontSize: "0.79rem" }}
          >
            {isTr
              ? "620 SKU sözlüğü veya canlı M365 Roadmap'te gerçek değişiklik yakalandığında özet e-posta alın. Spam yok, tek tık çıkış."
              : "Receive concise digests only when official Microsoft SKUs, Service Plans, or Roadmap milestones change. One-click unsubscribe."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            flex: "1 1 320px",
            justifyContent: "flex-end",
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isTr ? "ad.soyad@sirket.com" : "name@company.com"}
            className="v7-addon-search"
            style={{ flex: "1 1 210px", maxWidth: "none" }}
            aria-label={isTr ? "E-posta adresi" : "Email address"}
          />
          <button
            type="submit"
            disabled={submitting || !consentAccepted}
            className="btn-primary"
            style={{ whiteSpace: "nowrap" }}
          >
            {submitting
              ? isTr
                ? "Kaydediliyor..."
                : "Subscribing..."
              : isTr
              ? "Abone Ol"
              : "Subscribe"}
          </button>
          <label
            style={{
              flex: "1 0 100%",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.45rem",
              fontSize: "0.72rem",
              color: "var(--ink-muted)",
              lineHeight: 1.4,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              style={{ marginTop: "0.15rem" }}
            />
            <span>
              {isTr ? (
                <>
                  Resmi değişiklik bülteni almayı ve{" "}
                  <Link href="/privacy" style={{ color: "var(--accent-primary)" }}>
                    Gizlilik & KVKK Metni
                  </Link>{" "}
                  kapsamında e-postamın işlenmesini onaylıyorum (tek tıkla çıkış). *
                </>
              ) : (
                <>
                  I consent to receive official change digests under the{" "}
                  <Link href="/privacy" style={{ color: "var(--accent-primary)" }}>
                    Privacy Policy (GDPR / KVKK)
                  </Link>{" "}
                  (one-click unsubscribe anytime). *
                </>
              )}
            </span>
          </label>
        </form>
      </div>

      {!compact && (
        <div
          style={{
            display: "flex",
            gap: "0.4rem",
            flexWrap: "wrap",
            marginTop: "0.7rem",
          }}
        >
          {(
            [
              {
                id: "sku_changes",
                tr: "SKU & Service Plan Farkları",
                en: "SKU & Service Plan Diffs",
              },
              {
                id: "roadmap",
                tr: "Canlı M365 Roadmap",
                en: "Live M365 Roadmap",
              },
              {
                id: "vendors",
                tr: "80 Kurumsal Rakip Güncellemeleri",
                en: "80 Vendor Updates",
              },
            ] as const
          ).map((item) => {
            const on = topics.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`v4-need-chip ${on ? "on" : ""}`}
                onClick={() => toggleTopic(item.id)}
              >
                {on ? "✓ " : "+ "}
                {isTr ? item.tr : item.en}
              </button>
            );
          })}
        </div>
      )}

      {feedback && (
        <div
          className={`callout ${feedback.ok ? "emerald" : ""}`}
          style={{
            marginTop: "0.75rem",
            marginBottom: 0,
            fontSize: "0.8rem",
          }}
        >
          {feedback.text}
        </div>
      )}
    </section>
  );
}
