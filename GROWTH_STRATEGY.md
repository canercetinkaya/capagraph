# Capagraph — Büyüme, Pazar Konumlanması, Gelir ve TimesFM Strateji Dokümanı

> **Durum:** Kalıcı Strateji Dokümanı (Living Strategy)  
> **Kapsam:** Pazar konumlanması, B2B gelir mimarisi, 2026–2027 fırsat pencereleri, dağıtım kanalları ve Google Research **TimesFM 2.5** entegrasyon yol haritası.  
> **Anayasa Uyumu:** Bu dokümandaki tüm girişimler [`AGENTS.md`](./AGENTS.md) (Sıfır Halüsinasyon, Kaynak Uyumu, FinOps) ve [`DESIGN.md`](./DESIGN.md) kurallarına tam tabidir.

---

## 1. Stratejik Kimlik ve Pazar Konumlanması

### 1.1 Pazardaki Boşluk
Kurumsal Microsoft 365 lisanslama ve güvenlik ekosistemi üç kusurlu kategoriye sıkışmış durumdadır:

| Mevcut Kategori | Örnekler | Güçlü Yön | Kritik Eksik |
| :--- | :--- | :--- | :--- |
| **Statik Lisans Şemaları** | `m365maps` vb. | Hızlı görsel referans | Rakip kıyaslaması, TCO hesabı, kanıtlı alt-özellik eşleşmesi yok |
| **Pazarlama & Yorum Siteleri** | `G2`, `Capterra`, `PeerSpot` | Yüksek SEO trafiği | Sponsorlu sıralama gürültüsü, düşük teknik derinlik, lisans kapsamı yok |
| **Klasik Analist Firmaları** | `Gartner`, `Forrester` | Üst yönetim itibarı | Yıllık $30K–$100K+ maliyet, statik PDF, canlı SKU/kanıt grafiği yok |

### 1.2 Capagraph’ın Benzersiz Konumu
> **“Kanıt Temelli, Tarafsız Kurumsal Yetenek & Lisans Karar Motoru”**  
> *(Evidence-Backed Enterprise Capability & Licensing Intelligence)*

Capagraph iki tüketici tipine aynı doğrulanmış veri katmanından hizmet verir:
1. **İnsan Karar Vericiler:** CIO, CISO, M365 Mimarı, IT Satınalma (Procurement) ve MSP / Microsoft Solutions Partner ekipleri.
2. **Kurumsal AI Ajanları:** `/api/mcp` (Model Context Protocol) üzerinden canlı, kaynaklı M365 + rakip yetenek verisi sorgulayan Claude, Copilot ve Cursor ajanları.

### 1.3 Değişmez Stratejik Kırmızı Çizgiler
- **Tarafsızlık Satılamaz:** Hiçbir üretici (vendor) veya iş ortağı ücret karşılığında karşılaştırma puanını, matris sıralamasını veya kanıt durumunu değiştiremez.
- **Sıfır Halüsinasyon:** Doğrulanmış resmi belgeler (`Trust Center`) ile olasılıksal tahminler (`TimesFM`) arayüzde ve API’de kesin çizgiyle ayrılır.
- **FinOps Disiplini:** Web uygulaması (Azure Container Apps `scale-to-zero`) hafif kalır; ağır analitik/ML işleri yalnızca çevrimdışı (offline) Python batch işlerinde çalıştırılır.

---

## 2. Gelir Mimarisi (4 Katmanlı B2B Model)

### 2.1 Neden Klasik Display Reklam (AdSense / Banner) Kullanılmaz?
Capagraph’ın hedef kitlesi milyonlarca genel tüketici değil, **yüksek bütçe yetkili niş B2B karar vericilerdir** (aylık 5.000–50.000 arası nitelikli ziyaretçi).
- Display reklam bu niş hacimde düşük gelir bırakırken, Capagraph’ın en değerli varlığı olan **kurumsal güven ve tarafsızlık** algısını doğrudan zedeler.
- Bunun yerine alıcı niyetini (intent) ve karar kalitesini paraya çeviren **4 yüksek marjlı B2B gelir katmanı** uygulanır.

### 2.2 Gelir Katmanları

