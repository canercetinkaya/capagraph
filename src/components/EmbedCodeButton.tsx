"use client";

import React, { useState } from "react";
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
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        className="v3-pill"
        style={{ cursor: "pointer" }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {isTr ? "</> Siteye Göm (Embed)" : "</> Embed Card"}
      </button>

      {open && (
        <div
          className="panel"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            zIndex: 50,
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
                style={{ fontSize: "0.7rem", padding: "0.18rem 0.5rem", cursor: "pointer" }}
                onClick={() => setTheme("light")}
              >
                {isTr ? "Açık" : "Light"}
              </button>
              <button
                type="button"
                className={`v3-pill ${theme === "dark" ? "active" : ""}`}
                style={{ fontSize: "0.7rem", padding: "0.18rem 0.5rem", cursor: "pointer" }}
                onClick={() => setTheme("dark")}
              >
                {isTr ? "Koyu" : "Dark"}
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
              style={{ fontSize: "0.74rem", color: "var(--accent-primary)", textDecoration: "none", fontWeight: 600 }}
            >
              {isTr ? "Önizle ↗" : "Preview ↗"}
            </a>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              <button
                type="button"
                className="v3-pill"
                style={{ fontSize: "0.74rem", cursor: "pointer" }}
                onClick={() => setOpen(false)}
              >
                {isTr ? "Kapat" : "Close"}
              </button>
              <button
                type="button"
                className="v3-pill active"
                style={{ fontSize: "0.74rem", cursor: "pointer" }}
                onClick={handleCopy}
              >
                {copied
                  ? isTr
                    ? "✓ Kopyalandı"
                    : "✓ Copied"
                  : isTr
                  ? "Kodu Kopyala"
                  : "Copy Code"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
