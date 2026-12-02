"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  COMPETITOR_PRODUCTS,
  type CompetitorAction,
  type Locale,
} from "@/data/catalog";
import type { OptimizationResult } from "@/lib/optimizer";
import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";

const TcoBarChart = dynamic(() => import("@/components/TcoBarChart"), {
  ssr: false,
});

interface Props {
  locale: Locale;
  result: OptimizationResult;
  competitorSelections: Record<string, CompetitorAction>;
  currencySymbol: string;
  currencyCode: string;
}

export default function TcoConsolidationPanel({
  locale,
  result,
  competitorSelections,
  currencySymbol,
  currencyCode,
}: Props) {
  const isTr = locale === "tr";
  const [horizonYears, setHorizonYears] = useState<1 | 3>(3);
  const [eaDiscountPct, setEaDiscountPct] = useState<number>(0);
  const [preparedFor, setPreparedFor] = useState<string>("");
  const [preparedBy, setPreparedBy] = useState<string>("");
  const [vendorPrices, setVendorPrices] = useState<Record<string, number>>({});

  const activeVendors = useMemo(() => {
    const entries = Object.entries(competitorSelections).filter(
      ([, act]) => act === "keep" || act === "migrate"
    );
    return entries
      .map(([id, action]) => {
        const comp = COMPETITOR_PRODUCTS.find((c) => c.id === id);
        if (!comp) return null;
        return { comp, action };
      })
      .filter((x): x is { comp: (typeof COMPETITOR_PRODUCTS)[number]; action: CompetitorAction } =>
        Boolean(x)
      );
  }, [competitorSelections]);

  const months = horizonYears * 12;
  const seats = Math.max(1, result.totalSeats);
  const safeDiscountPct = Math.min(45, Math.max(0, Number.isFinite(eaDiscountPct) ? eaDiscountPct : 0));
  const listMonthlyM365Usd = result.prescriptions.reduce((sum, p) => sum + p.totalMonthlyUsd, 0);
  const monthlyM365Usd = listMonthlyM365Usd * (1 - safeDiscountPct / 100);
  const m365Total = Math.round(monthlyM365Usd * months);

  const vendorTotals = useMemo(() => {
    let keepTotal = 0;
    let migrateSavings = 0;
    const rows = activeVendors.map(({ comp, action }) => {
      const unitMonthly =
        vendorPrices[comp.id] !== undefined ? vendorPrices[comp.id] : comp.indicativePriceUsd;
      const periodCost = Math.round(unitMonthly * seats * months);
      if (action === "keep") keepTotal += periodCost;
      if (action === "migrate") migrateSavings += periodCost;
      return { comp, action, unitMonthly, periodCost };
    });
    return { rows, keepTotal, migrateSavings };
  }, [activeVendors, vendorPrices, seats, months]);

  const netCombinedTco = m365Total + vendorTotals.keepTotal;
  const baselineIfAllKept = m365Total + vendorTotals.keepTotal + vendorTotals.migrateSavings;
  const fmt = (n: number) => `${currencySymbol}${n.toLocaleString(isTr ? "tr-TR" : "en-US")}`;

  const handleExportCsv = () => {
    const headers = isTr
      ? ["Kalem", "Karar", "Aylık Birim Fiyat", "Kullanıcı", `${horizonYears} Yıllık Tutar (${currencyCode})`]
      : ["Line Item", "Decision", "Monthly Unit Price", "Seats", `${horizonYears}-Year Total (${currencyCode})`];
    const csvRows: (string | number)[][] = [
      [
        safeDiscountPct > 0
          ? `Microsoft 365 Optimal Stack (-${safeDiscountPct}% EA/CSP)`
          : "Microsoft 365 Optimal Stack",
        isTr ? "Önerilen Mimari" : "Recommended",
        Math.round((monthlyM365Usd / seats) * 100) / 100,
        seats,
        m365Total,
      ],
      ...vendorTotals.rows.map((r) => [
        `${r.comp.vendor} ${r.comp.productName.split("(")[0].trim()}`,
        r.action === "migrate"
          ? isTr
            ? "M365'e Konsolide (Tasarruf)"
            : "Consolidated into M365 (Savings)"
          : isTr
            ? "Korunuyor (Ek Maliyet)"
            : "Retained (Keep)",
        r.unitMonthly,
        seats,
        r.action === "migrate" ? -r.periodCost : r.periodCost,
      ]),
    ];
    downloadCsvReport(`capagraph-tco-${horizonYears}y.csv`, headers, csvRows);
  };

  const handleExportPdf = () => {
    openPrintableExecutiveBrief({
      title: isTr
        ? `${horizonYears} Yıllık TCO & 3. Parti Konsolidasyon CFO Özeti`
        : `${horizonYears}-Year TCO & 3rd-Party Consolidation CFO Brief`,
      subtitle: isTr
        ? `${seats} kullanıcı için Microsoft 365 mimarisi${safeDiscountPct > 0 ? ` (%${safeDiscountPct} özel EA/CSP iskontosu ile)` : ""} ve mevcut 3. parti sözleşme analizi`
        : `Microsoft 365 architecture${safeDiscountPct > 0 ? ` (with ${safeDiscountPct}% custom EA/CSP discount)` : ""} and third-party contract consolidation analysis for ${seats} seats`,
      locale,
      preparedFor: preparedFor.trim() || undefined,
      preparedBy: preparedBy.trim() || undefined,
      kpis: [
        {
          label: isTr ? `${horizonYears}Y M365 Toplam` : `${horizonYears}Y M365 Total`,
          value: fmt(m365Total),
          sub:
            safeDiscountPct > 0
              ? isTr
                ? `-%${safeDiscountPct} EA/CSP iskontosu uygulandı`
                : `-${safeDiscountPct}% EA/CSP discount applied`
              : undefined,
        },
        {
          label: isTr ? `${horizonYears}Y 3. Parti Tasarrufu` : `${horizonYears}Y Replaced Savings`,
          value: fmt(vendorTotals.migrateSavings),
        },
        {
          label: isTr ? `${horizonYears}Y Korunan 3. Parti` : `${horizonYears}Y Retained 3P`,
          value: fmt(vendorTotals.keepTotal),
        },
        {
          label: isTr ? `Net ${horizonYears}Y Toplam TCO` : `Net ${horizonYears}Y Combined TCO`,
          value: fmt(netCombinedTco),
          sub:
            vendorTotals.migrateSavings > 0
              ? `${isTr ? "Konsolidasyonsuz baz" : "Without consolidation"}: ${fmt(baselineIfAllKept)}`
              : undefined,
        },
      ],
      tables: [
        {
          title: isTr ? "3. Parti Sözleşme & Konsolidasyon Kalemleri" : "Third-Party Contract & Consolidation Lines",
          headers: isTr
            ? ["Ürün", "Karar", "Aylık Birim", `${horizonYears}Y Etki`]
            : ["Product", "Decision", "Monthly Unit", `${horizonYears}Y Impact`],
          rows:
            vendorTotals.rows.length > 0
              ? vendorTotals.rows.map((r) => [
                  `${r.comp.vendor} — ${r.comp.productName.split("(")[0].trim()}`,
                  r.action === "migrate"
                    ? isTr
                      ? "Konsolide (Tasarruf)"
                      : "Consolidate (Savings)"
                    : isTr
                      ? "Korunuyor"
                      : "Retain",
                  fmt(r.unitMonthly),
                  r.action === "migrate" ? `-${fmt(r.periodCost)}` : fmt(r.periodCost),
                ])
              : [
                  [
                    isTr ? "Seçili 3. parti ürün yok" : "No 3rd-party vendors selected",
                    "—",
                    "—",
                    "—",
                  ],
                ],
        },
      ],
    });
  };

  return (
    <div
      style={{
        marginTop: "1rem",
        paddingTop: "1rem",
        borderTop: "1px solid var(--border-subtle)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.55rem",
          marginBottom: "0.75rem",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
            {isTr
              ? "3 Yıllık TCO & 3. Parti Konsolidasyon Simülatörü (CFO Görünümü)"
              : "3-Year TCO & 3rd-Party Consolidation Simulator (CFO View)"}
          </h3>
          <p style={{ margin: "0.15rem 0 0", fontSize: "0.76rem", color: "var(--ink-secondary)" }}>
            {isTr
              ? "Mevcut 3. parti ürünlerinizin kendi sözleşme birim fiyatlarını girerek konsolidasyon tasarrufunu hesaplayın."
              : "Enter your actual third-party contract unit prices to calculate multi-year consolidation savings."}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`v3-pill ${horizonYears === 1 ? "active" : ""}`}
            onClick={() => setHorizonYears(1)}
          >
            {isTr ? "1 Yıl" : "1 Year"}
          </button>
          <button
            type="button"
            className={`v3-pill ${horizonYears === 3 ? "active" : ""}`}
            onClick={() => setHorizonYears(3)}
          >
            {isTr ? "3 Yıl (EA)" : "3 Years (EA)"}
          </button>
          <button type="button" className="v3-pill" onClick={handleExportCsv}>
            {isTr ? "TCO CSV İndir" : "Export TCO CSV"}
          </button>
          <button type="button" className="v3-pill" onClick={handleExportPdf}>
            {isTr ? "CFO Özeti (PDF)" : "CFO Brief (PDF)"}
          </button>
        </div>
      </div>

      {/* Custom EA/CSP Discount & White-Label PDF Controls */}
      <div
        style={{
          display: "flex",
          gap: "0.55rem",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "0.75rem",
          padding: "0.55rem 0.75rem",
          borderRadius: "var(--radius-md)",
          background: "var(--bg-subtle)",
          border: "1px solid var(--border-subtle)",
          fontSize: "0.78rem",
        }}
      >
        <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 600 }}>
          <span>{isTr ? "EA / CSP İskontosu (%):" : "EA / CSP Discount (%):"}</span>
          <input
            type="number"
            min={0}
            max={45}
            step={1}
            value={eaDiscountPct}
            onChange={(e) => setEaDiscountPct(Number(e.target.value) || 0)}
            className="v5-search-input"
            style={{ width: "68px", padding: "0.28rem 0.45rem", textAlign: "right" }}
            aria-label={isTr ? "EA veya CSP iskonto yüzdesi" : "EA or CSP discount percentage"}
          />
        </label>
        <input
          type="text"
          value={preparedFor}
          onChange={(e) => setPreparedFor(e.target.value)}
          placeholder={isTr ? "PDF: Hazırlanan Kurum (opsiyonel)" : "PDF: Prepared For (optional)"}
          className="v5-search-input"
          style={{ flex: "1 1 180px", padding: "0.3rem 0.55rem" }}
          aria-label={isTr ? "Hazırlanan kurum adı" : "Prepared for organization"}
        />
        <input
          type="text"
          value={preparedBy}
          onChange={(e) => setPreparedBy(e.target.value)}
          placeholder={isTr ? "PDF: Hazırlayan MSP / Ekip (opsiyonel)" : "PDF: Prepared By MSP / Team (optional)"}
          className="v5-search-input"
          style={{ flex: "1 1 180px", padding: "0.3rem 0.55rem" }}
          aria-label={isTr ? "Hazırlayan MSP veya ekip" : "Prepared by MSP or team"}
        />
        <span style={{ flex: "1 0 100%", fontSize: "0.71rem", color: "var(--ink-muted)" }}>
          {isTr
            ? "Yalnızca tarayıcınızda işlenir; özel iskonto ve kurum/MSP adları sunucuya gönderilmez ve saklanmaz."
            : "Processed locally in your browser only — custom discounts and client/MSP names are never sent to or stored on our servers."}
        </span>
      </div>

      {/* KPI Summary Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "0.6rem",
          marginBottom: "0.8rem",
        }}
      >
        <div className="panel" style={{ marginBottom: 0, padding: "0.7rem 0.85rem" }}>
          <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            {isTr ? `${horizonYears} Yıllık M365 Toplamı` : `${horizonYears}Y M365 Total`}
          </div>
          <div style={{ fontSize: "1.08rem", fontWeight: 700, marginTop: "0.15rem" }}>
            {fmt(m365Total)}
          </div>
        </div>
        <div className="panel" style={{ marginBottom: 0, padding: "0.7rem 0.85rem" }}>
          <div style={{ fontSize: "0.72rem", color: "var(--emerald-ink)", fontWeight: 600 }}>
            {isTr ? `${horizonYears}Y 3. Parti Tasarrufu` : `${horizonYears}Y Replaced Savings`}
          </div>
          <div style={{ fontSize: "1.08rem", fontWeight: 700, marginTop: "0.15rem", color: "var(--emerald-ink)" }}>
            {fmt(vendorTotals.migrateSavings)}
          </div>
        </div>
        <div className="panel" style={{ marginBottom: 0, padding: "0.7rem 0.85rem" }}>
          <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            {isTr ? `${horizonYears}Y Korunan 3. Parti` : `${horizonYears}Y Retained 3P`}
          </div>
          <div style={{ fontSize: "1.08rem", fontWeight: 700, marginTop: "0.15rem" }}>
            {fmt(vendorTotals.keepTotal)}
          </div>
        </div>
        <div className="panel" style={{ marginBottom: 0, padding: "0.7rem 0.85rem", borderColor: "var(--accent-primary)" }}>
          <div style={{ fontSize: "0.72rem", color: "var(--accent-primary)", fontWeight: 700 }}>
            {isTr ? `Net ${horizonYears}Y Birleşik TCO` : `Net ${horizonYears}Y Combined TCO`}
          </div>
          <div style={{ fontSize: "1.08rem", fontWeight: 700, marginTop: "0.15rem" }}>
            {fmt(netCombinedTco)}
          </div>
        </div>
      </div>

      <TcoBarChart
        isTr={isTr}
        currencySymbol={currencySymbol}
        annualM365={Math.round(monthlyM365Usd * 12)}
        annualKeep={Math.round(vendorTotals.keepTotal / horizonYears)}
        annualMigrateSavings={Math.round(vendorTotals.migrateSavings / horizonYears)}
      />

      {vendorTotals.rows.length > 0 ? (
        <div className="v5-price-grid">
          {vendorTotals.rows.map(({ comp, action, unitMonthly, periodCost }) => (
            <label key={comp.id} className="v5-price-item">
              <span>
                <strong>{comp.productName.split("(")[0].trim()}</strong>{" "}
                <small
                  style={{
                    color:
                      action === "migrate" ? "var(--emerald-ink)" : "var(--ink-muted)",
                    fontWeight: 600,
                  }}
                >
                  ({action === "migrate" ? (isTr ? "Tasarruf" : "Savings") : isTr ? "Koru" : "Keep"} ·{" "}
                  {fmt(periodCost)})
                </small>
              </span>
              <input
                type="number"
                step="0.5"
                min={0}
                max={10000}
                value={unitMonthly}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  setVendorPrices((prev) => ({
                    ...prev,
                    [comp.id]: Number.isFinite(num) && num >= 0 ? num : comp.indicativePriceUsd,
                  }));
                }}
              />
            </label>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
          {isTr
            ? "3. parti tasarruf hesabı için aşağıdaki mevcut teknoloji yığınınızdan 'Koru' veya 'M365'e Geçir' seçimi yapın."
            : "Select 'Keep' or 'Migrate to M365' on any 3rd-party vendor below to simulate consolidation savings."}
        </div>
      )}

      <div
        style={{
          marginTop: "0.85rem",
          paddingTop: "0.7rem",
          borderTop: "1px solid var(--border-subtle)",
          display: "grid",
          gap: "0.5rem",
          fontSize: "0.78rem",
          color: "var(--ink-muted)",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.72rem", lineHeight: 1.45 }}>
          {isTr
            ? "Simülasyon Notu: Hesaplamalar kamuya açık liste fiyatları ve girdiğiniz özel birim fiyatlara dayalıdır; bağlayıcı fiyat teklifi veya mali/hukuki danışmanlık değildir. Gerçek EA/CSP iskontoları için yetkili iş ortağınızla doğrulayın."
            : "Simulation Notice: Figures reflect public list prices and your custom unit-price inputs; not a binding vendor quote or legal/financial advice. Confirm actual EA/CSP discounts with your authorized partner."}
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.65rem",
            flexWrap: "wrap",
          }}
        >
          <span>
            {isTr
              ? "EA / CSP yenileme bütçeniz için tarafsız lisans değerlendirmesi veya Pro erken erişim mi gerekiyor?"
              : "Need an impartial EA / CSP renewal licensing review or Capagraph Pro early access?"}
          </span>
          <Link
            href="/pro?context=planner"
            className="v3-pill"
            style={{ textDecoration: "none", fontWeight: 600 }}
          >
            {isTr ? "Partner / Pro Değerlendirmesi →" : "Partner / Pro Review →"}
          </Link>
        </div>
      </div>
    </div>
  );
}
