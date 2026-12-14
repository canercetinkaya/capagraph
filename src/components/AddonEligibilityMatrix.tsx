"use client";

import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";
import React, { useMemo, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { M365_SKUS, type Locale } from "@/data/catalog";
import {
  ADDON_CATEGORY_LABELS,
  ADDON_MODEL_LABELS,
  OFFICIAL_ADDON_MATRIX,
  type AddonCategory,
  type AddonCellStatus,
  type BasePlanColumnId,
  type OfficialAddonMatrixItem,
} from "@/data/addon-matrix";
import {
  getMatrixColumnsForRegime,
  type LicensingRegime,
} from "@/lib/licensing-regimes";

type QuickLens =
  | "all"
  | "not_in_e5"
  | "not_in_e7"
  | "bundled_in_e5"
  | "frontline_smb";

interface AddonEligibilityMatrixProps {
  locale: Locale;
  licensingRegime: LicensingRegime;
  showCostMode: boolean;
  currencySymbol: string;
  privatePriceOverrides: Record<string, number>;
  recommendedAddonIds: Set<string>;
}

const CATEGORY_ORDER: AddonCategory[] = [
  "ai_agents",
  "defender_security",
  "purview_compliance_backup",
  "entra_intune_cloudpc",
  "teams_voice_rooms",
  "power_project_visio_viva",
];

function resolveCellStatus(
  item: OfficialAddonMatrixItem,
  basePlanId: BasePlanColumnId,
  regime: LicensingRegime
): AddonCellStatus {
  if (item.id === "addon-teams-eea-enterprise") {
    return regime === "eea" ? "eligible" : "bundled";
  }
  return item.planSupport[basePlanId];
}

export default function AddonEligibilityMatrix({
  locale,
  licensingRegime,
  showCostMode,
  currencySymbol,
  privatePriceOverrides,
  recommendedAddonIds,
}: AddonEligibilityMatrixProps) {
  const { t } = useLocale();
  const [selectedCategory, setSelectedCategory] = useState<
    AddonCategory | "all"
  >("all");
  const [quickLens, setQuickLens] = useState<QuickLens>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedAddonIds, setExpandedAddonIds] = useState<string[]>([]);

  const matrixColumns = useMemo(
    () => getMatrixColumnsForRegime(licensingRegime),
    [licensingRegime]
  );

  const toggleExpanded = (id: string) => {
    setExpandedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<AddonCategory, number> = {
      ai_agents: 0,
      defender_security: 0,
      purview_compliance_backup: 0,
      entra_intune_cloudpc: 0,
      teams_voice_rooms: 0,
      power_project_visio_viva: 0,
    };
    for (const item of OFFICIAL_ADDON_MATRIX) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICIAL_ADDON_MATRIX.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }

      if (quickLens === "not_in_e5") {
        if (item.planSupport["m365-e5"] === "bundled") return false;
      } else if (quickLens === "not_in_e7") {
        if (item.planSupport["m365-e7"] === "bundled") return false;
      } else if (quickLens === "bundled_in_e5") {
        if (
          item.planSupport["m365-e5"] !== "bundled" ||
          item.planSupport["m365-e3"] === "bundled"
        ) {
          return false;
        }
      } else if (quickLens === "frontline_smb") {
        const isFlwOrSmbSpecific =
          item.id.includes("-f5-") ||
          item.id.includes("-bp") ||
          item.id.includes("-smb") ||
          item.id === "addon-w365-business";
        if (!isFlwOrSmbSpecific) return false;
      }

      if (q) {
        const hay = [
          item.name,
          item.shortName,
          item.officialStringId,
          ...item.keyServicePlans,
          item.keyRule.tr,
          item.keyRule.en,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [selectedCategory, quickLens, searchQuery]);

  const groupedItems = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      label: ADDON_CATEGORY_LABELS[cat][locale],
      items: filteredItems.filter((it) => it.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [filteredItems, locale]);

  const totalColSpan = matrixColumns.length + 3;
  function exportAddons(pdf: boolean) {
    const tr = locale === "tr";
    const title = (tr ? "Eklenti uygunluğu · " : "Add-on eligibility · ") + licensingRegime;
    const headers = ["SKU", ...matrixColumns.map(col => col.shortName)];
    const labels: Record<AddonCellStatus, string> = {
      bundled: "Pakette var", step_up: "Üst pakete geçiş", seeded_upgrade: "Yükseltme",
      eligible: "Eklenebilir", conditional: "Koşullu", ineligible: "Uygun değil",
    };
    const rows = filteredItems.map(item => [item.name, ...matrixColumns.map(col => {
      const status = resolveCellStatus(item, col.basePlanId as BasePlanColumnId, licensingRegime);
      return tr ? labels[status] : status.replaceAll("_", " ");
    })]);
    if (pdf) openPrintableExecutiveBrief({ title, subtitle: tr ? "Görünen eklentiler" : "Visible add-ons",
      locale, kpis: [], tables: [{ title, headers, rows }] });
    else downloadCsvReport("capagraph-addons-" + licensingRegime + ".csv", headers, rows);
  }

  return (
    <section
      id="addon-matrix"
      className="v4-addon-matrix-wrap"
    >
      <div className="v4-addon-matrix-head">
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
          <h2 style={{ marginBottom: 0 }}>
            {locale === "tr"
              ? "Microsoft 365 Tam Eklenti (Add-on) Önkoşul & Üst Paket Geçiş Matrisi"
              : "Full Microsoft 365 Add-on Eligibility, Prerequisite & Suite Upgrade Matrix"}
          </h2>
          <span className="v3-badge addon" style={{ fontSize: "0.7rem" }}>
            {locale === "tr"
              ? `${filteredItems.length} / ${OFFICIAL_ADDON_MATRIX.length} Resmi SKU`
              : `${filteredItems.length} / ${OFFICIAL_ADDON_MATRIX.length} Official SKUs`}
          </span>
          <button className="v3-pill" type="button" disabled={!filteredItems.length} onClick={() => exportAddons(false)}>CSV</button>
          <button className="v3-pill" type="button" disabled={!filteredItems.length} onClick={() => exportAddons(true)}>PDF</button>
        </div>

        {/* Search + Quick Reset */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              locale === "tr"
                ? "Eklenti, String ID (SPE_F5, MCOEV, 10_ALR...) ara"
                : "Search add-on, String ID or Service Plan..."
            }
            className="v7-addon-search"
            aria-label={t.accessibility.addonSearch}
          />
          {(selectedCategory !== "all" || quickLens !== "all" || searchQuery) && (
            <button
              type="button"
              className="v3-action-btn"
              onClick={() => {
                setSelectedCategory("all");
                setQuickLens("all");
                setSearchQuery("");
              }}
            >
              {locale === "tr" ? "Sıfırla" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {/* Category Pills + Architectural Quick Lenses */}
      <div className="v7-addon-filter-bar">
        <div className="v7-addon-cat-pills" role="group" aria-label={t.accessibility.addonCategories}>
          <button
            type="button"
            className={`v4-need-chip ${selectedCategory === "all" ? "on" : ""}`}
            aria-pressed={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
          >
            {locale === "tr"
              ? `Tümü (${OFFICIAL_ADDON_MATRIX.length})`
              : `All (${OFFICIAL_ADDON_MATRIX.length})`}
          </button>
          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`v4-need-chip ${selectedCategory === cat ? "on" : ""}`}
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
            >
              {ADDON_CATEGORY_LABELS[cat][locale]} ({categoryCounts[cat]})
            </button>
          ))}
        </div>

        <div className="v7-addon-lens-row">
          <div
            role="group"
            aria-label={t.accessibility.addonFilters}
            style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}
          >
            <span className="v7-addon-lens-label">
              {locale === "tr" ? "Mimari Filtre:" : "Lens:"}
            </span>
            {(
              [
                {
                  id: "all",
                  tr: "Tüm Kurallar",
                  en: "All Rules",
                },
                {
                  id: "not_in_e5",
                  tr: "E5'te Bile Ayrı Olanlar",
                  en: "Separate Even on E5",
                },
                {
                  id: "not_in_e7",
                  tr: "E7'de Bile Ayrı Olanlar",
                  en: "Separate Even on E7",
                },
                {
                  id: "bundled_in_e5",
                  tr: "M365 E5 İle Birleşenler",
                  en: "Consolidated into E5",
                },
                {
                  id: "frontline_smb",
                  tr: "Saha (F5) & KOBİ Özel",
                  en: "Frontline (F5) & SMB Specific",
                },
              ] as { id: QuickLens; tr: string; en: string }[]
            ).map((lens) => (
              <button
                key={lens.id}
                type="button"
                className={`v7-lens-pill ${quickLens === lens.id ? "active" : ""}`}
                aria-pressed={quickLens === lens.id}
                onClick={() => setQuickLens(lens.id)}
              >
                {lens[locale]}
              </button>
            ))}
          </div>

          <div className="v7-addon-legend">
            <span className="v3-badge included">
              {locale === "tr" ? "✓ Pakette Var" : "✓ Bundled"}
            </span>
            <span className="v3-badge addon">
              {locale === "tr" ? "+ Eklenebilir / ↑ Step-Up" : "+ Eligible / ↑ Step-Up"}
            </span>
            <span className="v3-badge partial">
              {locale === "tr" ? "◐ Temel Hak (+ Ek) / ⚠ Önkoşul" : "◐ Seeded (+ Ext) / ⚠ Prereq"}
            </span>
            <span className="v3-badge missing">
              {locale === "tr" ? "— Uygun Değil" : "— Ineligible"}
            </span>
          </div>
        </div>
      </div>

      <div
        className="v3-matrix-scroll"
        role="region"
        aria-label={t.accessibility.addonEligibility}
        tabIndex={0}
      >
        <table className="v3-unified-table">
          <thead>
            <tr>
              <th className="col-feature">
                {locale === "tr"
                  ? "Eklenti Paketi (Resmi Add-on SKU)"
                  : "Official Add-on SKU"}
              </th>
              <th style={{ minWidth: "112px" }}>
                {showCostMode
                  ? locale === "tr"
                    ? "Birim Ek"
                    : "Add-on Unit"
                  : locale === "tr"
                  ? "Lisans Modeli"
                  : "License Model"}
              </th>
              {matrixColumns.map((col) => {
                const s = M365_SKUS.find((x) => x.id === col.basePlanId)!;
                const effBase =
                  privatePriceOverrides[col.basePlanId] ?? s.listPriceUsd;
                return (
                  <th key={col.basePlanId} className="col-plan">
                    <span className="v3-plan-title">{col.shortName}</span>
                    {showCostMode ? (
                      <span className="v3-plan-price">
                        {currencySymbol}
                        {effBase}
                      </span>
                    ) : (
                      <span className="v3-plan-cap">{col.officialCode}</span>
                    )}
                  </th>
                );
              })}
              <th style={{ minWidth: "235px", textAlign: "left" }}>
                {locale === "tr"
                  ? "Önkoşul & Üst Paket Kuralı"
                  : "Prerequisite & Upgrade Rule"}
              </th>
            </tr>
          </thead>
          <tbody>
            {groupedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={totalColSpan}
                  style={{
                    padding: "1.4rem",
                    textAlign: "center",
                    color: "var(--ink-muted)",
                    fontSize: "0.82rem",
                  }}
                >
                  {locale === "tr"
                    ? "Arama kriterine uyan resmi eklenti bulunamadı."
                    : "No official add-ons matched your filter."}
                </td>
              </tr>
            ) : (
              groupedItems.map((group) => (
                <React.Fragment key={group.category}>
                  <tr className="v3-section-row">
                    <td colSpan={totalColSpan}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span>{group.label}</span>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            opacity: 0.78,
                            fontWeight: 600,
                          }}
                        >
                          {group.items.length} SKU
                        </span>
                      </div>
                    </td>
                  </tr>
                  {group.items.map((item) => {
                    const isExpanded = expandedAddonIds.includes(item.id);
                    const isUsedInCurrentMix = item.optimizerAddonId
                      ? recommendedAddonIds.has(item.optimizerAddonId)
                      : false;
                    const effAddon = item.optimizerAddonId
                      ? privatePriceOverrides[item.optimizerAddonId] ??
                        item.indicativeUsd
                      : item.indicativeUsd;

                    return (
                      <React.Fragment key={item.id}>
                        <tr
                          className={`v3-feature-row ${
                            isUsedInCurrentMix ? "row-needed" : ""
                          } ${isExpanded ? "row-open" : ""}`}
                          onClick={() => toggleExpanded(item.id)}
                          style={{ cursor: "pointer" }}
                        >
                          <td className="v3-feature-cell">
                            <span className="v3-feature-name">
                              <button
                                type="button"
                                className="v7-addon-toggle"
                                aria-expanded={isExpanded}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleExpanded(item.id);
                                }}
                              >
                                <span aria-hidden="true"
                                  style={{
                                    display: "inline-block",
                                    width: "0.95rem",
                                    fontSize: "0.68rem",
                                    color: "var(--ink-muted)",
                                  }}
                                >
                                  {isExpanded ? "▾" : "▸"}
                                </span>
                                {item.shortName}
                              </button>
                              {isUsedInCurrentMix && (
                                <span
                                  className="v3-plan-rec-tag"
                                  style={{ marginLeft: "0.45rem" }}
                                >
                                  {locale === "tr" ? "Reçetede Aktif" : "Active"}
                                </span>
                              )}
                            </span>
                            <span
                              className="v3-feature-sub"
                              style={{ paddingLeft: "0.95rem" }}
                            >
                              <code style={{ fontSize: "0.68rem" }}>
                                {item.officialStringId}
                              </code>{" "}
                              ·{" "}
                              <a
                                href={item.officialDocUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="doc-link"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Learn ↗
                              </a>
                            </span>
                          </td>

                          <td
                            style={{
                              textAlign: "center",
                              fontWeight: 600,
                              fontSize: "0.73rem",
                              lineHeight: 1.25,
                            }}
                          >
                            {showCostMode ? (
                              <div>
                                <strong>
                                  +{currencySymbol}
                                  {effAddon}
                                </strong>
                                <div
                                  style={{
                                    fontSize: "0.65rem",
                                    color: "var(--ink-muted)",
                                    fontWeight: 500,
                                  }}
                                >
                                  {item.unitLabel[locale]}
                                </div>
                              </div>
                            ) : (
                              <span>{ADDON_MODEL_LABELS[item.licenseModel][locale]}</span>
                            )}
                          </td>

                          {matrixColumns.map((col) => {
                            const baseId = col.basePlanId as BasePlanColumnId;
                            const baseSku = M365_SKUS.find(
                              (s) => s.id === baseId
                            )!;
                            const effBase =
                              privatePriceOverrides[baseId] ??
                              baseSku.listPriceUsd;
                            const cellStatus = resolveCellStatus(
                              item,
                              baseId,
                              licensingRegime
                            );

                            if (cellStatus === "bundled") {
                              return (
                                <td key={baseId} className="v3-plan-cell">
                                  <span className="v3-badge included">
                                    {locale === "tr" ? "✓ Pakette Var" : "✓ Bundled"}
                                  </span>
                                </td>
                              );
                            }

                            if (cellStatus === "step_up") {
                              return (
                                <td key={baseId} className="v3-plan-cell">
                                  <span
                                    className="v3-badge addon"
                                    title={item.upgradeGuidance[locale]}
                                  >
                                    {locale === "tr" ? "↑ Step-Up Ek" : "↑ Step-Up"}
                                  </span>
                                </td>
                              );
                            }

                            if (cellStatus === "seeded_upgrade") {
                              return (
                                <td key={baseId} className="v3-plan-cell">
                                  <span
                                    className="v3-badge partial"
                                    title={item.keyRule[locale]}
                                  >
                                    {locale === "tr"
                                      ? "◐ Temel (+ Ek)"
                                      : "◐ Seeded (+ Ext)"}
                                  </span>
                                </td>
                              );
                            }

                            if (cellStatus === "conditional") {
                              return (
                                <td key={baseId} className="v3-plan-cell">
                                  <span
                                    className="v3-badge partial"
                                    title={item.prerequisiteDetail[locale]}
                                  >
                                    {locale === "tr" ? "⚠ Önkoşullu" : "⚠ Prereq"}
                                  </span>
                                </td>
                              );
                            }

                            if (cellStatus === "eligible") {
                              const canCombinePerUser =
                                showCostMode && item.licenseModel === "user";
                              const combined = effBase + effAddon;
                              return (
                                <td key={baseId} className="v3-plan-cell">
                                  <span className="v3-badge addon">
                                    {canCombinePerUser
                                      ? `= ${currencySymbol}${combined.toFixed(
                                          combined % 1 ? 2 : 0
                                        )}`
                                      : item.id === "addon-teams-eea-enterprise" &&
                                        licensingRegime === "eea"
                                      ? locale === "tr"
                                        ? "+ Teams Ayrı"
                                        : "+ Teams Sep."
                                      : locale === "tr"
                                      ? "+ Eklenebilir"
                                      : "+ Eligible"}
                                  </span>
                                </td>
                              );
                            }

                            return (
                              <td key={baseId} className="v3-plan-cell">
                                <span className="v3-badge missing">
                                  {locale === "tr" ? "— Uygun Değil" : "— Ineligible"}
                                </span>
                              </td>
                            );
                          })}

                          <td
                            style={{
                              padding: "0.52rem 0.8rem",
                              fontSize: "0.75rem",
                              color: "var(--ink-secondary)",
                              lineHeight: 1.38,
                            }}
                          >
                            {item.keyRule[locale]}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="v3-expanded-row">
                            <td colSpan={totalColSpan}>
                              <div className="v7-addon-detail-drawer">
                                <div className="v7-addon-detail-col">
                                  <span className="v7-addon-detail-k">
                                    {locale === "tr"
                                      ? `Resmi SKU & Service Plan (${item.servicePlanCount} SP)`
                                      : `Official SKU & Service Plans (${item.servicePlanCount} SP)`}
                                  </span>
                                  <div
                                    style={{
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: "0.3rem",
                                      marginTop: "0.25rem",
                                    }}
                                  >
                                    <code className="v7-sp-chip primary">
                                      {item.officialStringId}
                                    </code>
                                    {item.keyServicePlans.map((sp) => (
                                      <code key={sp} className="v7-sp-chip">
                                        {sp}
                                      </code>
                                    ))}
                                  </div>
                                </div>

                                <div className="v7-addon-detail-col">
                                  <span className="v7-addon-detail-k">
                                    {locale === "tr"
                                      ? "Önkoşul (Prerequisite)"
                                      : "Prerequisite Rule"}
                                  </span>
                                  <p className="v7-addon-detail-v">
                                    {item.prerequisiteDetail[locale]}
                                  </p>
                                </div>

                                <div className="v7-addon-detail-col">
                                  <span className="v7-addon-detail-k">
                                    {locale === "tr"
                                      ? "Üst Paket & Konsolidasyon Notu"
                                      : "Suite Consolidation Guidance"}
                                  </span>
                                  <p className="v7-addon-detail-v">
                                    {item.upgradeGuidance[locale]}{" "}
                                    <a
                                      href={item.officialDocUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="doc-link"
                                    >
                                      Microsoft Learn ↗
                                    </a>
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
