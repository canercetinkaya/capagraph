# Doğrulanmış resmî kanıt denetimi

3 Aralık 2026 · Ana dal başlangıç revizyonu `1fb1754`

## Ölçüm

`python3 scripts/audit_evidence_coverage.py --format markdown` ürün tablosunu, `--format json` makinece okunabilir çıktıyı verir. Betik pay ve paydayı `/trust` ile aynı TypeScript kapsam ve kanıt seçicileriyle hesaplar. `full`, `partial` ve açıkça belgelenmiş `none` birer karardır. Kaynakların çeliştiği ve yalnızca ilgili bilgi bulunduğu satırlar doğrulanmamış sayılır.

Başlangıç **644/1.426 (%45,2)**, değişikliklerle yerel sonuç **617/1.424 (%43,3)**. İki yeni kısmî karar eklendi. Kapsamdan iki SharePoint yönetim hücresi çıkarıldı. PDF yeniden taramasında 21 URL’ye bağlı 49 kanıt kaydından 27’si 12 ayı geçmiş belgeye, 9’u denetim sırasında otomatik erişimi engellenen kaynağa ve 9’u tekst özeti değişmiş belgeye bağlıydı. Bu 45 kayıt çıkarıldı. Aynı karar için farklı kaynak bulunabildiğinden net etki 27 karar kaybı.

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
