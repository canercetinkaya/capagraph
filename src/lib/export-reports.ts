/**
 * Shared client-side report export helpers for Capagraph (/vs & /planner):
 * 1. Excel-ready UTF-8 BOM CSV export (Turkish & Unicode safe in Microsoft Excel).
 * 2. Boardroom-clean printable Executive Brief (PDF via browser print dialog).
 */

import { showToast } from "@/lib/toast";

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? "").replace(/\r?\n/g, " ").trim();
  if (/[",;\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvReport(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const csvBody = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvBody], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const finalName = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.href = url;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`CSV indirildi / exported: ${finalName}`);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface PrintableKpi {
  label: string;
  value: string;
  sub?: string;
}

export interface PrintableTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface PrintableBriefOptions {
  title: string;
  subtitle: string;
  locale: "tr" | "en";
  kpis: PrintableKpi[];
  tables: PrintableTable[];
  footerNote?: string;
  preparedFor?: string;
  preparedBy?: string;
}

export function openPrintableExecutiveBrief(opts: PrintableBriefOptions): void {
  const dateIso = new Date().toISOString().slice(0, 10);
  const isTr = opts.locale === "tr";
  const kpiHtml = opts.kpis
    .map(
      (k) => `
      <div class="kpi">
        <div class="kpi-label">${escapeHtml(k.label)}</div>
        <div class="kpi-val">${escapeHtml(k.value)}</div>
        ${k.sub ? `<div class="kpi-sub">${escapeHtml(k.sub)}</div>` : ""}
      </div>`
    )
    .join("");

  const tablesHtml = opts.tables
    .map(
      (tbl) => `
      <section class="sec">
        <h2>${escapeHtml(tbl.title)}</h2>
        <table>
          <thead>
            <tr>${tbl.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${tbl.rows
              .map(
                (r) =>
                  `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
              )
              .join("")}
          </tbody>
        </table>
      </section>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="${opts.locale}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(opts.title)} — Capagraph</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 34px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 12px;
      line-height: 1.45;
    }
    .no-print {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      margin-bottom: 18px;
      border-radius: 10px;
      background: #F1F5F9;
      border: 1px solid #CBD5E1;
      font-size: 12px;
    }
    .no-print-actions { display: flex; gap: 8px; }
    .btn {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid #CBD5E1;
      background: #FFFFFF;
      color: #0F172A;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
    .btn-primary {
      background: #2563EB;
      border-color: #2563EB;
      color: #FFFFFF;
    }
    .hdr {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0F172A;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .brand {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #2563EB;
      margin-bottom: 4px;
    }
    h1 {
      margin: 0 0 4px 0;
      font-size: 20px;
      letter-spacing: -0.02em;
    }
    .sub {
      color: #475569;
      font-size: 12px;
      margin: 0;
    }
    .meta {
      text-align: right;
      font-size: 11px;
      color: #475569;
      white-space: nowrap;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-bottom: 18px;
    }
    .kpi {
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 10px 12px;
      background: #F8FAFC;
    }
    .kpi-label { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; }
    .kpi-val { font-size: 16px; font-weight: 700; color: #0F172A; margin-top: 3px; }
    .kpi-sub { font-size: 10px; color: #64748B; margin-top: 2px; }
    .sec { margin-bottom: 18px; }
    h2 {
      font-size: 13px;
      margin: 0 0 8px 0;
      color: #0F172A;
      border-left: 3px solid #2563EB;
      padding-left: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #F1F5F9;
      font-weight: 700;
      color: #0F172A;
    }
    tbody tr:nth-child(even) { background: #F8FAFC; }
    .ftr {
      margin-top: 20px;
      padding-top: 10px;
      border-top: 1px solid #CBD5E1;
      font-size: 10px;
      color: #64748B;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 12px 16px; }
      .sec { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <span>${isTr ? "Yazdırma penceresinde <strong>PDF olarak kaydet</strong> seçeneğini seçin." : "Choose <strong>Save as PDF</strong> in your browser print dialog."}</span>
    <div class="no-print-actions">
      <button type="button" class="btn btn-primary" onclick="window.print()">${isTr ? "PDF Kaydet / Yazdır" : "Save PDF / Print"}</button>
      <button type="button" class="btn" onclick="window.close()">${isTr ? "Kapat" : "Close"}</button>
    </div>
  </div>
  <header class="hdr">
    <div>
      <div class="brand">CAPAGRAPH · ENTERPRISE CAPABILITY GRAPH</div>
      <h1>${escapeHtml(opts.title)}</h1>
      <p class="sub">${escapeHtml(opts.subtitle)}</p>
    </div>
    <div class="meta">
      ${opts.preparedFor ? `<div><strong>${isTr ? "Hazırlanan Kurum" : "Prepared For"}:</strong> ${escapeHtml(opts.preparedFor)}</div>` : ""}
      ${opts.preparedBy ? `<div><strong>${isTr ? "Hazırlayan" : "Prepared By"}:</strong> ${escapeHtml(opts.preparedBy)}</div>` : ""}
      <div><strong>${isTr ? "Tarih" : "Date"}:</strong> ${dateIso}</div>
      <div>https://capagraph.com</div>
    </div>
  </header>
  <div class="kpi-grid">${kpiHtml}</div>
  ${tablesHtml}
  <footer class="ftr">
    <span>${escapeHtml(opts.footerNote ?? (isTr ? "Capagraph bağımsız, resmi kaynak doğrulamalı simülasyon raporudur — bağlayıcı fiyat teklifi veya mali/hukuki danışmanlık değildir. Marka adları ilgili hak sahiplerine aittir." : "Capagraph independent, source-verified indicative simulation — not a binding vendor quote or legal/financial advice. All trademarks belong to their respective owners."))}</span>
    <span>capagraph.com · ${dateIso}</span>
  </footer>
  <script>
    window.addEventListener("load", function() {
      setTimeout(function() { window.print(); }, 220);
    });
  </script>
</body>
</html>`;

  // Primary path: open a Blob HTML document in a new tab (never returns null like noopener+about:blank)
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, "_blank");

  if (win) {
    win.opener = null;
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    showToast(
      isTr
        ? "PDF Yönetici Raporu yeni sekmede açıldı"
        : "Printable PDF Executive Brief opened in a new tab"
    );
    return;
  }

  // Popup-blocked fallback: print the exact Executive Brief via a hidden iframe (never prints raw app chrome)
  URL.revokeObjectURL(blobUrl);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.srcdoc = html;
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 3000);
    }
  };
  document.body.appendChild(iframe);
  showToast(
    isTr
      ? "Yazdırma penceresi (PDF) hazırlanıyor..."
      : "Preparing PDF print dialog..."
  );
}
