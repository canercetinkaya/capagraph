# Doğrulanmış resmî kanıt denetimi

3 Aralık 2026 · Ana dal başlangıç revizyonu `1fb1754`

## Ölçüm

`python3 scripts/audit_evidence_coverage.py --format markdown` ürün tablosunu, `--format json` makinece okunabilir çıktıyı verir. Betik pay ve paydayı `/trust` ile aynı TypeScript kapsam ve kanıt seçicileriyle hesaplar. `full`, `partial` ve açıkça belgelenmiş `none` birer karardır. Kaynakların çeliştiği ve yalnızca ilgili bilgi bulunduğu satırlar doğrulanmamış sayılır.

Başlangıç **644/1.426 (%45,2)**, değişikliklerle yerel sonuç **617/1.424 (%43,3)**. İki yeni kısmî karar eklendi. Kapsamdan iki SharePoint yönetim hücresi çıkarıldı. PDF yeniden taramasında 21 URL’ye bağlı 49 kanıt kaydından 27’si 12 ayı geçmiş belgeye, 9’u denetim sırasında otomatik erişimi engellenen kaynağa ve 9’u metin özeti değişmiş belgeye bağlıydı. Bu 45 kayıt çıkarıldı. Aynı karar için farklı kaynak bulunabildiğinden net etki 27 karar kaybı.

## 782 başlangıç boşluğunun dağılımı

| Kod | Hücre | Denetimde kullanılan sinyal |
| --- | ---: | --- |
| A | 2 | Netskope ve Forcepoint için ürünün kapsamına eklenmiş SharePoint yönetim özelliği. |
| B | 0 | Ürün düzeyindeki seçili kaynak durumunda bot kısıtı yok. SentinelOne’un teknik ürün sayfası canlı kontrolde 429 döndü. |
| C | 221 | Katalog girişinin yanında depoda bir teknik doküman adayı var. Adayın her hücreyi kapsadığı bilinmiyor. |
| D | 0 | Karantina kayıtları özellik kimliği taşımıyor. 22 `claim-not-verified` kaydında Critic öncesi 23, Critic’te 46 incelemenin 17’si reddedildi. Bu sayılar yalnızca karantinaya giren belgeleri kapsıyor. |
| E | 79 | Keşif kaydı bulunmayan ürün hücreleri. Aynı üründe doğrudan bağlı PDF veya HTML kanıtı bulunabilir. |
| U | 480 | Eldeki kayıtlar hücreye özgü kök nedeni ayırmaya yetmiyor. |

