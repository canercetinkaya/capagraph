import type { CapabilityCategory, LocalizedText } from "./catalog";

const q = (tr: string, en: string): LocalizedText => ({ tr, en });

/** Editorial PoC questions, not coverage or product claims. Keep each category focused on outcomes. */
export const MIGRATION_CHECKLIST = {
  collaboration_meetings: [
    q("Harici katılımcıyla bir toplantıyı ve kaydı tamamlayın; kimlik, erişim ve saklamayı kontrol edin.", "Run a meeting with an external participant and a recording; verify identity, access and retention."),
    q("Bir pilot çalışma alanını taşıyın; geçmiş, dosya izinleri ve bağlantılardaki kayıpları kaydedin.", "Migrate a pilot workspace; record losses in history, file permissions and links."),
  ],
  voice_telephony: [
    q("Örnek numarayı taşıyın; acil arama, kuyruk ve mesai dışı yönlendirmeyi ülke bazında doğrulayın.", "Port a test number; verify emergency calling, queues and after-hours routing for each country."),
    q("Operatör bağlantısı kesildiğinde alternatif arama yolunu ve çağrı kayıtlarını doğrulayın.", "Disconnect the carrier path; verify failover calling and call records."),
  ],
  endpoint_uem_remote: [
    q("Her zorunlu işletim sisteminde kayıt, ilk yapılandırma ve yazılım geri alma adımlarını ölçün.", "Measure enrollment, initial configuration and app rollback on every required OS."),
    q("Yönetici onayı, katılımsız destek ve denetim kayıtlarını ayrı ayrı doğrulayın.", "Validate admin consent, unattended support and audit records separately."),
  ],
  backup_continuity: [
    q("Bir Teams kanal gönderisini geri yükleyin; özgün gönderi, kanal sekmesinde HTML ve dışa aktarımı ayrı sayın.", "Recover a Teams channel post; distinguish a native post, an HTML tab in the channel and export only."),
    q("Yedek silme, saklama süresi kısaltma ve toplu geri yüklemeyi ayrı test edin; rolü, onayı ve süreyi kaydedin.", "Test backup deletion, retention shortening and bulk restore separately; record role, approval and elapsed time."),
  ],
  workflow_esign_bi: [
    q("Mevcut sözleşme veya onay akışını çalıştırın; harici imzalayanları ve denetim izini doğrulayın.", "Run an existing agreement or approval workflow; verify external signers and the audit trail."),
    q("Kritik raporu aynı veri ve izinlerle yeniden üretin; yenileme süresi ve paylaşım biçimini karşılaştırın.", "Recreate a critical report with the same data and permissions; compare refresh time and sharing options."),
  ],
  purview_data_security: [
    q("Aynı sentetik hassas dosyayla zorunlu işletim sistemi, kanal ve uygulamalarda engelleme ile denetimi ayrı test edin.", "Use the same synthetic sensitive file to test blocking and auditing separately across required OSs, channels and apps."),
    q("Bir istisna ve bir yanlış pozitifte gerekçe, uyarı ve inceleme kayıtlarını karşılaştırın.", "Compare justification, notification and investigation records for an exception and a false positive."),
  ],
  ai_copilot_governance: [
    q("Yönetilen ve BYOD cihazlarında kurumsal ve tüketici YZ uygulamalarını ayrı deneyin; istem, ek ve yapıştırmayı karıştırmayın.", "Test enterprise and consumer AI apps separately on managed and BYOD devices; distinguish prompts, attachments and paste."),
    q("Bir ajan için yetki iptali ve denetim kaydı testini aynı kimlikle tamamlayın.", "Test permission revocation and audit logging for an agent using the same identity."),
  ],
  endpoint_security: [
    q("Desteklenen işletim sistemlerinde zararsız bir dosya için uzaktan kanıt toplama ve rol denetimini karşılaştırın.", "Compare remote evidence collection and role checks for a harmless test file on the supported OSs."),
    q("Kuruluşunuzun saklama penceresinde aynı sentetik olayı arayın; olay ayrıntıları ile müdahale kaydını doğrulayın.", "Look up the same synthetic event within your retention window; verify event detail and the response record."),
  ],
  email_collab_security: [
    q("Zararsız bir test URL’sini kullanarak teslim ve tıklama anındaki karar ile olay kaydını ayrı kontrol edin.", "Using a benign test URL, verify decisions and evidence at delivery and click time separately."),
    q("Bağlantı veya ek içermeyen, önceden etiketlenmiş sentetik BEC olayını ve meşru kontrolü ayrı değerlendirin.", "Assess a prelabeled synthetic BEC event without links or attachments separately from a legitimate control."),
    q("Teslim sonrası müdahalede posta kutusundan kaldırma, geri alma ve denetim izini ayrı kaydedin.", "Record mailbox removal, recovery and audit evidence separately for post-delivery response."),
  ],
  identity_zero_trust: [
    q("Bir eski uygulama, bir SaaS uygulaması ve bir yüklenici hesabı için erişim ve erişim iptalini doğrulayın.", "Verify access and revocation for one legacy app, one SaaS app and one contractor account."),
    q("Cihaz durumu değiştiğinde mevcut oturumun davranışını ve acil erişim yolunu kaydedin.", "Record what happens to an existing session and the emergency access path when device posture changes."),
  ],
} satisfies Record<CapabilityCategory, readonly LocalizedText[]>;

