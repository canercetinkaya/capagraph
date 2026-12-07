"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Send, Sparkles, X } from "lucide-react";
import CapagraphLogo from "@/components/CapagraphLogo";
import { useLocale } from "@/components/LocaleProvider";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";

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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fabRef = useRef<HTMLButtonElement | null>(null);
  const msgSeqRef = useRef<number>(0);
  const wasOpenRef = useRef<boolean>(false);
  const touchStartXRef = useRef<number | null>(null);
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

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
    if (open) {
      wasOpenRef.current = true;
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener("keydown", onKey);
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      fabRef.current?.focus();
    }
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
      <div
        className={`v12-drawer-backdrop ${open ? "is-open" : ""}`}
        aria-hidden={!open}
        inert={!open || undefined}
        onClick={() => setOpen(false)}
        role="presentation"
      >
        <aside
          className={`v12-drawer-panel ${isDragging ? "is-dragging" : ""}`}
          role="dialog"
          aria-modal={open}
          aria-label={isTr ? "Capagraph AI Rehber" : "Capagraph AI Guide"}
          style={isDragging && dragX > 0 ? { transform: `translate3d(${dragX}px, 0, 0)` } : undefined}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
            setIsDragging(false);
            setDragX(0);
          }}
          onTouchMove={(e) => {
            if (touchStartXRef.current === null) return;
            const dx = (e.touches[0]?.clientX ?? 0) - touchStartXRef.current;
            if (dx > 8) {
              setIsDragging(true);
              setDragX(dx);
            }
          }}
          onTouchEnd={() => {
            if (isDragging && dragX > 88) {
              setOpen(false);
            }
            touchStartXRef.current = null;
            setIsDragging(false);
            setDragX(0);
          }}
        >
            <header className="v10-guide-header" style={{ borderRadius: 0, padding: "0.95rem 1.1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.12)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.92rem", lineHeight: 1.2 }}>
                    {isTr ? "Capagraph AI Rehber" : "Capagraph AI Guide"}
                  </div>
                  <div
                    className="v12-tabular"
                    style={{ fontSize: "0.7rem", opacity: 0.8, fontFamily: "var(--font-mono), monospace" }}
                  >
                    {COMPETITOR_PRODUCTS.length} {isTr ? "Rakip" : "Vendors"} · {ALL_SUB_FEATURES.length}{" "}
                    {isTr ? "Yetenek" : "Controls"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span
                  className="v10-guide-quota v12-tabular"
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
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                >
                  <X size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Quick Suggested Prompts Bar */}
            <div
              style={{
                padding: "0.65rem 1rem",
                borderBottom: "1px solid var(--border-subtle)",
                background: "var(--bg-subtle)",
                display: "flex",
                flexWrap: "wrap",
                gap: "0.35rem",
              }}
            >
              {QUICK_PROMPTS[dataLocale].map((qp) => (
                <button
                  key={qp}
                  type="button"
                  className="v10-guide-chip"
                  style={{ fontSize: "0.72rem", padding: "0.28rem 0.6rem" }}
                  disabled={loading || remaining <= 0}
                  onClick={() => sendQuestion(qp)}
                >
                  {qp}
                </button>
              ))}
            </div>

            <div ref={scrollRef} className="v10-guide-body" style={{ flex: 1, maxHeight: "none", padding: "1rem" }}>
              {messages.length === 0 ? (
                <div className="v10-guide-welcome" style={{ display: "grid", gap: "0.65rem" }}>
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ink-secondary)", lineHeight: 1.55 }}>
                    {isTr
                      ? `Merhaba! ${COMPETITOR_PRODUCTS.length} kurumsal ürün, ${ALL_SUB_FEATURES.length} atomik yetenek ve Microsoft 365 lisans kuralları hakkında soru sorabilir veya yukarıdaki hızlı önerilerden birini seçebilirsiniz.`
                      : `Hi! Ask about our ${COMPETITOR_PRODUCTS.length} enterprise products, ${ALL_SUB_FEATURES.length} atomic capabilities, or Microsoft 365 licensing rules, or click a suggested prompt above.`}
                  </p>
                  <p
                    role="note"
                    style={{
                      margin: 0,
                      padding: "0.5rem 0.65rem",
                      borderRadius: "6px",
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "0.72rem",
                      lineHeight: 1.45,
                      color: "var(--ink-muted)",
                    }}
                  >
                    {isTr
                      ? "Yapay Zekâ Bildirimi (EU AI Act m. 50): Bu asistan üretken yapay zekâ (Capagraph AI) ile çalışır. Yazdığınız sorular yanıt üretmek için harici yapay zekâ API’sine iletilir; lütfen kişisel veri (PII) veya gizli kurumsal bilgi girmeyin. Yanıtlar bilgilendirme amaçlıdır ve bağlayıcı değildir."
                      : "AI Disclosure (EU AI Act Art. 50): This assistant is powered by generative AI (Capagraph AI). Your prompts are transmitted externally to generate replies; do not enter personal data (PII) or confidential information. Responses are informational and non-binding."}
                  </p>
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
                            style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                            onClick={() => setOpen(false)}
                          >
                            <span>{lk.label}</span>
                            <ArrowRight size={11} strokeWidth={2} aria-hidden="true" />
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
              style={{ padding: "0.85rem 1rem" }}
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
            >
              <input
                ref={inputRef}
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
                    ? "M365 lisansı, SKU veya rakip hakkında sorun..."
                    : "Ask about an M365 SKU, product, or control..."
                }
              />
              <button
                type="submit"
                className="v10-guide-send"
                disabled={loading || remaining <= 0 || !input.trim()}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
              >
                <span>{isTr ? "Gönder" : "Send"}</span>
                <Send size={13} strokeWidth={2} aria-hidden="true" />
              </button>
            </form>
          </aside>
        </div>

      <button
        ref={fabRef}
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
