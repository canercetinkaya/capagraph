# Capagraph kanıt kapsamı planı

## Başlangıç ölçümü

27 Kasım 2026 canlı veri revizyonu 1.624 görünür ürün–alt özellik satırının 120’sinde çelişkisiz destek kararı üretiyordu (%7,4). Ölçüm, 67 karşılaştırma sayfasının gösterdiği satırları sayar. Tek satıra bağlı birden fazla kanıt bir karar sayılır. Yalnızca ilgili kanıt bulunan, birbiriyle çelişen veya kanıtsız satırlar kapsama dahil edilmez. Uç nokta güvenliğinde başlangıç 17/203 satırdır.

## Bir alanın tamamlanma ölçütü

- Her ürün için karar etkileyen satırları ve karşılaştırılan Microsoft paketlerini açıkça belirle. Gerekirse birleşik satırı ayrı kararlara böl. Örneğin ağ izolasyonu, uzaktan kabuk ve kabuğun eklenti lisansı ayrı doğrulanabilir.
- Ürün, sürüm, işletim sistemi ve lisans koşulunu güncel resmî kaynakta doğrula. Desteğin incelenen kapsamda açıkça bulunmadığını belirten kaynak, doğrulanmış “Yok” kararı için yeterlidir. Belgedeki sessizlikte satır “Doğrulanamadı” kalır.
- Bir ürünü karara hazır saymak için tüm kritik satırlarda çelişkisiz karar ve canlı resmî kanıt gerekir. Karar dışı veya ilgisiz satırların çıkarılabilmesi için kapsam kararı gerekçelendirilir. Erişilemeyen kaynak ya da açık ürün koşulu eksikliği varsa ürün tamamlanmış sayılmaz.
- Her aşamayı ayrı PR ile ilerlet. Bölüm 9 doğrulamalarından sonra gerçek ajan koşusunda yeni, kaybolan ve çelişkili kararları karşılaştır. Canlı karşılaştırma ekranında kaynak bağlantılarını, kapsamı ve örnek kararları kontrol et. Günlük Watcher yeniden doğrulamayı devralır.

## Sıralı çalışma

| Sıra | Alan | Başlangıç | Karar kapsamı |
| --- | --- | ---: | --- |
| 1 | Uç nokta güvenliği | 17/203 | İzolasyon, uzaktan müdahale, otomatik iyileştirme, avcılık, USB ve işletim sistemi kapsamı |
| 2 | E-posta güvenliği | 13/89 | Yerleşim biçimi, kimlik avı, karantina, teslim sonrası müdahale, kullanıcı eğitimi |
| 3 | Kimlik ve Zero Trust | 21/220 | Koşullu erişim, kimlik yaşam döngüsü, PAM, ZTNA, lisans ve cihaz önkoşulları |
| 4 | Veri güvenliği ve Purview | 6/342 | Konum ve kanal bazında DLP, sınıflandırma, etiketleme, arşiv ve yasal süreçlerin sınırları |
| 5 | Yedekleme ve süreklilik | 9/30 | Microsoft 365 iş yükleri, değişmezlik, izolasyon, geri yükleme ayrıntısı, saklama |
| 6 | UEM ve uzaktan yönetim | 7/126 | Yönetilen platformlar, kayıt, uyumluluk, yama, yetki yükseltme, uzaktan erişim |
| 7 | İş birliği ve toplantılar | 21/302 | Harici erişim, kanal ve dosya iş birliği, toplantı kaydı, altyazı ve saklama |
| 8 | Telefon ve iletişim merkezi | 14/51 | PSTN modeli, çağrı kuyruğu, IVR, yönlendirme, kayıt ve paket kapsamı |
| 9 | İş akışı, e-imza ve BI | 1/168 | Bağlayıcılar ve yürütme hakları, e-imza iş akışı, BI paylaşımı ve kapasite |
| 10 | Yapay zekâ ve Copilot yönetişimi | 11/93 | Paket ve kullanım hakları, kaynak erişimi, denetim, veri sınırları ve DLP |

## Uç nokta güvenliği ürün sırası

1. Sophos Intercept X ve ESET PROTECT Enterprise. USB, işletim sistemi ve ağ izolasyonu ayrımlarını netleştir.
2. FortiEDR ve Bitdefender GravityZone. Uzaktan kabuk önkoşullarını, izolasyonu ve otomatik müdahale kapsamını ayrı ayrı kapat.
3. CrowdStrike Falcon ve Palo Alto Cortex XDR. Yönetilen hizmet ile ürün lisansını, ajan kapsamını ve müdahale haklarını eşleştir.
4. Check Point Harmony Endpoint ve Kaspersky Next EDR. Ajan, işletim sistemi, cihaz denetimi ve kurtarma önkoşullarını belgele.
5. SentinelOne Singularity. Watcher’a açık, yayıncının yetkilendirdiği teknik kaynakları doğrula. Erişim engeli varsa ürünün tamamlanma durumunu açık tut.

Microsoft tarafında Defender for Business, Defender for Endpoint Plan 1/2 ve gerekli eklentileri ayır. [Microsoft’un AIR dokümanı](https://learn.microsoft.com/en-us/defender-endpoint/automated-investigations) 1 Eylül 2026’dan itibaren ayrı AIR deneyiminin ve elle başlatmanın kaldırıldığını, otomatik davranışın devam ettiğini belirtiyor. Bu farkı sonraki Microsoft lisans ve özellik denetiminde ayrı kontrol et.
