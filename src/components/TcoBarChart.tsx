"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TcoChartProps {
  isTr: boolean;
  currencySymbol: string;
  annualM365: number;
  annualKeep: number;
  annualMigrateSavings: number;
}

export default function TcoBarChart({
  isTr,
  currencySymbol,
  annualM365,
  annualKeep,
  annualMigrateSavings,
}: TcoChartProps) {
  const data = [1, 2, 3].map((yr) => ({
    year: isTr ? `Yıl ${yr}` : `Year ${yr}`,
    m365: Math.round(annualM365 * yr),
    retained: Math.round(annualKeep * yr),
    baseline: Math.round((annualM365 + annualKeep + annualMigrateSavings) * yr),
  }));

  const formatMoney = (v: number) =>
    `${currencySymbol}${Math.round(v).toLocaleString(isTr ? "tr-TR" : "en-US")}`;

  return (
    <div
      style={{
        marginTop: "0.95rem",
        padding: "0.9rem",
        borderRadius: "10px",
        background: "var(--bg-subtle)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div
        style={{
          fontSize: "0.74rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          color: "var(--ink-muted)",
          marginBottom: "0.6rem",
        }}
      >
        {isTr
          ? "3 Yıllık Kümülatif CFO Nakit Akışı Projeksiyonu (Recharts)"
          : "3-Year Cumulative CFO Spend Projection (Recharts)"}
      </div>
      <div style={{ width: "100%", height: 230 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: 6, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis dataKey="year" tick={{ fill: "var(--ink-secondary)", fontSize: 12 }} />
            <YAxis
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              tickFormatter={(v) =>
                v >= 1000000
                  ? `${currencySymbol}${(v / 1000000).toFixed(1)}M`
                  : v >= 1000
                  ? `${currencySymbol}${Math.round(v / 1000)}k`
                  : `${currencySymbol}${v}`
              }
            />
            <Tooltip
              formatter={(value) => formatMoney(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-strong)",
                borderRadius: "10px",
                color: "var(--ink-primary)",
                fontSize: "0.78rem",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "0.76rem" }} />
            <Bar
              dataKey="m365"
              stackId="net"
              name={isTr ? "M365 Optimal" : "M365 Optimal"}
              fill="#3B82F6"
              radius={[0, 0, 4, 4]}
            />
            <Bar
              dataKey="retained"
              stackId="net"
              name={isTr ? "Korunan 3. Parti" : "Retained 3rd-Party"}
              fill="#10B981"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="baseline"
              name={isTr ? "Konsolidasyonsuz Baz" : "Baseline (No Consolidation)"}
              fill="#94A3B8"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