Birden çok sinyal varsa öncelik A, D, B, C, E, U. Başlangıç keşif kaydında 11 ürün sıfır dokümanla görünüyor. SentinelOne’un bu revizyonda 8 keşif girdisi var. Bu girdilerden paket özelliği doğrulanmış bir satır çıkmadığı için ürün 0/31. [SentinelOne SEC bildirimi](https://www.sec.gov/Archives/edgar/data/1583708/000158370826000020/s-20260131.htm)

## İlk PoC paketi

| Ürün | Önce | Sonra | Canlı kaynak denetimi |
| --- | ---: | ---: | --- |
| netskope-one-sse | 12/40 | 2/39 | Netskope’un teknik kılavuzu yazdırma kontrolünü doğruladı. Nisan 2026 tarihli PDF erişilebilir. Değişen metin özeti eski iddiaların yeniden incelemeye girmesini gerektiriyor. [Kılavuz](https://docs.netskope.com/en/epdlpcontrol) |
| forcepoint-dlp | 13/45 | 13/44 | Endpoint kılavuzu ve 21 Nisan 2026 tarihli On-Prem DLP PDF’i Watcher’dan geçti ve kaynak listesine girdi. [PDF](https://www.forcepoint.com/sites/default/files/2026-05/datasheet-fp-dlp-on-prem-en.pdf) |
| crowdstrike-falcon | 8/31 | 3/31 | Insight XDR HTML’i erişilebilir. Kayıtlı 2025 PDF’leri 12 ayı geçti. [Ürün belgesi](https://www.crowdstrike.com/en-us/platform/endpoint-security/falcon-insight-xdr/) |
| sentinelone-singularity | 0/31 | 0/31 | Complete ürün sayfası 429 döndü. SEC bildirimi okunuyor, ancak Complete katmanı için hücreye özgü karar henüz yok. [SEC bildirimi](https://www.sec.gov/Archives/edgar/data/1583708/000158370826000020/s-20260131.htm) |
| proofpoint-core-email | 17/19 | 17/19 | Ürün sayfası erişilebilir. Auto-Pull adayı aynı çıkarılmış metni döndürdü. Bağımsız teknik kanıt sayılmadı. [Ürün sayfası](https://www.proofpoint.com/us/products/email-protection) |
| mimecast-email-sec | 8/19 | 9/19 | API dağıtımında teslim sonrası tehdit giderme kısmi doğrulandı. Diğer dağıtım biçimleri ayrıca incelenir. [Dağıtım kılavuzu](https://mimecastsupport.zendesk.com/hc/en-us/articles/48988235562003-Email-Security-API-Choosing-Email-Security-Deployment-Option-MX-Record-Based-or-API-Based-Deployment) |
| veeam-m365 | 5/8 | 5/8 | SaaS ürünü için Data Cloud kullanıcı kılavuzu bağlandı. Self-managed Veeam Backup for Microsoft 365 özellikleri SaaS paketine aktarılmadı. [Data Cloud kılavuzu](https://helpcenter.veeam.com/docs/vdc/userguide/m365_dashboard.html) |
| rubrik-m365-backup | 3/8 | 3/8 | Microsoft 365 Backup Storage kapsamı ve toplu kurtarma kılavuzu canlı okunuyor. Ürünün teknik giriş noktası zaten bağlı. [Toplu kurtarma](https://docs.rubrik.com/en-us/saas/m365_backup_storage/mass_recovery_m365_b_s.html) |

Çıkarılan iki hücre SharePoint’in kendi kuruluş çapındaki arama ve Microsoft 365 Copilot keşfedilebilirlik ayarını temsil ediyor. Üçüncü taraf DLP, AI istem denetimi ve aşırı paylaşım kontrolleri kapsamda kaldı. [Microsoft SharePoint yönetim belgesi](https://learn.microsoft.com/en-us/sharepoint/restricted-content-discovery)

## Dürüst tavan ve sıra

1. **Faz 1 · %45 canlı başlangıç, %43,3 sıkılaştırılmış taban → %50–55 senaryo bandı.** Güncel 1.424 payda üzerinde 712–784 karar gerekir. Sıkılaştırılmış tabandan 95–167 net karar, yeniden doğrulanan PDF’ler ve teknik kaynak adaylarından gelmeli. Kaynak sayısı karar sayısı yerine kullanılmaz.
2. **Faz 2 · %50–55 → %60–70 senaryo bandı.** Ürün ve sürüme özgü derin kılavuzları keşfet, izole satın alma koşullarını açıkça ayır, yalnızca belgelenmiş kapsam hatalarını düzelt. Sabit paydada 855–997 karar gerekir. Gerçekleşen payda düzeltmeleri ayrı yayımlanır.
3. **Faz 3 · %30–40 koşullu kalan dilim.** Bu dilimdeki portal zorunluluğu şu anda sayısallaştırılamıyor. Kapalı ürün/paket belgeleri için üreticinin doğrulanabilir, güncel ve paylaşımına izin verilmiş beyanı gerekir. Çelişki ve yokluğu kanıtlanmamış destek durumu açık kalır. %100 tavanını ancak tüm kapsam içi hücreler için destek veya açık dışlama kanıtı belirleyebilir.

Bu bantlar karar sayısı senaryolarıdır. Kaynak tükenmesi, güncel doküman erişimi ve Critic kabul oranı ölçülmeden tahmin doğrulanmış sayılmaz. Bir sonraki gerçek ajan koşusunda yaşlanan kaynakların yenilenme oranı, yeni kararlar ve kaybedilen kararlar aynı paydada ölçülür.

## İkinci dalga · 3 Aralık 2026

Ölçüm `70af6e9` ana dalını ikinci dalga çalışma kopyasıyla karşılaştırır. Payda **1.424** hücrede sabit kaldı.

| Ölçüm | Önce | Sonra |
| --- | ---: | ---: |
| Doğrulanmış karar | 617 | 627 |
| Doğrulanmış kapsam | %43,3 | %44,0 |
| A · Belgelenmiş kapsam hatası | 0 | 0 |
| B · En az bir kaynağında gerçek bot kısıtı gözlenen ürünlerin doğrulanmamış hücreleri | 0 | 93 |
| C · Pazarlama girişinin yanında teknik aday bulunan hücreler | 228 | 110 |
| D · Özellik kimliğine bağlanabilen karantina | 0 | 0 |
| E · Keşif kaydı olmayan ürün hücreleri | 86 | 0 |
| U · Eldeki sinyallerle açıklanamayan hücreler | 493 | 594 |
| Keşif kaydı sıfır ürün | 11 | 0 |

B sütunu ürün düzeyinde bir erişim sinyalidir. Bir ürünün engellenen bir URL’sinin olması, her açık hücrenin o kaynakla kapanacağı anlamına gelmez. Kod, taranması ertelenen adresin son ölçümünü korur ve erişim düzeldiğinde engeli kaldırır. D sütunu yeni koşularda yalnızca geçerli özellik kimliği ile bağlanan gerçek reddi sayar. Eski karantina dosyasında modelin aday kimlikleri saklanmadığı için ikinci dalgada da D sıfırdır. Critic erişim hatası, bir iddia reddi olarak sayılmaz.

Watcher **62** resmî URL üzerinde çalıştırıldı. **44** adres okunabildi. **40** adres **27** ürünün keşif kuyruğuna doğrulanmış başlangıç kaynağı olarak eklendi. Taze Check Point Email ve Zscaler PDF’leri öncelikli belge listesine alındı. SentinelOne Complete 429 döndürdü. Cisco’nun denenen teknik girişleri robots.txt nedeniyle kapalı kaldı. CyberArk’ın PAM kaynak merkezi 403 döndürdü ve yalnızca erişilebilen PSM destek makalesi bağlandı. Omnissa ve Adobe için okunabilen resmî geliştirici belgeleri bulundu. [Omnissa geliştirici portalı](https://developer.omnissa.com/workspace-one-uem-apis/) · [Adobe Acrobat Sign API kılavuzu](https://developer.adobe.com/acrobat-sign/docs/overview/developer_guide/webhookapis) · [CrowdStrike Real Time Response](https://developer.crowdstrike.com/api-reference/collections/real-time-response/)

PR #23’te değişmiş özete bağlanan **dokuz kanıt kaydı iki PDF’den** geliyordu. Watcher her iki PDF’i tekrar okudu ve güncel SHA-256 özetlerini çıkardı. Kapsamı doğrudan destekleyen sekiz karar güncel belgeyle yeniden yayıma hazırlandı. Netskope dosya sınıflandırıcıları için belge, mevcut sınıflandırıcıların yeniden kullanımını gösteriyor. Model eğitimi iddiası ilgili bilgi olarak kalıyor. [Netskope DLP On Demand PDF](https://www.netskope.com/fr/wp-content/uploads/2026/04/2026-04-Netskope-One-DLP-On-Demand-DS-978-1.pdf) · [Zscaler Zero Trust Browser PDF](https://www.zscaler.com/resources/brochures/secure-browsing-and-app-access-with-zero-trust-browser.pdf)

### Öncelikli ürünlerde önce ve sonra

| Ürün | Önce | Sonra | Keşif önce → sonra | Gözlenen engel |
| --- | ---: | ---: | ---: | --- |
| netskope-one-sse | 2/39 | 9/39 | 16 → 16 | — |
| checkpoint-harmony-endpoint | 18/50 | 18/50 | 16 → 16 | — |
| forcepoint-dlp | 13/44 | 13/44 | 16 → 16 | — |
| sentinelone-singularity | 0/31 | 0/31 | 8 → 8 | http_429 |
| crowdstrike-falcon | 3/31 | 3/31 | 16 → 16 | — |
| digital-guardian-dlp | 4/32 | 4/32 | 0 → 1 | — |
| trendmicro-vision-one-edr | 5/31 | 6/31 | 16 → 16 | — |
| trellix-endpoint-edr | 6/31 | 8/31 | 16 → 16 | — |
| fortinet-fortiedr | 7/31 | 7/31 | 16 → 16 | robots_disallowed |
| paloalto-prisma-access | 4/28 | 4/28 | 16 → 16 | — |
| cisco-secure-endpoint | 9/31 | 9/31 | 16 → 16 | robots_disallowed |
| kaspersky-next-edr | 9/31 | 9/31 | 15 → 16 | — |
| symantec-dlp | 6/28 | 6/28 | 2 → 3 | — |
| paloalto-cortex-xdr | 10/31 | 10/31 | 15 → 16 | — |
| safetica-dlp | 10/31 | 9/31 | 4 → 5 | — |
| checkpoint-harmony-email | 8/19 | 8/19 | 0 → 2 | — |
| box-enterprise | 2/12 | 2/12 | 0 → 2 | — |
| eight-by-eight-voice | 0/9 | 0/9 | 0 → 2 | — |
| omnissa-ws1 | 0/9 | 0/9 | 0 → 1 | robots_disallowed |
| cyberark-pam | 1/8 | 1/8 | 2 → 3 | robots_disallowed |
| okta-zscaler-stack | 19/26 | 18/26 | 16 → 16 | — |
| atlassian-confluence-jira | 1/5 | 2/5 | 0 → 3 | — |
| cohesity-dataprotect-m365 | 4/8 | 4/8 | 0 → 1 | — |
| dropbox-enterprise | 1/5 | 1/5 | 11 → 13 | — |
| miro-enterprise | 1/5 | 1/5 | 0 → 2 | — |
| notion-enterprise | 1/5 | 1/5 | 0 → 3 | — |
| asana-enterprise | 2/5 | 2/5 | 0 → 1 | — |
| tableau-cloud | 2/5 | 3/5 | 7 → 9 | — |
| adobe-acrobat-sign | 5/5 | 5/5 | 0 → 1 | robots_disallowed |
| citrix-daas | 2/2 | 2/2 | 4 → 5 | — |

### %60 eşiği

Mevcut paydada %60 için **855 karar** gerekiyor. Bu dalgadaki **627** karardan sonra **228 net karar** daha gerekli. Kaynak kuyruğuna giriş, hücre kanıtı olarak sayılmadı. Bu çalışma kopyası, canlı Watcher kontrolleri ve açık belgeye bağlı deterministik kaynak kurallarıyla ölçüldü. Model tabanlı tam tarama sonucu henüz oluşmadı. Bir sonraki otonom taramanın etkisi, kazanılan ve geri çekilen kararların net farkıyla ölçülmelidir.

## Başlangıç ürün tablosu

| Ürün | Kapsam | Doğrulanmış | A | B | C | D | E | U | Keşfedilen | Kaynak durumu | Özellik kimliği olmayan karantina |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| abnormal-email-security | 19 | 11 | 0 | 0 | 0 | 0 | 0 | 8 | 16 | ok | 1 |
| acronis-cyber-protect | 17 | 3 | 0 | 0 | 0 | 0 | 0 | 14 | 7 | ok | 0 |
| adobe-acrobat-sign | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | ok | 0 |
| anthropic-claude-ent | 17 | 7 | 0 | 0 | 10 | 0 | 0 | 0 | 16 | ok | 0 |
| anydesk-enterprise | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | ok | 0 |
| asana-enterprise | 5 | 2 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | ok | 1 |
| atlassian-confluence-jira | 5 | 1 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | ok | 0 |
| avepoint-cloud-backup | 8 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 10 | ok | 0 |
| barracuda-email-protection | 27 | 20 | 0 | 0 | 0 | 0 | 0 | 7 | 16 | ok | 0 |
| beyondtrust-epm-pra | 4 | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 10 | ok | 0 |
| bitdefender-gravityzone | 31 | 18 | 0 | 0 | 13 | 0 | 0 | 0 | 16 | ok | 0 |
| box-enterprise | 12 | 2 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | ok | 0 |
| checkpoint-harmony-email | 19 | 8 | 0 | 0 | 0 | 0 | 11 | 0 | 0 | ok | 0 |
| checkpoint-harmony-endpoint | 50 | 22 | 0 | 0 | 0 | 0 | 0 | 28 | 16 | ok | 0 |
| cisco-duo-umbrella | 18 | 9 | 0 | 0 | 0 | 0 | 0 | 9 | 16 | ok | 0 |
| cisco-secure-email | 19 | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 16 | ok | 0 |
| cisco-secure-endpoint | 31 | 9 | 0 | 0 | 22 | 0 | 0 | 0 | 16 | ok | 0 |
| cisco-webex-suite | 21 | 6 | 0 | 0 | 0 | 0 | 0 | 15 | 16 | ok | 1 |
| citrix-daas | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | ok | 0 |
| cloudflare-zero-trust | 8 | 5 | 0 | 0 | 0 | 0 | 0 | 3 | 4 | ok | 0 |
| cohesity-dataprotect-m365 | 8 | 4 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | ok | 0 |
| commvault-cloud-m365 | 8 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 16 | ok | 0 |
| crowdstrike-falcon | 31 | 8 | 0 | 0 | 0 | 0 | 0 | 23 | 16 | ok | 2 |
| cyberark-pam | 8 | 1 | 0 | 0 | 7 | 0 | 0 | 0 | 2 | ok | 0 |
| cyera-dspm | 26 | 13 | 0 | 0 | 0 | 0 | 0 | 13 | 16 | ok | 0 |
| darktrace-email | 19 | 15 | 0 | 0 | 0 | 0 | 0 | 4 | 16 | ok | 1 |
| delinea-secret-server | 9 | 6 | 0 | 0 | 0 | 0 | 0 | 3 | 16 | ok | 0 |
| digital-guardian-dlp | 32 | 6 | 0 | 0 | 0 | 0 | 26 | 0 | 0 | ok | 0 |
| docusign-esign | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 2 | 7 | ok | 0 |
| dropbox-enterprise | 5 | 1 | 0 | 0 | 4 | 0 | 0 | 0 | 11 | ok | 2 |
| druva-m365-backup | 8 | 3 | 0 | 0 | 0 | 0 | 0 | 5 | 16 | ok | 0 |
| eight-by-eight-voice | 9 | 3 | 0 | 0 | 0 | 0 | 6 | 0 | 0 | ok | 0 |
| eset-protect-enterprise | 31 | 15 | 0 | 0 | 16 | 0 | 0 | 0 | 16 | ok | 0 |
| forcepoint-dlp | 45 | 13 | 1 | 0 | 0 | 0 | 0 | 31 | 16 | ok | 0 |
| fortinet-fortiedr | 31 | 7 | 0 | 0 | 0 | 0 | 0 | 24 | 16 | ok | 0 |
| fortinet-fortimail | 19 | 5 | 0 | 0 | 0 | 0 | 0 | 14 | 16 | ok | 0 |
| genesys-cloud-cx | 9 | 3 | 0 | 0 | 0 | 0 | 0 | 6 | 1 | ok | 0 |
| glean-work-ai | 17 | 9 | 0 | 0 | 0 | 0 | 0 | 8 | 11 | ok | 0 |
| google-workspace-ent | 49 | 46 | 0 | 0 | 3 | 0 | 0 | 0 | 16 | ok | 1 |
| gtb-dlp | 28 | 14 | 0 | 0 | 0 | 0 | 0 | 14 | 16 | ok | 0 |
| ivanti-neurons-uem | 14 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 16 | ok | 0 |
| jamf-pro | 6 | 2 | 0 | 0 | 0 | 0 | 0 | 4 | 2 | ok | 0 |
| kaspersky-next-edr | 31 | 9 | 0 | 0 | 22 | 0 | 0 | 0 | 15 | ok | 0 |
| knowbe4-security-awareness | 19 | 12 | 0 | 0 | 0 | 0 | 0 | 7 | 13 | ok | 0 |
| manageengine-endpoint-central | 14 | 8 | 0 | 0 | 6 | 0 | 0 | 0 | 16 | ok | 0 |
| mimecast-email-sec | 19 | 8 | 0 | 0 | 0 | 0 | 0 | 11 | 3 | ok | 2 |
| miro-enterprise | 5 | 1 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | ok | 0 |
| monday-work-os | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 3 | 2 | ok | 0 |
| netskope-one-sse | 40 | 12 | 1 | 0 | 27 | 0 | 0 | 0 | 16 | ok | 1 |
| netwrix-endpoint-protector | 23 | 21 | 0 | 0 | 0 | 0 | 0 | 2 | 16 | ok | 0 |
| ninjaone-rmm | 4 | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 10 | ok | 0 |
| notion-enterprise | 5 | 1 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | ok | 1 |
| okta-zscaler-stack | 26 | 20 | 0 | 0 | 0 | 0 | 0 | 6 | 16 | ok | 0 |
| omnissa-ws1 | 9 | 2 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | ok | 0 |
| openai-chatgpt-ent | 17 | 8 | 0 | 0 | 9 | 0 | 0 | 0 | 14 | ok | 0 |
| paloalto-cortex-xdr | 31 | 10 | 0 | 0 | 0 | 0 | 0 | 21 | 15 | ok | 0 |
| paloalto-prisma-access | 28 | 4 | 0 | 0 | 0 | 0 | 0 | 24 | 16 | ok | 1 |
| ping-identity-workforce | 18 | 11 | 0 | 0 | 7 | 0 | 0 | 0 | 12 | ok | 0 |
| proofpoint-core-email | 19 | 17 | 0 | 0 | 0 | 0 | 0 | 2 | 16 | ok | 0 |
| qlik-sense-enterprise | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | ok | 0 |
| ringcentral-ex | 9 | 5 | 0 | 0 | 0 | 0 | 0 | 4 | 3 | ok | 1 |
| rubrik-m365-backup | 8 | 3 | 0 | 0 | 0 | 0 | 0 | 5 | 16 | ok | 0 |
| safetica-dlp | 31 | 11 | 0 | 0 | 0 | 0 | 0 | 20 | 4 | ok | 0 |
| sailpoint-iga | 8 | 7 | 0 | 0 | 0 | 0 | 0 | 1 | 11 | ok | 0 |
| sentinelone-singularity | 31 | 0 | 0 | 0 | 0 | 0 | 0 | 31 | 8 | ok | 1 |
| slack-pro | 14 | 6 | 0 | 0 | 8 | 0 | 0 | 0 | 16 | ok | 0 |
| smartsheet-enterprise | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 3 | 10 | ok | 0 |
| sophos-intercept-x | 31 | 18 | 0 | 0 | 13 | 0 | 0 | 0 | 16 | ok | 2 |
| spirion-data-classification | 22 | 8 | 0 | 0 | 0 | 0 | 0 | 14 | 16 | ok | 0 |
| symantec-dlp | 28 | 6 | 0 | 0 | 22 | 0 | 0 | 0 | 2 | ok | 0 |
| tableau-cloud | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 3 | 7 | ok | 0 |
| teamviewer-tensor | 3 | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 10 | ok | 0 |
| trellix-dlp | 28 | 14 | 0 | 0 | 0 | 0 | 0 | 14 | 16 | ok | 0 |
| trellix-endpoint-edr | 31 | 6 | 0 | 0 | 0 | 0 | 0 | 25 | 16 | ok | 1 |
| trendmicro-email | 19 | 7 | 0 | 0 | 0 | 0 | 0 | 12 | 16 | ok | 0 |
| trendmicro-vision-one-edr | 31 | 5 | 0 | 0 | 26 | 0 | 0 | 0 | 16 | ok | 0 |
| uipath-automation | 6 | 5 | 0 | 0 | 1 | 0 | 0 | 0 | 16 | ok | 2 |
| varonis-dspm | 31 | 13 | 0 | 0 | 0 | 0 | 0 | 18 | 15 | ok | 1 |
| veeam-m365 | 8 | 5 | 0 | 0 | 3 | 0 | 0 | 0 | 16 | ok | 0 |
| zoom-workplace-phone | 21 | 11 | 0 | 0 | 0 | 0 | 0 | 10 | 16 | ok | 0 |
