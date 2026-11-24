"use client";

import React, { useEffect, useState } from "react";

interface DirectoryVendor {
  id: string;
  vendor: string;
  productName: string;
  domain: string;
  tier: "B" | "C";
  officialUrl: string;
  demandVotes: number;
}

export default function DemandDirectoryClient() {
  const [vendors, setVendors] = useState<DirectoryVendor[]>([]);
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [customName, setCustomName] = useState<string>("");
  const [customUrl, setCustomUrl] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");

  useEffect(() => {
    let active = true;
    fetch("/api/demand-signal")
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.vendors)) {
          setVendors(data.vendors);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function voteVendor(vendorId: string) {
    if (votedIds[vendorId]) return;
    const res = await fetch("/api/demand-signal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.vendors)) {
      setVendors(data.vendors);
      setVotedIds((prev) => ({ ...prev, [vendorId]: true }));
    }
  }

  async function requestCustomVendor(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const res = await fetch("/api/demand-signal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customVendorName: customName,
        customVendorUrl: customUrl,
      }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.vendors)) {
      setVendors(data.vendors);
      setCustomName("");
      setCustomUrl("");
      setStatusMsg("Üretici Kademe C -> A doğrulama kuyruğuna eklendi (+1 Talep Sinyali).");
    } else {
      setStatusMsg(data.error || "Geçerli bir HTTPS resmi adres girin.");
    }
  }

  return (
    <section className="panel" style={{ marginTop: "1.75rem" }} aria-labelledby="tier-bc-heading">
      <div className="panel-header">
        <div>
          <h2 id="tier-bc-heading" className="panel-title">
            Kademe B & C Dizin — Talep Sinyali İle Önceliklendirilen Üreticiler
          </h2>
          <p className="panel-subtitle">
            En çok oy/talep alan ürünler ajan hattı ve uzman (MCT/MVP) editör kurulunda otomatik olarak Kademe A (Derin Karşılaştırma) sırasının en üstüne çıkar.
          </p>
        </div>
      </div>

      <form onSubmit={requestCustomVendor} className="search-bar">
        <input
          id="req-vendor-name"
          type="text"
          className="search-input"
          placeholder="Listede olmayan üretici adı (örn. Fortinet FortiEDR, Saviynt...)"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          required
        />
        <input
          id="req-vendor-url"
          type="url"
          className="search-input"
          placeholder="https://... (Resmi üretici doküman veya ürün adresi)"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          required
        />
        <button id="req-vendor-submit" type="submit" className="btn-primary">
          + Kuyruğa Ekle
        </button>
      </form>

      {statusMsg && (
        <div className="callout emerald" style={{ marginBottom: "1rem", marginTop: 0 }}>
          {statusMsg}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {vendors.map((v) => (
          <div key={v.id} className="delta-row">
            <div className="delta-top">
              <strong>{v.vendor}</strong>
              <span className={`status-tag ${v.tier === "B" ? "partial" : "none"}`}>
                Kademe {v.tier}
              </span>
            </div>
            <p className="rationale-text" style={{ marginBottom: "0.5rem" }}>
              {v.productName} · <span style={{ color: "var(--ink-muted)" }}>{v.domain}</span>
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <a href={v.officialUrl} target="_blank" rel="noopener noreferrer" className="doc-link">
                Resmi Site ↗
              </a>
              <button
                id={`vote-${v.id}`}
                type="button"
                className={`btn-secondary ${votedIds[v.id] ? "active" : ""}`}
                onClick={() => voteVendor(v.id)}
              >
                {votedIds[v.id]
                  ? `Talep Edildi (${v.demandVotes})`
                  : `Derin Analiz İste (${v.demandVotes})`}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
