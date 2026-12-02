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

export interface RfpScoreDatum {
  name: string;
  full: number;
  partial: number;
  pct: number;
}

export default function RfpScoreChart({
  data,
  isTr,
}: {
  data: RfpScoreDatum[];
  isTr: boolean;
}) {
  if (data.length === 0) return null;

  return (
    <div
      style={{
        marginBottom: "1rem",
        padding: "0.9rem",
        borderRadius: "10px",
        background: "var(--bg-subtle)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div
        style={{
          fontSize: "0.73rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          color: "var(--ink-muted)",
          marginBottom: "0.55rem",
        }}
      >
        {isTr
          ? "İlk 6 Ürün & M365 RFP Uyum Grafiği"
          : "Top 6 Vendors & M365 RFP Match Chart"}
      </div>
      <div style={{ width: "100%", height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--ink-muted)", fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="name"
              width={156}
              tick={{ fill: "var(--ink-secondary)", fontSize: 11 }}
              tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)}
            />
            <Tooltip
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
              dataKey="full"
              stackId="rfp"
              name={isTr ? "Tam Destek" : "Full Match"}
              fill="#10B981"
              animationDuration={220}
            />
            <Bar
              dataKey="partial"
              stackId="rfp"
              name={isTr ? "Kısmi / Eklenti" : "Partial / Add-on"}
              fill="#F59E0B"
              radius={[0, 4, 4, 0]}
              animationDuration={220}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
