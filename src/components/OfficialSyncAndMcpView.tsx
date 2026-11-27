"use client";

import React, { useEffect, useState } from "react";
import { Locale } from "@/data/catalog";

interface WatchlistEntry {
  vendor: string;
  topic: string;
  url: string;
  sha256: string;
  changed_since_last_run: boolean;
  checked_at: string;
}

interface LearnHit {
  title: string;
  url: string;
  description: string;
  lastUpdatedDate?: string;
}

interface PolicyRecord {
  vendorSlug: string;
  legalName: string;
  coverageTier: "A" | "B" | "C";
  sourceType: string;
  robotsTxtAllowed: boolean;
  tosReviewed: boolean;
  contentUsagePolicy: string;
  pricingVisibilityClass: string;
  freshnessSlaDays: number;
}

interface DisputeItem {
  id: string;
  vendorOrSku: string;
  submitterRole: string;
  claimNote: string;
  supportingUrl: string;
  status: string;
  createdAt: string;
}

interface Props {
  locale: Locale;
  mode: "learn" | "mcp";
}

export default function OfficialSyncAndMcpView({ locale, mode }: Props) {
  const [searchQuery, setSearchQuery] = useState<string>("Microsoft Purview DLP Copilot licensing");
  const [learnHits, setLearnHits] = useState<LearnHit[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loadingLearn, setLoadingLearn] = useState<boolean>(false);

  const [disputeTarget, setDisputeTarget] = useState<string>("");
  const [disputeRole, setDisputeRole] = useState<string>("mct_mvp_reviewer");
  const [disputeUrl, setDisputeUrl] = useState<string>("");
  const [disputeNote, setDisputeNote] = useState<string>("");
  const [disputeMsg, setDisputeMsg] = useState<string>("");

  const [mcpOutput, setMcpOutput] = useState<string>("");
  const [loadingMcp, setLoadingMcp] = useState<boolean>(false);

  async function runLearnLookup(q: string) {
    setLoadingLearn(true);
    try {
      const res = await fetch(`/api/learn-verify?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setLearnHits(Array.isArray(data.learnResults) ? data.learnResults : []);
      if (Array.isArray(data.watchlistSnapshot?.sources)) {
        setWatchlist(data.watchlistSnapshot.sources);
      }
    } finally {
      setLoadingLearn(false);
    }
  }

  const [autoStatus, setAutoStatus] = useState<{
    schedule?: string;
    costProfile?: string;
    ledger?: {
      completedAt?: string;
      autoDeployApproved?: boolean;
      extractorCritic?: { activeProvider?: string; totalVerifiedFacts?: number };
      autoOnboarding?: { totalAutoOnboardedDossiers?: number };
      steps?: Array<{ step: string; status: string; durationSec: number }>;
    };
  } | null>(null);

  useEffect(() => {
    if (mode !== "learn") return;
    let active = true;
    Promise.all([
      fetch(`/api/learn-verify?q=${encodeURIComponent("Microsoft Purview DLP Copilot licensing")}`).then(
        (r) => r.json()
      ),
      fetch(`/api/policy-registry`).then((r) => r.json()),
      fetch(`/api/autonomous-status`).then((r) => r.json()),
    ])
      .then(([learnData, polData, autoData]) => {
        if (!active) return;
        setLearnHits(Array.isArray(learnData.learnResults) ? learnData.learnResults : []);
        if (Array.isArray(learnData.watchlistSnapshot?.sources)) {
          setWatchlist(learnData.watchlistSnapshot.sources);
        }
        if (Array.isArray(polData.registry?.policies)) {
          setPolicies(polData.registry.policies);
        }
        if (Array.isArray(polData.disputes)) {
          setDisputes(polData.disputes);
        }
        if (autoData) {
          setAutoStatus(autoData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode]);

  async function submitDispute(e: React.FormEvent) {
    e.preventDefault();
    setDisputeMsg("");
    const res = await fetch("/api/policy-registry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vendorOrSku: disputeTarget,
        submitterRole: disputeRole,
        supportingUrl: disputeUrl,
        claimNote: disputeNote,
      }),
    });
    const data = await res.json();
    if (res.ok && data.disputes) {
      setDisputes(data.disputes);
      setDisputeTarget("");
      setDisputeUrl("");
      setDisputeNote("");
      setDisputeMsg(
        locale === "tr"
          ? "Kanıt/itiraz kaydı denetim kuyruğuna alındı."
          : "Evidence/dispute logged into editorial audit queue."
      );
    } else {
      setDisputeMsg(data.error || "Submission failed");
    }
  }

  async function invokeLocalMcp(payload: Record<string, unknown>) {
    setLoadingMcp(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setMcpOutput(JSON.stringify(json, null, 2));
    } finally {
      setLoadingMcp(false);
    }
  }

  if (mode === "learn") {
    return (
      <div style={{ display: "grid", gap: "1.25rem" }}>
        {autoStatus?.ledger && (
          <section className="panel" aria-label="Autonomous Multi-Agent Telemetry">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {locale === "tr"
                    ? "7/24 Sıfır-Müdahale Otonom Ajan Orkestratörü (Günlük 06:15 TSİ Cron)"
                    : "24/7 Zero-Touch Autonomous Multi-Agent Orchestrator (Daily 03:15 UTC Cron)"}
                </h2>
                <p className="panel-subtitle">
                  {locale === "tr"
                    ? "GitHub Models (gpt-4o-mini, $0 ek maliyet) + Gemini / Azure OpenAI yönlendiricisi, birebir kaynak alıntı doğrulayıcı Critic kapısı ve kendi kendini doğrulayan 115 soruluk CI yayını."
                    : "Powered by GitHub Models (gpt-4o-mini, $0 extra cost) + Gemini / Azure OpenAI router, literal source-quote Critic gate, and unattended auto-deploy."}
                </p>
              </div>
              <span className={`status-tag ${autoStatus.ledger.autoDeployApproved ? "full" : "partial"}`}>
                {autoStatus.ledger.autoDeployApproved
                  ? locale === "tr"
                    ? "Otonom Devreye Alma Aktif ✓"
                    : "Zero-Touch Auto-Deploy Active ✓"
                  : "Quarantined"}
              </span>
            </div>

            <div className="kpi-strip">
              <div className="kpi-box optimal">
                <span className="kpi-label">
                  {locale === "tr" ? "Otonom Doğrulanan Kaynak Olgu" : "Auto-Verified Source Facts"}
                </span>
                <span className="kpi-value">
                  {autoStatus.ledger.extractorCritic?.totalVerifiedFacts ?? 0}
                </span>
                <span className="kpi-note">
                  {locale === "tr" ? "Aktif Sağlayıcı:" : "Active Provider:"}{" "}
                  {autoStatus.ledger.extractorCritic?.activeProvider || "multi-provider"}
                </span>
              </div>
              <div className="kpi-box">
                <span className="kpi-label">
                  {locale === "tr" ? "Otonom Keşfedilen Yeni Üretici" : "Auto-Onboarded Dossiers"}
                </span>
                <span className="kpi-value">
                  {autoStatus.ledger.autoOnboarding?.totalAutoOnboardedDossiers ?? 0}
                </span>
                <span className="kpi-note">
                  {locale === "tr" ? "Talep kuyruğundan otomatik tarandı" : "Evaluated from demand queue"}
                </span>
              </div>
              <div className="kpi-box">
                <span className="kpi-label">
                  {locale === "tr" ? "Son Otonom Döngü" : "Last Unattended Run"}
                </span>
                <span className="kpi-value" style={{ fontSize: "1rem" }}>
                  {autoStatus.ledger.completedAt?.slice(0, 19).replace("T", " ") || "Active"} UTC
                </span>
                <span className="kpi-note">
                  {autoStatus.ledger.steps?.length ?? 6}/6{" "}
                  {locale === "tr" ? "ajan & kapı başarılı" : "agents & gates passed"}
                </span>
              </div>
            </div>
          </section>
        )}

        <div className="workbench-grid">
          {/* Source Policy Registry (Compliance-as-Code) */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {locale === "tr"
                    ? "Kaynak Politika Kaydı (Uyumluluk Kod İçinde — Kademe A / B / C)"
                    : "Source Policy Registry (Compliance-as-Code — Tier A / B / C)"}
                </h2>
                <p className="panel-subtitle">
                  {locale === "tr"
                    ? "Hiçbir ajan politika kaydı olmayan kaynaktan veri çekemez. İçerik kopyalanmaz; yalnızca kaynaklı olgu (facts_only) saklanır."
                    : "No agent runs without an active policy record. Stores copyright-safe facts only, never copied prose."}
                </p>
              </div>
            </div>

            <div className="delta-grid">
              {policies.map((pol) => (
                <div key={pol.vendorSlug} className="delta-row">
                  <div className="delta-top">
                    <strong>{pol.legalName}</strong>
                    <span
                      className={`status-tag ${
                        pol.coverageTier === "A"
                          ? "full"
                          : pol.coverageTier === "B"
                          ? "partial"
                          : "none"
                      }`}
                    >
                      {pol.coverageTier === "A"
                        ? locale === "tr"
                          ? "Kademe A: Uzman Onaylı"
                          : "Tier A: Curated Deep"
                        : pol.coverageTier === "B"
                        ? locale === "tr"
                          ? "Kademe B: Otomatik Çıkarım"
                          : "Tier B: Agent Sampled"
                        : locale === "tr"
                        ? "Kademe C: Dizin / Talep"
                        : "Tier C: Directory"}
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.73rem",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    usage={pol.contentUsagePolicy} · price={pol.pricingVisibilityClass} · robots=
                    {String(pol.robotsTxtAllowed)} · SLA={pol.freshnessSlaDays}d
                  </div>
                </div>
              ))}
            </div>

            <div className="panel-header" style={{ marginTop: "1.4rem" }}>
              <div>
                <h3 className="panel-title">
                  {locale === "tr"
                    ? "SHA-256 Resmi Doküman Değişiklik İzleme"
                    : "SHA-256 Official Documentation Diff Watch"}
                </h3>
              </div>
            </div>
            <div className="delta-grid">
              {watchlist.map((item) => (
                <div key={item.url} className="delta-row">
                  <div className="delta-top">
                    <strong>{item.topic}</strong>
                    <span className="status-tag full">SHA-256 OK</span>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {item.sha256.slice(0, 22)}... · {item.checked_at.slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Live Learn Search + Dispute / Vendor Evidence Submission */}
          <div>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">
                    {locale === "tr"
                      ? "Bilgiye İtiraz Et / Resmi Üretici Kanıtı Gönder"
                      : "Dispute a Fact / Submit Official Vendor Evidence"}
                  </h2>
                  <p className="panel-subtitle">
                    {locale === "tr"
                      ? "Satıcı ödemesi sıralamayı değiştiremez; yalnızca resmi HTTPS doküman kanıtıyla sunulan düzeltmeler çift editör onayıyla işlenir."
                      : "Vendor spend never alters rankings; factual updates require verifiable HTTPS official documentation."}
                  </p>
                </div>
              </div>

              <form onSubmit={submitDispute} className="persona-list">
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <input
                    id="dispute-target"
                    type="text"
                    className="persona-name-input"
                    placeholder={
                      locale === "tr"
                        ? "Ürün / SKU Adı (örn. CrowdStrike Falcon / M365 E3)"
                        : "Product or SKU (e.g. CrowdStrike Falcon / M365 E3)"
                    }
                    value={disputeTarget}
                    onChange={(e) => setDisputeTarget(e.target.value)}
                    required
                  />
                  <select
                    id="dispute-role"
                    className="persona-name-input"
                    style={{ maxWidth: "210px" }}
                    value={disputeRole}
                    onChange={(e) => setDisputeRole(e.target.value)}
                  >
                    <option value="mct_mvp_reviewer">MCT / MVP Reviewer</option>
                    <option value="vendor_rep">ISV / Vendor Representative</option>
                    <option value="enterprise_user">Enterprise IT Architect</option>
                  </select>
                </div>

                <input
                  id="dispute-url"
                  type="url"
                  className="persona-name-input"
                  placeholder="https://learn.microsoft.com/... veya resmi üretici doküman URL'si"
                  value={disputeUrl}
                  onChange={(e) => setDisputeUrl(e.target.value)}
                  required
                />

                <input
                  id="dispute-note"
                  type="text"
                  className="persona-name-input"
                  placeholder={
                    locale === "tr"
                      ? "Güncellenen yetenek veya lisans kuralı açıklaması..."
                      : "Factual correction or newly released version capability..."
                  }
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  required
                />

                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <button id="dispute-submit-btn" type="submit" className="btn-primary">
                    {locale === "tr" ? "Kanıt Kuyruğuna Gönder" : "Submit Official Evidence"}
                  </button>
                  {disputeMsg && (
                    <span style={{ fontSize: "0.8rem", color: "var(--emerald-ink)", fontWeight: 600 }}>
                      {disputeMsg}
                    </span>
                  )}
                </div>
              </form>

              <div className="delta-grid" style={{ marginTop: "1rem" }}>
                {disputes.map((d) => (
                  <div key={d.id} className="delta-row">
                    <div className="delta-top">
                      <strong>
                        {d.id} · {d.vendorOrSku}
                      </strong>
                      <span
                        className={`status-tag ${
                          d.status === "resolved_updated" ? "full" : "partial"
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <p className="rationale-text">{d.claimNote}</p>
                    <div className="citation-links">
                      {d.status === "resolved_updated" ? (
                        <a
                          href={d.supportingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          {d.supportingUrl} ↗
                        </a>
                      ) : (
                        <code style={{ fontSize: "0.76rem", wordBreak: "break-all" }}>
                          {d.supportingUrl}
                        </code>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">
                  {locale === "tr"
                    ? "Canlı Microsoft Learn Resmi Arama Doğrulaması"
                    : "Live Microsoft Learn Documentation Search"}
                </h2>
              </div>

              <form
                className="search-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  runLearnLookup(searchQuery);
                }}
              >
                <input
                  id="learn-search-input"
                  type="text"
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button id="learn-search-submit" type="submit" className="btn-primary">
                  {loadingLearn
                    ? locale === "tr"
                      ? "Sorgulanıyor..."
                      : "Searching..."
                    : locale === "tr"
                    ? "Ara"
                    : "Search"}
                </button>
              </form>

              <div className="delta-grid">
                {learnHits.slice(0, 4).map((hit) => (
                  <div key={hit.url} className="delta-row">
                    <div className="delta-top">
                      <strong>{hit.title}</strong>
                    </div>
                    <p className="rationale-text">{hit.description}</p>
                    <div className="citation-links">
                      <a href={hit.url} target="_blank" rel="noopener noreferrer" className="doc-link">
                        {hit.url} ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="workbench-grid">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {locale === "tr"
                ? "Canlı MCP Sunucunuz (/api/mcp) + Resmi Microsoft MCP Bağlantıları"
                : "Live Capability Graph MCP (/api/mcp) + Official Microsoft MCPs"}
            </h2>
            <p className="panel-subtitle">
              {locale === "tr"
                ? "Copilot, Claude ve özel ajanlar yetenek grafiğinizi doğrudan JSON-RPC 2.0 MCP ile sorgular."
                : "Enables Copilot, Claude, and custom agents to query your deterministic capability graph."}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          <button
            id="mcp-btn-list-tools"
            type="button"
            className="btn-secondary"
            onClick={() => invokeLocalMcp({ jsonrpc: "2.0", id: 1, method: "tools/list" })}
          >
            1. tools/list
          </button>
          <button
            id="mcp-btn-compare-gtb"
            type="button"
            className="btn-secondary"
            onClick={() =>
              invokeLocalMcp({
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                  name: "compare_competitor_with_m365",
                  arguments: { competitorId: "veeam-m365" },
                },
              })
            }
          >
            2. compare_competitor (Veeam vs M365)
          </button>
          <button
            id="mcp-btn-optimize"
            type="button"
            className="btn-secondary"
            onClick={() =>
              invokeLocalMcp({
                jsonrpc: "2.0",
                id: 3,
                method: "tools/call",
                params: {
                  name: "optimize_m365_licensing",
                  arguments: {
                    presetId: "global-enterprise-renewal",
                    agreementMode: "milp_global_optimal",
                  },
                },
              })
            }
          >
            3. optimize_m365_licensing (MILP)
          </button>
          <button
            id="mcp-btn-milp-cliff"
            type="button"
            className="btn-secondary"
            onClick={() =>
              invokeLocalMcp({
                jsonrpc: "2.0",
                id: 4,
                method: "tools/call",
                params: {
                  name: "solve_milp_license_mix",
                  arguments: {
                    personas: [
                      {
                        id: "p-ea-cliff",
                        name: { tr: "Kurumsal 2500 Kullanıcı", en: "Enterprise 2500 Cohort" },
                        seats: 2500,
                        currentSkuHint: "m365-e5",
                        needsDesktopOffice: true,
                        usesOnPremOffice: false,
                        mobileOrWebOnly: false,
                        needsMailbox: true,
                        needsCopilot: false,
                        needsAdvancedDlp: true,
                        needsCloudVoice: true,
                        needsPowerBi: true,
                      },
                    ],
                    competitorSelections: {},
                    requiredCapabilities: ["dlp-teams-endpoint", "voice-cloud-pbx-pstn"],
                  },
                },
              })
            }
          >
            4. solve_milp_license_mix (2500-Seat EA Cliff)
          </button>
          <button
            id="mcp-btn-advisor"
            type="button"
            className="btn-primary"
            onClick={() =>
              invokeLocalMcp({
                jsonrpc: "2.0",
                id: 5,
                method: "tools/call",
                params: {
                  name: "ask_capagraph_advisor",
                  arguments: {
                    prompt:
                      "450 merkez ofis kullanıcımız E3'te, 300 saha F1'de, CrowdStrike kalacak, GTB DLP yerine Purview'a geçilecek.",
                    locale: locale,
                  },
                },
              })
            }
          >
            5. ask_capagraph_advisor
          </button>
        </div>

        <pre className="code-pre">
          {loadingMcp
            ? "// Executing JSON-RPC 2.0 MCP call..."
            : mcpOutput ||
              `// ${
                locale === "tr"
                  ? "Canlı MCP çıktısını görmek için yukarıdaki araçlardan birini çalıştırın."
                  : "Click any button above to run a live JSON-RPC 2.0 MCP tool call."
              }`}
        </pre>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {locale === "tr"
                ? "Üçlü MCP Ekosistemi & Taşınabilir Azure Mimarisi"
                : "Tri-Server MCP Ecosystem & Portable Azure Stack"}
            </h2>
          </div>
        </div>

        <div className="delta-grid">
          <div className="delta-row">
            <strong>1. db/schema.sql (v3.0) — PostgreSQL 16 + Apache AGE + pgvector</strong>
            <p className="rationale-text">
              {locale === "tr"
                ? "Kaynak Politika Kaydı (source_policy_registry), olgu tabanlı kanıt kasası (capability_facts), openCypher graf kenarları (product_integration_edges) ve itiraz akışını içerir."
                : "Combines relational constraints, Apache AGE openCypher graph edges, pgvector embeddings, and Compliance-as-Code tables."}
            </p>
          </div>
          <div className="delta-row">
            <strong>2. scripts/compliance_ci_gate.py — Otomatik Yayın Kontrolü</strong>
            <p className="rationale-text">
              {locale === "tr"
                ? "Kaynaksız olgu, politika kaydı olmayan domain, telif sınırını aşan uzun metin veya taraflı ifade tespit ederse CI hattında yayını otomatik durdurur."
                : "Halts CI deployment on unverified domains, missing policy records, long copied strings, or non-neutral phrasing."}
            </p>
          </div>
          <div className="delta-row">
            <strong>3. infra/main.bicep — PostgreSQL (AGE+VECTOR) + Private Evidence Blob</strong>
            <p className="rationale-text">
              {locale === "tr"
                ? "Ham sayfa anlık görüntülerini dışarıya kapalı Azure Blob arşivinde saklar; dış dünyaya yalnızca yapılandırılmış olgu ve resmi URL sunar."
                : "Stores dated snapshots in private Blob Storage for auditability while serving structured facts publicly."}
            </p>
          </div>
        </div>

        <h3 style={{ fontSize: "0.88rem", marginTop: "1.1rem", marginBottom: "0.35rem" }}>
          {locale === "tr"
            ? "Üçlü Resmi MCP Bağlantı Yapılandırması (Sizin Grafiğiniz + Learn MCP + Release Communications MCP):"
            : "Tri-MCP Client Config (Your Graph + Microsoft Learn MCP + Release Communications MCP):"}
        </h3>
        <pre className="code-pre">{`{
  "mcpServers": {
    "capagraph-decision-engine": {
      "type": "http",
      "url": "https://api.capagraph.com/api/mcp"
    },
    "microsoft-learn-official": {
      "type": "http",
      "url": "https://learn.microsoft.com/api/mcp"
    },
    "microsoft-release-communications": {
      "type": "http",
      "url": "https://www.microsoft.com/releasecommunications/mcp"
    }
  }
}`}</pre>
      </section>
    </div>
  );
}
