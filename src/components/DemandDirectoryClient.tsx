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
      setStatusMsg("Ürün öneriniz eklendi. En çok talep edilen ürünler matrise öncelikli eklenir.");
    } else {
      setStatusMsg(data.error || "Lütfen geçerli bir HTTPS ürün adresi girin.");
    }
  }

  return (
    <section className="panel" style={{ marginTop: "1.75rem" }} aria-labelledby="upcoming-vendors-heading">
      <div className="panel-header">
        <div>
          <h2 id="upcoming-vendors-heading" className="panel-title">
            Aradığınız Ürün Listede Yok mu? Karşılaştırma İsteğinizi İletin
          </h2>
          <p className="panel-subtitle">
            Kullandığınız farklı bir yazılım varsa aşağıdan oy verebilir veya resmi adresini ekleyebilirsiniz.
          </p>
        </div>
      </div>

      <form onSubmit={requestCustomVendor} className="search-bar">
        <input
          id="req-vendor-name"
          type="text"
          className="search-input"
          placeholder="Ürün adı (örn. Fortinet FortiEDR, Trellix DLP...)"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          required
        />
        <input
          id="req-vendor-url"
          type="url"
          className="search-input"
          placeholder="https://... (Üretici web veya doküman adresi)"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          required
        />
        <button id="req-vendor-submit" type="submit" className="btn-primary">
          + Ürün Öner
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
          gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {vendors.map((v) => (
          <div key={v.id} className="delta-row">
            <div className="delta-top">
              <strong>{v.vendor}</strong>
              <span className="status-tag partial">İnceleme Sırasında</span>
            </div>
            <p className="rationale-text" style={{ marginBottom: "0.5rem" }}>
              {v.productName}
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
                  ? `Oy Verildi (${v.demandVotes})`
                  : `+1 Karşılaştırma İste (${v.demandVotes})`}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
