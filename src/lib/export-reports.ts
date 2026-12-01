/**
 * Shared client-side report export helpers for Capagraph (/vs & /planner):
 * 1. Excel-ready UTF-8 BOM CSV export (Turkish & Unicode safe in Microsoft Excel).
 * 2. Boardroom-clean printable Executive Brief (PDF via browser print dialog).
 */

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
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      body { padding: 12px 16px; }
      .sec { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="hdr">
    <div>
      <div class="brand">CAPAGRAPH · ENTERPRISE CAPABILITY GRAPH</div>
      <h1>${escapeHtml(opts.title)}</h1>
      <p class="sub">${escapeHtml(opts.subtitle)}</p>
    </div>
    <div class="meta">
      ${opts.preparedFor ? `<div><strong>${opts.locale === "tr" ? "Hazırlanan Kurum" : "Prepared For"}:</strong> ${escapeHtml(opts.preparedFor)}</div>` : ""}
      ${opts.preparedBy ? `<div><strong>${opts.locale === "tr" ? "Hazırlayan" : "Prepared By"}:</strong> ${escapeHtml(opts.preparedBy)}</div>` : ""}
      <div><strong>${opts.locale === "tr" ? "Tarih" : "Date"}:</strong> ${dateIso}</div>
      <div>https://capagraph.com</div>
    </div>
  </header>
  <div class="kpi-grid">${kpiHtml}</div>
  ${tablesHtml}
  <footer class="ftr">
    <span>${escapeHtml(opts.footerNote ?? (opts.locale === "tr" ? "Capagraph bağımsız, resmi kaynak doğrulamalı kurumsal yetenek karşılaştırma raporudur." : "Capagraph independent, source-verified enterprise capability brief."))}</span>
    <span>capagraph.com · ${dateIso}</span>
  </footer>
  <script>
    window.addEventListener("load", function() {
      setTimeout(function() { window.print(); }, 180);
    });
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", "noopener,noreferrer");
  if (!win) {
    // Popup blocked fallback: print current page cleanly
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
