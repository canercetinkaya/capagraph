"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import CapagraphLogo from "@/components/CapagraphLogo";
import { useLocale } from "@/components/LocaleProvider";

interface GuideLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  links?: GuideLink[];
}

const QUICK_PROMPTS = {
  tr: [
    "CrowdStrike tutarsak M365 E3 mü E5 mi almalıyız?",
    "DLP & DSPM için Purview vs Forcepoint/Cyera farkı nedir?",
    "M365 yedeklemede PST export hangi ürünlerde var?",
  ],
  en: [
    "If we keep CrowdStrike, should we buy M365 E3 or E5?",
    "How does Microsoft Purview compare to Forcepoint & Cyera DSPM?",
    "Which M365 backup tools support PST export & air-gapped WORM?",
  ],
};

export default function CapagraphGuideWidget() {
  const pathname = usePathname();
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";
  const isEmbed = pathname?.startsWith("/embed") ?? false;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number>(5);
  const [limit, setLimit] = useState<number>(5);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const msgSeqRef = useRef<number>(0);

  useEffect(() => {
    if (!open) return;
    fetch("/api/guide-chat")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.remaining === "number") {
          setRemaining(data.remaining);
          setLimit(data.limit ?? 5);
        }
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendQuestion = async (rawText: string) => {
    const q = rawText.trim();
    if (!q || loading || remaining <= 0) return;

    msgSeqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${msgSeqRef.current}`,
      role: "user",
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/guide-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, locale: dataLocale }),
      });
      const data = await res.json();
      if (typeof data.remaining === "number") {
        setRemaining(data.remaining);
      }
      msgSeqRef.current += 1;
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${msgSeqRef.current}`,
            role: "assistant",
            text:
              data.error ||
              (isTr
                ? "Şu anda yanıt üretilemedi. Lütfen tekrar deneyin."
                : "Could not generate a reply right now. Please try again."),
            links: data.links,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${msgSeqRef.current}`,
            role: "assistant",
            text: data.answer,
            links: data.links,
          },
        ]);
      }
    } catch {
      msgSeqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${msgSeqRef.current}`,
          role: "assistant",
          text: isTr
            ? "Bağlantı hatası oluştu. Lütfen tekrar deneyin."
            : "Connection error. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (isEmbed) return null;

  return (
    <div className="v10-guide-root" aria-live="polite">
      {open && (
        <section
          className="v10-guide-panel"
          role="dialog"
          aria-label={isTr ? "Capagraph AI Rehber" : "Capagraph AI Guide"}
        >
          <header className="v10-guide-header">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <CapagraphLogo size={22} variant="dark" />
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.86rem", lineHeight: 1.15 }}>
                  {isTr ? "Capagraph Rehber" : "Capagraph Guide"}
                </div>
                <div style={{ fontSize: "0.68rem", opacity: 0.78 }}>
                  {isTr
                    ? "Yalnızca doğrulanmış platform verileri"
                    : "Verified platform data only"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                className="v10-guide-quota"
                title={
                  isTr
                    ? `Günlük kalan ücretsiz sorgu hakkınız: ${remaining}/${limit}`
                    : `Free daily queries remaining: ${remaining}/${limit}`
                }
              >
                {remaining}/{limit}
              </span>
              <button
                type="button"
                className="v10-guide-close"
                onClick={() => setOpen(false)}
                aria-label={isTr ? "Kapat" : "Close"}
              >
                ✕
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="v10-guide-body">
            {messages.length === 0 ? (
              <div className="v10-guide-welcome">
                <p style={{ margin: "0 0 0.6rem", fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                  {isTr
                    ? "Merhaba! 80 kurumsal ürün, 224 atomik yetenek ve Microsoft 365 lisans kuralları hakkında soru sorabilir veya doğru sayfaya hızlıca yönlendirilebilirsiniz."
                    : "Hi! Ask about our 80 enterprise products, 224 atomic capabilities, or Microsoft 365 licensing rules and I will point you to the exact verified view."}
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {QUICK_PROMPTS[dataLocale].map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      className="v10-guide-chip"
                      disabled={remaining <= 0}
                      onClick={() => sendQuestion(qp)}
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`v10-guide-msg is-${m.role}`}>
                  <div className="v10-guide-bubble">
                    {m.text.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) =>
                      seg.startsWith("**") && seg.endsWith("**") ? (
                        <strong key={idx}>{seg.slice(2, -2)}</strong>
                      ) : (
                        <React.Fragment key={idx}>{seg}</React.Fragment>
                      )
                    )}
                  </div>
                  {m.links && m.links.length > 0 && (
                    <div className="v10-guide-links">
                      {m.links.map((lk) => (
                        <Link
                          key={`${m.id}-${lk.href}`}
                          href={lk.href}
                          className="v10-guide-link-pill"
                          onClick={() => setOpen(false)}
                        >
                          {lk.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="v10-guide-msg is-assistant">
                <div className="v10-guide-bubble" style={{ opacity: 0.72 }}>
                  {isTr ? "Capagraph verileri taranıyor..." : "Searching verified Capagraph data..."}
                </div>
              </div>
            )}
          </div>

          <form
            className="v10-guide-footer"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
          >
            <input
              type="text"
              className="v10-guide-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading || remaining <= 0}
              placeholder={
                remaining <= 0
                  ? isTr
                    ? "Günlük 5 sorgu limitine ulaşıldı"
                    : "Daily 5-query limit reached"
                  : isTr
                    ? "Ürün, lisans veya özellik sorun..."
                    : "Ask about a product, SKU, or feature..."
              }
            />
            <button
              type="submit"
              className="v10-guide-send"
              disabled={loading || remaining <= 0 || !input.trim()}
            >
              {isTr ? "Sor" : "Ask"}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`v10-guide-fab ${open ? "is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={isTr ? "Capagraph AI Rehberini Aç" : "Open Capagraph AI Guide"}
      >
        <CapagraphLogo size={24} variant="dark" />
        <span className="v10-guide-fab-label">
          {open ? (isTr ? "Kapat" : "Close") : isTr ? "AI Rehber" : "AI Guide"}
        </span>
      </button>
    </div>
  );
}
