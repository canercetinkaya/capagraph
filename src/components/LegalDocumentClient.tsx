"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import jurisdictionsData from "../../config/legal_jurisdictions.json";

export type LegalDocKind = "privacy" | "terms" | "legal";

interface Props {
  kind: LegalDocKind;
}

export default function LegalDocumentClient({ kind }: Props) {
  const { dataLocale } = useLocale();
  const isTr = dataLocale === "tr";
  const policyVersion = jurisdictionsData.policyVersion;
  const jurisdictions = jurisdictionsData.jurisdictions;

  return (
    <main className="main-shell">
      <div className="v3-top-intro" style={{ marginBottom: "1rem" }}>
        <div>
          <h1 style={{ marginBottom: "0.25rem" }}>
            {kind === "privacy"
              ? isTr
                ? "Gizlilik Politikası, KVKK & Çok Bölgeli Veri Koruma"
                : "Privacy Policy, GDPR, KVKK & Multi-Jurisdiction Data Protection"
              : kind === "terms"
              ? isTr
                ? "Kullanım Koşulları & Sorumluluk Sınırı"
                : "Terms of Use & Simulation Disclaimer"
              : isTr
              ? "Yasal Uyarı, Marka Hakları & Bağımsızlık Beyanı"
              : "Legal Notice, Trademarks & Editorial Independence"}
          </h1>
          <p className="panel-subtitle" style={{ margin: 0 }}>
            {isTr
              ? `Politika Sürümü: ${policyVersion} · İşletici / Veri Sorumlusu: Capagraph (hello@capagraph.com)`
              : `Policy Version: ${policyVersion} · Operator / Data Controller: Capagraph (hello@capagraph.com)`}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/privacy" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Gizlilik & KVKK" : "Privacy"}
          </Link>
          <Link href="/terms" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Koşullar" : "Terms"}
          </Link>
          <Link href="/legal" className="v3-pill" style={{ textDecoration: "none" }}>
            {isTr ? "Marka & Yasal" : "Legal"}
          </Link>
        </div>
      </div>

      {kind === "privacy" && (
        <div style={{ display: "grid", gap: "1rem" }}>
          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "1. Veri Sorumlusu ve Kapsam" : "1. Data Controller & Scope"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Capagraph (hello@capagraph.com), platform üzerinden ilettiğiniz iletişim, Pro/Partner erken erişim ve resmi bülten abonelik verilerinin işlenmesinden sorumludur. Bu metin 6698 sayılı KVKK (madde 10), AB GDPR (madde 13–14) ve diğer desteklenen ülke mevzuatları kapsamında bilgilendirme amaçlı hazırlanmıştır."
                : "Capagraph (hello@capagraph.com) acts as Data Controller for contact, Pro/Partner early access, and official newsletter data submitted through this platform. This notice is structured under EU GDPR (Articles 13–14), Turkish KVKK (Law No. 6698 Art. 10), and applicable regional privacy laws."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "2. İşlenen Veriler, Amaçlar ve Veri Minimizasyonu" : "2. Data Processed, Purposes & Minimization"}
            </h2>
            <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.2rem", display: "grid", gap: "0.45rem", fontSize: "0.84rem" }}>
              <li>
                <strong>{isTr ? "İletişim & Pro/Partner Formları (/contact, /pro):" : "Contact & Pro/Partner Forms (/contact, /pro):"}</strong>{" "}
                {isTr
                  ? "Ad soyad, iş e-postası, şirket adı, konu ve mesaj içeriği yalnızca talebinizi yanıtlamak amacıyla işlenir. Açık onayınız olmadan hiçbir üçüncü taraf iş ortağıyla paylaşılmaz."
                  : "Full name, work email, company name, topic, and message are processed solely to respond to your request. Never shared with third-party partners without your explicit opt-in."}
              </li>
              <li>
                <strong>{isTr ? "Resmi Değişiklik Bülteni:" : "Official Change Digest Newsletter:"}</strong>{" "}
                {isTr
                  ? "Yalnızca e-posta adresi, dil tercihi ve konu seçimi saklanır. Her e-postada tek tıkla (RFC 2369 List-Unsubscribe) abonelikten çıkma bağlantısı bulunur."
                  : "Stores only email address, locale, and topic selection. Every digest includes a one-click RFC 2369 List-Unsubscribe link."}
              </li>
              <li>
                <strong>{isTr ? "Tenant CSV / Lisans Analizi:" : "Tenant CSV / License Audit:"}</strong>{" "}
                {isTr
                  ? "Kişisel veri (e-posta / UPN) içeren dosyalar tarayıcıda otomatik olarak engellenir; yalnızca anonim SKU kodları ve koltuk adetleri (SkuPartNumber, Enabled, Consumed) işlenir ve veritabanında saklanmaz."
                  : "Files containing personal data (emails / UPNs) are automatically blocked in the browser; only anonymous SKU codes and seat counts (SkuPartNumber, Enabled, Consumed) are processed transiently and never persisted."}
              </li>
              <li>
                <strong>{isTr ? "Capagraph AI Rehber (Üretken Yapay Zekâ):" : "Capagraph AI Guide (Generative AI):"}</strong>{" "}
                {isTr
                  ? "Sohbet penceresine yazdığınız sorular yanıt üretmek için Google Gemini API’ye iletilir. Lütfen sohbet alanına gizli kurumsal veri veya kişisel veri (PII) girmeyin."
                  : "Questions typed into the AI Guide are sent to the Google Gemini API to generate responses. Do not enter confidential business data or personal data (PII) into the chat."}
              </li>
            </ul>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "3. Alt İşleyiciler, Yurt Dışı Aktarım ve Saklama Süresi" : "3. Sub-Processors, Cross-Border Transfers & Retention"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Altyapı servis sağlayıcılarımız: Microsoft Azure (Container Apps & PostgreSQL), Cloudflare (DNS/WAF/CDN), Microsoft Graph (e-posta gönderimi) ve Google Gemini API (yalnızca AI Rehber kullanıldığında). İletişim talepleri talebin kapanmasından itibaren en fazla 12 ay, bülten kayıtları abonelikten çıkılana kadar saklanır. Haklarınızı kullanmak veya verilerinizin silinmesini istemek için hello@capagraph.com adresine yazabilirsiniz."
                : "Infrastructure sub-processors: Microsoft Azure (Container Apps & PostgreSQL), Cloudflare (DNS/WAF/CDN), Microsoft Graph (transactional mail), and Google Gemini API (only when using AI Guide). Contact inquiries are retained up to 12 months after resolution; newsletter emails until unsubscribed. To exercise access, correction, or deletion rights, contact hello@capagraph.com."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "4. Çok Bölgeli Mevzuat Uyum Haritası" : "4. Multi-Jurisdiction Regulatory Compliance Matrix"}
            </h2>
            <p className="panel-subtitle" style={{ marginTop: "0.25rem", marginBottom: "0.75rem" }}>
              {isTr
                ? "Capagraph, desteklenen tüm bölgelerdeki en yüksek ortak veri koruma ve AI şeffaflık standartlarını (GDPR, EU AI Act Madde 50, KVKK 6698/7499) referans alır."
                : "Capagraph is engineered to the highest common denominator across supported locales (GDPR, EU AI Act Art. 50, KVKK 6698/7499, UK GDPR, CCPA/CPRA)."}
            </p>
            <div className="v3-matrix-scroll">
              <table className="v4-subfeature-table">
                <thead>
                  <tr>
                    <th>{isTr ? "Bölge" : "Region"}</th>
                    <th>{isTr ? "Veri Koruma Mevzuatı" : "Data Protection Law"}</th>
                    <th>{isTr ? "Yurt Dışı Aktarım / Temel Kural" : "Cross-Border / Core Rule"}</th>
                    <th>{isTr ? "AI Şeffaflığı" : "AI Transparency"}</th>
                  </tr>
                </thead>
                <tbody>
                  {jurisdictions.map((j) => (
                    <tr key={j.code}>
                      <td><strong>{isTr ? j.regionTr : j.regionEn}</strong></td>
                      <td>{j.dataProtectionLaw}</td>
                      <td>{isTr ? j.crossBorderRuleTr : j.crossBorderRuleEn}</td>
                      <td>{j.aiTransparencyRule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {kind === "terms" && (
        <div style={{ display: "grid", gap: "1rem" }}>
          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "1. Bilgilendirme ve Simülasyon Niteliği (Bağlayıcı Teklif Değildir)" : "1. Indicative Simulation Only (Not a Binding Quote)"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Capagraph üzerindeki tüm lisans hesaplamaları, 3 yıllık TCO senaryoları, RFP puanlamaları, PDF/CSV/Markdown dışa aktarımları ve yönetici özetleri yalnızca kamuya açık liste fiyatları ve resmi dokümanlar baz alınarak oluşturulan teknik simülasyonlardır. Hiçbir çıktı bağlayıcı Microsoft/üretici fiyat teklifi, sözleşme garantisi veya mali/hukuki danışmanlık niteliği taşımaz. Gerçek kanal fiyatları (EA, CSP, yerel kur, özel iskontolar) yetkili iş ortaklarınızla doğrulanmalıdır."
                : "All licensing calculations, 3-year TCO scenarios, RFP scorecards, PDF/CSV/Markdown exports, and executive briefs on Capagraph are technical simulations based on public list prices and official documentation. No output constitutes a binding Microsoft/vendor price quote, procurement warranty, or legal/financial advice. Actual channel pricing (EA, CSP, regional currency, negotiated discounts) must be confirmed with your authorized partners."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "2. Yapay Zekâ ve Olasılıksal Tahmin Uyarıları (EU AI Act Madde 50)" : "2. Generative AI & Probabilistic Forecast Disclosures (EU AI Act Art. 50)"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Capagraph AI Rehber üretken yapay zekâ (Google Gemini) kullanır ve çıktılarında hata bulunabilir; karar öncesi bağlantılı resmi kaynaklardan doğrulama yapılmalıdır. TimesFM tabanlı gelecek öngörüleri (P10/P50/P90) olasılıksal istatistiksel modellerdir; duyurulmamış üretici fiyat zamlarını veya ürün değişikliklerini garanti etmez."
                : "Capagraph AI Guide uses generative AI (Google Gemini) and may produce errors; always verify against linked official sources before making purchasing decisions. TimesFM-based forecasts (P10/P50/P90) are probabilistic statistical models and do not guarantee unannounced vendor price changes or roadmap commitments."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "3. Sorumluluk Sınırı ve Kabul Edilebilir Kullanım" : "3. Limitation of Liability & Acceptable Use"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Platform “olduğu gibi” (as-is) sunulur. Yürürlükteki mevzuatın izin verdiği azami ölçüde, Capagraph simülasyon sonuçlarına dayalı dolaylı ticari zararlardan sorumlu tutulamaz. API/MCP uçlarına aşırı yük bindiren otomatik saldırılar veya kötüye kullanım yasaktır."
                : "The platform is provided “as is”. To the maximum extent permitted by applicable law, Capagraph is not liable for indirect or consequential commercial damages arising from simulation outputs. Automated abuse or rate-limit circumvention against API/MCP endpoints is prohibited."}
            </p>
          </section>
        </div>
      )}

      {kind === "legal" && (
        <div style={{ display: "grid", gap: "1rem" }}>
          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "1. Bağımsızlık ve Sıfır Sponsorlu Sıralama İlkesi" : "1. Editorial Independence & Zero Pay-to-Play"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Capagraph bağımsız bir kurumsal yetenek karşılaştırma ve lisans analiz platformudur; Microsoft Corporation veya katalogda yer alan herhangi bir güvenlik/yazılım üreticisiyle organik bağlılığı veya sponsorluğu yoktur. Hiçbir ticari ilişki matris sıralamasını, özellik skorunu veya kanıt statüsünü değiştiremez."
                : "Capagraph is an independent enterprise capability comparison and licensing analysis platform; it is not affiliated with, sponsored by, or endorsed by Microsoft Corporation or any listed software vendor. Commercial relationships never alter matrix rankings, capability scores, or evidence status."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "2. Marka Hakları (İsimsel Atıf) ve Telif Uyumluluğu" : "2. Trademarks (Nominative Fair Use) & Copyright Policy"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Microsoft, Microsoft 365, Entra, Defender, Purview, Intune ve platformda anılan tüm 3. parti ürün adları ilgili hak sahiplerinin tescilli markalarıdır ve yalnızca teknik tanımlama (isimsel atıf / nominative fair use) amacıyla kullanılır; izinsiz üçüncü taraf marka logosu kullanılmaz. Kamuya açık dokümanlardan metin kopyalanmaz; yalnızca yapılandırılmış olgusal özetler ve canlı resmi kaynak bağlantıları sunulur."
                : "Microsoft, Microsoft 365, Entra, Defender, Purview, Intune, and all third-party product names are trademarks of their respective owners, used strictly for factual identification (nominative fair use) without unauthorized third-party logos. Verbatim prose is never copied; Capagraph stores concise factual syntheses linked to live official publisher URLs."}
            </p>
          </section>

          <section className="panel" style={{ marginBottom: 0 }}>
            <h2 className="panel-title">
              {isTr ? "3. Üretici İtiraz ve Düzeltme Hakkı" : "3. Vendor Objection & Fact Correction Process"}
            </h2>
            <p className="rationale-text" style={{ marginTop: "0.45rem" }}>
              {isTr
                ? "Resmi dokümanlarla desteklenen herhangi bir eksiklik veya güncellik düzeltmesi için Trust Center itiraz kanalını (/trust) veya iletişim sayfamızı (/contact?topic=correction) kullanabilirsiniz. Doğrulanan resmi kaynaklar en kısa sürede güncellenir."
                : "If you represent a vendor or enterprise and spot an outdated or missing fact backed by live official documentation, submit an auditable correction via our Trust Center (/trust) or Contact page (/contact?topic=correction)."}
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
