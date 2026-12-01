"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { COMPETITOR_PRODUCTS, CATEGORY_LABELS } from "@/data/catalog";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { openPrintableExecutiveBrief } from "@/lib/export-reports";
import CopyMarkdownButton from "@/components/CopyMarkdownButton";
import { useLocale } from "@/components/LocaleProvider";

// Official Microsoft 365 commercial annual-commit monthly list prices (USD/user/mo)
const LIST_M365_BP = 22;
const LIST_M365_E3 = 36;
const LIST_M365_E5 = 57;
const LIST_ADDON_DEFENDER = 12;
const LIST_ADDON_PURVIEW = 12;
const LIST_ADDON_TEAMS_PHONE = 10;
const LIST_ADDON_PBI_PRO = 10;

const FEATURED_STACK_IDS = [
  "crowdstrike-falcon",
  "sentinelone-singularity",
  "paloalto-cortex-xdr",
  "proofpoint-core-email",
  "mimecast-email-sec",
  "abnormal-email-security",
  "forcepoint-dlp",
  "symantec-dlp",
  "cyera-dspm",
  "okta-zscaler-stack",
  "paloalto-prisma-access",
  "netskope-one-sse",
  "veeam-m365",
  "rubrik-m365-backup",
  "zoom-workplace-phone",
  "slack-pro",
];

type PillarId = "defender" | "purview" | "voice" | "bi";

