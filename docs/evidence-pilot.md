# Kanıt inceleme pilotu

Pilot, katalogdaki incelemesi eksik kayıtları ürün ve resmî belgeye göre gruplar. Bir çağrıda en fazla sekiz kriter değerlendirir. Hazır RFP şablonlarında önce olumlu, sonra olumsuz otomatik önerileri işler. Kaynaksız kayıtlar araştırma sayacında kalır. Yeni bir kararın yayımlanması için ayrıca editoryal inceleme gerekir.

## Çalıştırma

- Çevrimdışı plan için bağımlılıklar yüklendikten sonra depo kökünde `python scripts/evidence_pilot.py --limit 20` çalıştırın. Komut Gemini veya üretici sitesine bağlanmaz. Çıktı `.internal_evidence_vault/pilot/plan.json` içindedir.
- Linux üzerinde gerçek tarama için `--live` kullanılır. Bu seçenek en az bir proje anahtarı gerektirir ve Gemini kotası tüketir. GitHub Secrets anahtarlarını komut satırına veya dosyaya yazmayın.
- GitHub Actions iş akışı varsayılan olarak kapalıdır. Zamanlama varsayılan dala alındığında ve `EVIDENCE_PILOT_ENABLED=true` olduğunda Türkiye saatiyle 15.17 ve 21.17 için tanımlıdır. Eski taramanın ve diğer uygulamaların harcamaları bu sayaca girmez. Canlı geçişten önce ortak projelerin kullanımını kontrol edin. Pilotu eski çıkarım işiyle eşzamanlı çalıştırmayın.
- İlk kurulumda boş sayaçlar için `initialize` seçeneğini kullanın. Önceki tüketim bilinmiyorsa Pasifik saatiyle yeni kota gününü bekleyin. `review` kayıtlı sayaç olmadan başlamaz. GitHub önbelleğinin silinmesi veya işin zorla kesilmesi sayaç kaybına neden olabilir. Önbellek kalıcı bir denetim defteri değildir.
- Her çalışmanın üst sınırı 20 iş ve 600 saniye. İnceleme çıktısı yedi gün saklanan `editorial-review` artefaktındadır. Çıktı kaynak özeti, konum, parmak izi ve Microsoft referansı içerir. Tam belgeler, API anahtarları ve ham alıntılar artefakta girmez. Microsoft referansının işlevi karşıladığını editör ayrıca kontrol eder.

## Proje ve model seçimi

1 numaralı proje `GEMINI_API_KEY`, 2 numaralı proje `GEMINI_API_KEY_2` kullanır. Birinci inceleme kriter sayısına göre dağıtılır. Normal akışta çıkarımı yapan projenin karşısındaki proje kanıtı kontrol eder. Çıkarımda kullanılan model ikinci kontrolde seçilemez. Bir anahtar eksikse kalan projede farklı bir model gerekir. Aynı anahtarın iki kez tanımlanması yapılandırma hatasıdır.

```mermaid
flowchart TD
  Q["Ürün ve özellik kuyruğu"] --> P["Kaynak ve kapsam kontrolü"]
  P --> R["Kota ve erişim kontrolü"]
  R --> A["Proje 1 çıkarım"]
  R --> B["Proje 2 çıkarım"]
  A --> V["Alıntı ve ürün doğrulaması"]
  B --> V
  V --> C["Diğer projede farklı model"]
  C --> D["Decision 1 ek kontrol"]
  D --> E["Editör incelemesi"]
  R --> W["Uygun model yoksa ertele"]
```

| Görev | İlk tercih | Sıradaki seçenekler |
|---|---|---|
| Çıkarım | 3.5 Flash Lite | 3.1 Flash Lite, Gemma 26B, Gemma 31B |
| Kanıt kontrolü | 3.1 Flash Lite | 3.5 Flash Lite, Gemma 31B, Gemma 26B, 3.8 Flash |
| Olumsuz iddia kontrolü | 3.8 Flash | 3.1 Flash Lite, 3.5 Flash Lite, Gemma 31B |
| Ek kontrol | Decision 1 | 3.1 Flash Lite, 3.5 Flash Lite |