export type MicrosoftFit = "native" | "add-on" | "partial" | "documented-gap" | "unverified";

export interface MigrationCase {
  id: string;
  title: LocalizedText;
  vendorDetail: LocalizedText;
  vendorUrl: string;
  microsoftFit: MicrosoftFit;
  microsoftDetail: LocalizedText;
  microsoftUrl: string;
  test: LocalizedText;
  reviewedOn: string;
}

/** Product/edition-specific editorial review. Not part of the matrix evidence ledger. */
export const MIGRATION_CASES: Readonly<Record<string, readonly MigrationCase[]>> = {
  "veeam-m365": [{
    id: "teams-channel-post-recovery",
    title: q("Teams kanal gönderisini kurtarma biçimi", "Teams channel post recovery format"),
    vendorDetail: q("Veeam Data Cloud Flex Restore, gönderileri özgün kanalda yeni bir sekmeye HTML dosyası olarak geri yükler; özgün Teams gönderisi olarak değil.", "Veeam Data Cloud Flex Restore can recover posts as an HTML attachment in a new tab in the original channel, not as native Teams posts."),
    vendorUrl: "https://helpcenter.veeam.com/docs/vdc/userguide/m365_restore_teams_posts.html",
    microsoftFit: "documented-gap",
    microsoftDetail: q("Microsoft 365 Backup’ın yayımlanan içerik yedekleme kapsamı Exchange Online, SharePoint ve OneDrive’dır; Teams kanal gönderisi bu kapsamda listelenmez.", "The documented Microsoft 365 Backup content workloads are Exchange Online, SharePoint and OneDrive; Teams channel posts are outside that published scope."),
    microsoftUrl: "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview",
    test: q("Sentetik bir kanal gönderisini kurtarın. Kabul ölçütü özgün gönderiyse HTML sekmesini başarılı eşdeğerlik saymayın.", "Recover a synthetic channel post. If acceptance requires a native post, do not count an HTML tab as equivalent."),
    reviewedOn: "2026-12-08",
  }],
  "netskope-one-sse": [{
    id: "usb-content-enforcement",
    title: q("USB’ye hassas dosya kopyalama", "Copying a sensitive file to USB"),
    vendorDetail: q("Netskope Endpoint DLP, Netskope Client için isteğe bağlı bir eklentidir; USB’ye hassas dosya aktarımını denetleyebilir veya engelleyebilir.", "Netskope Endpoint DLP is an optional Netskope Client add-on that can monitor or block sensitive file transfers to USB."),
    vendorUrl: "https://docs.netskope.com/en/endpoint-data-loss-prevention",
    microsoftFit: "native",
    microsoftDetail: q("Purview Endpoint DLP, desteklenen cihazlarda korunan dosyaların USB belleğe kopyalanmasını denetleyebilir, uyarabilir veya engelleyebilir. Bu, her Microsoft 365 lisansına dahil olduğu anlamına gelmez.", "Purview Endpoint DLP can audit, warn on or block copying protected files to USB on supported devices. This is not a statement of inclusion in every Microsoft 365 license."),
    microsoftUrl: "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about",
    test: q("Aynı sentetik hassas dosyayı ve bir kontrol dosyasını USB’ye kopyalayın; zorunlu işletim sistemlerinde engeli ve olayı doğrulayın.", "Copy the same synthetic sensitive file and a control file to USB; verify the block and evidence on required OSs."),
    reviewedOn: "2026-12-08",
  }, {
    id: "netskope-printer-policy-boundary",
    title: q("Yazdırmada fiziksel hedef ve dosya dönüştürme", "Physical printer versus format conversion"),
    vendorDetail: q("Netskope, Endpoint DLP Device ve Content Control ilkelerinin Microsoft Print to PDF ve diğer biçim dönüştürme yazıcılarına uygulanmadığını belgeliyor.", "Netskope documents that Endpoint DLP Device and Content Control policies do not apply to Microsoft Print to PDF or other format-conversion printers."),
    vendorUrl: "https://docs.netskope.com/en/epdlpcontrol",
    microsoftFit: "native",
    microsoftDetail: q("Purview Endpoint DLP Windows yazıcı gruplarında dosyaya yazdırma ölçütü sunar. Kullanılan sürücü ve politikada aynı engelleme davranışı PoC’de doğrulanmalıdır.", "Purview Endpoint DLP documents a Windows printer-group print-to-file criterion. Equivalent enforcement for the specific driver and policy still requires a PoC."),
    microsoftUrl: "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about",
    test: q("Fiziksel yazdırma ile PDF’ye yazdırmayı ayrı test edin. Tarayıcıya yükleme veya PDF kaydetmeyi yazdırma testi yerine kullanmayın.", "Test physical printing and PDF printing separately. Do not substitute a browser upload or file save for a print test."),
    reviewedOn: "2026-12-08",
  }],
  "crowdstrike-falcon": [{
    id: "remote-evidence-collection",
    title: q("Uzaktan müdahale oturumunda dosya toplama", "File collection in a remote response session"),
    vendorDetail: q("Falcon Real Time Response, korunan uç noktalarda tekil veya toplu oturumları ve oturum dosyalarının alınmasını belgeler; satın alınan paketin yetkisini ayrı doğrulayın.", "Falcon Real Time Response documents single-host and batch sessions and retrieving session files on protected hosts; verify entitlement in the quoted package."),
    vendorUrl: "https://developer.crowdstrike.com/api-reference/collections/real-time-response/",
    microsoftFit: "add-on",
    microsoftDetail: q("Defender for Endpoint Plan 2 Live Response uzaktan adli veri toplamayı belgeler. Bu, Falcon’ın toplu oturum iş akışının bire bir karşılığı olduğu anlamına gelmez.", "Defender for Endpoint Plan 2 Live Response documents remote forensic collection. That does not establish parity with Falcon’s batch session workflow."),
    microsoftUrl: "https://learn.microsoft.com/en-us/defender-endpoint/live-response",
    test: q("Yalnızca yetkili pilot cihazlarda zararsız bir dosyayı alın; operatör rolünü ve toplanan dosyanın denetim kaydını karşılaştırın.", "Collect a harmless file on authorized pilot devices only; compare the operator role and the resulting audit record."),
    reviewedOn: "2026-12-08",
  }],
  "proofpoint-core-email": [{
    id: "mail-click-time-protection",
    title: q("E-postada tıklama anında URL kontrolü", "Email URL checks at click time"),
    vendorDetail: q("Proofpoint Core Email Protection, API ve e-posta ağ geçidi dağıtımlarında tıklama anı korumasını belgeliyor.", "Proofpoint Core Email Protection documents click-time protection across its API and secure email gateway deployments."),
    vendorUrl: "https://www.proofpoint.com/us/products/email-protection",
    microsoftFit: "add-on",
    microsoftDetail: q("Defender for Office 365 Plan 1 ve Plan 2 Safe Links, e-postada tıklama anı denetimi sağlar; bağlantı yeniden yazma ve desteklenen istemci koşullarını doğrulayın.", "Defender for Office 365 Plan 1 and Plan 2 Safe Links provides email time-of-click checks; validate URL rewriting and supported client requirements."),
    microsoftUrl: "https://learn.microsoft.com/en-us/defender-office-365/safe-links-about",
    test: q("Temsili istemcilerde zararsız test bağlantısı için teslim ile tıklama anındaki kanıtı ayrı kaydedin.", "Record delivery and click-time evidence separately for a harmless test URL across representative clients."),
    reviewedOn: "2026-12-08",
  }, {
    id: "mailbox-post-delivery-response",
    title: q("Teslim sonrası posta kutusu müdahalesi", "Post-delivery mailbox response"),
    vendorDetail: q("Proofpoint Core Email Protection, API ve ağ geçidi dağıtımları için teslim sonrası koruma sunar; teklifte hangi müdahale ve denetim işlevlerinin açık olduğunu doğrulayın.", "Proofpoint Core Email Protection documents post-delivery protection across API and secure email gateway deployments; verify which response and audit capabilities are available in the quoted package."),
    vendorUrl: "https://www.proofpoint.com/us/products/email-protection",
    microsoftFit: "partial",
    microsoftDetail: q("Microsoft Zero-hour Auto Purge (ZAP), Exchange Online’da teslim edilmiş iletilere sonradan işlem uygulayabilir. Eylem, tespit türüne ve ilkeye göre değişir; bu, her geri alma iş akışının eşdeğerliği değildir.", "Microsoft Zero-hour Auto Purge (ZAP) can act on messages already delivered to Exchange Online. Its action depends on detection and policy; this does not establish equivalent recovery workflows."),
    microsoftUrl: "https://learn.microsoft.com/microsoft-365/security/office-365-security/zero-hour-auto-purge",
    test: q("İzole posta kutusunda sentetik test iletisi için teslim sonrası işlemi ve yetkili geri almayı ayrı doğrulayın; zaman ve olay kaydını saklayın.", "In an isolated mailbox, verify the post-delivery action and authorized recovery separately for a synthetic test message; retain the timestamps and event evidence."),
    reviewedOn: "2026-12-08",
  }],
  "mimecast-email-sec": [{
    id: "mx-url-rewriting",
    title: q("Tıklama anı için URL yeniden yazmanın dağıtım kapsamı", "Deployment scope for click-time URL rewriting"),
    vendorDetail: q("Mimecast hizmet tanımı, tıklama anı incelemesi için URL yeniden yazmayı MX tabanlı dağıtımla sınırlar. Bu, API dağıtımında hiç URL incelemesi olmadığı anlamına gelmez.", "Mimecast’s service description limits URL rewriting for click-time inspection to MX-based deployments. This does not imply that API deployments lack all URL inspection."),
    vendorUrl: "https://mimecastsupport.zendesk.com/hc/en-us/articles/56326186701331-Mimecast-Email-Collaboration-Threat-Protection-Service-Description",
    microsoftFit: "add-on",
    microsoftDetail: q("Defender for Office 365 Plan 1 ve Plan 2 Safe Links, kapsamdaki e-postalarda tıklama anında kontrol sağlar. Yeniden yazma kapalıysa tıklama anı API kontrolü desteklenen Outlook istemcilerine bağlıdır.", "Defender for Office 365 Plans 1 and 2 provide Safe Links time-of-click checks for in-scope email. Without rewriting, click-time API checks depend on supported Outlook clients."),
    microsoftUrl: "https://learn.microsoft.com/en-us/defender-office-365/safe-links-about",
    test: q("Zararsız test bağlantısını, kullanılacak MX veya API dağıtımı ve gerekli Outlook istemcileriyle doğrulayın. Teslim taramasını tıklama anı kontrolü saymayın.", "Use a harmless test link in the intended MX or API deployment and required Outlook clients. Do not count delivery scanning as a click-time check."),
    reviewedOn: "2026-12-08",
  }, {
    id: "payloadless-bec",
    title: q("Bağlantısız ve eksiz BEC tespiti", "Payloadless BEC detection"),
    vendorDetail: q("Mimecast Advanced BEC Protection, zararlı bağlantı veya ek içermeyen olaylar için mesaj dili, iletişim ilişkileri ve kimliğe bürünme sinyallerini birlikte değerlendirir.", "Mimecast Advanced BEC Protection combines message language, communication relationships and impersonation signals for cases without malicious URLs or attachments."),
    vendorUrl: "https://mimecastsupport.zendesk.com/hc/en-us/articles/56326186701331-Mimecast-Email-Collaboration-Threat-Protection-Service-Description",
    microsoftFit: "partial",
    microsoftDetail: q("Defender for Office 365, kullanıcı ve etki alanı taklidi ile posta kutusu zekâsı için ilkeler sunar. Aynı tespit kapsamı veya aynı yanlış pozitif oranı belgelerden çıkarılamaz.", "Defender for Office 365 offers user and domain impersonation policies and mailbox intelligence. The documentation does not establish identical detection coverage or false-positive rates."),
    microsoftUrl: "https://learn.microsoft.com/en-us/defender-office-365/anti-phishing-policies-about",
    test: q("Bağlantı veya ek içermeyen sentetik BEC sonuçlarını meşru bir kontrolle karşılaştırın; kararın nedenini ve uygulanan eylemi kaydedin.", "Compare a synthetic payloadless BEC result with a legitimate control; record the decision rationale and resulting action."),
    reviewedOn: "2026-12-08",
  }],
  "sentinelone-singularity": [{
    id: "sentinelone-storyline-investigation",
    title: q("Storyline ile olay bağlamını birleştirme", "Connecting investigation context with Storyline"),
    vendorDetail: q("SentinelOne Storyline, ilgili süreç, dosya, ağ ve kimlik olaylarını görsel bir inceleme akışında birleştirir. Teklifteki kapsamı ve saklama süresini ayrıca doğrulayın.", "SentinelOne Storyline correlates related process, file, network and identity events into a visual investigation narrative. Confirm coverage and retention in the quoted package."),
    vendorUrl: "https://www.sentinelone.com/platform/endpoint-protection-platform/",
    microsoftFit: "native",
    microsoftDetail: q("Defender for Endpoint olay zaman çizelgesi ve süreç ağacını belgeler. Storyline ile aynı olayların ve ilişkilerin aynı ayrıntıyla görünmesi doğrulanmış değildir.", "Defender for Endpoint documents an alert timeline and process tree. Equivalent event coverage and relationship detail to Storyline have not been established."),
    microsoftUrl: "https://learn.microsoft.com/en-us/defender-endpoint/investigate-alerts",
    test: q("Zararsız sentetik bir olay kaydında her iki üründe süreç ilişkilerini ve analistin görebildiği bağlamı karşılaştırın.", "Compare process relationships and the context available to an analyst for the same harmless synthetic event."),
    reviewedOn: "2026-12-08",
  }],
  "forcepoint-dlp": [{
    id: "forcepoint-physical-print-scope",
    title: q("Fiziksel yazdırma ile PDF’ye yazdırmanın kapsamı", "Physical-print versus PDF-print coverage"),
    vendorDetail: q("Forcepoint DLP 10.1 Endpoint Printing kanalı yerel veya ağdaki fiziksel yazıcı sürücülerini destekler. Dosyaya veya PDF’ye yazdıran sürücüler bu kanalın belgelenen kapsamı dışındadır.", "The Forcepoint DLP 10.1 Endpoint Printing channel supports local or network drivers that print to physical devices. Drivers that print to a file or PDF are outside that documented channel scope."),
    vendorUrl: "https://help.forcepoint.com/dlp/10.1.0/dlphelp/D4D53F72-6D36-4D3A-8219-8D8F761E6685.html",
    microsoftFit: "native",
    microsoftDetail: q("Purview Endpoint DLP korunan dosyayı yazdırmada engelleme, uyarı ve denetim seçeneklerini ve Windows yazıcı gruplarında dosyaya yazdırma ölçütünü belgeler. Her PDF sürücüsü veya macOS için aynı kapsamı varsaymayın.", "Purview Endpoint DLP documents block, warn and audit for printing protected files and a print-to-file criterion in Windows printer groups. Do not infer parity for every PDF driver or for macOS."),
    microsoftUrl: "https://learn.microsoft.com/en-us/purview/endpoint-dlp-learn-about",
    test: q("Aynı sentetik dosyayı fiziksel yazıcı ve PDF hedefiyle ayrı ayrı değerlendirin. Kapsamı sürücü, işletim sistemi, ürün sürümü ve politika eylemiyle kaydedin.", "Evaluate the same synthetic file against physical and PDF print targets separately. Record driver, OS, product version and policy action."),
    reviewedOn: "2026-12-08",
  }],
  "rubrik-m365-backup": [{
    id: "retention-lock",
    title: q("Saklama kilidi altında erken silme", "Early deletion under retention lock"),
    vendorDetail: q("Rubrik’in Microsoft 365 için saklama kilitli SLA Domain’i korunan anlık görüntülerin saklama süresi dolmadan silinmesini engeller.", "Rubrik documents that its retention-locked SLA Domain for Microsoft 365 prevents deletion of protected snapshots during the retention period."),
    vendorUrl: "https://docs.rubrik.com/en-us/saas/saas/sla_retention_lock_m365.html",
    microsoftFit: "partial",
    microsoftDetail: q("Microsoft 365 Backup, kurtarma noktalarının üzerine yazılmasını engeller, ancak tüm silmeleri engellemez. Koruma kapsamından çıkarma ile saklama süresi değişikliğini ayrı değerlendirin.", "Microsoft 365 Backup prevents overwrites of restore-point data but does not block all deletion. Evaluate offboarding and retention changes separately."),
    microsoftUrl: "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview",
    test: q("İzole bir test yedeğinde, ilgili rollerle saklama dolmadan silme davranışını ayrı doğrulayın.", "Use an isolated test backup to verify the pre-expiration deletion behavior for each required role."),
    reviewedOn: "2026-12-08",
  }],
  "acronis-cyber-protect": [{
    id: "acronis-channel-html",
    title: q("Kanal konuşmalarını HTML olarak kurtarma", "Recovering channel conversations as HTML"),
    vendorDetail: q("Acronis Cyber Protect Cloud, kanal kurtarmada konuşmaları Dosyalar sekmesinde tek HTML dosyası olarak kurtarır. Tekil konuşmayı özgün biçimde geri yüklemez.", "Acronis Cyber Protect Cloud recovers channel conversations as one HTML file in the Files tab during channel recovery. It does not restore individual conversations as native posts."),
    vendorUrl: "https://www.acronis.com/en/support/documentation/CyberProtectionService/recovering-team-channels-or-files-in-team-channels.html",
    microsoftFit: "documented-gap",
    microsoftDetail: q("Microsoft 365 Backup’ın yayımlanan içerik kapsamı Exchange Online, SharePoint ve OneDrive’dır; Teams konuşmaları listelenmez.", "The documented Microsoft 365 Backup content scope covers Exchange Online, SharePoint and OneDrive, not Teams conversations."),
    microsoftUrl: "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview",
    test: q("Kanalı sentetik konuşmayla kurtarın; HTML kurtarmayı ve özgün gönderiyi ayrı kabul ölçütü olarak kaydedin.", "Recover a channel with a synthetic conversation; record HTML recovery and native posts as separate acceptance criteria."),
    reviewedOn: "2026-12-08",
  }],
};

