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
};
