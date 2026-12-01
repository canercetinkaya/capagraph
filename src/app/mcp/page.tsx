import React from "react";
import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import McpSetupClient from "@/components/McpSetupClient";
import { COMPETITOR_PRODUCTS } from "@/data/catalog";
import { ALL_SUB_FEATURES } from "@/data/subfeatures";
import { SITE_URL } from "@/lib/seo-hubs";

export const metadata: Metadata = {
  title: "MCP Server Setup — Connect Claude, Cursor & VS Code to Capagraph",
  description: `Connect Claude Desktop, Cursor, VS Code, or enterprise AI agents to Capagraph's live MCP JSON-RPC 2.0 server (${COMPETITOR_PRODUCTS.length} vendors, ${ALL_SUB_FEATURES.length} atomic capabilities, 620 official M365 SKUs).`,
  alternates: { canonical: "/mcp" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/mcp`,
    title: "Capagraph MCP Server Setup — 1-Click AI Agent Integration",
    description: `Query ${COMPETITOR_PRODUCTS.length} enterprise vendors and ${ALL_SUB_FEATURES.length} Microsoft 365 atomic capabilities from your AI IDE or assistant.`,
  },
};

export default function McpPage() {
  return (
    <div>
      <SiteNav active="updates" />
      <McpSetupClient />
    </div>
  );
}