/** Explicit product allowlists for the categories in this release. */
export const BACKUP_PILOT_IDS = new Set(["veeam-m365", "rubrik-m365-backup", "acronis-cyber-protect"]);

export const BACKUP_PILOT_CHECKS = [{
  id: "restore-format",
  name: q("Geri yükleme biçimi", "Restore fidelity"),
  criterion: q("Sentetik bir Teams kanal gönderisini kurtarın. Özgün gönderi zorunluysa HTML sekmesi veya HTML dosyası yeterli değildir.", "Recover a synthetic Teams channel post. If a native post is required, an HTML tab or file does not pass."),
}, {
  id: "retention-window",
  name: q("Saklama süresini kısaltma", "Shortening the retention window"),
  criterion: q("Test yedeğinde saklama süresini kısaltmayı deneyin. Kuruluşunuzun gerekli onayını, bekleme süresini ve kurtarma noktalarının durumunu doğrulayın.", "Attempt to shorten retention on test backup data. Verify your required approval, waiting period and restore-point availability."),
}, {
  id: "backup-deletion",
  name: q("Yedek silme koruması", "Backup deletion protection"),
  criterion: q("İzole test ortamında yetkili rollerle bir test kurtarma noktasını silme veya korumadan çıkarma davranışını karşılaştırın. Engelleme, kurtarma süresi ve denetim izi ayrı kanıtlardır.", "In an isolated test environment, compare deleting or offboarding a test restore point with authorized roles. A hard block, recoverability window and audit trail are distinct evidence."),
}] as const;

