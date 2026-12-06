"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { SITE_URL } from "@/lib/seo-hubs";
import { showToast } from "@/lib/toast";

type ClientTab = "claude-code" | "claude" | "codex" | "grok" | "cursor" | "vscode" | "curl";

const MCP_ENDPOINT = `${SITE_URL}/api/mcp`;

const CONFIG_SNIPPETS: Record<ClientTab, { label: string; filename: string; code: string }> = {
  "claude-code": {
    label: "Claude Code",
    filename: "terminal (claude-code)",
    code: `claude mcp add --transport http capagraph ${MCP_ENDPOINT}`,
  },
  claude: {
    label: "Claude Desktop",
    filename: "claude_desktop_config.json",
    code: JSON.stringify(
      {
        mcpServers: {
          capagraph: {
            command: "npx",
            args: ["-y", "mcp-remote", MCP_ENDPOINT],
          },
        },
      },
      null,
      2
    ),
  },
  codex: {
    label: "OpenAI Codex",
    filename: "~/.codex/config.toml",
    code: `[mcp_servers.capagraph]\nurl = "${MCP_ENDPOINT}"`,
  },
  grok: {
    label: "Grok Build / Grok Bot",
    filename: ".grok/mcp.json",
    code: JSON.stringify(
      {
        mcpServers: {
          capagraph: {
            url: MCP_ENDPOINT,
          },
        },
      },
      null,
      2
    ),
  },
  cursor: {
    label: "Cursor",
    filename: ".cursor/mcp.json",
    code: JSON.stringify(
      {
        mcpServers: {
          capagraph: {
            url: MCP_ENDPOINT,
          },
        },
      },
      null,
      2
    ),
  },
  vscode: {
    label: "VS Code / Copilot",
    filename: ".vscode/mcp.json",
    code: JSON.stringify(
      {
        servers: {
          capagraph: {
            type: "http",
            url: MCP_ENDPOINT,
          },
        },
      },
      null,
      2
    ),
  },
  curl: {
    label: "HTTP JSON-RPC (curl)",
    filename: "terminal",
    code: `curl -s -X POST ${MCP_ENDPOINT} \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
  },
};

export default function McpSetupClient() {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";

  const [tab, setTab] = useState<ClientTab>("claude-code");
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [liveOutput, setLiveOutput] = useState<string | null>(null);

  const activeSnippet = CONFIG_SNIPPETS[tab];

  const copyConfig = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopied(true);
      showToast(
        isTr
          ? `${activeSnippet.label} MCP yapılandırması kopyalandı`
          : `${activeSnippet.label} MCP config copied`
      );
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const runLiveToolsList = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const json = await res.json();
      setLiveOutput(JSON.stringify(json, null, 2));
    } catch {
      setLiveOutput(
        JSON.stringify(
          { error: isTr ? "Canlı MCP isteği başarısız oldu." : "Live MCP request failed." },
          null,
          2
        )
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <main className="page-shell" style={{ maxWidth: "1080px", margin: "0 auto", padding: "1.5rem 1rem 3rem" }}>
      <section className="panel" style={{ padding: "1.35rem", marginBottom: "1.2rem" }}>
        <div style={{ fontSize: "0.74rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent-primary)" }}>
          Model Context Protocol (MCP) · JSON-RPC 2.0
        </div>
        <h1 style={{ margin: "0.3rem 0 0.5rem" }}>
          {isTr
            ? "Capagraph MCP Sunucusunu 10 Saniyede Bağlayın"
            : "Connect Capagraph MCP Server in 10 Seconds"}
        </h1>
        <p style={{ margin: "0 0 1rem", color: "var(--ink-secondary)", maxWidth: "740px" }}>
          {isTr
            ? `Claude Code, Claude Desktop, OpenAI Codex, Grok Build, Cursor veya VS Code üzerinden ${COMPETITOR_PRODUCTS.length} kurumsal ürün, ${ALL_SUB_FEATURES.length} atomik yetenek, 620 resmi Microsoft SKU ve 54 Add-on kuralını sıfır halüsinasyonla doğrudan sorgulayın.`
            : `Query ${COMPETITOR_PRODUCTS.length} enterprise products, ${ALL_SUB_FEATURES.length} atomic capabilities, 620 official Microsoft SKUs, and 54 Add-on rules directly from Claude Code, Claude Desktop, OpenAI Codex, Grok Build, Cursor, or VS Code with zero hallucination.`}
        </p>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <a href="/agents.txt" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            /agents.txt ↗
          </a>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            /llms.txt ↗
          </a>
          <a href="/feed.xml" target="_blank" rel="noopener noreferrer" className="v3-pill" style={{ textDecoration: "none" }}>
            RSS / Teams Feed (/feed.xml) ↗
          </a>
          <Link href="/" className="v3-pill" style={{ textDecoration: "none" }}>
            ← {isTr ? "Yetenek Matrisine Dön" : "Back to Capability Matrix"}
          </Link>
        </div>
      </section>

      <section className="panel" style={{ padding: "1.25rem", marginBottom: "1.2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {(Object.keys(CONFIG_SNIPPETS) as ClientTab[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`v3-pill ${tab === k ? "active" : ""}`}
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setTab(k);
                  setCopied(false);
                }}
              >
                {CONFIG_SNIPPETS[k].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="v3-pill active"
            style={{ cursor: "pointer" }}
            onClick={copyConfig}
          >
            {copied
              ? isTr
                ? "✓ Kopyalandı"
                : "✓ Copied"
              : isTr
              ? "Yapılandırmayı Kopyala"
              : "Copy Config"}
          </button>
        </div>

        <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)", marginBottom: "0.35rem", fontFamily: "var(--font-mono), monospace" }}>
          {activeSnippet.filename}
        </div>
        <pre
          style={{
            margin: 0,
            padding: "0.95rem",
            borderRadius: "10px",
            background: "var(--bg-subtle)",
            border: "1px solid var(--border-subtle)",
            color: "var(--ink-primary)",
            fontSize: "0.8rem",
            overflowX: "auto",
            lineHeight: 1.5,
          }}
        >
          <code>{activeSnippet.code}</code>
        </pre>
      </section>

      <section className="panel" style={{ padding: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
          <div>
            <h2 style={{ margin: "0 0 0.2rem", fontSize: "1.02rem" }}>
              {isTr ? "Canlı MCP Araç Testi (tools/list)" : "Live MCP Tool Tester (tools/list)"}
            </h2>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
              {isTr
                ? "Sunucunun anlık olarak sunduğu MCP araçlarını tarayıcıdan tek tıkla doğrulayın."
                : "Verify the live tools exposed by the Capagraph MCP server directly from your browser."}
            </p>
          </div>
          <button
            type="button"
            className="v3-pill active"
            style={{ cursor: "pointer" }}
            disabled={testing}
            onClick={runLiveToolsList}
          >
            {testing
              ? isTr
                ? "Sorgulanıyor..."
                : "Testing..."
              : isTr
              ? "Canlı Test Et (POST /api/mcp)"
              : "Run Live Test (POST /api/mcp)"}
          </button>
        </div>

        {liveOutput && (
          <pre
            style={{
              margin: 0,
              maxHeight: "340px",
              overflow: "auto",
              padding: "0.9rem",
              borderRadius: "10px",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-subtle)",
              color: "var(--ink-primary)",
              fontSize: "0.76rem",
              lineHeight: 1.45,
            }}
          >
            <code>{liveOutput}</code>
          </pre>
        )}
      </section>
    </main>
  );
}