Sıra bir tercih listesidir. Her aşamada en fazla üç gerçek çağrı yapılır. İlk iki denemede servis kesintisi varsa ve kota engeli yoksa son hak diğer projede kullanılır. Model ve proje seçimleri geçerli kota, erişim, girdi boyutu ve kalan süreye bağlıdır. Metin modeliyle yapılan ek kontrol `text-consistent` olarak işaretlenir, Decision 1 güven puanı taşımaz.

- Zaman aşımı veya geçici servis hatasında ilgili model en az 60 saniye dinlenir. Sunucunun bildirdiği daha uzun süreye uyulur.
- Yerel model bütçesi dolduğunda veya 429 açıkça tek modeli belirttiğinde aynı projede uygun modele geçilir. Kapsamı belirsiz 429 projeyi beklemeye alır. Yetkilendirme hataları başka anahtarla tekrar denenmez.
- Geçerli olumsuz karar ve boş kanıt listesi sonuçtur. Modelden farklı yanıt almak için yeniden gönderilmez.
- Eski otomasyon ve pilot sayaçları ayrıdır. Proje genelindeki tüketimi AI Studio üzerinden ayrıca izleyin. Bu kurallar yalnızca kanıt pilotunda geçerlidir.

| İş | Model | Pilotun proje başına RPM / giriş TPM / günlük istek tavanı |
|---|---|---|
| Kısa metin yedeği | gemma-4-26b-a4b-it | 18 / 12000 / 1000 |
| Kısa kontrol yedeği | gemma-4-31b-it | 18 / 12000 / 1000 |
| Birincil çıkarım | gemini-3.5-flash-lite | 10 / 180000 / 400 |
| Birincil kanıt kontrolü | gemini-3.1-flash-lite | 10 / 180000 / 400 |
| Olumsuz iddia kontrolü | gemini-3.8-flash | 3 / 180000 / 15 |
| Ek tutarlılık işareti | gemini-decision-1 | 60 / 35000 / 1000 |

Token bütçesinde istek gövdesinin UTF-8 bayt uzunluğu ve ek pay kullanılır. Bu yaklaşık bir üst sınırdır. Gerçek proje kotalarını AI Studio gösterir. HTTP 429 yanıtında aynı çağrı diğer anahtara taşınmaz. Model beklemeye alınır. Her çağrıdan önce sayaç yazılır. Günlük sayaç Pasifik gece yarısında yenilenir.

İsteğe bağlı GitHub değişkenleri aşağıdaki örnekteki gibi JSON nesneleridir. Öncelik sırası özellik, ürün, üretici ve kategoridir. Model tercihi kısa metin sınırını aşıyorsa uzun metin modeli kullanılır.

`EVIDENCE_ROUTES`
```json
{"endpoint_security":"1","email_collab_security":"2","cyberhaven-ddr":"2"}
```

`EVIDENCE_MODELS`
```json
{"purview_data_security":{"extract":"gemini-3.5-flash-lite"},"email_collab_security.inbound_phish_malware.bec_behavioral_impersonation":{"critic":"gemini-3.8-flash"}}
```

`EVIDENCE_EXTENDED_PROJECTS` varsayılan olarak `1,2` değerini alır. Genişletilmiş modeller tek projede kullanılabiliyorsa yalnızca ilgili numarayı girin.

## İnceleme güvenilirliği

- Her kaynak için ürün bağı, kullanım politikası, robots erişimi, belge tipi ve PDF güncelliği mevcut tarayıcıyla denetlenir.
- Tam metinde bulunmayan alıntılar ve kapsam dışı kriterler reddedilir. Karşı kanıt yokluğu, desteklenmiyor kararı için yeterli değildir.
- Decision 1 çıktısı yalnızca kontrol işaretidir. Puanları veya kullanıcı kararlarını değiştirmez.
- Başarılı işler 24 saat sonra yeniden kontrol edilir. Değişmeyen kaynak ve profilde Gemini çağrısı tekrarlanmaz. Başarısız işler en erken bir saat sonra tekrar sıraya döner.
- Ürün başına başarılı kriter sayısını, eksik kriterleri, çelişkileri ve editörün kabul oranını izleyin. Kota doldurmak bir başarı ölçütü değildir.