export const EMAIL_PILOT_IDS = new Set(["proofpoint-core-email", "mimecast-email-sec"]);

export const EMAIL_PILOT_CHECKS = [{
  id: "payloadless-bec",
  name: q("Bağlantısız ve eksiz BEC / kimliğe bürünme", "Payloadless BEC / impersonation"),
  criterion: q("İzole testte önceden etiketlenmiş, bağlantı ve ek içermeyen sentetik BEC örneğinde beklenen uyarı, bekletme veya karantinayı doğrulayın. Meşru kontrolün yanlış engellenmemesi de kabul ölçütüdür.", "In an isolated test, verify the required warning, hold or quarantine for a prelabeled synthetic BEC fixture containing no links or attachments. A legitimate control must not be incorrectly blocked."),
}, {
  id: "time-of-click",
  name: q("Tıklama anında URL koruması", "Time-of-click URL protection"),
  criterion: q("Zararsız test bağlantısı için dağıtım tipi ve gerekli istemcilerde tıklama anı kararını ve olay kaydını doğrulayın. Sadece teslimde kontrol veya sadece URL yeniden yazma yeterli değildir.", "For a harmless test link, verify the click-time verdict and event record in the intended deployment and required clients. Delivery-only scanning or rewriting alone does not pass."),
}, {
  id: "post-delivery",
  name: q("Teslim sonrası müdahale ve denetim", "Post-delivery response and audit"),
  criterion: q("İzole posta kutusunda sentetik iletinin teslimden sonraki işlemini, varsa yetkili geri almayı ve denetim kaydını doğrulayın. Sadece uyarı, posta kutusundan kaldırma şartını karşılamaz.", "In an isolated mailbox, verify the actual post-delivery action, authorized recovery if needed and an audit record for a synthetic message. An alert alone does not meet a removal requirement."),
}] as const;

