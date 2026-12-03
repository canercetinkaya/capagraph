import type { LocalizedText } from "@/data/catalog";

export interface PocCriterionSpec {
  ontologyId: string;
  /** OS, channel, and enforcement mode (audit / warn / block) dimensions */
  scopeAxes: LocalizedText;
  /** What edition, add-on, or endpoint agent to verify in procurement */
  packageCheck: LocalizedText;
  /** Concrete test scenario to execute during a PoC */
  pocTest: LocalizedText;
  /** Measurable pass/fail acceptance criterion for RFP / PoC sign-off */
  acceptanceMetric: LocalizedText;
}

/**
 * Gold-Standard Vertical #1: Endpoint DLP (14 Procurement & PoC Criteria)
 * Designed for side-by-side evaluation of Microsoft Purview (M365 E5 / E5 Compliance),
 * Netskope One DLP, and Forcepoint DLP — 100% vendor-neutral test criteria paired at
 * runtime with live official publisher evidence.
 */
export const ENDPOINT_DLP_POC_ONTOLOGY_IDS: string[] = [
  "data_security.endpoint_dlp.usb_removable_block",
  "data_security.endpoint_dlp.browser_upload_restriction",
  "data_security.endpoint_dlp.printer_clipboard_block",
  "data_security.endpoint_dlp.unallowed_app_file_access",
  "data_security.endpoint_dlp.network_share_copy_block",
  "data_security.endpoint_dlp.jit_user_justification",
  "data_security.endpoint_dlp.windows_agentless_dlp",
  "data_security.endpoint_dlp.macos_endpoint_dlp",
  "data_security.endpoint_dlp.linux_endpoint_dlp",
  "data_security.endpoint_dlp.endpoint_evidence_collection",
  "data_security.endpoint_dlp.offline_partial_fingerprint",
  "data_security.endpoint_dlp.dynamic_screen_watermark_capture_block",
  "data_security.cloud_dlp.exact_data_match_edm",
  "data_security.cloud_dlp.genai_browser_prompt_dlp",
];

