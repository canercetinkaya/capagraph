"use client";

import React, { useState } from "react";
import { CAPABILITIES, type CompetitorAction, Locale, M365_SKUS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import type { OptimizationResult } from "@/lib/optimizer";
import BackupPilotChecklist, { backupPilotBriefLines } from "@/components/BackupPilotChecklist";
import type { PilotResult } from "@/lib/backup-pilot";
import { MigrationReviewContent, microsoftFitLabels, migrationTitle } from "@/components/MigrationDifferences";
import { getSelectedMigrationReviews } from "@/lib/migration-differences";
import { downloadCsvReport, openPrintableExecutiveBrief } from "@/lib/export-reports";

interface Props {
  locale: Locale;
  result: OptimizationResult;
  competitorSelections: Record<string, CompetitorAction>;
  requiredCapabilities: string[];
  dateStr: string;
  reviewProductId?: string;
  onClose: () => void;
}

export default function ExecutiveDecisionBriefPanel({
  locale,
  result,
  competitorSelections,
  requiredCapabilities,
  dateStr,
  reviewProductId,
  onClose,
}: Props) {
  const [copiedMd, setCopiedMd] = useState<boolean>(false);
  const [showEmailForm, setShowEmailForm] = useState<boolean>(false);
  const [preparedFor, setPreparedFor] = useState<string>("");
  const [preparedBy, setPreparedBy] = useState<string>("");
  const [recipientEmail, setRecipientEmail] = useState<string>("");
  const [emailSending, setEmailSending] = useState<boolean>(false);
  const [emailStatus, setEmailStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Aggregate SKU Bill of Materials with official Microsoft String IDs & Learn URLs
  const bomMap = new Map<
    string,
    { seats: number; name: string; code: string; docUrl: string; kind: string }
  >();

  for (const p of result.prescriptions) {
    for (const sl of p.slices) {
      const prevBase = bomMap.get(sl.baseSku.id);
      if (prevBase) {
        prevBase.seats += sl.seats;
      } else {
        bomMap.set(sl.baseSku.id, {
          seats: sl.seats,
          name: sl.baseSku.name,
          code: sl.baseSku.officialStringId,
          docUrl: sl.baseSku.officialDocUrl,
          kind: locale === "tr" ? "Ana Paket" : "Base Suite",
        });
      }
      for (const addon of sl.addons) {
        const prevAdd = bomMap.get(addon.id);
        if (prevAdd) {
          prevAdd.seats += sl.seats;
        } else {
          bomMap.set(addon.id, {
            seats: sl.seats,
            name: addon.name,
            code: addon.officialStringId,
            docUrl: addon.officialDocUrl,
            kind: locale === "tr" ? "Modüler Eklenti" : "Add-on",
          });
        }
      }
    }
  }

  const [backupResults, setBackupResults] = useState<Record<string, Record<string, PilotResult>>>({});
  const migrationReviews = getSelectedMigrationReviews(competitorSelections, reviewProductId);

  const bomLines = Array.from(bomMap.values());
  const selectedCapObjects = CAPABILITIES.filter((c) =>
    requiredCapabilities.includes(c.id)
  );

  async function sendBriefByEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await fetch("/api/brief-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipientEmail,
          locale,
          totalSeats: result.totalSeats,
          regimeLabel: locale === "tr" ? "Kurumsal / Ticari" : "Commercial / Enterprise",
          bomRows: bomLines.map((b) => ({
            name: b.name,
            code: b.code,
            seats: b.seats,
            docUrl: b.docUrl,
          })),
          capabilityNames: selectedCapObjects.map((c) => c.name[locale]),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setEmailStatus({
          ok: true,
          text:
            data.message ||
            (locale === "tr" ? "Karar özeti gönderildi." : "Decision Brief sent."),
        });
        setRecipientEmail("");
      } else {
        setEmailStatus({
          ok: false,
          text:
            data.error ||
            (locale === "tr" ? "Gönderim başarısız oldu." : "Failed to send."),
        });
      }
    } catch {
      setEmailStatus({
        ok: false,
        text: locale === "tr" ? "Bağlantı hatası." : "Network error.",
      });
    } finally {
      setEmailSending(false);
    }
  }

  function copyBriefAsMarkdown() {
    const lines: string[] = [
      `# Microsoft 365 Kurumsal Lisans Karar & Gerekçe Özeti (Capagraph)`,
      `- Tarih: ${dateStr || "—"} · Toplam Kapsanan Kullanıcı: ${result.totalSeats}`,
      ``,
      `## 1. Optimal Lisans Reçetesi (Teklif Talep Listesi / BoM)`,
      ...bomLines.map(
        (b) => `- **${b.seats}× ${b.name}** (\`${b.code}\` · ${b.kind}) — ${b.docUrl}`
      ),
      ``,
      `## 2. Departman Bazlı Atama Gerekçesi`,
      ...result.prescriptions.flatMap((pr) =>
        pr.slices.map(
          (sl) =>
            `- **${pr.personaName[locale]} (${sl.seats} kişi)**: ${sl.baseSku.shortName}${
              sl.addons.length ? " + " + sl.addons.map((a) => a.shortName).join(" + ") : ""
            } — ${sl.rationale[locale]}`
        )
      ),
    ];

    if (result.overlapFindings.length > 0) {
      lines.push(``, `## 3. Mevcut 3. Parti Ekosistem & Çakışma Kararları`);
      for (const f of result.overlapFindings) {
        lines.push(
          `- **${f.vendorAndProduct}** (${
            f.action === "keep" ? "Korunuyor" : "M365'e Konsolide"
          }): ${f.partnerPitchBrief[locale]} (${f.officialUrl})`
        );
      }
    }

    if (migrationReviews.length > 0) {
      lines.push("", `## ${migrationTitle[locale]}`);
      for (const { product, review } of migrationReviews) {
        lines.push("", `### ${product.productName}`);
        for (const item of review.cases) {
          lines.push(`- **${item.title[locale]}**: ${item.vendorDetail[locale]} (${item.vendorUrl}) ${microsoftFitLabels[item.microsoftFit][locale]}: ${item.microsoftDetail[locale]} (${item.microsoftUrl}). PoC: ${item.test[locale]}`);
        }
        for (const item of review.documented) {
          lines.push(`- **${item.title[locale]}**: ${item.detail[locale]} (${item.vendorUrl}). ${microsoftFitLabels.unverified[locale]}.`);
        }
        for (const item of review.checklist) lines.push(`- PoC: ${item[locale]}`);
        lines.push(...backupPilotBriefLines(backupResults[product.id] ?? {}, locale, review.pilotKind).map((line) => `- ${line}`));
      }
    }

    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2400);
  }

  // Gather sample Service Plan proof codes for selected capabilities
  const proofRows = selectedCapObjects.map((cap) => {
    const codes = Array.from(
      new Set(
        ALL_SUB_FEATURES.filter(
          (sf) => sf.parentCapabilityId === cap.id && sf.servicePlanCode
        )
          .map((sf) => sf.servicePlanCode!)
          .slice(0, 4)
      )
    );
    const e5Doc =
      cap.skuSupport["m365-e5"]?.citationUrl ||
      M365_SKUS[0].officialDocUrl;
    return { cap, codes, docUrl: e5Doc };
  });

  return (
    <section
      className="v4-profile-panel v7-decision-brief"
      aria-label="Satın Alma ve Yönetim Karar Özeti"
    >
      <div className="v4-profile-header">
        <div>
          <h2 style={{ marginBottom: 0 }}>
            {locale === "tr"
              ? `Kurumsal Satın Alma & Yönetim Gerekçe Özeti (${result.totalSeats} Kullanıcı)`
              : `Executive Procurement & Architecture Decision Brief (${result.totalSeats} Users)`}
          </h2>
        </div>

        <div className="v3-preset-pills">
          <button
            type="button"
            className="v3-pill active"
            onClick={copyBriefAsMarkdown}
          >
            {copiedMd
              ? locale === "tr"
                ? "Metin Kopyalandı ✓"
                : "Copied ✓"
              : locale === "tr"
              ? "Rapor Metnini Kopyala"
              : "Copy Brief (Markdown)"}
          </button>
          <button
            type="button"
            className={`v3-pill ${showEmailForm ? "active" : ""}`}
            onClick={() => setShowEmailForm((v) => !v)}
          >
            {locale === "tr" ? "E-Posta Gönder" : "Email Brief"}
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={() => {
              const headers =
                locale === "tr"
                  ? ["Tip", "SKU / Ürün Adı", "Resmi Kod (String ID)", "Kullanıcı Sayısı", "Resmi Kaynak"]
                  : ["Type", "SKU / Product Name", "Official String ID", "Seats", "Official Source"];
              const csvRows = bomLines.map((b) => [b.kind, b.name, b.code, b.seats, b.docUrl]);
              downloadCsvReport(`capagraph-m365-plan-${dateStr || "brief"}.csv`, headers, csvRows);
            }}
          >
            {locale === "tr" ? "Excel / CSV İndir" : "Export Excel / CSV"}
          </button>
          <button
            type="button"
            className="v3-pill"
            onClick={() => {
              const totalSeats = result.totalSeats;
              openPrintableExecutiveBrief({
                title:
                  locale === "tr"
                    ? "Microsoft 365 Lisans & Mimari Yönetici Özeti"
                    : "Microsoft 365 Licensing & Architecture Executive Brief",
                subtitle:
                  locale === "tr"
                    ? "Departman profilleri, resmi SKU reçetesi ve zorunlu yetenek kapsamı"
                    : "Department personas, official SKU Bill of Materials, and required capability coverage",
                locale,
                preparedFor: preparedFor.trim() || undefined,
                preparedBy: preparedBy.trim() || undefined,
                kpis: [
                  {
                    label: locale === "tr" ? "Toplam Kullanıcı" : "Total Seats",
                    value: String(totalSeats),
                  },
                  {
                    label: locale === "tr" ? "SKU Kalemi" : "SKU Line Items",
                    value: String(bomLines.length),
                  },
                  {
                    label: locale === "tr" ? "Kapsanan Yetenek" : "Required Capabilities",
                    value: String(selectedCapObjects.length),
                  },
                ],
                tables: [
                  {
                    title:
                      locale === "tr"
                        ? "Resmi Microsoft 365 SKU Reçetesi (BOM)"
                        : "Official Microsoft 365 SKU Bill of Materials (BOM)",
                    headers:
                      locale === "tr"
                        ? ["Tip", "Resmi SKU Adı", "Resmi Kod", "Adet"]
                        : ["Type", "Official SKU Name", "Official String ID", "Seats"],
                    rows: bomLines.map((b) => [b.kind, b.name, b.code, String(b.seats)]),
                  },
                  {
                    title:
                      locale === "tr"
                        ? "Departman Bazlı Dağılım"
                        : "Department Persona Breakdown",
                    headers:
                      locale === "tr"
                        ? ["Departman", "Kullanıcı", "Önerilen Paketler"]
                        : ["Department", "Seats", "Recommended SKUs"],
                    rows: result.prescriptions.map((p) => [
                      p.personaName[locale],
                      String(p.slices.reduce((sum, sl) => sum + sl.seats, 0)),
                      p.slices
                        .map(
                          (sl) =>
                            `${sl.seats}× ${sl.baseSku.shortName}` +
                            (sl.addons.length > 0
                              ? ` + ${sl.addons.map((a) => a.shortName).join(", ")}`
                              : "")
                        )
                        .join(" | "),
                    ]),
                  },
                ],
              });
            }}
          >
            {locale === "tr" ? "Yönetici Özeti (PDF)" : "Executive Brief (PDF)"}
          </button>
          <button type="button" className="v3-pill" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      {showEmailForm && (
        <form
          onSubmit={sendBriefByEmail}
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            alignItems: "center",
            padding: "0.65rem 0.85rem",
            marginBottom: "0.85rem",
            background: "var(--bg-subtle)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "8px",
          }}
        >
          <input
            type="email"
            required
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder={
              locale === "tr"
                ? "Alıcı e-posta (örn: satin-alma@sirket.com)"
                : "Recipient email (e.g. procurement@company.com)"
            }
            className="v7-addon-search"
            style={{ flex: "1 1 240px", maxWidth: "none" }}
          />
          <button type="submit" disabled={emailSending} className="btn-primary">
            {emailSending
              ? locale === "tr"
                ? "Gönderiliyor..."
                : "Sending..."
              : locale === "tr"
              ? "HTML Raporu Gönder"
              : "Send HTML Brief"}
          </button>
          {emailStatus && (
            <span
              style={{
                width: "100%",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: emailStatus.ok ? "var(--emerald-ink)" : "var(--crimson-ink)",
              }}
            >
              {emailStatus.text}
            </span>
          )}
        </form>
      )}

      {/* Optional White-Label PDF Header */}
      <div
        style={{
          display: "flex",
          gap: "0.55rem",
          flexWrap: "wrap",
          marginBottom: "0.75rem",
        }}
      >
        <input
          type="text"
          value={preparedFor}
          onChange={(e) => setPreparedFor(e.target.value)}
          placeholder={locale === "tr" ? "PDF: Hazırlanan Kurum (opsiyonel)" : "PDF: Prepared For (optional)"}
          className="v7-addon-search"
          style={{ flex: "1 1 200px", maxWidth: "none" }}
          aria-label={locale === "tr" ? "Hazırlanan kurum adı" : "Prepared for organization"}
        />
        <input
          type="text"
          value={preparedBy}
          onChange={(e) => setPreparedBy(e.target.value)}
          placeholder={locale === "tr" ? "PDF: Hazırlayan MSP / Ekip (opsiyonel)" : "PDF: Prepared By MSP / Team (optional)"}
          className="v7-addon-search"
          style={{ flex: "1 1 200px", maxWidth: "none" }}
          aria-label={locale === "tr" ? "Hazırlayan MSP veya ekip" : "Prepared by MSP or team"}
        />
        <span style={{ flex: "1 0 100%", fontSize: "0.71rem", color: "var(--ink-muted)" }}>
          {locale === "tr"
            ? "Yalnızca tarayıcınızda işlenir; kurum/MSP başlıkları sunucuya gönderilmez ve saklanmaz."
            : "Processed locally in your browser only — client/MSP headers are never sent to or stored on our servers."}
        </span>
      </div>

      {migrationReviews.length > 0 && (
        <section className="migration-review" aria-labelledby="brief-migration-differences">
          <h3 id="brief-migration-differences">{migrationTitle[locale]}</h3>
          {migrationReviews.map(({ product, action, review }) => (
            <details className="migration-review-disclosure" key={product.id} open={product.id === reviewProductId || undefined}>
              <summary>
                {product.productName}{action === "none"
                  ? (locale === "tr" ? " · İnceleme, senaryo değişmedi" : " · Review only, scenario unchanged")
                  : action === "keep"
                    ? (locale === "tr" ? " · Senaryo girdisi: koru" : " · Scenario input: keep")
                    : (locale === "tr" ? " · Senaryo girdisi: geçişi değerlendir" : " · Scenario input: consider migration")}
              </summary>
              <MigrationReviewContent review={review} locale={locale} />
              <BackupPilotChecklist locale={locale} kind={review.pilotKind} results={backupResults[product.id] ?? {}}
                onChange={(checkId, value) => setBackupResults((prior) => ({
                  ...prior, [product.id]: { ...prior[product.id], [checkId]: value },
                }))} />
            </details>
          ))}
        </section>
      )}

      {/* 1. Official SKU Bill of Materials */}
      <div className="v3-matrix-scroll" style={{ marginBottom: "0.9rem" }}>
        <table className="v4-subfeature-table">
          <thead>
            <tr>
              <th>{locale === "tr" ? "Miktar & Resmi Microsoft Lisans Adı" : "Qty & Official SKU Name"}</th>
              <th>{locale === "tr" ? "Kategori" : "Type"}</th>
              <th>String ID</th>
              <th>{locale === "tr" ? "Resmi Kanıt" : "Official Doc"}</th>
            </tr>
          </thead>
          <tbody>
            {bomLines.map((line) => (
              <tr key={line.code}>
                <td>
                  <strong>
                    {line.seats}× {line.name}
                  </strong>
                </td>
                <td>{line.kind}</td>
                <td>
                  <span className="v4-guid-pill" style={{ marginLeft: 0 }}>
                    {line.code}
                  </span>
                </td>
                <td>
                  <a
                    href={line.docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="doc-link"
                  >
                    Microsoft Learn ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Ecosystem Coexistence / Consolidation Decisions */}
      {result.overlapFindings.length > 0 && (
        <div style={{ marginBottom: "0.9rem", display: "grid", gap: "0.45rem" }}>
          {result.overlapFindings.map((f) => (
            <div
              key={f.competitorId}
              className="v3-expand-box"
              style={{ padding: "0.55rem 0.85rem" }}
            >
              <div className="v3-expand-head" style={{ marginBottom: "0.2rem" }}>
                <strong>{f.vendorAndProduct}</strong>
                <span
                  className={`v3-badge ${
                    f.action === "keep" ? "partial" : "included"
                  }`}
                >
                  {f.action === "keep"
                    ? locale === "tr"
                      ? "Korunuyor (Çift Ödeme Önlendi)"
                      : "Retained (Zero Duplicate Spend)"
                    : locale === "tr"
                    ? "M365 İçine Konsolide"
                    : "Consolidated to M365"}
                </span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                {f.partnerPitchBrief[locale]}{" "}
                <a
                  href={f.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="doc-link"
                >
                  Üretici Kaynağı ↗
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Selected Capability Service Plan Proof */}
      {proofRows.length > 0 && (
        <div className="v3-matrix-scroll">
          <table className="v4-subfeature-table">
            <thead>
              <tr>
                <th>{locale === "tr" ? "Kapsanan Yetenek Grubu" : "Covered Capability"}</th>
                <th style={{ textAlign: "left" }}>
                  {locale === "tr"
                    ? "Doğrulanan Resmi Service Plan Kodları"
                    : "Verified Service Plan Codes"}
                </th>
                <th>{locale === "tr" ? "Hizmet Açıklaması" : "Service Desc."}</th>
              </tr>
            </thead>
            <tbody>
              {proofRows.map((r) => (
                <tr key={r.cap.id}>
                  <td>{r.cap.name[locale]}</td>
                  <td style={{ textAlign: "left" }}>
                    {r.codes.map((c) => (
                      <span
                        key={c}
                        className="v4-guid-pill"
                        style={{ marginLeft: 0, marginRight: "0.35rem" }}
                      >
                        {c}
                      </span>
                    ))}
                  </td>
                  <td>
                    <a
                      href={r.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="doc-link"
                    >
                      Learn ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
