# Capagraph kanıt kapsamı planı

## Başlangıç ölçümü

27 Kasım 2026 canlı veri revizyonu 1.624 görünür ürün–alt özellik satırının 120’sinde çelişkisiz destek kararı üretiyordu (%7,4). Ölçüm, 67 karşılaştırma sayfasının gösterdiği satırları sayar. Tek satıra bağlı birden fazla kanıt bir karar sayılır. Yalnızca ilgili kanıt bulunan, birbiriyle çelişen veya kanıtsız satırlar kapsama dahil edilmez. Uç nokta güvenliğinde başlangıç 17/203 satırdır.

## 3 Aralık 2026 ölçümü

80 karşılaştırma sayfasında görünür 1.405 alt özellik satırından 644’ü (%45,8) çelişkisiz bir destek kararı gösterdi. Uç nokta güvenliğinde 12 ürünün 391 satırından 127’si (%32,5) bu ölçütü karşıladı. Katalog ve ürün kapsamları genişlediği için başlangıç ve güncel ölçümler kendi veri revizyonlarıyla birlikte okunmalı. [Yayımlanan ajan koşusu](https://github.com/canercetinkaya/capagraph/actions/runs/47083530606)

Ajan koşusunda 102 yeni kanıt kaydı doğrulandı. Önceki veriyle karşılaştırıldığında 108 ürün–özellik–kaynak bağlantısı kaldırıldı. Bunların 103’ünde belgenin SHA-256 özeti değişti. Diğer beşi Watcher’ın okunabilir kaynak çıktısında yer almadı. Kapsam, karşılaştırma sayfalarındaki çelişkisiz karar sayısıyla izlenir.

## Bir alanın tamamlanma ölçütü

- Her ürün için karar etkileyen satırları ve karşılaştırılan Microsoft paketlerini açıkça belirle. Gerekirse birleşik satırı ayrı kararlara böl. Örneğin ağ izolasyonu, uzaktan kabuk ve kabuğun eklenti lisansı ayrı doğrulanabilir.
- Ürün, sürüm, işletim sistemi ve lisans koşulunu güncel resmî kaynakta doğrula. Desteğin incelenen kapsamda açıkça bulunmadığını belirten kaynak, doğrulanmış “Yok” kararı için yeterlidir. Belgedeki sessizlikte satır “Doğrulanamadı” kalır.
- Bir ürünü karara hazır saymak için tüm kritik satırlarda çelişkisiz karar ve canlı resmî kanıt gerekir. Karar dışı veya ilgisiz satırların çıkarılabilmesi için kapsam kararı gerekçelendirilir. Erişilemeyen kaynak ya da açık ürün koşulu eksikliği varsa ürün tamamlanmış sayılmaz.
- Her aşamayı ayrı PR ile ilerlet. HANDOFF.md içindeki zorunlu doğrulamalardan sonra gerçek ajan koşusunda yeni, kaybolan ve çelişkili kararları karşılaştır. Canlı karşılaştırma ekranında kaynak bağlantılarını, kapsamı ve örnek kararları kontrol et. Günlük Watcher yeniden doğrulamayı devralır.

## Sıralı çalışma

| Sıra | Alan | 27 Kasım başlangıcı | 3 Aralık ölçümü | Karar kapsamı |
| --- | --- | ---: | ---: | --- |
| 1 | Uç nokta güvenliği | 17/203 | 127/391 | İzolasyon, uzaktan müdahale, otomatik iyileştirme, avcılık, USB ve işletim sistemi kapsamı |
| 2 | E-posta güvenliği | 13/89 | 122/198 | Yerleşim biçimi, kimlik avı, karantina, teslim sonrası müdahale, kullanıcı eğitimi |
| 3 | Kimlik ve Zero Trust | 21/220 | 75/152 | Koşullu erişim, kimlik yaşam döngüsü, PAM, ZTNA, lisans ve cihaz önkoşulları |
| 4 | Veri güvenliği ve Purview | 6/342 | 119/294 | Konum ve kanal bazında DLP, sınıflandırma, etiketleme, arşiv ve yasal süreçlerin sınırları |
| 5 | Yedekleme ve süreklilik | 9/30 | 26/56 | Microsoft 365 iş yükleri, değişmezlik, izolasyon, geri yükleme ayrıntısı, saklama |
| 6 | UEM ve uzaktan yönetim | 7/126 | 39/59 | Yönetilen platformlar, kayıt, uyumluluk, yama, yetki yükseltme, uzaktan erişim |
| 7 | İş birliği ve toplantılar | 21/302 | 64/116 | Harici erişim, kanal ve dosya iş birliği, toplantı kaydı, altyazı ve saklama |
| 8 | Telefon ve iletişim merkezi | 14/51 | 22/47 | PSTN modeli, çağrı kuyruğu, IVR, yönlendirme, kayıt ve paket kapsamı |
| 9 | İş akışı, e-imza ve BI | 1/168 | 26/41 | Bağlayıcılar ve yürütme hakları, e-imza iş akışı, BI paylaşımı ve kapasite |
| 10 | Yapay zekâ ve Copilot yönetişimi | 11/93 | 24/51 | Paket ve kullanım hakları, kaynak erişimi, denetim, veri sınırları ve DLP |

## Uç nokta güvenliği ürün sırası

1. Sophos Intercept X ve ESET PROTECT Enterprise. USB, işletim sistemi ve ağ izolasyonu ayrımlarını netleştir.
2. FortiEDR ve Bitdefender GravityZone. Uzaktan kabuk önkoşullarını, izolasyonu ve otomatik müdahale kapsamını ayrı ayrı kapat.
3. CrowdStrike Falcon ve Palo Alto Cortex XDR. Yönetilen hizmet ile ürün lisansını, ajan kapsamını ve müdahale haklarını eşleştir.
4. Check Point Harmony Endpoint ve Kaspersky Next EDR. Ajan, işletim sistemi, cihaz denetimi ve kurtarma önkoşullarını belgele.
5. SentinelOne Singularity. Watcher 2026 SEC bildirimini okudu. Complete paketinin alt özellikleri için açık resmî kanıt araması sürüyor. Pakete özgü kararlar bu aşamada açık.
6. Trellix Endpoint Security, Trend Micro Vision One ve Cisco Secure Endpoint. Güncel teknik kılavuzlarla EDR sürümünü, uç nokta izolasyonunu, sorgu tabanlı tehdit avcılığını ve uzaktan müdahale sınırlarını ayrı ayrı doğrula.

Microsoft tarafında Defender for Business, Defender for Endpoint Plan 1/2 ve gerekli eklentileri ayır. [Microsoft’un AIR dokümanı](https://learn.microsoft.com/en-us/defender-endpoint/automated-investigations) 1 Eylül 2026’dan itibaren ayrı AIR deneyiminin ve elle başlatmanın kaldırıldığını, otomatik davranışın devam ettiğini belirtiyor. Bu farkı sonraki Microsoft lisans ve özellik denetiminde ayrı kontrol et.
