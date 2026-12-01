import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import TrustCoverageChart, { type CategoryCoverageDatum } from "@/components/TrustCoverageChart";
import { CATEGORY_LABELS, COMPETITOR_PRODUCTS, type CapabilityCategory } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import {
  getProductFeatureEvidence,
  getProductSourceStatus,
  isProductFeatureInScope,
} from "@/lib/product-feature-evidence";
import { SITE_URL } from "@/lib/seo-hubs";

export const metadata: Metadata = {
  title: "Data Transparency, Verification Methodology & Trust Center",
  description: `Live verification telemetry, zero-hallucination policy, robots.txt compliance, and source-citation methodology powering Capagraph across ${COMPETITOR_PRODUCTS.length} enterprise vendors and ${ALL_SUB_FEATURES.length} atomic capabilities.`,
  alternates: { canonical: "/trust" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/trust`,
    title: "Capagraph Trust Center — Verification Methodology & Live Telemetry",
    description: "How Capagraph verifies official vendor documentation with zero hallucination and 100% publisher compliance.",
  },
};

export default function TrustPage() {
  let inScopeCells = 0;
  let fullCount = 0;
  let partialCount = 0;
  let noneCount = 0;
  let openSources = 0;
  let restrictedSources = 0;
  const catStats = new Map<CapabilityCategory, { verified: number; unverified: number }>();

  for (const comp of COMPETITOR_PRODUCTS) {
    const st = getProductSourceStatus(comp.id);
    if (st?.isPublisherRestricted) restrictedSources++;
    else openSources++;

    const bucket = catStats.get(comp.category) ?? { verified: 0, unverified: 0 };

    for (const sf of ALL_SUB_FEATURES) {
      const ev = getProductFeatureEvidence(comp.id, sf.ontologyId);
      if (isProductFeatureInScope(comp.id, sf.ontologyId) || ev.level !== "unverified") {
        inScopeCells++;
        if (ev.level === "full") {
          fullCount++;
          bucket.verified++;
        } else if (ev.level === "partial") {
          partialCount++;
          bucket.verified++;
        } else if (ev.level === "none") {
          noneCount++;
          bucket.verified++;
        } else {
          bucket.unverified++;
        }
      }
    }
    catStats.set(comp.category, bucket);
  }

  const categoryChartData: CategoryCoverageDatum[] = (
    Object.keys(CATEGORY_LABELS) as CapabilityCategory[]
  ).map((cat) => {
    const b = catStats.get(cat) ?? { verified: 0, unverified: 0 };
    return {
      category: CATEGORY_LABELS[cat].en.split("(")[0].trim(),
      verified: b.verified,
      unverified: b.unverified,
    };
  });

  const verifiedTotal = fullCount + partialCount + noneCount;
  const verifiedPct = inScopeCells > 0 ? Math.round((verifiedTotal / inScopeCells) * 100) : 0;

  return (
    <div>
      <SiteNav active="updates" />
      <main className="page-shell" style={{ maxWidth: "1080px", margin: "0 auto", padding: "1.5rem 1rem 3rem" }}>
        <section className="panel" style={{ padding: "1.35rem", marginBottom: "1.15rem" }}>
          <div style={{ fontSize: "0.74rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--emerald-ink)" }}>
            Capagraph Trust Center · Live Verification Telemetry
          </div>
          <h1 style={{ margin: "0.25rem 0 0.5rem" }}>
            Data Transparency, Verification Methodology &amp; Zero-Hallucination Policy
          </h1>
          <p style={{ margin: "0 0 1rem", color: "var(--ink-secondary)", maxWidth: "760px" }}>
            Every capability claim on Capagraph is grounded in live, publisher-accessible official vendor HTTPS documentation or Microsoft&apos;s official licensing catalogs. When a vendor does not state a specific atomic feature publicly, Capagraph explicitly marks it unverified rather than guessing.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.75rem" }}>
            {[
              { label: "Enterprise Products", value: String(COMPETITOR_PRODUCTS.length), sub: "100% domain-scoped" },
              { label: "Atomic Capabilities", value: String(ALL_SUB_FEATURES.length), sub: "100% ontology-bound" },
              { label: "Verified Official Claims", value: String(verifiedTotal), sub: `${verifiedPct}% of ${inScopeCells} in-scope cells` },
              { label: "Open Publisher Sources", value: `${openSources}/${COMPETITOR_PRODUCTS.length}`, sub: `${restrictedSources} bot-restricted honored` },
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  padding: "0.85rem",
                  borderRadius: "10px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--ink-muted)" }}>{k.label}</div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800, margin: "0.15rem 0" }}>{k.value}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--ink-secondary)" }}>{k.sub}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel" style={{ padding: "1.25rem", marginBottom: "1.15rem" }}>
          <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.02rem" }}>
            Live Verified Coverage by Category (10 Enterprise Domains)
          </h2>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
            In-scope official capability claims verified vs unverified across all {COMPETITOR_PRODUCTS.length} tracked products.
          </p>
          <TrustCoverageChart data={categoryChartData} />
        </section>

        <section className="panel" style={{ padding: "1.25rem", marginBottom: "1.15rem" }}>
          <h2 style={{ margin: "0 0 0.65rem", fontSize: "1.02rem" }}>4 Core Governance Guarantees</h2>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--ink-secondary)", lineHeight: 1.65, fontSize: "0.86rem" }}>
            <li>
              <strong>Zero-Hallucination Rule:</strong> Silence in a vendor&apos;s public datasheet is never treated as &quot;included&quot; or &quot;excluded&quot;. Only explicit official statements pass our Dual-Critic verification gate.
            </li>
            <li>
              <strong>100% Publisher &amp; robots.txt Compliance:</strong> Automated checks strictly respect publisher <code>robots.txt</code>, polite per-host rate limits, and RFC 9110 <code>Retry-After</code> headers—never bypassing WAFs, logins, or CAPTCHAs.
            </li>
            <li>
              <strong>Domain-Exact Scope Boundaries:</strong> Each of the {COMPETITOR_PRODUCTS.length} products is evaluated strictly against its relevant security/productivity domain (e.g., EDR tools are never penalized for lacking Teams Phone or Power BI).
            </li>
            <li>
              <strong>CI-Enforced Integrity Gates:</strong> Every commit passes automated compliance, 100% scope coverage, 100% ontology binding, and mathematical MILP verification before deployment.
            </li>
          </ul>
        </section>

        <section className="panel" style={{ padding: "1.25rem" }}>
          <h2 style={{ margin: "0 0 0.55rem", fontSize: "1.02rem" }}>Machine-Readable Protocols &amp; Vendor Verification</h2>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link href="/mcp" className="v3-pill active" style={{ textDecoration: "none" }}>
              1-Click MCP Setup (/mcp) →
            </Link>
            <a href="/agents.txt" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
              /agents.txt ↗
            </a>
            <a href="/feed.xml" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
              RSS / Teams Feed (/feed.xml) ↗
            </a>
            <a href="/api/policy-registry" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
              Source Policy Registry JSON ↗
            </a>
            <Link href="/contact" className="v3-pill" style={{ textDecoration: "none" }}>
              Vendor Self-Verification / Dispute →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
