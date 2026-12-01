import { ImageResponse } from "next/og";
import { buildComparisonModelBySlug } from "@/lib/seo-comparisons";
import { computeProductCoverage } from "@/lib/seo-hubs";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CompareOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const model = buildComparisonModelBySlug(slug);

  const title = model
    ? model.metadataTitle
    : "Enterprise Software vs Microsoft 365";
  const category = model ? model.categoryLabelEn : "Capability Comparison";
  const rel = model ? model.relationshipLabelEn : "Source-Verified";
  const cov = model ? computeProductCoverage(model.competitor) : null;
  const pctBadge =
    cov && cov.verifiedCount === 0 && cov.isRestricted
      ? "Publisher Bot-Restricted"
      : `${cov?.pct ?? 0}% Verified Official Evidence (${cov?.verifiedCount ?? 0}/${cov?.inScopeCount ?? 0})`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 76px",
          background: "#F8FAFC",
          color: "#0F172A",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#0F172A",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              C
            </div>
            <span style={{ fontSize: "30px", fontWeight: 700 }}>Capagraph</span>
          </div>
          <div
            style={{
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#EFF6FF",
              border: "1px solid #BFDBFE",
              color: "#1D4ED8",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: "#0F172A",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#475569",
              lineHeight: 1.38,
            }}
          >
            Source-verified atomic capability matrix, Microsoft 365 E3/E5 &amp;
            Add-on eligibility rules, and official vendor citations.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            <div
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#ECFDF5",
                border: "1px solid #A7F3D0",
                color: "#047857",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              {pctBadge}
            </div>
            <div
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                color: "#334155",
                fontSize: "20px",
                fontWeight: 600,
              }}
            >
              {rel}
            </div>
          </div>
          <span style={{ fontSize: "20px", fontWeight: 600, color: "#2563EB" }}>
            capagraph.com
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