| Katman | Gelir Modeli | Hedef Müşteri | Değer Önerisi | Zamanlama |
| :--- | :--- | :--- | :--- | :--- |
| **1. Partner / Intent Yönlendirme** | Nitelikli lead (CPL) veya yıllık onaylı partner slotu | Microsoft Solutions Partner’lar, LSP’ler, MSP’ler | `/planner`, `/stack` ve `/rfp` kullanan yüksek satın alma niyetli kurumlardan doğrulanmış “Teklif / Değerlendirme Al” talebi | **Faz 1 (0–3 Ay)** — En hızlı nakit akışı |
| **2. Pro & MSP SaaS (ARR)** | Aylık/yıllık koltuk veya organizasyon aboneliği | MSP’ler, sistem entegratörleri, kurumsal IT & FinOps | Beyaz etiketli (white-label) CFO/RFP PDF raporu, müşteri tenant CSV/Graph analizi, **TimesFM 3Y TCO güven bandı**, otomatik watchlist alarmları | **Faz 2 (3–6 Ay)** — Tekrarlayan gelir |
| **3. Tarafsız Vendor Doğrulama & Intent** | Yıllık üretici profili & anonim talep analitiği paketi | Katalogdaki kurumsal güvenlik/yedekleme üreticileri | Sıralamayı **değiştirmeden** resmi datasheet doğrulama portalı, ürün sayfasında resmi Demo/Trial bağlantısı ve kategori bazlı anonim talep raporu | **Faz 3 (6–12 Ay)** — Yüksek biletli B2B |
| **4. Kurumsal MCP / API Lisansı** | Ücretsiz limitli katman + ücretli API anahtarı | Büyük kurumlar, danışmanlık firmaları, SAM/FinOps araçları | Şirket içi AI ajanlarının ve otomasyonların canlı, kanıtlı M365 + rakip grafiğine SLA’lı erişimi | **Faz 4 (6–18 Ay)** — Ölçeklenebilir veri geliri |

---

## 3. 2026–2027 Fırsat Pencereleri ve Mevsimsellik

Capagraph’ın büyüme hamleleri rastgele takvimle değil, kurumsal Microsoft satınalma döngülerine göre zamanlanır:

1. **Microsoft Mali Yıl Sonu Penceresi (Nisan–Haziran):**
   - Microsoft’un mali yılı **30 Haziran**’da kapanır. Dünya genelinde EA/CSP yenilemeleri, E3 → E5 yükseltme pazarlıkları ve partner indirimleri bu çeyrekte zirve yapar.
   - *Aksiyon:* Mart başında güncel kanıt taraması + TCO/RFP rehberleri + partner yönlendirme kampanyaları hazır olmalıdır.
2. **Kurumsal Bütçe Onay Penceresi (Ekim–Aralık):**
   - Kurumlar bir sonraki yılın siber güvenlik ve lisans bütçesini kilitler.
   - *Aksiyon:* CFO brifing çıktısı, konsolidasyon (ör. 3. parti EDR/DLP yerine E5) karşılaştırmaları öne çıkarılır.
3. **“Copilot Öncesi Veri Güvenliği” Dalgası (2026–2027):**
   - Kurumların bir numaralı satınalma çıkmazı: *“Microsoft 365 Copilot açmadan önce Purview DLP/DSPM yeterli mi, yoksa Varonis / Netskope / Forcepoint / Cyera mı gerekli?”*
   - *Aksiyon:* DLP, DSPM ve EDR kategorilerinde resmi PDF datasheet kanıt kapsaması önceliklendirilir.
4. **Avrupa (EEA) Teams Unbundling & Eğitim (EDU) Nişi:**
   - Capagraph’ın halihazırda desteklediği `EEA` ve `EDU` lisans rejimleri çoğu global araçta yoktur; Avrupa kurumsal aramalarında doğrudan ayrışma sağlar.
5. **GEO (Generative Engine Optimization) & AI Ajan Keşfi:**
   - Karar vericiler artık arama motorları kadar ChatGPT, Claude ve Perplexity üzerinden ürün kıyaslıyor. Kanıtlı URL bağlantıları + `/mcp` ucu, Capagraph’ı AI yanıtlarının birincil atıf kaynağı konumuna taşır.

---

## 4. Dağıtım ve Büyüme Kanalları

### 4.1 Programatik SEO & GEO (İngilizce Global + Türkçe Bölgesel)
- **Yüksek Niyetli `/vs` Sayfaları:** `M365 E5 vs CrowdStrike Falcon`, `Microsoft Purview vs Varonis`, `Defender for Endpoint vs SentinelOne`, `Purview DLP vs Netskope`, `M365 Backup vs Veeam` gibi doğrudan satınalma aşamasındaki sorgular.
- **Rejim & Senaryo Sayfaları:** `M365 E3 vs E5 TCO Calculator`, `EEA Teams Unbundling Licensing Guide`, `M365 Education A3 vs A5`.
- **GEO Yapısal Sinyalleri:** Temiz kaynaklı özetler, güncel doğrulama tarihleri (`Trust Center`) ve açık `/mcp` dokümantasyonu.

