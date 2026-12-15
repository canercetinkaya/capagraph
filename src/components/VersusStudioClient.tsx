"use client";

import EvidenceNotice from "./EvidenceNotice";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { rfpLink } from "@/lib/decision-flow";
import { useSearchParams } from "next/navigation";
import { Check, ExternalLink, FileText, Link2, Table2 } from "lucide-react";
import {
  CAPABILITIES,
  CATEGORY_LABELS,
  COMPETITOR_PRODUCTS,
  RELATIONSHIP_LABELS,
  type CapabilityCategory,
  type CompetitorProduct,
} from "@/data/catalog";
import { ALL_SUB_FEATURES, groupSubFeaturesBySubcategory } from "@/data/subfeatures";
import { POC_CRITERIA_BY_ONTOLOGY } from "@/data/poc-criteria";
import {
  getProductEvidenceNodes,
  getProductFeatureEvidence,
  getProductSourceStatus,
  getUnverifiedReason,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";
import { computeProductCoverage } from "@/lib/seo-hubs";
import { getComparisonSlug } from "@/lib/seo-comparisons";
import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";
import { showToast } from "@/lib/toast";
import CopyMarkdownButton from "@/components/CopyMarkdownButton";
import EvidencePopover from "@/components/EvidencePopover";
import { useLocale } from "@/components/LocaleProvider";

interface VersusPreset {
  id: string;
  labelTr: string;
  labelEn: string;
  a: string;
  b: string;
  c?: string;
  m365: "m365-e5" | "m365-e3" | "m365-bp" | "none";
}

const VERSUS_PRESETS: VersusPreset[] = [
  {
    id: "endpoint-dlp-poc",
    labelTr: "Endpoint DLP (PoC): Purview vs Netskope vs Forcepoint",
    labelEn: "Endpoint DLP (PoC): Purview vs Netskope vs Forcepoint",
    a: "netskope-one-sse",
    b: "forcepoint-dlp",
    m365: "m365-e5",
  },
  {
    id: "edr",
    labelTr: "EDR: CrowdStrike vs SentinelOne vs Cortex XDR",
    labelEn: "EDR: CrowdStrike vs SentinelOne vs Cortex XDR",
    a: "crowdstrike-falcon",
    b: "sentinelone-singularity",
    c: "paloalto-cortex-xdr",
    m365: "m365-e5",
  },
  {
    id: "email",
    labelTr: "E-Posta: Proofpoint vs Mimecast vs Abnormal",
    labelEn: "Email: Proofpoint vs Mimecast vs Abnormal",
    a: "proofpoint-core-email",
    b: "mimecast-email-sec",
    c: "abnormal-email-security",
    m365: "m365-e5",
  },
  {
    id: "dlp",
    labelTr: "DLP & DSPM: Forcepoint vs Symantec vs Cyera",
    labelEn: "DLP & DSPM: Forcepoint vs Symantec vs Cyera",
    a: "forcepoint-dlp",
    b: "symantec-dlp",
    c: "cyera-dspm",
    m365: "m365-e5",
  },
  {
    id: "sse",
    labelTr: "SSE / Zero Trust: Okta+Zscaler vs Prisma Access vs Netskope",
    labelEn: "SSE / Zero Trust: Okta+Zscaler vs Prisma Access vs Netskope",
    a: "okta-zscaler-stack",
    b: "paloalto-prisma-access",
    c: "netskope-one-sse",
    m365: "m365-e5",
  },
  {
    id: "backup",
    labelTr: "M365 Yedekleme: Veeam vs Rubrik vs AvePoint",
    labelEn: "M365 Backup: Veeam vs Rubrik vs AvePoint",
    a: "veeam-m365",
    b: "rubrik-m365-backup",
    c: "avepoint-cloud-backup",
    m365: "m365-e5",
  },
];

function shortTitle(comp: CompetitorProduct): string {
  const shortProduct = comp.productName.split("(")[0].trim();
  const vendor = comp.vendor.split("(")[0].trim();
  if (shortProduct.toLowerCase().startsWith(vendor.toLowerCase())) {
    return shortProduct;
  }
  return `${vendor} ${shortProduct}`;
}

export default function VersusStudioClient() {
  const { dataLocale, t } = useLocale();
  const isTr = dataLocale === "tr";
  const searchParams = useSearchParams();

  const validIds = useMemo(() => new Set(COMPETITOR_PRODUCTS.map((c) => c.id)), []);
  const initA = searchParams.get("a");
  const initB = searchParams.get("b");
  const initC = searchParams.get("c");
  const initM365 = searchParams.get("m365");

  const [slotA, setSlotA] = useState<string>(
    initA && validIds.has(initA) ? initA : "crowdstrike-falcon"
  );
  const [slotB, setSlotB] = useState<string>(
    initB && validIds.has(initB) ? initB : "sentinelone-singularity"
  );
  const [slotC, setSlotC] = useState<string>(
    initC && validIds.has(initC) ? initC : initA || initB ? "" : "paloalto-cortex-xdr"
  );
  const [m365Plan, setM365Plan] = useState<"m365-e5" | "m365-e3" | "m365-bp" | "none">(
    initM365 === "m365-e3" || initM365 === "m365-bp" || initM365 === "none"
      ? initM365
      : "m365-e5"
  );
  const [catFilter, setCatFilter] = useState<"all" | CapabilityCategory>("all");
  const [rowMode, setRowMode] = useState<"all" | "diff" | "third_party" | "evidenced">("all");
  const [copied, setCopied] = useState(false);
  const [clientOrg, setClientOrg] = useState("");

  const syncUrl = (
    nextA: string,
    nextB: string,
    nextC: string,
    nextM365: "m365-e5" | "m365-e3" | "m365-bp" | "none"
  ) => {
    const params = new URLSearchParams();
    if (nextA) params.set("a", nextA);
    if (nextB) params.set("b", nextB);
    if (nextC) params.set("c", nextC);
    params.set("m365", nextM365);
    window.history.replaceState(null, "", `/vs?${params.toString()}`);
  };

  const applyPreset = (p: VersusPreset) => {
    setSlotA(p.a);
    setSlotB(p.b);
    setSlotC(p.c ?? "");
    setM365Plan(p.m365);
    setCatFilter("all");
    syncUrl(p.a, p.b, p.c ?? "", p.m365);
  };

  const pickerOptions = useMemo(() => {
    const list =
      catFilter === "all"
        ? COMPETITOR_PRODUCTS
        : COMPETITOR_PRODUCTS.filter((c) => c.category === catFilter);
    return list
      .map(computeProductCoverage)
      .sort((a, b) => b.pct - a.pct || b.verifiedCount - a.verifiedCount);
  }, [catFilter]);

  const selectedProducts = useMemo(() => {
    const ids = [slotA, slotB, slotC].filter(Boolean);
    const unique = [...new Set(ids)];
    return unique
      .map((id) => COMPETITOR_PRODUCTS.find((c) => c.id === id))
      .filter((c): c is CompetitorProduct => Boolean(c));
  }, [slotA, slotB, slotC]);

  // Union of relevant sub-features across selected products
  const rows = useMemo(() => {
    const relevantCapIds = new Set<string>();
    const evidenceNodeUnion = new Set<string>();

    for (const comp of selectedProducts) {
      const nodes = getProductEvidenceNodes(comp.id);
      for (const n of nodes) evidenceNodeUnion.add(n);
      const hasMapped = Object.keys(comp.capabilities).length > 0;
      for (const cap of CAPABILITIES) {
        if (Boolean(comp.capabilities[cap.id]) || (!hasMapped && cap.category === comp.category)) {
          relevantCapIds.add(cap.id);
        }
      }
      for (const sf of ALL_SUB_FEATURES) {
        if (sf.ontologyId && nodes.has(sf.ontologyId)) {
          relevantCapIds.add(sf.parentCapabilityId);
        }
      }
    }

    const base = ALL_SUB_FEATURES.filter((sf) => {
      if (!relevantCapIds.has(sf.parentCapabilityId)) return false;
      return selectedProducts.some(
        (comp) =>
          isProductFeatureInScope(comp.id, sf.ontologyId) ||
          Boolean(sf.ontologyId && evidenceNodeUnion.has(sf.ontologyId))
      );
    });

    return base.filter((sf) => {
      if (rowMode === "third_party" && sf.provenance !== "third_party") return false;
      const levels = selectedProducts.map(
        (c) => getProductFeatureEvidence(c.id, sf.ontologyId).level
      );
      if (rowMode === "evidenced" && levels.every((l) => l === "unverified")) return false;
      if (rowMode === "diff") {
        const allVals = new Set<string>(levels);
        if (m365Plan !== "none") {
          allVals.add(sf.basePlanSupport[m365Plan] ?? "none");
        }
        return allVals.size > 1;
      }
      return true;
    });
  }, [selectedProducts, rowMode, m365Plan]);

  const groupedRows = useMemo(
    () => groupSubFeaturesBySubcategory(rows, dataLocale),
    [rows, dataLocale]
  );

  const scorecards = useMemo(() => {
    return selectedProducts.map((comp) => {
      const cov = computeProductCoverage(comp);
      let fullCount = 0;
      let partialCount = 0;
      let uniqueThirdParty = 0;
      for (const sf of rows) {
        const ev = getProductFeatureEvidence(comp.id, sf.ontologyId);
        if (ev.level === "full") {
          fullCount++;
          if (sf.provenance === "third_party") uniqueThirdParty++;
        } else if (ev.level === "partial") {
          partialCount++;
        }
      }
      return { comp, cov, fullCount, partialCount, uniqueThirdParty };
    });
  }, [selectedProducts, rows]);

  const handleCopyLink = async () => {
    try {
      const share = new URL("/vs", window.location.origin);
      selectedProducts.forEach((product, i) => share.searchParams.set(["a", "b", "c"][i], product.id));
      share.searchParams.set("m365", m365Plan);
      await navigator.clipboard.writeText(share.href);
      setCopied(true);
      showToast(
        isTr
          ? "Paylaşılabilir VS karşılaştırma linki panoya kopyalandı"
          : "Shareable VS comparison link copied to clipboard"
      );
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const levelText = (lvl: string, compId?: string) => {
    if (lvl === "full") return isTr ? "Tam (✓)" : "Full (✓)";
    if (lvl === "partial") return isTr ? "Kısmi (◐)" : "Partial (◐)";
    if (lvl === "none") return isTr ? "Yok (✗)" : "Missing (✗)";
    if (compId) {
      const r = getUnverifiedReason(compId);
      return isTr ? r.badgeTr : r.badgeEn;
    }
    return "—";
  };

  const handleExportCsv = () => {
    const m365Label =
      m365Plan === "m365-e5"
        ? "M365 E5"
        : m365Plan === "m365-e3"
          ? "M365 E3"
          : m365Plan === "m365-bp"
            ? "M365 BP"
            : null;
    const headers: string[] = [
      isTr ? "Alt Kategori" : "Subcategory",
      isTr ? "Atomik Yetenek" : "Atomic Capability",
      isTr ? "Kaynak Tipi" : "Origin",
      "Service Plan Code",
    ];
    if (m365Label) headers.push(m365Label);
    for (const c of selectedProducts) {
      const n = shortTitle(c);
      headers.push(n, `${n} (${isTr ? "Kanıt" : "Evidence"})`, `${n} (URL)`);
    }

    const csvRows = rows.map((sf) => {
      const r: (string | number)[] = [
        sf.subcategory?.[dataLocale] ?? "",
        sf.name[dataLocale],
        sf.provenance === "third_party" ? (isTr ? "3. Parti Farkı" : "3rd-Party Unique") : "M365 / Standard",
        sf.servicePlanCode ?? "",
      ];
      if (m365Label && m365Plan !== "none") {
        r.push(levelText(sf.basePlanSupport[m365Plan] ?? "none"));
      }
      for (const c of selectedProducts) {
        const ev = getProductFeatureEvidence(c.id, sf.ontologyId);
        r.push(
          levelText(ev.level, c.id) + (ev.conflict ? (isTr ? " · Kanıt uyuşmazlığı" : " · Evidence conflict") : ""),
          ev.fact ? (isTr ? ev.fact.factSummaryTr : ev.fact.factSummaryEn) : "",
          ev.fact?.officialSourceUrl ?? ""
        );
      }
      return r;
    });

    const slugPart = selectedProducts.map((c) => c.id).join("-vs-");
    downloadCsvReport(`capagraph-vs-${slugPart}.csv`, headers, csvRows);
  };

  const handleExportPdf = () => {
    const m365Label =
      m365Plan === "m365-e5"
        ? "M365 E5"
        : m365Plan === "m365-e3"
          ? "M365 E3"
          : m365Plan === "m365-bp"
            ? "M365 BP"
            : null;
    const titleNames = selectedProducts.map(shortTitle).join(" vs ");
    const tableHeaders = [
      isTr ? "Atomik Yetenek" : "Atomic Capability",
      ...(m365Label ? [m365Label] : []),
      ...selectedProducts.map(shortTitle),
    ];

    openPrintableExecutiveBrief({
      title: `${titleNames}${m365Label ? ` (+ ${m365Label})` : ""}`,
      subtitle: isTr
        ? `Capagraph Yan Yana Yetenek Kıyaslama Yönetici Özeti · ${rows.length} Atomik Özellik`
        : `Capagraph Head-to-Head Capability Executive Brief · ${rows.length} Atomic Features`,
      locale: dataLocale,
      preparedFor: clientOrg.trim() || undefined,
      kpis: scorecards.map((sc) => ({
        label: shortTitle(sc.comp),
        value:
          sc.cov.verifiedCount === 0 && sc.cov.isRestricted
            ? isTr
              ? "Kısıtlı"
              : "Restricted"
            : `${sc.cov.pct}% ${isTr ? "İncelendi" : "Reviewed"}`,
        sub: `✓ ${sc.fullCount} ${isTr ? "Tam" : "Full"} · ◐ ${sc.partialCount} ${isTr ? "Kısmi" : "Partial"} · ★ ${sc.uniqueThirdParty} ${isTr ? "3P Farkı" : "3P Unique"}`,
      })),
      tables: [
        {
          title: isTr
            ? `Yan Yana Atomik Özellik Matrisi (${rows.length})`
            : `Side-by-Side Atomic Capability Matrix (${rows.length})`,
          headers: tableHeaders,
          rows: rows.map((sf) => [
            sf.name[dataLocale] + (sf.servicePlanCode ? ` [${sf.servicePlanCode}]` : ""),
            ...(m365Label && m365Plan !== "none"
              ? [levelText(sf.basePlanSupport[m365Plan] ?? "none")]
              : []),
            ...selectedProducts.map((c) => {
              const ev = getProductFeatureEvidence(c.id, sf.ontologyId);
              return levelText(ev.level, c.id) + (ev.conflict ? (isTr ? " · Kanıt uyuşmazlığı" : " · Evidence conflict") : "");
            }),
          ]),
        },
      ],
    });
  };

  const renderBadge = (level: string, compId?: string) => {
    if (level === "full") {
      return <span className="badge badge-full">{t.common.included}</span>;
    }
    if (level === "partial") {
      return <span className="badge badge-partial">{t.common.partial}</span>;
    }
    if (level === "none") {
      return <span className="badge badge-none">✗ {t.common.missing}</span>;
    }
    if (compId) {
      const reason = getUnverifiedReason(compId);
      return (
        <span className="badge badge-neutral" title={isTr ? reason.detailTr : reason.detailEn}>
          {isTr ? reason.badgeTr : reason.badgeEn}
        </span>
      );
    }
    return <span className="badge badge-neutral">—</span>;
  };

  return (
    <main className="main-shell">
      <div className="v3-top-intro" style={{ marginBottom: "1rem" }}>
        <div>
          <div
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              color: "var(--accent-primary)",
              marginBottom: "0.22rem",
            }}
          >
            {isTr ? "Yan Yana Üretici Değerlendirme (/vs)" : "Side-by-Side Vendor Evaluation (/vs)"}
          </div>
          <h1 style={{ marginBottom: "0.25rem" }}>
            {isTr
              ? "VS Stüdyosu — Çoklu Ürün Karşılaştırma"
              : "VS Studio — Multi-Vendor Comparison Workbench"}
          </h1>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
            {isTr
              ? `${COMPETITOR_PRODUCTS.length} kurumsal ürün arasından 2 veya 3 çözümü Microsoft 365 ile birlikte ${ALL_SUB_FEATURES.length} atomik yetenek üzerinden yan yana kıyaslayın.`
              : `Compare 2 or 3 enterprise solutions side-by-side alongside Microsoft 365 across ${ALL_SUB_FEATURES.length} source-verified atomic capabilities.`}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            value={clientOrg}
            onChange={(e) => setClientOrg(e.target.value)}
            maxLength={64}
            placeholder={isTr ? "Müşteri adı (PDF)" : "Client org (PDF)"}
            aria-label={isTr ? "PDF için müşteri kurum adı" : "Client organization name for PDF brief"}
            style={{
              padding: "0.34rem 0.65rem",
              borderRadius: "999px",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              color: "var(--ink-primary)",
              fontSize: "0.76rem",
              width: "152px",
            }}
          />
          <button
            type="button"
            className="v3-pill"
            onClick={handleExportCsv}
            style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.32rem" }}
          >
            <Table2 size={13} strokeWidth={2} aria-hidden="true" />
            <span>{isTr ? "CSV İndir" : "Export CSV"}</span>
          </button>
          <CopyMarkdownButton
            isTr={isTr}
            labelTr="Markdown Kopyala"
            labelEn="Copy Markdown"
            buildMarkdown={() => {
              const names = selectedProducts.map(shortTitle);
              const hdr = ["Capability", ...(m365Plan !== "none" ? [m365Plan.toUpperCase()] : []), ...names];
              const sep = hdr.map(() => ":---:");
              sep[0] = ":---";
              const mdRows = rows.slice(0, 50).map((sf) => {
                const cells = [
                  sf.name[dataLocale],
                  ...(m365Plan !== "none" ? [sf.basePlanSupport[m365Plan] ?? "none"] : []),
                  ...selectedProducts.map((c) => getProductFeatureEvidence(c.id, sf.ontologyId).level),
                ];
                return `| ${cells.join(" | ")} |`;
              });
              return [
                `# ${names.join(" vs ")} — Capagraph Comparison`,
                `Source: https://capagraph.com/vs`,
                "",
                `| ${hdr.join(" | ")} |`,
                `| ${sep.join(" | ")} |`,
                ...mdRows,
              ].join("\n");
            }}
          />
          <button
            type="button"
            className="v3-pill active"
            onClick={handleExportPdf}
            style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.32rem" }}
          >
            <FileText size={13} strokeWidth={2} aria-hidden="true" />
            <span>{isTr ? "PDF Raporu" : "Export PDF"}</span>
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={handleCopyLink}
            style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.32rem" }}
          >
            {copied ? (
              <Check size={13} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Link2 size={13} strokeWidth={2} aria-hidden="true" />
            )}
            <span>
              {copied
                ? isTr
                  ? "Link Kopyalandı"
                  : "Link Copied"
                : isTr
                ? "Linki Kopyala"
                : "Copy Link"}
            </span>
          </button>
        </div>
      </div>

      {/* 1-Click Presets, Selectors & Difference-Only Bar */}
      <section
        className="v5-matrix-toolbar"
        style={{
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          marginBottom: "1rem",
        }}
      >
        <div className="v5-section-jump" style={{ marginBottom: "0.65rem" }}>
          {VERSUS_PRESETS.map((p) => {
            const isActive = slotA === p.a && slotB === p.b && (p.c ?? "") === slotC;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={isActive}
                className={`v5-jump-chip ${isActive ? "active" : ""}`}
                onClick={() => applyPreset(p)}
              >
                {isTr ? p.labelTr : p.labelEn}
              </button>
            );
          })}
        </div>

        {/* Product & M365 Selectors */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
            gap: "0.6rem",
            marginBottom: "0.75rem",
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.76rem", fontWeight: 600 }}>
            <span>{isTr ? "Kategori Filtresi" : "Filter Category"}</span>
            <select
              className="v5-search-input"
              style={{ padding: "0.45rem 0.6rem" }}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as "all" | CapabilityCategory)}
            >
              <option value="all">
                {isTr
                  ? `Tüm Kategoriler (${COMPETITOR_PRODUCTS.length})`
                  : `All Categories (${COMPETITOR_PRODUCTS.length})`}
              </option>
              {(Object.keys(CATEGORY_LABELS) as CapabilityCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat][dataLocale]}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.76rem", fontWeight: 600 }}>
            <span>{isTr ? "1. Ürün (A)" : "Product A"}</span>
            <select
              className="v5-search-input"
              style={{ padding: "0.45rem 0.6rem" }}
              value={slotA}
              onChange={(e) => {
                setSlotA(e.target.value);
                syncUrl(e.target.value, slotB, slotC, m365Plan);
              }}
            >
              {pickerOptions.map((o) => (
                <option key={o.competitor.id} value={o.competitor.id}>
                  {shortTitle(o.competitor)} ({o.pct}%)
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.76rem", fontWeight: 600 }}>
            <span>{isTr ? "2. Ürün (B)" : "Product B"}</span>
            <select
              className="v5-search-input"
              style={{ padding: "0.45rem 0.6rem" }}
              value={slotB}
              onChange={(e) => {
                setSlotB(e.target.value);
                syncUrl(slotA, e.target.value, slotC, m365Plan);
              }}
            >
              {pickerOptions.map((o) => (
                <option key={o.competitor.id} value={o.competitor.id}>
                  {shortTitle(o.competitor)} ({o.pct}%)
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.76rem", fontWeight: 600 }}>
            <span>{isTr ? "3. Ürün (Opsiyonel)" : "Product C (Optional)"}</span>
            <select
              className="v5-search-input"
              style={{ padding: "0.45rem 0.6rem" }}
              value={slotC}
              onChange={(e) => {
                setSlotC(e.target.value);
                syncUrl(slotA, slotB, e.target.value, m365Plan);
              }}
            >
              <option value="">{isTr ? "— Seçilmedi (2'li Kıyas) —" : "— None (2-Way Compare) —"}</option>
              {pickerOptions.map((o) => (
                <option key={o.competitor.id} value={o.competitor.id}>
                  {shortTitle(o.competitor)} ({o.pct}%)
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.76rem", fontWeight: 600 }}>
            <span>{isTr ? "Microsoft 365 Referans Sütunu" : "Microsoft 365 Baseline"}</span>
            <select
              className="v5-search-input"
              style={{ padding: "0.45rem 0.6rem" }}
              value={m365Plan}
              onChange={(e) => {
                const v = e.target.value as "m365-e5" | "m365-e3" | "m365-bp" | "none";
                setM365Plan(v);
                syncUrl(slotA, slotB, slotC, v);
              }}
            >
              <option value="m365-e5">Microsoft 365 E5</option>
              <option value="m365-e3">Microsoft 365 E3</option>
              <option value="m365-bp">M365 Business Premium</option>
              <option value="none">{isTr ? "M365 Sütununu Gizle" : "Hide M365 Column"}</option>
            </select>
          </label>
        </div>

        {/* Smart Row Filters + Live Counter (Stitch-inspired) */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <div className="v5-lens-group" role="group">
            <button
              type="button"
              className={`v5-lens-chip v12-tabular ${rowMode === "all" ? "active" : ""}`}
              onClick={() => setRowMode("all")}
            >
              {isTr ? "Tüm Ortak Özellikler" : "All Shared Features"}
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${rowMode === "diff" ? "active" : ""}`}
              onClick={() => setRowMode("diff")}
            >
              {isTr ? "Yalnızca Farklar" : "Differences Only"}
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${rowMode === "third_party" ? "active" : ""}`}
              onClick={() => setRowMode("third_party")}
            >
              {isTr ? "M365'te Olmayan (3. Parti)" : "3rd-Party Unique"}
            </button>
            <button
              type="button"
              className={`v5-lens-chip ${rowMode === "evidenced" ? "active" : ""}`}
              onClick={() => setRowMode("evidenced")}
            >
              {isTr ? "Yalnızca Resmi Kanıtlılar" : "Verified Evidence Only"}
            </button>
          </div>
          <span
            className="v12-tabular"
            style={{
              fontSize: "0.74rem",
              fontFamily: "var(--font-mono), monospace",
              color: "var(--ink-muted)",
              whiteSpace: "nowrap",
            }}
          >
            {isTr ? `${rows.length} yetenek gösteriliyor` : `Showing ${rows.length} capabilities`}
          </span>
        </div>
      </section>

      {/* Top Vendor Scorecards with Verified Coverage Bars */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "0.85rem",
          marginBottom: "1rem",
        }}
      >
        {scorecards.map(({ comp, cov, fullCount, partialCount, uniqueThirdParty }) => {
          const status = getProductSourceStatus(comp.id);
          const isRestricted = cov.verifiedCount === 0 && cov.isRestricted;
          return (
            <article key={comp.id} className="v12-dir-card" style={{ gap: "0.65rem" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                  <span className="preset-tag">{RELATIONSHIP_LABELS[comp.relationship][dataLocale]}</span>
                  <span
                    className="v12-tabular"
                    style={{
                      fontFamily: "var(--font-mono), monospace",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      color: isRestricted ? "var(--ink-muted)" : "var(--ink-primary)",
                    }}
                  >
                    {isRestricted ? (isTr ? "Kısıtlı" : "Restricted") : `${cov.pct}% ${isTr ? "incelendi" : "reviewed"}`}
                  </span>
                </div>
                <Link
                  href={`/compare/${getComparisonSlug(comp)}`}
                  style={{
                    display: "block",
                    fontWeight: 700,
                    fontSize: "0.96rem",
                    marginTop: "0.35rem",
                    textDecoration: "none",
                    color: "var(--ink-primary)",
                  }}
                >
                  {shortTitle(comp)}
                </Link>
                <div className="v12-dir-bar-track" style={{ marginTop: "0.5rem" }}>
                  <div
                    className={`v12-dir-bar-fill ${isRestricted ? "is-restricted" : ""}`}
                    style={{ width: `${isRestricted ? 100 : cov.pct}%` }}
                  />
                </div>
              </div>

              <div
                className="v12-tabular"
                style={{
                  display: "flex",
                  gap: "0.7rem",
                  flexWrap: "wrap",
                  fontSize: "0.76rem",
                  color: "var(--ink-secondary)",
                }}
              >
                <span>✓ {fullCount} {isTr ? "Tam" : "Full"}</span>
                <span>◐ {partialCount} {isTr ? "Kısmi" : "Partial"}</span>
                <span>★ {uniqueThirdParty} {isTr ? "M365 Dışı" : "3P Unique"}</span>
              </div>

              <div
                style={{
                  paddingTop: "0.5rem",
                  borderTop: "1px solid var(--border-subtle)",
                  display: "flex",
                  gap: "0.75rem",
                  fontSize: "0.75rem",
                }}
              >
                <Link href={`/compare/${getComparisonSlug(comp)}`} className="doc-link" style={{ fontWeight: 600 }}>
                  {t.compare.openDetail}
                </Link>
                <a
                  href={status?.officialUrl ?? comp.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="doc-link"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.22rem" }}
                >
                  <span>{isTr ? "Resmi Kaynak" : "Official Source"}</span>
                  <ExternalLink size={11} strokeWidth={2} aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Head-to-Head Matrix Table with Sticky Header & Accessible EvidencePopover */}
      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="panel-header" style={{ padding: "0.95rem 1.15rem", marginBottom: 0 }}>
          <h2 className="panel-title v12-tabular">
            {isTr
              ? `Atomik Yetenek Kıyaslama Matrisi (${rows.length} Özellik)`
              : `Atomic Capability Head-to-Head Matrix (${rows.length} Features)`}
          </h2>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
            <Link
              href={rfpLink(selectedProducts)}
              className="v3-pill"
              style={{ textDecoration: "none", fontSize: "0.76rem", fontWeight: 600 }}
            >
              {isTr ? "PoC Değerlendirme Seti (/rfp) →" : "Evaluate in RFP →"}
            </Link>
            <Link href="/compare" className="doc-link" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
              {t.compare.detailBreadcrumb} ({COMPETITOR_PRODUCTS.length}) →
            </Link>
          </div>
        </div>

        {rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "1.75rem", color: "var(--ink-secondary)" }}>
            {isTr
              ? "Seçili filtreye uyan özellik bulunamadı. Filtreyi 'Tüm Ortak Özellikler' yapabilirsiniz."
              : "No features matched this filter. Switch to 'All Shared Features' to view the full matrix."}
          </div>
        ) : (
          <div className="v12-vs-table-wrap">
            <table className="data-table v12-vs-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "240px" }}>{isTr ? "Atomik Yetenek" : "Atomic Capability"}</th>
                  {m365Plan !== "none" && (
                    <th className="v12-vs-m365-col" style={{ minWidth: "130px", color: "var(--accent-primary)" }}>
                      {m365Plan === "m365-e5"
                        ? "M365 E5 (Ref)"
                        : m365Plan === "m365-e3"
                        ? "M365 E3 (Ref)"
                        : "M365 BP (Ref)"}
                    </th>
                  )}
                  {selectedProducts.map((comp) => (
                    <th key={comp.id} style={{ minWidth: "165px" }}>
                      <Link
                        href={`/compare/${getComparisonSlug(comp)}`}
                        className="doc-link"
                        style={{ fontWeight: 700 }}
                      >
                        {shortTitle(comp)}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedRows.map((grp) => (
                  <React.Fragment key={grp.label}>
                    <tr>
                      <td
                        colSpan={selectedProducts.length + (m365Plan !== "none" ? 2 : 1)}
                        style={{
                          background: "var(--bg-subtle)",
                          fontWeight: 700,
                          fontSize: "0.76rem",
                          color: "var(--ink-secondary)",
                          letterSpacing: "0.03em",
                          textTransform: "uppercase",
                        }}
                      >
                        {grp.label} ({grp.items.length})
                      </td>
                    </tr>
                    {grp.items.map((sf) => {
                      const poc = sf.ontologyId ? POC_CRITERIA_BY_ONTOLOGY[sf.ontologyId] : undefined;
                      return (
                        <tr key={sf.id}>
                          <td>
                            <div
                              style={{ fontWeight: 600, fontSize: "0.84rem" }}
                              title={
                                sf.servicePlanCode
                                  ? `Microsoft Service Plan: ${sf.servicePlanCode}`
                                  : undefined
                              }
                            >
                              {sf.name[dataLocale]}
                            </div>
                            {sf.provenance === "third_party" && (
                              <div style={{ marginTop: "0.2rem", fontSize: "0.72rem", color: "var(--accent-primary)", fontWeight: 600 }}>
                                {isTr ? "★ 3. Parti Farkı" : "★ 3rd-Party Unique"}
                              </div>
                            )}
                            {poc && (
                              <details style={{ marginTop: "0.35rem", fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                                <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--accent-primary)" }}>
                                  {isTr ? "PoC Testi, Paket & Kapsam Koşulu" : "PoC Test, Package & Scope Criteria"}
                                </summary>
                                <div
                                  style={{
                                    marginTop: "0.35rem",
                                    padding: "0.45rem 0.55rem",
                                    borderRadius: "6px",
                                    background: "var(--bg-subtle)",
                                    border: "1px solid var(--border-subtle)",
                                    display: "grid",
                                    gap: "0.3rem",
                                    lineHeight: 1.45,
                                  }}
                                >
                                  <div>
                                    <strong>{isTr ? "Paket / Önkoşul:" : "Package / Prereq:"}</strong>{" "}
                                    {poc.packageCheck[dataLocale]}
                                  </div>
                                  <div>
                                    <strong>{isTr ? "Kapsam (OS / Kanal):" : "Scope (OS / Channel):"}</strong>{" "}
                                    {poc.scopeAxes[dataLocale]}
                                  </div>
                                  <div>
                                    <strong>{isTr ? "PoC Testi:" : "PoC Test:"}</strong>{" "}
                                    {poc.pocTest[dataLocale]}
                                  </div>
                                  <div>
                                    <strong>{isTr ? "Kabul Ölçütü:" : "Acceptance:"}</strong>{" "}
                                    {poc.acceptanceMetric[dataLocale]}
                                  </div>
                                </div>
                              </details>
                            )}
                          </td>
                          {m365Plan !== "none" && (
                            <td className="v12-vs-m365-col">
                              {renderBadge(sf.basePlanSupport[m365Plan] ?? "none")}
                            </td>
                          )}
                          {selectedProducts.map((comp) => {
                            const ev = getProductFeatureEvidence(comp.id, sf.ontologyId);
                            return (
                              <td key={comp.id}>
                                <div>{renderBadge(ev.level, comp.id)}</div>
                                <EvidenceNotice conflict={ev.conflict} candidateUrl={ev.candidateUrl} reviewed={!!ev.fact} tr={isTr} />
                                {ev.fact && (
                                  <EvidencePopover
                                    triggerLabel={isTr ? "Kanıt" : "Evidence"}
                                    title={`${shortTitle(comp)} · ${sf.name[dataLocale]}`}
                                    summary={isTr ? ev.fact.factSummaryTr : ev.fact.factSummaryEn}
                                    sourceUrl={ev.fact.officialSourceUrl}
                                    sourceLabel={isTr ? "Resmi Kaynak" : "Official Source"}
                                    verifiedDate={ev.fact.verifiedAt}
                                    closeLabel={isTr ? "Kapat" : "Close"}
                                  />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
