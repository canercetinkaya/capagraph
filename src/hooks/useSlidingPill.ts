"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

interface PillRect {
  left: number;
  width: number;
}

/**
 * Pattern g (Tab bar switching) — Shared selection pill driven strictly by GPU transform (FLIP).
 * Zero React re-renders: directly syncs pill DOM coordinates inside useLayoutEffect,
 * plays pure GPU transform from previous rect with ~15% mid-travel height squeeze,
 * and snaps statically without animation on window resize.
 */
export function useSlidingPill(activeKey: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const prevRectRef = useRef<PillRect | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const pill = pillRef.current;
    if (!container || !pill) return;

    const activeEl = container.querySelector<HTMLElement>(".active");
    if (!activeEl) return;

    const next: PillRect = { left: activeEl.offsetLeft, width: activeEl.offsetWidth };
    const prev = prevRectRef.current;
    prevRectRef.current = next;

    container.classList.add("has-pill");
    pill.style.left = `${next.left}px`;
    pill.style.width = `${next.width}px`;
    pill.style.opacity = "1";

    if (!prev || (prev.left === next.left && prev.width === next.width)) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      pill.style.transition = "none";
      pill.style.transform = "translate3d(0, 0, 0) scaleX(1) scaleY(1)";
      return;
    }

    const dx = prev.left - next.left;
    const sx = next.width > 0 ? prev.width / next.width : 1;

    pill.style.transition = "none";
    pill.style.transform = `translate3d(${dx}px, 0, 0) scaleX(${sx}) scaleY(0.86)`;
    void pill.offsetWidth;

    const isMobile = typeof window !== "undefined" && window.innerWidth <= 860;
    const dur = isMobile ? 400 : 260;
    pill.style.transition = `transform ${dur}ms cubic-bezier(0.32, 0.72, 0, 1)`;
    pill.style.transform = "translate3d(0, 0, 0) scaleX(1) scaleY(1)";
  }, [activeKey]);

  // Static exemption: window resize snaps pill without animating
  useEffect(() => {
    const onResize = () => {
      const container = containerRef.current;
      const pill = pillRef.current;
      if (!container || !pill) return;
      const activeEl = container.querySelector<HTMLElement>(".active");
      if (!activeEl) return;
      const next: PillRect = { left: activeEl.offsetLeft, width: activeEl.offsetWidth };
      prevRectRef.current = next;
      pill.style.transition = "none";
      pill.style.left = `${next.left}px`;
      pill.style.width = `${next.width}px`;
      pill.style.transform = "translate3d(0, 0, 0) scaleX(1) scaleY(1)";
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return [containerRef, pillRef] as const;
}