export const EDR_PILOT_IDS = new Set(["crowdstrike-falcon", "sentinelone-singularity"]);

export const EDR_PILOT_CHECKS = [{
  id: "event-context",
  name: q("Olay bağlamı ve süreç ağacı", "Investigation context and process tree"),
  criterion: q("Aynı zararsız sentetik olay için zorunlu işletim sistemlerinde üst/alt süreçleri, zaman damgalarını ve iş akışı için gerekli olay ilişkilerini karşılaştırın.", "For the same harmless synthetic event on your required operating systems, compare parent/child processes, timestamps and relationships needed by the analyst."),
}, {
  id: "retention-export",
  name: q("Telemetri saklama ve dışa aktarma", "Telemetry retention and export"),
  criterion: q("Kuruluşunuzun gerekli saklama penceresinde örnek olayı bulun, onaylı rapora aktarın ve zaman damgası ile cihaz kimliğinin korunduğunu doğrulayın.", "Find an example event within your required retention window, export it to the approved report and verify that its timestamp and device identifier are preserved."),
}, {
  id: "analyst-audit",
  name: q("Analist yetkisi ve denetim kanıtı", "Analyst role and audit evidence"),
  criterion: q("Pilot ortamında okuma yetkili analistin kanıta erişimini ve işlem yapamadığını doğrulayın; ayrı bir yetkili test hesabının zararsız işleminin kaydını inceleyin.", "In the pilot, verify that a read-only analyst can access evidence but cannot initiate actions; inspect the audit record for a harmless action by a separate authorized test account."),
}] as const;