### 4.2 Topluluk ve B2B Organik Dağıtım
- **Teknik Topluluklar:** `r/sysadmin`, `r/microsoft365`, `r/cybersecurity`, TechCommunity ve LinkedIn’de “reklam” değil **doğrulanmış veri & açık karşılaştırma çıktısı** paylaşımı (ör. *“E5 Security + Purview vs 5 ayrı güvenlik aracı: kanıtlı özellik boşlukları”*).
- **MSP & Çözüm Ortağı Ağı:** Türkiye ve EMEA bölgesindeki 20–30 orta/büyük Microsoft Solutions Partner ile doğrudan pilot görüşme (ücretsiz erken erişim → geri bildirim → beyaz etiketli Pro abonelik).

---

## 5. Google Research TimesFM 2.5 Stratejik Entegrasyonu

### 5.1 Model Seçimi ve Mimari İlkeler
- **Seçilen Çekirdek:** **TimesFM 2.5 (Apache-2.0)** — 200M parametre, 16.384 bağlam uzunluğu, **P10–P90 sürekli kantil (güven aralığı) başlığı**, XReg dış değişken (covariate) desteği ve CPU üzerinde çalışabilme (~1.5–4 GB RAM). *(TimesFM 3.0 Apache-2.0 ağırlık lisansına sahip olmadığı ve BigQuery ML odaklı olduğu için çekirdek olarak seçilmez.)*
- **Çalışma Modeli:** Next.js web container içine **asla** gömülmez. GitHub Actions üzerinde haftalık/günlük çalışan çevrimdışı Python CPU batch işi (`scripts/timesfm_forecast_worker.py`) ön-hesaplanmış JSON/PostgreSQL tahmin çıktıları üretir.
- **Soğuk Başlangıç Koruması:** `< 20–30` geçmiş veri noktası olan hiçbir seride TimesFM çıktısı gösterilmez; yeterli geçmiş birikene kadar deterministik baz çizgi sunulur.
- **Zorunlu Etiketleme:** Her tahmin grafiği ve API yanıtı açıkça `Olasılıksal Tahmin (P10 / P50 / P90)` olarak işaretlenir. Microsoft’un duyurulmamış liste fiyatı zammı veya sürpriz SKU bölünmesi gibi politika kırılmaları tahmin edilmez.

### 5.2 TimesFM’in 3 Stratejik Kullanım Alanı

1. **İç Büyüme Radarı (Pazar & SEO Zamanlaması):**
   - Cloudflare + Google Search Console + `/api/demand-signal` günlük serileri 3–6 ay biriktiğinde, önümüzdeki 90 günde hangi rakip/kategori karşılaştırmalarının talep piki yapacağını tahmin eder.
   - İçerik üretimi, yeni PDF datasheet yatırımı ve partner sponsorluk fiyatlaması bu öngörüyle yönetilir.
2. **Pro SaaS Ürününün Çekirdek Farkı (`/planner` & `/stack`):**
   - Kurumsal müşteri son 12–36 aylık M365 koltuk kullanım CSV/Graph serisini yükler.
   - TimesFM 2.5, mevcut 3Y TCO grafiğine **P10 (iyimser) – P50 (baz) – P90 (üst risk sınırı)** bütçe bandı ve XReg dış değişken (planlanan işe alım / M&A) simülasyonu ekler; atıl lisans (shelfware) ayrışmasını yenileme öncesi yakalar.
3. **Ekosistem İstihbaratı & AI Ajan Aracı (`/updates` & `/api/mcp`):**
   - Günlük `microsoft_roadmap_snapshot.json` ve `official_watchlist_snapshot.json` serilerinden kategori bazlı değişim yoğunluğu (change-velocity) trendi çıkarılır.
   - `/api/mcp` üzerinden kurumsal ajanlara `forecast_m365_seat_tco` aracı sunulur.

---

## 6. 12 Aylık Uygulama Takvimi ve KPI Çerçevesi

