import { ImageResponse } from "next/og";

export const alt = "Capagraph — Enterprise Capability Graph & Microsoft 365 Licensing Reference";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "#F8FAFC",
          color: "#0F172A",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <svg
            width="84"
            height="84"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="64" height="64" rx="14" fill="#FFFFFF" />
            <rect
              x="1.5"
              y="1.5"
              width="61"
              height="61"
              rx="12.5"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <line
              x1="26"
              y1="14"
              x2="26"
              y2="50"
              stroke="#2563EB"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="14"
              y1="32"
              x2="49"
              y2="21.5"
              stroke="#2563EB"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="14"
              y1="32"
              x2="49"
              y2="42.5"
              stroke="#2563EB"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <polyline
              points="49,21.5 26,14 14,32 26,50 49,42.5"
              stroke="#0F172A"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="26" cy="14" r="5.5" fill="#0F172A" />
            <circle cx="14" cy="32" r="5.8" fill="#0F172A" />
            <circle cx="26" cy="50" r="5.5" fill="#0F172A" />
            <circle cx="49" cy="21.5" r="5.8" fill="#2563EB" />
            <circle cx="49" cy="42.5" r="5.8" fill="#2563EB" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "52px",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                color: "#0F172A",
              }}
            >
              Capagraph
            </span>
            <span
              style={{
                fontSize: "20px",
                fontWeight: 600,
                color: "#2563EB",
              }}
            >
              capagraph.com
            </span>
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "48px",
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.025em",
              color: "#0F172A",
              maxWidth: "980px",
            }}
          >
            Enterprise Capability Graph &amp; Microsoft 365 Licensing Reference
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#475569",
              lineHeight: 1.4,
              maxWidth: "920px",
            }}
          >
            Source-verified capability matrix, 54 official Add-on SKUs, 620 Microsoft
            Service Plan mappings, and 80 enterprise vendor comparisons.
          </div>
        </div>

        {/* Bottom Proof Pills */}
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          {[
            "223 Atomic Capabilities",
            "620 Official SKUs",
            "54 Add-on Rules",
            "80 Enterprise Vendors",
          ].map((pill) => (
            <div
              key={pill}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                fontSize: "19px",
                fontWeight: 600,
                color: "#0F172A",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
