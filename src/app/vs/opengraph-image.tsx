import { ImageResponse } from "next/og";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";

export const alt = "Capagraph Head-to-Head Multi-Vendor Comparison Studio (VS)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function VsOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #090D16 0%, #0F172A 55%, #172554 100%)",
          color: "#F8FAFC",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "5px",
                background: "#3B82F6",
              }}
            />
            <span style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              CAPAGRAPH
            </span>
          </div>
          <div
            style={{
              fontSize: "18px",
              fontWeight: 700,
              padding: "8px 18px",
              borderRadius: "999px",
              background: "rgba(59, 130, 246, 0.2)",
              border: "1px solid rgba(147, 197, 253, 0.4)",
              color: "#93C5FD",
            }}
          >
            HEAD-TO-HEAD STUDIO (/VS)
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "980px",
            }}
          >
            Compare 2–3 Enterprise Security Vendors Side-by-Side with Microsoft 365
          </div>
          <div style={{ fontSize: "24px", color: "#CBD5E1", maxWidth: "900px" }}>
            {`Source-verified official citations across ${COMPETITOR_PRODUCTS.length} vendors and ${ALL_SUB_FEATURES.length} atomic capabilities. Zero guesswork.`}
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "CrowdStrike vs SentinelOne vs M365",
            "Proofpoint vs Mimecast",
            "Forcepoint vs Cyera DSPM",
            "Veeam vs Rubrik Backup",
          ].map((chip) => (
            <div
              key={chip}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                fontSize: "18px",
                fontWeight: 600,
                color: "#E2E8F0",
              }}
            >
              {chip}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
