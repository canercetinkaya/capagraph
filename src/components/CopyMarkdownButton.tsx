"use client";

import React, { useState } from "react";
import { showToast } from "@/lib/toast";

interface CopyMarkdownButtonProps {
  buildMarkdown: () => string;
  isTr: boolean;
  labelTr?: string;
  labelEn?: string;
}

export default function CopyMarkdownButton({
  buildMarkdown,
  isTr,
  labelTr = "AI İçin Kopyala (MD)",
  labelEn = "Copy for AI (MD)",
}: CopyMarkdownButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      const md = buildMarkdown();
      await navigator.clipboard.writeText(md);
      setCopied(true);
      showToast(
        isTr
          ? "Doğrulanmış Markdown özeti panoya kopyalandı"
          : "Verified Markdown brief copied to clipboard"
      );
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <button
      type="button"
      className="v3-pill"
      style={{ cursor: "pointer" }}
      onClick={handleCopy}
      title={
        isTr
          ? "Doğrulanmış tabloyu ve resmi kaynak linklerini ChatGPT, Claude veya Copilot'a yapıştırmak için Markdown olarak kopyala"
          : "Copy verified comparison table & official citations as Markdown for ChatGPT, Claude, or Copilot"
      }
    >
      {copied
        ? isTr
          ? "✓ Markdown Kopyalandı"
          : "✓ Markdown Copied"
        : isTr
        ? labelTr
        : labelEn}
    </button>
  );
}
