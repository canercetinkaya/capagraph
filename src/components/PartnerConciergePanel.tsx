"use client";

import React, { useState } from "react";
import { showToast } from "@/lib/toast";

export type ConciergeTrackId = "pro" | "partner" | "api";

type RoleId = "msp_partner" | "enterprise_it" | "security_vendor" | "ai_integrator";
type RegionId = "tr" | "eu_eea" | "global";

interface FaqItem {
  id: string;
  qTr: string;
  qEn: string;
  aTr: string;
  aEn: string;
}

const ROLES: Array<{
  id: RoleId;
  mappedTrack: ConciergeTrackId;
  labelTr: string;
  labelEn: string;
  objectivesTr: string[];
  objectivesEn: string[];
  guidanceTr: string;
  guidanceEn: string;
}> = [
  {
    id: "msp_partner",
    mappedTrack: "partner",
    labelTr: "Microsoft Partner / MSP / LSP",
    labelEn: "Microsoft Partner / MSP / LSP",
    objectivesTr: [
      "Müşterilere beyaz etiketli (white-label) CFO & RFP PDF raporu sunmak",
      "EA / CSP yenileme ve konsolidasyon değerlendirme yönlendirmesi almak",
      "Çok kiracılı (multi-tenant) lisans optimizasyonu & Pro pilotuna katılmak",
    ],
    objectivesEn: [
      "Deliver white-label CFO & RFP PDF briefs to enterprise clients",
      "Receive impartial EA / CSP renewal & consolidation evaluation referrals",
      "Join the multi-tenant licensing optimization & Pro MSP pilot",
    ],
    guidanceTr:
      "MSP ve Microsoft Solutions Partner ekipleri için Pro (white-label PDF, TCO iskonto simülasyonu) ve Onaylı Partner değerlendirme ağı erken erişimde aktiftir. Tüm ticari koşullar ve pilot kapsamı hello@capagraph.com üzerinden birebir netleştirilir.",
    guidanceEn:
      "For MSPs and Microsoft Solutions Partners, Capagraph Pro (white-label PDFs, custom EA/CSP discount simulation) and our Verified Partner evaluation pilot are open for early access. Commercial terms and pilot scope are finalized directly via hello@capagraph.com.",
  },
  {
    id: "enterprise_it",
    mappedTrack: "pro",
    labelTr: "Kurumsal BT / CISO / Satınalma",
    labelEn: "Enterprise IT / CISO / Procurement",
    objectivesTr: [
      "M365 E3 → E5 geçişi veya 3. parti EDR/DLP konsolidasyon değerlendirmesi",
      "İhale (RFP) şartnamesi & resmi kanıtlı aday puanlama brifingi",
      "Kurum içi FinOps / TimesFM 3Y bütçe tahmini erken erişimi",
    ],
    objectivesEn: [
      "M365 E3 → E5 upgrade or 3rd-party EDR/DLP consolidation review",
      "RFP requirements scorecard & source-verified executive brief",
      "Internal FinOps & TimesFM 3-year budget forecast early access",
    ],
    guidanceTr:
      "Kurumsal ekipler için planlayıcı, TCO ve RFP çıktıları bağımsız ve kanıt temellidir. Özel iskontolarınız ve kurum adınız yalnızca tarayıcınızda işlenir; yalnızca açık rıza verdiğinizde onaylı iş ortağı değerlendirmesi paylaşılır.",
    guidanceEn:
      "For enterprise teams, planner, TCO, and RFP outputs are independent and evidence-backed. Custom discounts and company names stay strictly in your browser; partner introductions happen only with your explicit opt-in.",
  },
  {
    id: "security_vendor",
    mappedTrack: "api",
    labelTr: "Güvenlik / Yedekleme Üreticisi (Vendor)",
    labelEn: "Security / Backup Vendor",
    objectivesTr: [
      "Resmi 2025–2026 PDF datasheet & doküman doğrulaması göndermek",
      "Tarafsız Vendor Profili & anonim kategori talep (intent) analitiği",
      "Katalogdaki eksik/güncel olmayan özellik kanıtını düzeltmek",
    ],
    objectivesEn: [
      "Submit official 2025–2026 PDF datasheets & documentation for verification",
      "Neutral Vendor Profile & anonymized category demand (intent) analytics",
      "Correct an outdated or unverified capability claim with official proof",
    ],
    guidanceTr:
      "Üreticiler için temel ilkemiz değişmez: hiçbir ticari anlaşma matris sıralamasını veya yetenek skorunu değiştirmez. Ancak resmi 12 aylık güncel PDF/HTML doküman doğrulaması ve anonim kategori talep raporları pilot kapsamındadır.",
    guidanceEn:
      "Our editorial rule for vendors is absolute: commercial agreements never alter matrix rankings or capability scores. Official PDF/HTML datasheet verification (12-month freshness policy) and anonymized category demand analytics are open in pilot.",
  },
  {
    id: "ai_integrator",
    mappedTrack: "api",
    labelTr: "Kurumsal AI / MCP / FinOps Entegratörü",
    labelEn: "Enterprise AI / MCP / FinOps Integrator",
    objectivesTr: [
      "Şirket içi Claude / Copilot Studio ajanları için yüksek limitli /api/mcp erişimi",
      "Canlı M365 620 SKU + 80 rakip kanıt grafiği API entegrasyonu",
      "TimesFM tabanlı forecast_m365_seat_tco kurumsal araç pilotu",
    ],
    objectivesEn: [
      "Higher-throughput /api/mcp access for internal Claude / Copilot Studio agents",
      "Live M365 620-SKU + 80-vendor verified capability graph API integration",
      "TimesFM-backed forecast_m365_seat_tco enterprise tool pilot",
    ],
    guidanceTr:
      "Kurumsal MCP ve API erişimi ücretsiz genel katmana ek olarak API anahtarlı, SLA’lı kurumsal katman olarak planlanmaktadır. Kullanım hacminizi ve hedef ajan mimarinizi iletmeniz yeterlidir.",
    guidanceEn:
      "Enterprise MCP/API access extends our public endpoint with API-keyed, SLA-backed tiers. Share your expected query volume and target agent stack to join the pilot.",
  },
];