export default function StackOverlapWizardClient() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const [seats, setSeats] = useState<number>(500);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "crowdstrike-falcon",
    "proofpoint-core-email",
    "veeam-m365",
  ]);
  const [neededPillars, setNeededPillars] = useState<Record<PillarId, boolean>>({
    defender: true,
    purview: true,
    voice: false,
    bi: false,
  });
  const [search, setSearch] = useState("");
  const [clientOrg, setClientOrg] = useState("");

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePillar = (p: PillarId) => {
    setNeededPillars((prev) => ({ ...prev, [p]: !prev[p] }));
  };

  const selectedProducts = useMemo(
    () =>
      selectedIds
        .map((id) => COMPETITOR_PRODUCTS.find((c) => c.id === id))
        .filter((c): c is (typeof COMPETITOR_PRODUCTS)[number] => Boolean(c)),
    [selectedIds]
  );

  const visibleCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return FEATURED_STACK_IDS.map((id) =>
        COMPETITOR_PRODUCTS.find((c) => c.id === id)
      ).filter((c): c is (typeof COMPETITOR_PRODUCTS)[number] => Boolean(c));
    }
    return COMPETITOR_PRODUCTS.filter((c) =>
      `${c.productName} ${c.vendor} ${CATEGORY_LABELS[c.category].en} ${CATEGORY_LABELS[c.category].tr}`
        .toLowerCase()
        .includes(q)
    ).slice(0, 24);
  }, [search]);

  // Determine which M365 E5 pillars are already covered by kept 3rd-party tools
  const analysis = useMemo(() => {
    const overlapDefender = selectedProducts.filter((p) =>
      ["endpoint_security", "email_collab_security", "identity_zero_trust"].includes(p.category)
    );
    const overlapPurview = selectedProducts.filter((p) => p.category === "purview_data_security");
    const overlapVoice = selectedProducts.filter((p) => p.category === "voice_telephony");
    const overlapBi = selectedProducts.filter((p) => p.category === "workflow_esign_bi");
    const complementaryBackup = selectedProducts.filter((p) => p.category === "backup_continuity");

    // Calculate E3 + selective Add-ons needed for UNCOVERED pillars
    const addons: { labelTr: string; labelEn: string; usd: number }[] = [];
    if (neededPillars.defender && overlapDefender.length === 0) {
      addons.push({
        labelTr: "Microsoft Defender Suite Add-on",
        labelEn: "Microsoft Defender Suite Add-on",
        usd: LIST_ADDON_DEFENDER,
      });
    }
    if (neededPillars.purview && overlapPurview.length === 0) {
      addons.push({
        labelTr: "Microsoft Purview Suite Add-on",
        labelEn: "Microsoft Purview Suite Add-on",
        usd: LIST_ADDON_PURVIEW,
      });
    }
    if (neededPillars.voice && overlapVoice.length === 0) {
      addons.push({
        labelTr: "Microsoft Teams Phone Standard",
        labelEn: "Microsoft Teams Phone Standard",
        usd: LIST_ADDON_TEAMS_PHONE,
      });
    }
    if (neededPillars.bi && overlapBi.length === 0) {
      addons.push({
        labelTr: "Power BI Pro",
        labelEn: "Power BI Pro",
        usd: LIST_ADDON_PBI_PRO,
      });
    }

    const e3PlusAddonsPerSeat = LIST_M365_E3 + addons.reduce((s, a) => s + a.usd, 0);
    const isSmbEligible = seats <= 300;
    const bpPerSeat = isSmbEligible
      ? LIST_M365_BP +
        (neededPillars.purview && overlapPurview.length === 0 ? LIST_ADDON_PURVIEW : 0) +
        (neededPillars.voice && overlapVoice.length === 0 ? LIST_ADDON_TEAMS_PHONE : 0)
      : Infinity;

    let recommendedPlanTr = "Microsoft 365 E3";
    let recommendedPlanEn = "Microsoft 365 E3";
    let recommendedPerSeat = e3PlusAddonsPerSeat;

    if (bpPerSeat < e3PlusAddonsPerSeat && bpPerSeat < LIST_M365_E5) {
      recommendedPlanTr = "Microsoft 365 Business Premium (≤300 koltuk)";
      recommendedPlanEn = "Microsoft 365 Business Premium (≤300 seats)";
      recommendedPerSeat = bpPerSeat;
    } else if (e3PlusAddonsPerSeat >= LIST_M365_E5) {
      recommendedPlanTr = "Microsoft 365 E5 (Tam Paket)";
      recommendedPlanEn = "Microsoft 365 E5 (Full Suite)";
      recommendedPerSeat = LIST_M365_E5;
    } else if (addons.length > 0) {
      recommendedPlanTr = `Microsoft 365 E3 + ${addons.map((a) => a.labelTr).join(" + ")}`;
      recommendedPlanEn = `Microsoft 365 E3 + ${addons.map((a) => a.labelEn).join(" + ")}`;
    }

    const annualE5 = seats * LIST_M365_E5 * 12;
    const annualRec = seats * recommendedPerSeat * 12;
    const annualSavingsVsE5 = Math.max(0, annualE5 - annualRec);
    const threeYearSavingsVsE5 = annualSavingsVsE5 * 3;

    return {
      overlapDefender,
      overlapPurview,
      overlapVoice,
      overlapBi,
      complementaryBackup,
      addons,
      recommendedPlanTr,
      recommendedPlanEn,
      recommendedPerSeat,
      annualE5,
      annualRec,
      annualSavingsVsE5,
      threeYearSavingsVsE5,
    };
  }, [selectedProducts, neededPillars, seats]);

  const vsHref =
    selectedIds.length >= 2
      ? `/vs?a=${encodeURIComponent(selectedIds[0])}&b=${encodeURIComponent(selectedIds[1])}${selectedIds[2] ? `&c=${encodeURIComponent(selectedIds[2])}` : ""}&m365=m365-e5`
      : "/vs";

  const fmtUsd = (n: number) => `$${n.toLocaleString("en-US")}`;

  const handlePdf = () => {
    openPrintableExecutiveBrief({
      title: isTr
        ? "Mevcut Güvenlik Stack'i & M365 Çakışma Analizi"
        : "Existing Security Stack & M365 Overlap Analysis",
      subtitle: `${seats.toLocaleString("en-US")} ${isTr ? "kullanıcı" : "seats"} · ${selectedProducts.length} ${isTr ? "seçili 3. parti ürün" : "selected 3rd-party products"}`,
      locale: dataLocale,
      preparedFor: clientOrg.trim() || undefined,
      kpis: [
        {
          label: isTr ? "Önerilen M365 Mimarisi" : "Recommended M365 Architecture",
          value: `${fmtUsd(analysis.recommendedPerSeat)}/u/mo`,
          sub: isTr ? analysis.recommendedPlanTr : analysis.recommendedPlanEn,
        },
        {
          label: isTr ? "1 Yıllık Tasarruf (E5'e kıyasla)" : "1-Year Savings vs Blind E5",
          value: fmtUsd(analysis.annualSavingsVsE5),
        },
        {
          label: isTr ? "3 Yıllık Tahmini Tasarruf" : "3-Year Projected Savings",
          value: fmtUsd(analysis.threeYearSavingsVsE5),
        },
      ],
      tables: [
        {
          title: isTr ? "Seçili 3. Parti Araçlar ve M365 Çakışma Durumu" : "Selected 3rd-Party Stack & M365 Overlap",
          headers: [
            isTr ? "Ürün" : "Product",
            isTr ? "Kategori" : "Category",
            isTr ? "M365 Etkisi" : "M365 Impact",
          ],
          rows: selectedProducts.map((p) => [
            p.productName,
            CATEGORY_LABELS[p.category][dataLocale],
            p.category === "backup_continuity"
              ? isTr
                ? "Tamamlayıcı (M365 E5 kapsamaz)"
                : "Complementary (not covered by M365 E5)"
              : isTr
              ? "M365 E5 sütunuyla çakışır → E3 + seçmeli Add-on önerilir"
              : "Overlaps M365 E5 pillar → E3 + selective Add-on avoids double-spend",
          ]),
        },
      ],
    });
  };

  return (
    <main className="page-shell" style={{ maxWidth: "1200px", margin: "0 auto", padding: "1.4rem 1rem 3rem" }}>
      <section className="panel" style={{ padding: "1.3rem", marginBottom: "1.15rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.73rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent-primary)" }}>
              {isTr ? "İnteraktif Çakışma & Tasarruf Sihirbazı" : "Interactive Stack Overlap & Savings Wizard"}
            </div>
            <h1 style={{ margin: "0.25rem 0 0.45rem" }}>
              {isTr
                ? "Mevcut Güvenlik Stack'inizle M365 E3 vs E5 Çakışma Haritası"
                : "M365 E3 vs E5 Overlap & Savings Map for Your Current Stack"}
            </h1>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: "0.88rem", maxWidth: "740px" }}>
              {isTr
                ? "Halihazırda tuttuğunuz 3. parti güvenlik/yedekleme ürünlerini ve kullanıcı sayınızı seçin; çift lisans ödemesi yapmadan en verimli M365 E3/E5 + Add-on mimarisini saniyeler içinde görün."
                : "Select the 3rd-party security & backup tools you already keep and your seat count to instantly map M365 E5 overlaps and calculate 1Y/3Y savings."}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="text"
              value={clientOrg}
              onChange={(e) => setClientOrg(e.target.value)}
              maxLength={64}
              placeholder={isTr ? "Müşteri adı (PDF)" : "Client org (PDF)"}
              style={{
                padding: "0.34rem 0.6rem",
                borderRadius: "999px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-surface)",
                color: "var(--ink-primary)",
                fontSize: "0.76rem",
                width: "150px",
              }}
            />
            <button type="button" className="v3-pill active" style={{ cursor: "pointer" }} onClick={handlePdf}>
              {isTr ? "Yönetici Özeti (PDF)" : "Executive Brief (PDF)"}
            </button>
            <CopyMarkdownButton
              isTr={isTr}
              buildMarkdown={() =>
                [
                  `# Capagraph Stack Overlap & M365 Recommendation`,
                  `- Seats: ${seats}`,
                  `- Kept 3rd-Party Stack: ${selectedProducts.map((p) => p.productName).join(", ") || "None"}`,
                  `- Recommended M365 Plan: **${analysis.recommendedPlanEn}** (${fmtUsd(analysis.recommendedPerSeat)}/user/mo)`,
                  `- 1-Year Savings vs Blind M365 E5: **${fmtUsd(analysis.annualSavingsVsE5)}**`,
                  `- 3-Year Savings vs Blind M365 E5: **${fmtUsd(analysis.threeYearSavingsVsE5)}**`,
                  `- Source: https://capagraph.com/stack`,
                ].join("\n")
              }
            />
          </div>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "1.1rem", alignItems: "start" }}>
        {/* Left: Inputs */}
        <section className="panel" style={{ padding: "1.15rem" }}>
          <h2 style={{ margin: "0 0 0.75rem", fontSize: "0.98rem" }}>
            1. {isTr ? "Kullanıcı Sayısı & İhtiyaç Duyulan M365 Sütunları" : "Seats & Required M365 Pillars"}
          </h2>

          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.95rem", flexWrap: "wrap" }}>
            <label htmlFor="stack-seats" style={{ fontSize: "0.82rem", fontWeight: 600 }}>
              {isTr ? "Kullanıcı (Koltuk):" : "Users (Seats):"}
            </label>
            <input
              id="stack-seats"
              type="number"
              min={10}
              max={100000}
              step={50}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))}
              style={{
                width: "115px",
                padding: "0.38rem 0.55rem",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-subtle)",
                color: "var(--ink-primary)",
                fontWeight: 700,
              }}
            />
            {[150, 500, 1500, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                className={`v3-pill ${seats === preset ? "active" : ""}`}
                style={{ cursor: "pointer", fontSize: "0.74rem" }}
                onClick={() => setSeats(preset)}
              >
                {preset}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1.1rem" }}>
            {(
              [
                { id: "defender", tr: "EDR / E-Posta / Kimlik Güvenliği", en: "EDR / Email / Identity Security" },
                { id: "purview", tr: "Purview DLP & Uyumluluk", en: "Purview DLP & Compliance" },
                { id: "voice", tr: "Teams Phone (Bulut Santral)", en: "Teams Phone (Cloud PBX)" },
                { id: "bi", tr: "Power BI Pro", en: "Power BI Pro" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                className={`v3-pill ${neededPillars[p.id] ? "active" : ""}`}
                style={{ cursor: "pointer", fontSize: "0.76rem" }}
                onClick={() => togglePillar(p.id)}
              >
                {neededPillars[p.id] ? "✓ " : "+ "}
                {isTr ? p.tr : p.en}
              </button>
            ))}
          </div>

          <h2 style={{ margin: "0 0 0.55rem", fontSize: "0.98rem" }}>
            2. {isTr ? "Kurumda Tuttuğunuz 3. Parti Ürünler" : "3rd-Party Tools You Keep"} ({selectedIds.length})
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isTr ? "80 ürün içinde ara (CrowdStrike, Forcepoint, Veeam...)" : "Search 80 products (CrowdStrike, Forcepoint, Veeam...)"}
            style={{
              width: "100%",
              padding: "0.48rem 0.7rem",
              borderRadius: "8px",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-subtle)",
              color: "var(--ink-primary)",
              fontSize: "0.82rem",
              marginBottom: "0.75rem",
            }}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {visibleCatalog.map((c) => {
              const active = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`v3-pill ${active ? "active" : ""}`}
                  style={{ cursor: "pointer", fontSize: "0.75rem" }}
                  onClick={() => toggleProduct(c.id)}
                >
                  {active ? "✓ " : "+ "}
                  {c.vendor}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Live Verdict & Savings */}
        <section className="panel" style={{ padding: "1.15rem" }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "var(--emerald-ink)", marginBottom: "0.25rem" }}>
            {isTr ? "Önerilen Lisans Mimarisi" : "Recommended Licensing Architecture"}
          </div>
          <div style={{ fontSize: "1.12rem", fontWeight: 800, marginBottom: "0.75rem", color: "var(--ink-primary)" }}>
            {isTr ? analysis.recommendedPlanTr : analysis.recommendedPlanEn}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: "0.65rem", marginBottom: "1rem" }}>
            <div style={{ padding: "0.75rem", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "0.7rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                {isTr ? "Kişi Başı Aylık Liste" : "List Price / User / Mo"}
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "0.15rem" }}>
                {fmtUsd(analysis.recommendedPerSeat)}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                vs M365 E5 ({fmtUsd(LIST_M365_E5)})
              </div>
            </div>

            <div style={{ padding: "0.75rem", borderRadius: "10px", background: "var(--emerald-bg)", border: "1px solid var(--emerald-border)" }}>
              <div style={{ fontSize: "0.7rem", color: "var(--emerald-ink)", fontWeight: 700 }}>
                {isTr ? "1 Yıllık Tasarruf" : "1-Year Savings vs E5"}
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--emerald-ink)", marginTop: "0.15rem" }}>
                {fmtUsd(analysis.annualSavingsVsE5)}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--emerald-ink)" }}>
                3Y: {fmtUsd(analysis.threeYearSavingsVsE5)}
              </div>
            </div>
          </div>

          {/* 0 KB Executive 1Y / 3Y Cost Comparison Bar Chart */}
          <div
            style={{
              padding: "0.85rem",
              borderRadius: "10px",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-subtle)",
              marginBottom: "1rem",
            }}
          >
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--ink-muted)", marginBottom: "0.55rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {isTr ? "Yıllık Liste Maliyet Karşılaştırması (USD)" : "Annual List Spend Comparison (USD)"}
            </div>
            {[
              {
                label: isTr ? "Körlemesine M365 E5" : "Blind M365 E5",
                amount: analysis.annualE5,
                pct: 100,
                barBg: "var(--ink-muted)",
              },
              {
                label: isTr ? "Önerilen Mimari" : "Recommended Plan",
                amount: analysis.annualRec,
                pct: analysis.annualE5 > 0 ? Math.max(8, Math.round((analysis.annualRec / analysis.annualE5) * 100)) : 100,
                barBg: "var(--accent-primary)",
              },
            ].map((row) => (
              <div key={row.label} style={{ marginBottom: "0.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", marginBottom: "0.2rem" }}>
                  <span style={{ fontWeight: 600, color: "var(--ink-secondary)" }}>{row.label}</span>
                  <strong style={{ fontVariantNumeric: "tabular-nums" }}>{fmtUsd(row.amount)}/yr</strong>
                </div>
                <div style={{ height: "10px", borderRadius: "999px", background: "var(--bg-muted)", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${row.pct}%`,
                      borderRadius: "999px",
                      background: row.barBg,
                      transition: "width 0.36s var(--ease-spring)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ margin: "0 0 0.5rem", fontSize: "0.88rem" }}>
            {isTr ? "4 Sütun Çakışma Özeti" : "4-Pillar Overlap Breakdown"}
          </h3>
          <ul style={{ margin: "0 0 1rem", paddingLeft: "1.1rem", fontSize: "0.81rem", color: "var(--ink-secondary)", lineHeight: 1.55 }}>
            <li>
              <strong>Defender / Entra Suite:</strong>{" "}
              {analysis.overlapDefender.length > 0
                ? isTr
                  ? `${analysis.overlapDefender.map((p) => p.vendor).join(", ")} ile çakışıyor → M365 E5 Defender'a çift ödeme önlendi.`
                  : `Overlaps with ${analysis.overlapDefender.map((p) => p.vendor).join(", ")} → double-spend on E5 Defender avoided.`
                : isTr
                ? "Çakışan 3. parti yok."
                : "No 3rd-party overlap."}
            </li>
            <li>
              <strong>Purview DLP & Compliance:</strong>{" "}
              {analysis.overlapPurview.length > 0
                ? isTr
                  ? `${analysis.overlapPurview.map((p) => p.vendor).join(", ")} mevcut.`
                  : `Covered by ${analysis.overlapPurview.map((p) => p.vendor).join(", ")}.`
                : neededPillars.purview
                ? isTr
                  ? "3. parti DLP yok → M365 E3 üzerine Purview Suite Add-on önerilir."
                  : "No 3rd-party DLP → add Purview Suite Add-on on top of M365 E3."
                : isTr
                ? "Seçilmedi."
                : "Not selected."}
            </li>
            {analysis.complementaryBackup.length > 0 && (
              <li>
                <strong>{isTr ? "SaaS Yedekleme (Tamamlayıcı):" : "SaaS Backup (Complementary):"}</strong>{" "}
                {analysis.complementaryBackup.map((p) => p.vendor).join(", ")}{" "}
                {isTr
                  ? "M365 E5 ile çakışmaz (ayrı kalıcı yedekleme gerektirir)."
                  : "does not overlap M365 E5 (air-gapped backup remains separate)."}
              </li>
            )}
          </ul>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <Link href={vsHref} className="v3-pill active" style={{ textDecoration: "none" }}>
              {isTr ? "Seçilenleri /vs'de Kıyasla →" : "Compare Selected in /vs →"}
            </Link>
            <Link href="/planner" className="v3-pill" style={{ textDecoration: "none" }}>
              {isTr ? "Detaylı MILP & TCO Planlayıcı →" : "Full MILP & TCO Planner →"}
            </Link>
            {selectedProducts[0] && (
              <Link
                href={`/compare/${getComparisonSlug(selectedProducts[0])}`}
                className="v3-pill"
                style={{ textDecoration: "none" }}
              >
                {selectedProducts[0].vendor} vs M365 →
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
