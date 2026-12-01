"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CompetitorProduct, Locale } from "@/data/catalog";
import type { ProductSourceStatus } from "@/lib/product-feature-evidence";

export interface CompetitorPickerOption {
  cand: CompetitorProduct;
  verifiedCount: number;
  inScopeCount: number;
  sourceStatus: ProductSourceStatus | null;
}

interface CompetitorPickerProps {
  id: string;
  ariaLabel: string;
  locale: Locale;
  options: CompetitorPickerOption[];
  selected: CompetitorProduct | null;
  onSelect: (competitorId: string) => void;
}

/** Clean, non-redundant display label (avoids "Google — Google Workspace..."). */
function formatCleanCompetitorName(cand: CompetitorProduct): string {
  const shortProduct = cand.productName.split("(")[0].trim();
  const vendor = cand.vendor.split("(")[0].trim();
  if (shortProduct.toLowerCase().startsWith(vendor.toLowerCase())) {
    return shortProduct;
  }
  return `${vendor} ${shortProduct}`;
}

function getCoverageTier(
  verifiedCount: number,
  inScopeCount: number
): { pct: number; tier: "high" | "mid" | "restricted" } {
  if (verifiedCount === 0) {
    return { pct: 0, tier: "restricted" };
  }
  const pct = inScopeCount > 0 ? Math.round((verifiedCount / inScopeCount) * 100) : 100;
  if (pct >= 60) return { pct, tier: "high" };
  return { pct, tier: "mid" };
}

function formatEvidencePill(
  verifiedCount: number,
  inScopeCount: number,
  isRestricted: boolean,
  locale: Locale
): string {
  if (verifiedCount === 0) {
    if (isRestricted) return locale === "tr" ? "Kısıtlı" : "Restricted";
    return locale === "tr" ? "Bekliyor" : "Pending";
  }
  if (inScopeCount > 0) {
    return `✓ ${verifiedCount}/${inScopeCount}`;
  }
  return `✓ ${verifiedCount}`;
}

export default function CompetitorPicker({
  id,
  ariaLabel,
  locale,
  options,
  selected,
  onSelect,
}: CompetitorPickerProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    flipUp: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const selectedOpt = selected
    ? options.find((o) => o.cand.id === selected.id) ?? null
    : null;
  const selectedTier = selectedOpt
    ? getCoverageTier(selectedOpt.verifiedCount, selectedOpt.inScopeCount)
    : null;

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = Math.min(310, Math.max(255, window.innerWidth - 24));
    const estimatedHeight = Math.min(340, options.length * 46 + 68);
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16;
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - menuWidth - 12)
    );
    const top = flipUp ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, width: menuWidth, flipUp });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleChoose = (val: string) => {
    onSelect(val);
    setOpen(false);
  };

  const menuPortal =
    open && coords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className={`v9-comp-popover ${coords.flipUp ? "flip-up" : ""}`}
            style={{
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.flipUp ? "translateY(-100%)" : undefined,
            }}
          >
            <div className="v9-comp-popover-head">
              <span>
                {locale === "tr"
                  ? "Resmi Kanıtlı Özellik (Kapsam İçi)"
                  : "Verified Official Evidence (In-Scope)"}
              </span>
              {selected && (
                <button
                  type="button"
                  className="v9-comp-clear-link"
                  onClick={() => handleChoose("none")}
                >
                  {locale === "tr" ? "Temizle" : "Clear"}
                </button>
              )}
            </div>

            <div className="v9-comp-popover-list">
              {options.map((opt) => {
                const isSelected = selected?.id === opt.cand.id;
                const isRestricted = Boolean(opt.sourceStatus?.isPublisherRestricted);
                const { pct, tier } = getCoverageTier(
                  opt.verifiedCount,
                  opt.inScopeCount
                );
                const cleanName = formatCleanCompetitorName(opt.cand);
                const pillLabel = formatEvidencePill(
                  opt.verifiedCount,
                  opt.inScopeCount,
                  isRestricted,
                  locale
                );
                return (
                  <button
                    key={opt.cand.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`v9-comp-option ${isSelected ? "is-selected" : ""}`}
                    onClick={() => handleChoose(opt.cand.id)}
                  >
                    <div className="v9-comp-option-top">
                      <span className="v9-comp-option-name">{cleanName}</span>
                      <span
                        className={`v9-comp-pct tier-${tier}`}
                        title={
                          locale === "tr"
                            ? `Bu ürünün kapsamındaki ${opt.inScopeCount} özellikten ${opt.verifiedCount} tanesi resmi dokümanla doğrulandı`
                            : `${opt.verifiedCount} of ${opt.inScopeCount} in-scope features verified via official docs`
                        }
                      >
                        {pillLabel}
                      </span>
                    </div>
                    <div className="v9-comp-bar-track" aria-hidden="true">
                      <span
                        className={`v9-comp-bar-fill tier-${tier}`}
                        style={{ width: `${Math.max(pct, tier === "restricted" ? 0 : 12)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="v9-comp-picker-wrap">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        className={`v9-comp-trigger ${selected ? "has-value" : ""} ${open ? "is-open" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        {selected && selectedOpt && selectedTier ? (
          <>
            <span className="v9-comp-trigger-name">
              {formatCleanCompetitorName(selected)}
            </span>
            <span className={`v9-comp-pct tier-${selectedTier.tier}`}>
              {formatEvidencePill(
                selectedOpt.verifiedCount,
                selectedOpt.inScopeCount,
                Boolean(selectedOpt.sourceStatus?.isPublisherRestricted),
                locale
              )}
            </span>
          </>
        ) : (
          <span className="v9-comp-trigger-placeholder">
            {locale === "tr"
              ? `Rakip Seç (${options.length})`
              : `Compare (${options.length})`}
          </span>
        )}
        <span className="v9-comp-chevron" aria-hidden="true">
          ▾
        </span>
      </button>
      {menuPortal}
    </div>
  );
}