### Q1 (0–90 Gün) — Otorite, Kanıt Kapsaması ve İlk Talep Sinyali
- **Hedefler:**
  - Doğrulanmış resmi kanıt kapsamını `%60+` bandına sabitlemek (yüksek öncelikli EDR/DLP/DSPM PDF datasheet’leriyle).
  - En yüksek ticari niyetli 15–20 `/vs` sayfasının SEO/GEO indekslemesini tamamlamak.
  - `/planner` ve `/rfp` içine rahatsız etmeyen tek bir **“Partner Değerlendirmesi / Pro Erken Erişim”** talep sinyali eklemek.
  - PostgreSQL’de günlük zaman serisi toplama tablolarını (`demand_signals`, `roadmap_velocity`, `doc_change_rate`) devreye almak.
- **Başarı Ölçütleri (KPI):** Organik arama gösterimleri, `/vs` → `/planner` geçiş oranı, ilk 20+ doğrulanmış B2B talep/erken erişim kaydı.

### Q2 (3–6 Ay) — İlk Gelir (Partner Pilot & Pro Beta)
- **Hedefler:**
  - Türkiye ve EMEA’da 3–5 Microsoft Solutions Partner ile lead/yönlendirme pilotu başlatmak (Microsoft FY sonu Q2 penceresine yetişecek şekilde).
  - Beyaz etiketli CFO/RFP PDF raporu ve gelişmiş TCO çıktılarıyla **Capagraph Pro Beta** sürümünü MSP’lere açmak.
  - Biriken ilk 90+ günlük zaman serileriyle `scripts/timesfm_forecast_worker.py` (CPU offline batch) iç prototipini doğrulamak.
- **Başarı Ölçütleri (KPI):** İlk ücretli partner/Pro geliri, tekrar eden haftalık aktif MSP sayısı, lead → görüşme dönüşüm oranı.

### Q3 (6–9 Ay) — TimesFM 2.5 Ürünleştirme & Vendor Doğrulama
- **Hedefler:**
  - `/planner` ve `/stack` içinde **TimesFM 2.5 tabanlı 12–36 aylık koltuk & TCO P10–P90 güven bandı** özelliğini Pro paketine eklemek.
  - Katalogdaki öncelikli güvenlik/yedekleme üreticileri için **Tarafsız Vendor Doğrulama & Anonim Talep Analitiği** paketini açmak.
  - `/updates` sayfasında kategori bazlı roadmap/doküman değişim ivmesi görselleştirmesini yayına almak.
- **Başarı Ölçütleri (KPI):** Pro MRR/ARR büyümesi, ilk 3–5 doğrulanmış vendor iş ortaklığı, TimesFM tahmin kapsama doğruluğu (backtest MAE/coverage).

### Q4 (9–12 Ay) — Kurumsal MCP/API Lisanslama & Global Ölçek
- **Hedefler:**
  - `/api/mcp` için API anahtarlı kurumsal katmanı ve `forecast_m365_seat_tco` aracını yayına almak.
  - Q4 kurumsal bütçe dönemine özel yıllık *“State of M365 Capability & Consolidation”* kanıt raporunu yayımlamak (yüksek otoriteli PR/backlink kaldıraçlı).
- **Başarı Ölçütleri (KPI):** Aktif API/MCP kurumsal tüketici sayısı, yıllık tekrarlayan gelir (ARR) payının toplam gelirin `%60+`’ına ulaşması, global (EN) trafik payının `%70+`’a çıkması.

---

## 7. Yönetişim ve Risk Kontrolleri

| Risk | Önlem |
| :--- | :--- |
| **Tarafsızlık Algısının Zedelenmesi** | Gelir getiren tüm partner/vendor alanları açıkça etiketlenir; matris puanlama ve kanıt motoru ticari ilişkilerden tamamen izole çalışır. |
| **TimesFM Yanıltıcı Tahmin Riski** | `< 20–30` veri noktası engeli, zorunlu P10–P90 güven aralığı gösterimi ve “olasılıksal tahmin” uyarısı standarttır. |
| **Maliyet / Altyapı Şişmesi** | TimesFM yalnızca GitHub Actions offline CPU batch işinde çalışır; Azure Container Apps `scale-to-zero` mimarisi korunur. |
| **Müşteri Veri Gizliliği (KVKK / GDPR)** | Müşteri koltuk CSV/Graph analizleri varsayılan olarak tarayıcıda veya kalıcı depolama olmadan geçici oturumda işlenir; anonimleştirilmemiş müşteri verisi asla saklanmaz. |