export const DLP_PILOT_IDS = new Set(["forcepoint-dlp", "netskope-one-sse"]);

export const DLP_PILOT_CHECKS = [{
  id: "usb-content-control",
  name: q("USB içerik denetimi", "USB content enforcement"),
  criterion: q("Pilot cihazda onaylı USB’ye sentetik hassas dosya ve hassas olmayan kontrol dosyası kopyalayın. İçerik engelini aygıtın tamamen engellenmesinden ayırın; eylem ve kaydı doğrulayın.", "On a pilot device, copy a synthetic sensitive file and a non-sensitive control file to approved USB media. Confirm the action and record, and distinguish content enforcement from blocking the entire device."),
}, {
  id: "physical-printing",
  name: q("Fiziksel yazdırma", "Physical printing"),
  criterion: q("Pilot yazıcıda hassas ve kontrol dosyasıyla test edin. İşletim sistemi ve sürücüyü kaydedin. Yalnız denetim yapılıyorsa gereken engelleme için geçti saymayın.", "Test a synthetic sensitive file and a control file on a pilot printer. Record OS and driver. Audit-only behavior does not pass a blocking requirement."),
}, {
  id: "pdf-printing",
  name: q("PDF’ye yazdırma", "Printing to PDF"),
  criterion: q("PDF sürücüsünü fiziksel yazıcıdan ayrı test edin. Zorunlu hedef test edilmediyse veya engelleme beklenirken yalnız denetlendiyse geçti saymayın.", "Test the PDF driver separately from a physical printer. Do not pass a required target that is untested or only audited when blocking is required."),
}, {
  id: "browser-upload",
  name: q("Tarayıcıda dosya yükleme", "Browser file uploads"),
  criterion: q("Onaylı bir pilot hedefe sentetik hassas dosya ve kontrol dosyası yükleyin. Yönetim durumu, tarayıcı ve eklenti önkoşullarını, politika eylemini ve olay kaydını not edin; yapıştırmayı ayrı test sayın.", "Upload synthetic sensitive and control files to an approved pilot destination. Record device management, browser and extension prerequisites, policy action and event evidence; treat clipboard paste as a separate test."),
}] as const;
