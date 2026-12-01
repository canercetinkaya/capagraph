"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, Info } from "lucide-react";
import type { ToastDetail, ToastTone } from "@/lib/toast";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export default function ToastViewport() {
  const pathname = usePathname();
  const isEmbed = pathname?.startsWith("/embed") ?? false;
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seqRef = useRef(0);

  useEffect(() => {
    if (isEmbed) return;
    const onToast = (ev: Event) => {
      const detail = (ev as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      seqRef.current += 1;
      const id = seqRef.current;
      const tone: ToastTone = detail.tone ?? "success";
      setToasts((prev) => [...prev.slice(-2), { id, message: detail.message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    };
    window.addEventListener("capagraph:toast", onToast);
    return () => window.removeEventListener("capagraph:toast", onToast);
  }, [isEmbed]);

  if (isEmbed || toasts.length === 0) return null;

  return (
    <div className="v11-toast-stack" role="status" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => (
        <div key={t.id} className={`v11-toast ${t.tone === "success" ? "is-success" : "is-info"}`}>
          <span className="v11-toast-dot" aria-hidden="true">
            {t.tone === "success" ? <Check size={12} strokeWidth={2.5} /> : <Info size={12} strokeWidth={2.2} />}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