const REGIONS: Array<{ id: RegionId; labelTr: string; labelEn: string }> = [
  { id: "tr", labelTr: "Türkiye", labelEn: "Türkiye" },
  { id: "eu_eea", labelTr: "Avrupa (AB / EEA & UK)", labelEn: "Europe (EU / EEA & UK)" },
  { id: "global", labelTr: "ABD & Global", labelEn: "US & Global" },
];

const COMMERCIAL_FAQS: FaqItem[] = [
  {
    id: "ranking",
    qTr: "Partner veya üretici olarak sıralamayı etkileyebilir miyiz?",
    qEn: "Can partners or vendors influence rankings?",
    aTr: "Hayır. Capagraph’ta sponsorlu sıralama veya puan değişikliği kesinlikle yoktur. Tüm özellik durumları yalnızca canlı resmi üretici dokümanları ve 12 aylık güncel PDF datasheet’lerle belirlenir.",
    aEn: "No. Capagraph strictly forbids pay-to-play rankings or score adjustments. Every capability status is determined solely by live official publisher documentation and 12-month-fresh PDF datasheets.",
  },
  {
    id: "pricing",
    qTr: "Pro / Partner pilot fiyatlandırması ve sözleşme süreci nasıl?",
    qEn: "How do Pro / Partner pilot pricing and contracts work?",
    aTr: "Pilot ve erken erişim koşulları kurum ölçeği, bölge ve kullanım kapsamına göre hello@capagraph.com üzerinden doğrudan netleştirilir. Bu asistan bağlayıcı fiyat veya SLA taahhüdü vermez.",
    aEn: "Pilot and early-access terms are tailored by organization scale, region, and scope directly via hello@capagraph.com. This assistant does not issue binding pricing or SLA commitments.",
  },
  {
    id: "privacy",
    qTr: "Müşteri iskontosu veya CSV verisi sunucuda saklanır mı?",
    qEn: "Are client discounts or tenant CSVs stored on your servers?",
    aTr: "Hayır. EA/CSP iskonto yüzdesi, özel 3. parti birim fiyatları ve white-label PDF başlıkları yalnızca tarayıcınızda işlenir; CSV analizinde e-posta/UPN içeren kişisel veriler tarayıcıda engellenir.",
    aEn: "No. EA/CSP discount percentages, custom 3rd-party unit prices, and white-label PDF headers stay locally in your browser; tenant CSV audits block emails/UPNs locally before processing.",
  },
];

interface Props {
  isTr: boolean;
  onApplyBrief: (payload: { track: ConciergeTrackId; briefText: string }) => void;
}

