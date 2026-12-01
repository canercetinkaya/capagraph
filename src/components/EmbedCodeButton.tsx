"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Code2, Copy, ExternalLink, Moon, Sun, X } from "lucide-react";
import { SITE_URL } from "@/lib/seo-hubs";
import { showToast } from "@/lib/toast";

interface EmbedCodeButtonProps {
  slug: string;
  productName: string;
  isTr: boolean;
}

export default function EmbedCodeButton({
  slug,
  productName,
  isTr,
}: EmbedCodeButtonProps) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const lang = isTr ? "tr" : "en";
  const embedUrl = `${SITE_URL}/embed/compare/${slug}?theme=${theme}&lang=${lang}`;
  const snippet = `<iframe src="${embedUrl}" title="${productName} vs Microsoft 365 — Capagraph" width="100%" height="520" style="border:0;border-radius:14px;overflow:hidden;" loading="lazy"></iframe>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      showToast(
        isTr
          ? "Canlı iframe embed kodu panoya kopyalandı"
          : "Live iframe embed snippet copied"
      );
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: ignore if clipboard blocked
    }
  };

  return (
    <div ref={rootRef} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        className="v3-pill"
        style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Code2 size={14} strokeWidth={2} aria-hidden="true" />
        <span>{isTr ? "Siteye Göm (Embed)" : "Embed Card"}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isTr ? "Canlı Karşılaştırma Kartı (iframe)" : "Live Comparison Card (iframe)"}
          className="panel"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            zIndex: 55,
            width: "min(420px, 90vw)",
            padding: "0.85rem",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.55rem",
              gap: "0.5rem",
            }}
          >
            <strong style={{ fontSize: "0.82rem" }}>
              {isTr ? "Canlı Karşılaştırma Kartı (iframe)" : "Live Comparison Card (iframe)"}
            </strong>
            <div style={{ display: "flex", gap: "0.3rem" }}>
              <button
                type="button"
                className={`v3-pill ${theme === "light" ? "active" : ""}`}
                style={{ fontSize: "0.7rem", padding: "0.18rem 0.5rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                onClick={() => setTheme("light")}
              >
                <Sun size={11} strokeWidth={2} aria-hidden="true" />
                <span>{isTr ? "Açık" : "Light"}</span>
              </button>
              <button
                type="button"
                className={`v3-pill ${theme === "dark" ? "active" : ""}`}
                style={{ fontSize: "0.7rem", padding: "0.18rem 0.5rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                onClick={() => setTheme("dark")}
              >
                <Moon size={11} strokeWidth={2} aria-hidden="true" />
                <span>{isTr ? "Koyu" : "Dark"}</span>
              </button>
            </div>
          </div>

          <textarea
            readOnly
            rows={4}
            value={snippet}
            aria-label={isTr ? "Embed iframe kodu" : "Embed iframe snippet"}
            style={{
              width: "100%",
              fontFamily: "var(--font-mono), monospace",
              fontSize: "0.72rem",
              padding: "0.5rem",
              borderRadius: "8px",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-subtle)",
              color: "var(--ink-primary)",
              resize: "none",
            }}
            onFocus={(e) => e.currentTarget.select()}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "0.55rem",
              gap: "0.5rem",
            }}
          >
            <a
              href={`/embed/compare/${slug}?theme=${theme}&lang=${lang}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: "0.74rem",
                color: "var(--accent-primary)",
                textDecoration: "none",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <span>{isTr ? "Önizle" : "Preview"}</span>
              <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
            </a>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              <button
                type="button"
                className="v3-pill"
                style={{ fontSize: "0.74rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                onClick={() => setOpen(false)}
              >
                <X size={12} strokeWidth={2} aria-hidden="true" />
                <span>{isTr ? "Kapat" : "Close"}</span>
              </button>
              <button
                type="button"
                className="v3-pill active"
                style={{ fontSize: "0.74rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.28rem" }}
                onClick={handleCopy}
              >
                {copied ? (
                  <Check size={12} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <Copy size={12} strokeWidth={2} aria-hidden="true" />
                )}
                <span>
                  {copied
                    ? isTr
                      ? "Kopyalandı"
                      : "Copied"
                    : isTr
                    ? "Kodu Kopyala"
                    : "Copy Code"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
