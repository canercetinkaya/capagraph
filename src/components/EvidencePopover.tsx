"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Info, ShieldCheck, X } from "lucide-react";

interface EvidencePopoverProps {
  triggerLabel: string;
  title: string;
  summary: string;
  sourceUrl?: string;
  sourceLabel?: string;
  verifiedDate?: string;
  muted?: boolean;
  closeLabel?: string;
}

export default function EvidencePopover({
  triggerLabel,
  title,
  summary,
  sourceUrl,
  sourceLabel,
  verifiedDate,
  muted = false,
  closeLabel = "Close",
}: EvidencePopoverProps) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<{ vertical: "bottom" | "top"; horizontal: "left" | "right" }>({
    vertical: "bottom",
    horizontal: "left",
  });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const toggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const vertical = window.innerHeight - rect.bottom < 220 && rect.top > 220 ? "top" : "bottom";
      const horizontal = window.innerWidth - rect.left < 320 && rect.right > 320 ? "right" : "left";
      setPlacement({ vertical, horizontal });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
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

  return (
    <div ref={rootRef} style={{ position: "relative", display: "inline-block", marginTop: "0.28rem" }}>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.28rem",
          padding: "0.16rem 0.45rem",
          borderRadius: "999px",
          border: "1px solid var(--border-subtle)",
          background: "var(--bg-surface)",
          color: muted ? "var(--ink-muted)" : "var(--accent-primary)",
          fontSize: "0.7rem",
          fontWeight: 600,
          cursor: "pointer",
          transition: "border-color 180ms var(--ease-spring), transform 180ms var(--ease-spring)",
        }}
      >
        {muted ? (
          <Info size={12} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
        )}
        <span>{triggerLabel}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={title}
          style={{
            position: "absolute",
            zIndex: 60,
            ...(placement.vertical === "bottom"
              ? { top: "calc(100% + 6px)" }
              : { bottom: "calc(100% + 6px)" }),
            ...(placement.horizontal === "left" ? { left: 0 } : { right: 0 }),
            width: "min(320px, 84vw)",
            padding: "0.78rem 0.85rem",
            borderRadius: "12px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-lg)",
            color: "var(--ink-primary)",
            textAlign: "left",
            lineHeight: 1.48,
            fontSize: "0.78rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              marginBottom: "0.4rem",
            }}
          >
            <strong style={{ fontSize: "0.76rem", color: "var(--ink-primary)" }}>{title}</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={closeLabel}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "22px",
                height: "22px",
                borderRadius: "6px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-subtle)",
                color: "var(--ink-muted)",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <X size={12} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <p style={{ margin: 0, color: "var(--ink-secondary)", whiteSpace: "normal" }}>{summary}</p>

          {(sourceUrl || verifiedDate) && (
            <div
              style={{
                marginTop: "0.55rem",
                paddingTop: "0.45rem",
                borderTop: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                fontSize: "0.72rem",
              }}
            >
              {sourceUrl ? (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="doc-link"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontWeight: 600 }}
                >
                  <span>{sourceLabel ?? "Official Source"}</span>
                  <ExternalLink size={11} strokeWidth={2} aria-hidden="true" />
                </a>
              ) : (
                <span />
              )}
              {verifiedDate && (
                <time dateTime={verifiedDate} style={{ color: "var(--ink-muted)" }}>
                  {verifiedDate.slice(0, 10)}
                </time>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
