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

export interface CategoryCoverageDatum {
  category: string;
  verified: number;
  unverified: number;
}

export default function TrustCoverageChart({ data }: { data: CategoryCoverageDatum[] }) {
  return (
    <div
      style={{
        width: "100%",
        height: 310,
        marginTop: "0.75rem",
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 10, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis type="number" tick={{ fill: "var(--ink-muted)", fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="category"
            width={165}
            tick={{ fill: "var(--ink-secondary)", fontSize: 11 }}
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
          <Legend wrapperStyle={{ fontSize: "0.78rem" }} />
          <Bar
            dataKey="verified"
            stackId="a"
            name="Verified Official Claims"
            fill="#10B981"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="unverified"
            stackId="a"
            name="Unverified (Not Stated / Gated)"
            fill="#475569"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