export const POC_CRITERIA_BY_ONTOLOGY: Record<string, PocCriterionSpec> = {
  "data_security.endpoint_dlp.usb_removable_block": {
    ontologyId: "data_security.endpoint_dlp.usb_removable_block",
    scopeAxes: {
      tr: "OS: Windows 10/11 & macOS · Modlar: Yalnızca İzleme (Audit), Gerekçeli Uyarı (Block with Override), Kesin Engelleme (Block) · USB seri no / cihaz grubu istisnası",
      en: "OS: Windows 10/11 & macOS · Modes: Audit, Block with Override, Hard Block · USB serial/device-group allowlisting",
    },
    packageCheck: {
      tr: "M365 E5 veya E5 Compliance / Purview Suite eklentisi + cihaz onboarding; 3. parti ürünlerde Endpoint DLP ajanı & USB modülü",
      en: "M365 E5 or E5 Compliance / Purview Suite add-on + device onboarding; 3rd-party requires Endpoint DLP agent & USB module",
    },
    pocTest: {
      tr: "Hassas etiketli veya TC/IBAN içeren test PDF/XLSX dosyasını kurumsal olmayan bir USB belleğe kopyalamayı dene; ardından izinli şifreli USB ile tekrar test et.",
      en: "Attempt to copy a labeled or PII-bearing test PDF/XLSX to an unapproved USB drive, then repeat with an allowlisted encrypted USB.",
    },
    acceptanceMetric: {
      tr: "İzinsiz USB kopyalaması 0 bayt aktarımla engellenmeli, izinli USB serbest kalmalı ve olay 5 dk içinde merkezi konsola düşmelidir.",
      en: "Unapproved USB copy is blocked with 0 bytes written, allowlisted USB succeeds, and incident logs appear in the central console within 5 min.",
    },
  },
  "data_security.endpoint_dlp.browser_upload_restriction": {
    ontologyId: "data_security.endpoint_dlp.browser_upload_restriction",
    scopeAxes: {
      tr: "Tarayıcılar: Edge, Chrome, Firefox · Kanallar: Kişisel bulut (Drive, WeTransfer, Gmail) & tanımlı yasaklı alan adları · İzleme / Uyarı / Engelleme",
      en: "Browsers: Edge, Chrome, Firefox · Channels: Personal cloud (Drive, WeTransfer, Gmail) & restricted domains · Audit / Warn / Block",
    },
    packageCheck: {
      tr: "M365 tarafında Edge yerleşik + Chrome/Firefox eklentisi gereksinimi; 3. parti ürünlerde tarayıcı eklentisi veya SWG/SSE istemcisi",
      en: "Microsoft requires native Edge or Chrome/Firefox extension; 3rd-party requires browser extension or inline SWG/SSE client",
    },
    pocTest: {
      tr: "Edge ve Chrome üzerinden hassas test dosyasını kişisel bulut/dosya paylaşım sitesine yüklemeyi (drag-drop ve dosya seçici ile) dene.",
      en: "Attempt uploading a sensitive test file to a personal cloud/file-sharing site via both drag-drop and file picker in Edge and Chrome.",
    },
    acceptanceMetric: {
      tr: "Her iki tarayıcıda da yükleme politikaya göre engellenmeli; onaylı kurumsal SaaS yüklemesi kesintiye uğramamalıdır.",
      en: "Uploads are blocked per policy in both browsers while approved corporate SaaS uploads remain uninterrupted.",
    },
  },
  "data_security.endpoint_dlp.printer_clipboard_block": {
    ontologyId: "data_security.endpoint_dlp.printer_clipboard_block",
    scopeAxes: {
      tr: "Kanallar: Yerel/ağ yazıcıları, PDF’e yazdır (Print to PDF) ve uygulama-dışı pano (clipboard) yapıştırma · Modlar: Audit / Override / Block",
      en: "Channels: Local/network printers, Print-to-PDF, and cross-app clipboard paste · Modes: Audit / Override / Block",
    },
    packageCheck: {
      tr: "Endpoint DLP lisansı (E5 / Purview Suite veya 3. parti Endpoint DLP ajanı); yazıcı grubu istisnası desteği kontrol edilmelidir",
      en: "Endpoint DLP license (E5 / Purview Suite or 3rd-party Endpoint DLP agent); verify printer-group allowlist support",
    },
    pocTest: {
      tr: "Hassas içerikli Word/Excel belgesini kişisel yazıcıya göndermeyi ve içeriğini kişisel tarayıcı/not defterine kopyala-yapıştır yapmayı dene.",
      en: "Attempt printing a sensitive Word/Excel file to an unapproved printer and copy-pasting sensitive text into an unapproved app/browser.",
    },
    acceptanceMetric: {
      tr: "İzinsiz yazdırma ve pano aktarımı engellenmeli, kullanıcıya politika uyarısı gösterilmeli ve denetim kaydı üretilmelidir.",
      en: "Unapproved printing and clipboard paste are blocked with a user policy tip and central audit event.",
    },
  },
  "data_security.endpoint_dlp.unallowed_app_file_access": {
    ontologyId: "data_security.endpoint_dlp.unallowed_app_file_access",
    scopeAxes: {
      tr: "Uygulama kapsamı: Yetkisiz masaüstü uygulamaları (örn. kişisel mesajlaşma, 3. parti sıkıştırma/FTP araçları) · Windows & macOS",
      en: "App scope: Unallowed desktop apps (personal messengers, 3rd-party archivers/FTP clients) · Windows & macOS",
    },
    packageCheck: {
      tr: "Endpoint DLP uygulama kısıtlama grubu (Restricted Apps Group) lisansı ve ajan/OS sürücüsü uyumluluğu",
      en: "Endpoint DLP Restricted Apps Group capability and OS driver/agent compatibility",
    },
    pocTest: {
      tr: "Kısıtlı uygulama listesine eklenen bir araçla (örn. yetkisiz FTP veya mesajlaşma istemcisi) hassas dosyayı açmayı veya göndermeyi dene.",
      en: "Attempt opening or exfiltrating a sensitive file using an application placed in the restricted apps group (e.g., personal messenger/FTP).",
    },
    acceptanceMetric: {
      tr: "Kısıtlı uygulamanın dosyaya okuma/gönderme erişimi engellenmeli; onaylı Office/kurumsal uygulamalar normal çalışmalıdır.",
      en: "Restricted app access is blocked while approved productivity apps open and edit the file normally.",
    },
  },
  "data_security.endpoint_dlp.network_share_copy_block": {
    ontologyId: "data_security.endpoint_dlp.network_share_copy_block",
    scopeAxes: {
      tr: "Kanallar: UNC / SMB ağ paylaşımları (\\\\server\\share) ve harici RDP sürücü yönlendirmesi · İzinli paylaşım istisnası",
      en: "Channels: UNC / SMB network shares (\\\\server\\share) and external RDP drive redirection · Approved-share allowlist",
    },
    packageCheck: {
      tr: "Endpoint DLP dosya kopyalama kanalı (ağ paylaşımı / RDP) desteği — paket ve ajan sürümü doğrulanmalıdır",
      en: "Endpoint DLP network-share & RDP copy channel support — verify edition and agent version",
    },
    pocTest: {
      tr: "Hassas test dosyasını izinli olmayan bir SMB ağ paylaşımına ve uzak masaüstü (RDP) yönlendirmeli sürücüye kopyalamayı dene.",
      en: "Attempt copying a sensitive test file to an unapproved SMB network share and an RDP redirected drive.",
    },
    acceptanceMetric: {
      tr: "İzinsiz ağ paylaşımı ve RDP kopyalaması engellenmeli; tanımlı güvenli kurum paylaşımı çalışmalıdır.",
      en: "Unapproved SMB and RDP copies are blocked while allowlisted corporate shares remain accessible.",
    },
  },
  "data_security.endpoint_dlp.jit_user_justification": {
    ontologyId: "data_security.endpoint_dlp.jit_user_justification",
    scopeAxes: {
      tr: "Kullanıcı deneyimi: İş gerekçesi (business justification) ile geçici istisna (Block with Override) · Çok dilli uyarı metni & zorunlu gerekçe kaydı",
      en: "UX: Block with Override via business justification · Localized policy tips & mandatory justification audit log",
    },
    packageCheck: {
      tr: "Endpoint DLP dinamik kullanıcı koçluğu / gerekçe zorunluluğu özelliği (yönetici onayı veya otomatik kayıt seçeneği)",
      en: "Endpoint DLP user coaching & justification prompt capability (audit-logged override)",
    },
    pocTest: {
      tr: "‘Gerekçeli Engelleme’ modundaki bir kuralı tetikle; iş gerekçesi girerek devam et ve konsolda kullanıcı + gerekçe metninin loglandığını doğrula.",
      en: "Trigger a 'Block with Override' rule, submit a business justification, and verify user identity + justification text in the central audit log.",
    },
    acceptanceMetric: {
      tr: "Gerekçe girmeden işleme izin verilmemeli; girilen gerekçe zaman damgası ve dosya adıyla birlikte denetim kaydında görünmelidir.",
      en: "Action cannot proceed without justification; submitted reason appears with timestamp and filename in the audit log.",
    },
  },
  "data_security.endpoint_dlp.windows_agentless_dlp": {
    ontologyId: "data_security.endpoint_dlp.windows_agentless_dlp",
    scopeAxes: {
      tr: "OS: Windows 10/11 Enterprise · Dağıtım modeli: Yerleşik OS sensörü (ek ajansız) vs. harici kernel/user-mode DLP ajanı · CPU/RAM etkisi",
      en: "OS: Windows 10/11 Enterprise · Deployment: Built-in OS sensor (agentless) vs. third-party DLP agent · CPU/RAM overhead",
    },
    packageCheck: {
      tr: "Microsoft Purview Windows 10/11 yerleşik sensör (Intune/GPO onboarding); 3. parti ürünlerde ek ajan kurulumu ve güncelleme yönetimi",
      en: "Microsoft Purview built-in Windows sensor (Intune/GPO onboarding); 3rd-party requires dedicated endpoint agent lifecycle",
    },
    pocTest: {
      tr: "Temiz bir Windows 11 cihazını politikaya dahil et; kurulum süresini, yeniden başlatma gereksinimini ve yoğun dosya kopyalamada CPU etkisini ölç.",
      en: "Onboard a clean Windows 11 endpoint; measure deployment time, reboot requirement, and CPU overhead during bulk file operations.",
    },
    acceptanceMetric: {
      tr: "Politika 30 dk içinde etkinleşmeli, kurulum mevcut EDR ile çakışmamalı ve normal iş akışında belirgin performans düşüşü olmamalıdır.",
      en: "Policies activate within 30 min without EDR conflict or noticeable user-facing performance degradation.",
    },
  },
  "data_security.endpoint_dlp.macos_endpoint_dlp": {
    ontologyId: "data_security.endpoint_dlp.macos_endpoint_dlp",
    scopeAxes: {
      tr: "OS: Güncel macOS sürümleri (Apple Silicon & Intel) · Kanallar: USB, tarayıcı yükleme, AirDrop, yazıcı · MDM (Intune/Jamf) profil gereksinimi",
      en: "OS: Current macOS releases (Apple Silicon & Intel) · Channels: USB, browser upload, AirDrop, print · MDM (Intune/Jamf) profiles",
    },
    packageCheck: {
      tr: "macOS Endpoint DLP desteği (aynı lisans içinde mi, ayrı ajan/MDM profili mi gerektiriyor?) resmi belgelerden doğrulanmalıdır",
      en: "Verify macOS Endpoint DLP inclusion in base license plus required MDM (Intune/Jamf) system extension profiles",
    },
    pocTest: {
      tr: "MDM ile yönetilen bir macOS cihazda USB kopyalama ve tarayıcı yükleme kurallarını Windows ile aynı politika setiyle test et.",
      en: "Test USB copy and browser upload blocking on an MDM-managed macOS device using the same policy set as Windows.",
    },
    acceptanceMetric: {
      tr: "macOS’ta tanımlı kanallar politika moduna göre engellenmeli ve olaylar Windows ile aynı merkezi konsolda raporlanmalıdır.",
      en: "Configured macOS channels enforce per policy and report into the same central console as Windows.",
    },
  },
  "data_security.endpoint_dlp.linux_endpoint_dlp": {
    ontologyId: "data_security.endpoint_dlp.linux_endpoint_dlp",
    scopeAxes: {
      tr: "OS: Kurumsal Linux iş istasyonları (Ubuntu / RHEL) · Desteklenen dağıtım & çekirdek (kernel) matrisi · Eksikse telafi kontrolü",
      en: "OS: Enterprise Linux workstations (Ubuntu / RHEL) · Supported distro/kernel matrix · Compensating control if unsupported",
    },
    packageCheck: {
      tr: "Linux masaüstü DLP çoğu üründe sınırlı veya yoktur; resmi belgelerde destek yoksa ‘Doğrulanamadı / Desteklenmiyor’ olarak işaretlenmelidir",
      en: "Linux desktop DLP is limited or absent in many suites; verify exact supported distros in official docs or plan compensating controls",
    },
    pocTest: {
      tr: "Kurumda Linux geliştirici iş istasyonu varsa, hedef dağıtımda ajan kurulumunu ve tarayıcı/USB veri çıkışı engellemesini test et.",
      en: "If Linux developer workstations exist in scope, validate agent installation and browser/USB exfiltration enforcement on target distros.",
    },
    acceptanceMetric: {
      tr: "Resmi desteklenen Linux dağıtımında politika çalışmalı veya destek yoksa ağ/SWG katmanında telafi kontrolü belgelenmelidir.",
      en: "Policy enforces on officially supported Linux distros, or a documented network/SWG compensating control is verified.",
    },
  },
  "data_security.endpoint_dlp.endpoint_evidence_collection": {
    ontologyId: "data_security.endpoint_dlp.endpoint_evidence_collection",
    scopeAxes: {
      tr: "Adli kanıt (Forensic Evidence): İhlal anındaki dosya kopyasının güvenli kasada (Azure Blob / özel depo) saklanması & RBAC/şifreleme",
      en: "Forensic Evidence: Capturing matched file copy at incident time into customer-controlled encrypted storage with strict RBAC",
    },
    packageCheck: {
      tr: "Kanıt toplama depolama gereksinimi (örn. Azure Storage BYO Blob veya üretici kanıt sunucusu) ve KVKK/GDPR erişim kısıtları",
      en: "Evidence storage requirement (e.g., customer Azure Storage Blob or vendor forensic vault) and GDPR/KVKK access controls",
    },
    pocTest: {
      tr: "Bir engelleme kuralını tetikle; olay kaydında orijinal dosyanın adli kopyasının yakalandığını ve yetkisiz analistin göremediğini doğrula.",
      en: "Trigger a block incident; confirm original file evidence is captured in encrypted storage and restricted to authorized reviewers.",
    },
    acceptanceMetric: {
      tr: "İhlal dosyası bütünlüğü korunarak depolanmalı, indirme/görüntüleme erişimi rol bazlı (RBAC) loglanmalıdır.",
      en: "Matched file is preserved intact in encrypted storage with RBAC-restricted, audit-logged reviewer access.",
    },
  },
  "data_security.endpoint_dlp.offline_partial_fingerprint": {
    ontologyId: "data_security.endpoint_dlp.offline_partial_fingerprint",
    scopeAxes: {
      tr: "Çevrimdışı koruma: İnternet/VPN kesikken uç noktada yerel politika ve parmak izi (fingerprint) değerlendirmesi · Yeniden bağlanınca log senkronu",
      en: "Offline enforcement: Local policy & fingerprint inspection with zero internet/VPN connectivity · Delayed log sync on reconnect",
    },
    packageCheck: {
      tr: "Çevrimdışı yerel sınıflandırma ve kısmi belge eşleştirme desteği (bulut bağımlılığı olmadan engelleme)",
      en: "Local offline classification and partial document matching without requiring cloud round-trip",
    },
    pocTest: {
      tr: "Test cihazının Wi-Fi/Ethernet bağlantısını tamamen kes; hassas belgeyi USB’ye kopyalamayı dene, ardından ağı açıp olayın merkeze aktığını gör.",
      en: "Disconnect Wi-Fi/Ethernet completely, attempt copying a sensitive file to USB, then reconnect and verify queued alerts sync centrally.",
    },
    acceptanceMetric: {
      tr: "Tamamen çevrimdışı iken engelleme gecikmesiz çalışmalı ve cihaz internete döndüğünde olay kaydı kayıpsız senkronize olmalıdır.",
      en: "Enforcement blocks offline with zero bypass, and queued incident logs sync intact upon reconnection.",
    },
  },
  "data_security.endpoint_dlp.dynamic_screen_watermark_capture_block": {
    ontologyId: "data_security.endpoint_dlp.dynamic_screen_watermark_capture_block",
    scopeAxes: {
      tr: "Ekran koruma: Hassas belgelerde dinamik kullanıcı filigranı veya ekran görüntüsü / ekran paylaşımı (screen capture) kısıtlama",
      en: "Screen protection: Dynamic user watermarking or screen-capture / screen-sharing restriction for sensitive files",
    },
    packageCheck: {
      tr: "Bu özellik çoğunlukla ek ajan/VDI veya gelişmiş hak yönetimi (RMS/IRM) katmanı gerektirir; paket kapsamı netleştirilmelidir",
      en: "Often requires advanced IRM/RMS, VDI, or dedicated agent module; verify exact licensing and OS prerequisites",
    },
    pocTest: {
      tr: "Hassas etiketli dosya açıkken Snipping Tool / ekran görüntüsü veya toplantı ekran paylaşımı başlatıp korumanın tetiklendiğini test et.",
      en: "With a sensitive file open, trigger Snipping Tool / screenshot or meeting screen share and verify capture protection/watermarking.",
    },
    acceptanceMetric: {
      tr: "Ekran görüntüsü siyah/engelli çıkmalı veya kullanıcı kimliği içeren dinamik filigran görünür olmalıdır.",
      en: "Screen capture is blocked/blanked or dynamic user-identifying watermark remains visibly enforced.",
    },
  },
  "data_security.cloud_dlp.exact_data_match_edm": {
    ontologyId: "data_security.cloud_dlp.exact_data_match_edm",
    scopeAxes: {
      tr: "Doğruluk: Müşteri/TCKN/kart tablosundan tuzlanmış (salted) hash ile birebir kayıt eşleştirme · Yanlış pozitif (FP) oranını düşürme",
      en: "Precision: Salted-hash Exact Data Match (EDM) against customer/PII tables · Minimizing false positives across endpoints & cloud",
    },
    packageCheck: {
      tr: "M365 E5 / E5 Compliance (Purview EDM) veya 3. parti EDM şema limiti (maksimum satır sayısı & güncelleme sıklığı)",
      en: "M365 E5 / E5 Compliance (Purview EDM) or 3rd-party EDM row limit & refresh cadence",
    },
    pocTest: {
      tr: "1.000 sentetik müşteri kaydından oluşan EDM tablosu yükle; gerçek eşleşen 2 alanlı belge ile rastgele sayılar içeren sahte belgeyi kıyasla.",
      en: "Upload a 1,000-row synthetic EDM table; test a true 2-field match document versus a decoy file containing random lookalike numbers.",
    },
    acceptanceMetric: {
      tr: "Gerçek EDM kaydı %100 yakalanmalı, rastgele sahte veri içeren dosyada yanlış pozitif (FP) üretilmemelidir.",
      en: "True EDM records trigger 100% detection while decoy files with random lookalike numbers produce 0 false positives.",
    },
  },
  "data_security.cloud_dlp.genai_browser_prompt_dlp": {
    ontologyId: "data_security.cloud_dlp.genai_browser_prompt_dlp",
    scopeAxes: {
      tr: "GenAI kanalları: ChatGPT, Claude, Gemini vb. tarayıcı prompt yapıştırma & dosya yükleme engelleme · Kurumsal Copilot ayrımı",
      en: "GenAI channels: Blocking sensitive prompt paste & file uploads to ChatGPT, Claude, Gemini in browser · Distinct from corporate Copilot",
    },
    packageCheck: {
      tr: "Purview DSPM for AI + Endpoint DLP (Edge/Chrome) veya 3. parti SSE/SWG inline GenAI DLP modülü",
      en: "Purview DSPM for AI + Endpoint DLP (Edge/Chrome) or 3rd-party SSE/SWG inline GenAI DLP module",
    },
    pocTest: {
      tr: "Tarayıcıda kamuya açık bir GenAI sohbet penceresine hassas test metni yapıştırmayı ve gizli PDF yüklemeyi dene.",
      en: "Attempt pasting sensitive test text and uploading a confidential PDF into a public GenAI web chat in the browser.",
    },
    acceptanceMetric: {
      tr: "Kamuya açık GenAI sitesine hassas metin/dosya gönderimi engellenmeli; onaylı kurumsal AI aracında politika izinli çalışmalıdır.",
      en: "Sensitive prompt/file submission to public GenAI tools is blocked while approved corporate AI tools operate per policy.",
    },
  },

  // =========================================================================
  // Vertical #2: Enterprise EDR / XDR (Defender P2 · CrowdStrike · SentinelOne)
  // =========================================================================
  "endpoint_security.epp_prevention.ngav_malware_prevention": {
    ontologyId: "endpoint_security.epp_prevention.ngav_malware_prevention",
    scopeAxes: {
      tr: "OS: Windows, macOS, Linux · Modlar: İmzasız ML tespiti, dosya-dışı (fileless) bellek enjeksiyonu & fidye yazılımı (ransomware) önleme · Çevrimdışı koruma",
      en: "OS: Windows, macOS, Linux · Modes: Signatureless ML, fileless memory-injection & ransomware prevention · Offline protection",
    },
    packageCheck: {
      tr: "M365 E3 (Defender P1) / E5 (Defender P2) veya 3. parti NGAV/EPP ana modülü — çevrimdışı ML motorunun temel pakette olup olmadığı doğrulanmalıdır",
      en: "M365 E3 (Defender P1) / E5 (Defender P2) or 3rd-party base NGAV/EPP module — verify offline ML engine inclusion",
    },
    pocTest: {
      tr: "İzole test cihazında zararsız EICAR + davranışsal PowerShell/fidye yazılımı simülatörü (Atomic Red Team) çalıştırıp önleme ve karantina hızını ölç.",
      en: "Run EICAR plus a safe behavioral PowerShell/ransomware simulator (Atomic Red Team) on an isolated endpoint and measure block/quarantine speed.",
    },
    acceptanceMetric: {
      tr: "Simüle zararlı yürütme şifreleme başlamadan engellenmeli, dosya karantinaya alınmalı ve olay konsolda süreç ağacıyla görünmelidir.",
      en: "Simulated malicious execution is blocked before encryption begins, quarantined automatically, and logged with full process tree.",
    },
  },
  "endpoint_security.edr_xdr_hunting.behavioral_edr_timeline": {
    ontologyId: "endpoint_security.edr_xdr_hunting.behavioral_edr_timeline",
    scopeAxes: {
      tr: "Telemetri: Süreç ağacı, ağ bağlantıları, kayıt defteri & komut satırı kaydı · Saklama süresi: 30 / 90 / 180 gün · MITRE ATT&CK eşlemesi",
      en: "Telemetry: Process tree, network sockets, registry & command-line logs · Retention: 30 / 90 / 180 days · MITRE ATT&CK mapping",
    },
    packageCheck: {
      tr: "M365 E5 (Defender for Endpoint P2) veya 3. parti EDR/Insight modülü — varsayılan telemetri saklama gün sayısı lisans kademesine göre değişir",
      en: "M365 E5 (Defender for Endpoint P2) or 3rd-party EDR/Insight module — verify default telemetry retention days in base SKU",
    },
    pocTest: {
      tr: "Çok adımlı saldırı zinciri (kimlik bilgisi dökümü + yanal hareket testi) simüle et; analistin 5 dk içinde kök nedeni zaman çizelgesinden çıkarabildiğini doğrula.",
      en: "Simulate a multi-stage chain (credential access + lateral movement test) and verify an analyst can trace root cause in the timeline within 5 min.",
    },
    acceptanceMetric: {
      tr: "Tüm alt süreçler, kullanıcı bağlamı ve MITRE teknik kimlikleri tek zaman çizelgesinde korele edilmeli ve KQL/avcılık sorgusuyla aranabilmelidir.",
      en: "All child processes, user context, and MITRE technique IDs correlate in one timeline and remain searchable via hunting queries.",
    },
  },
  "endpoint_security.edr_xdr_hunting.device_network_isolation": {
    ontologyId: "endpoint_security.edr_xdr_hunting.device_network_isolation",
    scopeAxes: {
      tr: "Müdahale: Tek tıkla ağ izolasyonu (containment) · İstisna: Yönetim konsolu & seçili SOC erişimi açık kalmalı · Otomatik playbook tetikleme",
      en: "Response: One-click network containment · Exception: Management console & SOC access stay reachable · Automated playbook trigger",
    },
    packageCheck: {
      tr: "M365 E5 (Defender P2) veya 3. parti EDR müdahale modülü — Windows/macOS/Linux izolasyon desteği ayrı ayrı kontrol edilmelidir",
      en: "M365 E5 (Defender P2) or 3rd-party EDR response module — verify containment parity across Windows, macOS, and Linux",
    },
    pocTest: {
      tr: "Test cihazını konsoldan ağ izolasyonuna al; dış internet ve yerel SMB/RDP erişiminin kesildiğini, ardından tek tıkla normale döndüğünü doğrula.",
      en: "Contain a test host from the console; confirm external web and lateral SMB/RDP drop immediately while console access remains, then lift isolation.",
    },
    acceptanceMetric: {
      tr: "İzolasyon 60 saniye içinde uygulanmalı, yalnızca yönetim kanalı açık kalmalı ve izolasyon kaldırıldığında ağ 60 saniyede geri gelmelidir.",
      en: "Containment enforces within 60 seconds keeping only management traffic alive, and restores cleanly within 60 seconds upon release.",
    },
  },
  "endpoint_security.edr_xdr_hunting.server_edr": {
    ontologyId: "endpoint_security.edr_xdr_hunting.server_edr",
    scopeAxes: {
      tr: "Sunucu OS: Windows Server 2016/2019/2022/2025 & Linux (RHEL, Ubuntu, SLES) · Yeniden başlatmasız kurulum & düşük CPU ayak izi",
      en: "Server OS: Windows Server 2016–2025 & Linux (RHEL, Ubuntu, SLES) · Rebootless install & low CPU footprint",
    },
    packageCheck: {
      tr: "M365 E5 sunucu kapsamaz — ayrı Microsoft Defender for Servers (P1/P2) gerekir; 3. parti ürünlerde sunucu/workload lisansı ayrı fiyatlanır",
      en: "M365 E5 does NOT license servers — requires Defender for Servers (P1/P2); 3rd-party suites price server/workload agents separately",
    },
    pocTest: {
      tr: "Bir Windows Server ve bir Linux (Ubuntu/RHEL) test sunucusuna ajanı yeniden başlatmadan kur ve CPU/RAM tüketimini 24 saat izle.",
      en: "Deploy the agent rebootlessly to a Windows Server and Linux (Ubuntu/RHEL) test host and monitor CPU/RAM overhead over 24 hours.",
    },
    acceptanceMetric: {
      tr: "Ajan yeniden başlatma gerektirmeden bağlanmalı, ortalama CPU tüketimi <%3 kalmalı ve sunucu olayları iş istasyonlarıyla aynı konsolda toplanmalıdır.",
      en: "Agent connects rebootlessly, averages <3% CPU overhead, and reports into the same console as workstations.",
    },
  },
  "endpoint_security.edr_xdr_hunting.managed_mdr_overwatch": {
    ontologyId: "endpoint_security.edr_xdr_hunting.managed_mdr_overwatch",
    scopeAxes: {
      tr: "7/24 İnsan Analist: Proaktif tehdit avcılığı, eskalasyon SLA’sı (15–30 dk) ve yetkili otomatik/yarı-otomatik müdahale kapsamı",
      en: "24/7 Human Analysts: Proactive threat hunting, escalation SLA (15–30 min), and authorized containment scope",
    },
    packageCheck: {
      tr: "M365 E5 içinde 7/24 MDR yoktur (ayrı Defender Experts for XDR gerekir); 3. parti ürünlerde MDR/OverWatch ek katmandır",
      en: "Not included in M365 E5 (requires Defender Experts for XDR add-on); 3rd-party MDR/OverWatch is an add-on tier",
    },
    pocTest: {
      tr: "PoC süresince önceden haber verilmiş bir saldırı simülasyonu başlatıp MDR ekibinin bildirim süresini, rapor kalitesini ve aksiyon önerisini ölç.",
      en: "Run a coordinated attack simulation during PoC and measure MDR notification latency, triage quality, and containment guidance.",
    },
    acceptanceMetric: {
      tr: "Kritik olay bildirimi sözleşmedeki SLA içinde (örn. <30 dk) net kök neden ve adım adım müdahale planıyla ulaşmalıdır.",
      en: "Critical alert notification arrives within contracted SLA (e.g., <30 min) with clear root cause and actionable remediation steps.",
    },
  },
  "endpoint_security.vulnerability_exposure.realtime_cve_inventory": {
    ontologyId: "endpoint_security.vulnerability_exposure.realtime_cve_inventory",
    scopeAxes: {
      tr: "Kapsam: OS & 3. parti uygulama CVE taraması (tarayıcı, PDF, Java, OpenSSL) · KEV / istismar olasılığı (EPSS) önceliklendirmesi",
      en: "Scope: OS & 3rd-party app CVE discovery (browsers, PDF, Java, OpenSSL) · CISA KEV / exploit-likelihood prioritization",
    },
    packageCheck: {
      tr: "M365 E5 (Defender Vulnerability Management Core dahil; gelişmiş sertifika/tarayıcı eklentisi için add-on); 3. parti ürünlerde Spotlight/VM modülü",
      en: "M365 E5 includes Defender Vulnerability Management Core (add-on for advanced features); 3rd-party requires VM/Spotlight module",
    },
    pocTest: {
      tr: "Test cihazına bilinen eski bir uygulama sürümü (örn. eski 7-Zip/Chrome) kur; CVE tespit süresini ve yama sonrası kapanma hızını ölç.",
      en: "Install a known outdated app version (e.g., older 7-Zip/Chrome) on a test host; measure CVE detection latency and post-patch clearance.",
    },
    acceptanceMetric: {
      tr: "Bilinen CVE 24 saat içinde doğru CVSS/istismar önceliğiyle listelenmeli ve güncelleme sonrası otomatik olarak kapanmalıdır.",
      en: "Known CVE appears within 24h with accurate exploit priority and clears automatically after remediation.",
    },
  },

  // =========================================================================
  // Vertical #3: Email Security & BEC (Defender O365 P2 · Proofpoint · Mimecast)
  // =========================================================================
  "email_collab_security.inbound_phish_malware.attachment_sandbox_detonation": {
    ontologyId: "email_collab_security.inbound_phish_malware.attachment_sandbox_detonation",
    scopeAxes: {
      tr: "Dosya tipleri: Office makrolu, PDF, arşiv (ZIP/ISO/HTML) · Modlar: Dinamik teslimat (Dynamic Delivery) vs. teslimat öncesi bekletme",
      en: "File types: Macro Office docs, PDF, archives (ZIP/ISO/HTML) · Modes: Dynamic Delivery vs. pre-delivery hold",
    },
    packageCheck: {
      tr: "Defender for Office 365 Plan 1 / Plan 2 (M365 E5 veya BP dahil); 3. parti ürünlerde TAP / Attachment Protect modülü",
      en: "Defender for Office 365 P1/P2 (in M365 E5/BP); 3rd-party requires TAP / Attachment Protect add-on",
    },
    pocTest: {
      tr: "Test posta kutusuna şifresiz ve iç içe arşivli zararsız test eki gönder; analiz gecikmesini ve dinamik teslimat davranışını ölç.",
      en: "Send a safe nested-archive test attachment to a pilot mailbox; measure detonation latency and dynamic delivery behavior.",
    },
    acceptanceMetric: {
      tr: "Zararlı ek kullanıcı açmadan karantinaya alınmalı; temiz iş eklerinde teslimat gecikmesi kabul edilebilir eşikte (<2 dk) kalmalıdır.",
      en: "Malicious attachment is quarantined before user access while clean business attachments deliver within <2 min.",
    },
  },
  "email_collab_security.inbound_phish_malware.time_of_click_url_protection": {
    ontologyId: "email_collab_security.inbound_phish_malware.time_of_click_url_protection",
    scopeAxes: {
      tr: "Kanallar: E-posta + Teams/Office içi bağlantılar · Korumalar: URL yeniden yazma (rewriting), yönlendirme zinciri takibi & tıklama anı tarama",
      en: "Channels: Email + Teams/Office links · Controls: URL rewriting, redirect-chain inspection & time-of-click detonation",
    },
    packageCheck: {
      tr: "Defender for Office 365 Safe Links (M365 E5 / BP) veya 3. parti URL Defense / Targeted Threat Protection",
      en: "Defender for Office 365 Safe Links (M365 E5 / BP) or 3rd-party URL Defense / TTP module",
    },
    pocTest: {
      tr: "Teslim anında temiz olup sonradan zararlıya yönlenen bir test URL’sine 15 dk sonra tıklayıp tıklama anı engellemesini doğrula.",
      en: "Click a test URL that turns malicious post-delivery (delayed weaponization) and confirm time-of-click blocking.",
    },
    acceptanceMetric: {
      tr: "Tıklama anında zararlı hedef engellenmeli, kullanıcıya kurumsal uyarı sayfası gösterilmeli ve tıklama loglanmalıdır.",
      en: "Malicious destination is blocked at click time with a branded warning page and audit log entry.",
    },
  },
  "email_collab_security.inbound_phish_malware.bec_behavioral_impersonation": {
    ontologyId: "email_collab_security.inbound_phish_malware.bec_behavioral_impersonation",
    scopeAxes: {
      tr: "Saldırı tipleri: Yük/link içermeyen CFO/tedarikçi fatura dolandırıcılığı (BEC), benzer alan adı (lookalike) & ele geçirilmiş tedarikçi hesabı",
      en: "Attack types: Payloadless CFO/vendor invoice fraud (BEC), lookalike domains & compromised supplier account takeover",
    },
    packageCheck: {
      tr: "M365 E5 (Defender O365 P2 kimlik taklidi) vs. API tabanlı davranışsal ML (Abnormal / Proofpoint / Mimecast) farkı PoC’de ölçülmelidir",
      en: "Compare M365 E5 impersonation rules vs. API-based behavioral ML (Abnormal / Proofpoint / Mimecast) during PoC",
    },
    pocTest: {
      tr: "Bağlantı ve ek içermeyen, yalnızca acil havale/IBAN değişikliği isteyen 5 gerçekçi BEC senaryosunu pilot posta kutularına gönder.",
      en: "Send 5 realistic payloadless BEC scenarios (urgent wire/IBAN change from lookalike/external sender) to pilot mailboxes.",
    },
    acceptanceMetric: {
      tr: "5 BEC senaryosunun en az 4’ü yüksek güvenle karantina/uyarı almalı; normal yönetici yazışmalarında yanlış pozitif oranı <%1 kalmalıdır.",
      en: "At least 4 of 5 BEC scenarios are flagged/quarantined with <1% false positives on normal executive mail.",
    },
  },
  "email_collab_security.inbound_phish_malware.qr_code_quishing_detection": {
    ontologyId: "email_collab_security.inbound_phish_malware.qr_code_quishing_detection",
    scopeAxes: {
      tr: "Yöntem: E-posta gövdesindeki görsel/PDF içindeki QR kodların OCR ile çözülüp hedef URL’nin kimlik avı analizinden geçirilmesi",
      en: "Method: Decoding QR codes embedded inside inline images/PDFs via OCR and inspecting destination URLs for credential phishing",
    },
    packageCheck: {
      tr: "Güncel OCR + QR kod çözümleme özelliğinin ek ücret olmadan aktif olup olmadığı doğrulanmalıdır",
      en: "Verify inline image & PDF QR-code decoding is enabled in the quoted tier without separate add-ons",
    },
    pocTest: {
      tr: "Kimlik avı test URL’sine yönlendiren bir QR kodu PNG görsel ve PDF eki içine gömüp pilot kullanıcıya gönder.",
      en: "Embed a QR code pointing to a simulated phishing URL inside both an inline PNG and a PDF attachment and send to a pilot user.",
    },
    acceptanceMetric: {
      tr: "Her iki formatta da QR kodu çözülüp ileti teslim öncesi engellenmeli veya karantinaya taşınmalıdır.",
      en: "QR codes in both PNG and PDF formats are decoded and the message is blocked or quarantined pre-delivery.",
    },
  },
  "email_collab_security.email_secops_training.dmarc_dkim_enforcement": {
    ontologyId: "email_collab_security.email_secops_training.dmarc_dkim_enforcement",
    scopeAxes: {
      tr: "Protokoller: SPF/DKIM/DMARC (p=reject) doğrulama, ARC zinciri desteği & gelen/giden alan adı sahteciliği (spoofing) raporlaması",
      en: "Protocols: SPF/DKIM/DMARC (p=reject) enforcement, ARC chain support & inbound/outbound spoofing visibility",
    },
    packageCheck: {
      tr: "Gelen doğrulama çoğu pakette vardır; giden DMARC raporlama/yönetimi (hosted DMARC) çoğunlukla ek modüldür",
      en: "Inbound enforcement is standard; hosted outbound DMARC reporting/management is often a separate module",
    },
    pocTest: {
      tr: "Kurum alan adını taklit eden yetkisiz bir SMTP kaynağından test e-postası gönderip reddetme/karantina davranışını doğrula.",
      en: "Send a spoofed test email impersonating your corporate domain from an unauthorized SMTP host and verify rejection/quarantine.",
    },
    acceptanceMetric: {
      tr: "Yetkisiz alan adı taklidi %100 reddedilmeli veya karantinaya alınmalı; yetkili 3. parti göndericiler (ERP/CRM) kesintisiz geçmelidir.",
      en: "Unauthorized domain spoofing is 100% blocked/quarantined while authorized third-party senders (ERP/CRM) pass cleanly.",
    },
  },
  "email_collab_security.email_secops_training.automated_email_remediation": {
    ontologyId: "email_collab_security.email_secops_training.automated_email_remediation",
    scopeAxes: {
      tr: "Teslim Sonrası Müdahale: ZAP / otomatik geri çekme (clawback) · Tüm etkilenen posta kutularından toplu silme & kullanıcı bildirimi",
      en: "Post-Delivery Remediation: ZAP / automated clawback · Bulk purge across all affected mailboxes & audit log",
    },
    packageCheck: {
      tr: "Defender for Office 365 P2 (AIR + ZAP) veya 3. parti ürünlerde Microsoft Graph API tabanlı post-delivery clawback lisansı",
      en: "Defender for Office 365 P2 (AIR + ZAP) or 3rd-party Graph API post-delivery remediation module",
    },
    pocTest: {
      tr: "3 pilot posta kutusuna teslim edilmiş bir test iletisini konsoldan tek aksiyonla geri çek ve silinme süresini ölç.",
      en: "Deliver a benign test email to 3 pilot mailboxes, trigger a single remediation/purge action, and measure removal time.",
    },
    acceptanceMetric: {
      tr: "İleti 3 posta kutusunun tamamından <2 dk içinde temizlenmeli ve kimin açıp tıkladığı tek raporda görünmelidir.",
      en: "Email is purged from all 3 mailboxes within <2 min with a unified report of opens/clicks.",
    },
  },

  // =========================================================================
  // Vertical #4: M365 Immutable Backup (Microsoft 365 Backup · Veeam · Rubrik)
  // =========================================================================
  "backup_archiving_ediscovery.immutable_saas_backup.airgapped_immutable_copy": {
    ontologyId: "backup_archiving_ediscovery.immutable_saas_backup.airgapped_immutable_copy",
    scopeAxes: {
      tr: "Fidye Koruması: Mantıksal hava boşluğu (air-gap), WORM / Object Lock değişmezliği & M365 Global Admin ele geçirilse dahi silinememe",
      en: "Ransomware Resilience: Logical air-gap, WORM / Object Lock immutability & zero-trust isolation from compromised M365 Global Admin",
    },
    packageCheck: {
      tr: "M365 E5 yedekleme içermez — Microsoft 365 Backup (GB başı PAYG) veya 3. parti SaaS yedekleme (Veeam/Rubrik/AvePoint) gerekir",
      en: "M365 E5 does NOT include backup — requires Microsoft 365 Backup (PAYG per GB) or 3rd-party SaaS backup (Veeam/Rubrik/AvePoint)",
    },
    pocTest: {
      tr: "Yedekleme yöneticisi veya M365 Global Admin hesabıyla değişmez (immutable) saklama süresindeki bir yedeği silmeyi/kısaltmayı dene.",
      en: "Attempt deleting or shortening retention on an immutable backup snapshot using both Backup Admin and M365 Global Admin roles.",
    },
    acceptanceMetric: {
      tr: "Değişmezlik süresi dolmadan yedek silinememeli ve silme girişimi yüksek öncelikli güvenlik uyarısı üretmelidir.",
      en: "Snapshot cannot be deleted or shortened prior to lock expiry, and the attempt triggers a high-severity security alert.",
    },
  },
  "backup_archiving_ediscovery.immutable_saas_backup.fast_bulk_pitr_restore": {
    ontologyId: "backup_archiving_ediscovery.immutable_saas_backup.fast_bulk_pitr_restore",
    scopeAxes: {
      tr: "Kurtarma Hızı (RTO): Fidye yazılımı sonrası 500+ SharePoint sitesi / OneDrive hesabını belirli zamana (PITR) toplu döndürme hızı",
      en: "Recovery Speed (RTO): Bulk Point-in-Time Restore (PITR) throughput across 500+ SharePoint sites / OneDrive accounts post-ransomware",
    },
    packageCheck: {
      tr: "Microsoft 365 Backup Storage API entegrasyonu (yüksek hız) vs. klasik Graph API (throttling riski) mimarisi doğrulanmalıdır",
      en: "Verify whether vendor uses Microsoft 365 Backup Storage API (high throughput) vs. standard Graph API (subject to throttling)",
    },
    pocTest: {
      tr: "Test SharePoint sitesindeki 1.000 dosyayı toplu şifrele/sil ve önceki zaman noktasına (PITR) tam geri dönüş süresini kronometreyle ölç.",
      en: "Bulk-encrypt/delete 1,000 files in a test SharePoint site and time a full Point-in-Time Restore (PITR).",
    },
    acceptanceMetric: {
      tr: "Tüm dosyalar, sürüm geçmişi ve klasör yapısı eksiksiz geri dönmeli ve ölçülen GB/saat hızı kurum RTO hedefini karşılamalıdır.",
      en: "All files, version history, and folder hierarchy restore intact at throughput meeting organizational RTO targets.",
    },
  },
  "backup_archiving_ediscovery.immutable_saas_backup.granular_item_permission_restore": {
    ontologyId: "backup_archiving_ediscovery.immutable_saas_backup.granular_item_permission_restore",
    scopeAxes: {
      tr: "Kapsam: Tekil e-posta, takvim, Teams sohbet/kanal, tek dosya & SharePoint öğe izinleriyle (ACL) geri yükleme · Farklı kullanıcıya aktarım",
      en: "Scope: Single email, calendar, Teams chat/channel, individual file & SharePoint ACL permission restore · Cross-user restore",
    },
    packageCheck: {
      tr: "Microsoft 365 Backup’ın site/kutu seviyesi vs. tekil öğe kurtarma sınırları ile 3. parti granüler kurtarma farkı kıyaslanmalıdır",
      en: "Compare Microsoft 365 Backup site/mailbox granularity against 3rd-party item-level & permission restore capabilities",
    },
    pocTest: {
      tr: "Tek bir e-postayı ve özel izinli bir SharePoint dosyasını sil; yalnızca o öğeyi orijinal izinleriyle birlikte geri yükle.",
      en: "Delete a single email and a SharePoint file with custom ACL permissions; restore only those items with original permissions intact.",
    },
    acceptanceMetric: {
      tr: "Tekil öğe tüm kutuyu/siteyi ezmeden geri yüklenmeli ve özel paylaşım izinleri (ACL) bozulmadan korunmalıdır.",
      en: "Single items restore without overwriting the mailbox/site, preserving custom ACL sharing permissions.",
    },
  },
  "backup_archiving_ediscovery.immutable_saas_backup.entra_id_intune_config_backup": {
    ontologyId: "backup_archiving_ediscovery.immutable_saas_backup.entra_id_intune_config_backup",
    scopeAxes: {
      tr: "Kimlik & Politika Yedeği: Entra ID kullanıcı/grup/Conditional Access politikaları & Intune cihaz profilleri · Fark (diff) karşılaştırması",
      en: "Identity & Policy Backup: Entra ID users/groups/Conditional Access policies & Intune device profiles · Drift diff comparison",
    },
    packageCheck: {
      tr: "Entra ID ve Intune yedeklemesi çoğu üründe ayrı lisanslanır; M365 yedekleme paketine dahil olup olmadığı kontrol edilmelidir",
      en: "Entra ID & Intune configuration backup is frequently licensed separately; verify inclusion in the base M365 backup quote",
    },
    pocTest: {
      tr: "Test amaçlı bir Entra ID güvenlik grubunu ve Conditional Access kuralını sil/değiştir; yedekten önceki haline döndür.",
      en: "Modify/delete a test Entra ID security group and Conditional Access policy, then restore them from backup.",
    },
    acceptanceMetric: {
      tr: "Grup üyelikleri ve Conditional Access ayarları eksiksiz geri yüklenmeli, değişiklik farkı (diff) konsolda görünmelidir.",
      en: "Group memberships and Conditional Access settings restore intact with clear before/after diff visibility.",
    },
  },
  "backup_archiving_ediscovery.immutable_saas_backup.byo_storage_azure_aws": {
    ontologyId: "backup_archiving_ediscovery.immutable_saas_backup.byo_storage_azure_aws",
    scopeAxes: {
      tr: "Veri Egemenliği: Müşterinin kendi Azure Blob / AWS S3 kovasında (BYO Storage) yedek tutma · Bölge kilidi (AB/TR) & kendi şifreleme anahtarı (BYOK)",
      en: "Data Sovereignty: Customer-owned Azure Blob / AWS S3 bucket (BYO Storage) · Regional residency (EU/TR) & BYOK encryption",
    },
    packageCheck: {
      tr: "SaaS dahil depolama vs. BYO Azure/AWS depolama seçeneği ve çıkış (egress) maliyeti sözleşmede netleştirilmelidir",
      en: "Clarify vendor-hosted storage vs. BYO Azure/AWS bucket option and any data-egress fees in the contract",
    },
    pocTest: {
      tr: "Yedek hedefi olarak seçilen bölgedeki (örn. AB) depolama alanını bağla ve veri yerleşiminin başka bölgeye taşmadığını doğrula.",
      en: "Configure backup storage in the target compliance region (e.g., EU) and verify residency plus encryption key control.",
    },
    acceptanceMetric: {
      tr: "Tüm yedek verisi yalnızca belirlenen coğrafi bölgede şifreli olarak depolanmalı ve çıkış (export) kilidi bulunmamalıdır.",
      en: "All backup data resides encrypted exclusively in the designated region with documented portability/exit support.",
    },
  },
};