export default function PartnerConciergePanel({ isTr, onApplyBrief }: Props) {
  const [roleId, setRoleId] = useState<RoleId>("msp_partner");
  const [regionId, setRegionId] = useState<RegionId>("tr");
  const [objectiveIdx, setObjectiveIdx] = useState<number>(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>("ranking");

  const activeRole = ROLES.find((r) => r.id === roleId) ?? ROLES[0];
  const activeRegion = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
  const objectives = isTr ? activeRole.objectivesTr : activeRole.objectivesEn;
  const safeObjIdx = objectiveIdx < objectives.length ? objectiveIdx : 0;
  const selectedObjective = objectives[safeObjIdx];

  function handleTransferToForm() {
    const briefLines = isTr
      ? [
          `Rol: ${activeRole.labelTr}`,
          `Bölge: ${activeRegion.labelTr}`,
          `Öncelikli Hedef: ${selectedObjective}`,
          `Not: Pilot kapsamı ve işbirliği adımları için görüşme talep ediyoruz.`,
        ]
      : [
          `Role: ${activeRole.labelEn}`,
          `Region: ${activeRegion.labelEn}`,
          `Primary Objective: ${selectedObjective}`,
          `Note: We would like to discuss pilot scope and collaboration next steps.`,
        ];

    onApplyBrief({
      track: activeRole.mappedTrack,
      briefText: briefLines.join("\n"),
    });
    showToast(
      isTr
        ? "İşbirliği özeti aşağıdaki başvuru formuna aktarıldı."
        : "Collaboration brief transferred to the request form below.",
      "success"
    );
  }

  return (
    <section
      className="panel"
      aria-label={isTr ? "Etkileşimli Partner & İşbirliği Rehberi" : "Interactive Partner & Collaboration Concierge"}
      style={{ marginBottom: "1.15rem" }}
    >
      <div className="panel-header" style={{ marginBottom: "0.75rem" }}>
        <div>
          <span
            style={{
              fontSize: "0.68rem",
              fontWeight: 700,
              letterSpacing: "0.04em",
              color: "var(--accent-primary)",
            }}
          >
            {isTr
              ? "ETKİLEŞİMLİ İŞBİRLİĞİ REHBERİ · DETERMINİSTİK & SIFIR HALÜSİNASYON"
              : "INTERACTIVE COLLABORATION CONCIERGE · DETERMINISTIC & ZERO-HALLUCINATION"}
          </span>
          <h2 className="panel-title" style={{ marginTop: "0.2rem" }}>
            {isTr
              ? "3 Adımda İşbirliği Kapsamını Netleştirin & Özeti İletin"
              : "Scope Your Partnership in 3 Steps & Send a Structured Brief"}
          </h2>
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.85rem" }}>
        {/* Step 1: Role */}
        <div>
          <div style={{ fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.4rem", color: "var(--ink-primary)" }}>
            {isTr ? "1. Kurum / Rolünüz" : "1. Your Role / Organization"}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`v3-pill ${roleId === r.id ? "active" : ""}`}
                onClick={() => {
                  setRoleId(r.id);
                  setObjectiveIdx(0);
                }}
              >
                {isTr ? r.labelTr : r.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Region */}
        <div>
          <div style={{ fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.4rem", color: "var(--ink-primary)" }}>
            {isTr ? "2. Hedef Bölge" : "2. Target Region"}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {REGIONS.map((reg) => (
              <button
                key={reg.id}
                type="button"
                className={`v3-pill ${regionId === reg.id ? "active" : ""}`}
                onClick={() => setRegionId(reg.id)}
              >
                {isTr ? reg.labelTr : reg.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Objective */}
        <div>
          <div style={{ fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.4rem", color: "var(--ink-primary)" }}>
            {isTr ? "3. Öncelikli İşbirliği Hedefi" : "3. Primary Collaboration Objective"}
          </div>
          <div style={{ display: "grid", gap: "0.35rem" }}>
            {objectives.map((obj, idx) => (
              <label
                key={obj}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.45rem 0.65rem",
                  borderRadius: "6px",
                  border: `1px solid ${safeObjIdx === idx ? "var(--accent-primary)" : "var(--border-subtle)"}`,
                  background: safeObjIdx === idx ? "var(--bg-subtle)" : "transparent",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="concierge-objective"
                  checked={safeObjIdx === idx}
                  onChange={() => setObjectiveIdx(idx)}
                />
                <span>{obj}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Approved Guidance Response + Transfer CTA */}
        <div
          style={{
            padding: "0.75rem 0.85rem",
            borderRadius: "var(--radius-md)",
            background: "var(--bg-subtle)",
            border: "1px solid var(--border-subtle)",
            display: "grid",
            gap: "0.6rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.82rem", lineHeight: 1.5, color: "var(--ink-primary)" }}>
            {isTr ? activeRole.guidanceTr : activeRole.guidanceEn}
          </p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
              {isTr
                ? "Bağlayıcı fiyat/sözleşme taahhüdü vermez; özeti aşağıda onayınızla hello@capagraph.com’a hazırlar."
                : "Issues no binding price/contract quotes; prepares your structured brief below for hello@capagraph.com."}
            </span>
            <button
              type="button"
              className="btn-primary"
              onClick={handleTransferToForm}
            >
              {isTr ? "Özeti Başvuru Formuna Aktar ↓" : "Transfer Brief to Request Form ↓"}
            </button>
          </div>
        </div>

        {/* Quick Commercial FAQ Chips */}
        <div>
          <div style={{ fontSize: "0.74rem", fontWeight: 700, marginBottom: "0.4rem", color: "var(--ink-muted)" }}>
            {isTr ? "Sık Sorulan Ticari & Tarafsızlık Soruları" : "Common Commercial & Neutrality Questions"}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
            {COMMERCIAL_FAQS.map((faq) => (
              <button
                key={faq.id}
                type="button"
                className={`v3-pill ${openFaqId === faq.id ? "active" : ""}`}
                onClick={() => setOpenFaqId(openFaqId === faq.id ? null : faq.id)}
              >
                {isTr ? faq.qTr : faq.qEn}
              </button>
            ))}
          </div>
          {openFaqId && (
            <div
              style={{
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-subtle)",
                fontSize: "0.8rem",
                lineHeight: 1.5,
                color: "var(--ink-secondary, var(--ink-primary))",
              }}
            >
              {(() => {
                const item = COMMERCIAL_FAQS.find((f) => f.id === openFaqId);
                return item ? (isTr ? item.aTr : item.aEn) : null;
              })()}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
