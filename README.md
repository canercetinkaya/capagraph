# Capagraph (`capagraph.com`) — Enterprise Capability Graph & Licensing Decision Engine

**Capagraph**, kurumların mevcut yazılım yatırımlarını (*Slack, Zoom, Veeam, Jamf, TeamViewer, DocuSign, Tableau, CrowdStrike, Okta, GTB DLP, Trend Micro vb.*) ve çalışan profillerini dikkate alarak; **yalnızca kaynak doğrulamalı olgular (source-verified facts)** üzerinden en doğru Microsoft 365 ve kurumsal yazılım mimarisini çıkaran bağımsız karar zekâsı platformudur.

> **Bağımsızlık İlkesi:** Capagraph bağımsızdır; Microsoft Corporation veya listelenen üreticilerle bağlantılı değildir. Satıcı ödemeleri sıralamayı veya yetenek eşlemesini değiştiremez.

---

## Faz 0 Kurulan Çekirdek Bileşenler

1. **Capagraph Yetenek Ontolojisi v1 (`db/ontology_v1.json` & `scripts/build_ontology_v1.py`):**
   - 12 kurumsal yazılım alanı, 30 alt kategori ve 237 kanonik graf düğümü (*500+ üreticiye kod değiştirmeden ölçeklenmeye hazır*).
2. **620 Resmi SKU, 796 Alt Servis Planı (GUID) & 2.401 Canlı Roadmap (`scripts/ingest_microsoft_official_catalog.py`):**
   - Resmi Microsoft CSV ve Release Communications API verilerini milisaniyelik sorgu için indeksler.
3. **4 Aşamalı Çoklu-Ajan & Uyumluluk Hattı (`scripts/capagraph_agent_pipeline.py` & `scripts/compliance_ci_gate.py`):**
   - **Kaynak Politika Kaydı (`config/vendor_registry.json`)** + canlı `robots.txt` kontrolü + dışarıya kapalı kanıt arşivi (`.internal_evidence_vault/` / Azure Blob) + birebir metin kopyalamayı engelleyen **Copyright Similarity Guard**.
4. **Taşınabilir Azure Mimarisi (`infra/main.bicep` & `db/schema.sql`):**
   - **Azure Database for PostgreSQL Flexible Server (`Apache AGE` + `pgvector`)** + **Private Evidence Blob Storage** + **Web / API / MCP Sunucusu (`/api/mcp`)**.

---

## Komutlar

```bash
npm install
npm run build:ontology     # 12 alanlı Capagraph Ontoloji v1 ağacını (237 düğüm) üretir
npm run sync:ms-skus       # 620 resmi SKU/GUID ve 2.401 Roadmap kaydını çeker
npm run run:agents         # 4 aşamalı ajan çıkarım ve telif kalkanı hattını test eder
npm run check:compliance   # Uyumluluk Kod İçinde (25 satıcı politikası, 88 resmi link) CI kapısı
npm run test:accuracy      # 105 soruluk Faz 0 doğruluk testini çalıştırır (%95+ eşiği)
npm run seed:postgres      # DATABASE_URL tanımlıysa Azure PostgreSQL (AGE+pgvector) veritabanını besler
npm run dev                # Geliştirme sunucusunu başlatır
```
