type LeadText = Readonly<{ en: string; tr: string }>;

interface ComparisonDecisionLead {
  title: LeadText;
  description: string;
  question: LeadText;
  points: ReadonlyArray<{ copy: LeadText; sourceLabel: string; sourceUrl: string }>;
}

// Deliberately scoped to an editor-reviewed search opportunity. No bulk keyword pages.
const LEADS: Readonly<Record<string, ComparisonDecisionLead>> = {
  "veeam-m365": {
    title: {
      en: "Veeam Data Cloud vs Microsoft 365 Backup",
      tr: "Veeam Data Cloud ve Microsoft 365 Backup karşılaştırması",
    },
    description: "Compare Veeam Data Cloud with Microsoft 365 Backup. See Exchange, SharePoint and OneDrive scope, and what a Teams channel-post restore actually returns.",
    question: {
      en: "Do you need to restore a mailbox, a site, or the original Teams conversation?",
      tr: "Posta kutusunu, siteyi mi yoksa Teams konuşmasını mı geri yüklemeniz gerekiyor?",
    },
    points: [
      {
        copy: {
          en: "Microsoft 365 Backup documents native protection for Exchange Online mailboxes, SharePoint sites and OneDrive accounts. Compare the restore options for the workload you actually use.",
          tr: "Microsoft 365 Backup, Exchange Online posta kutuları, SharePoint siteleri ve OneDrive hesapları için yerel yedeklemeyi belgeliyor. Karar vermeden önce kullandığınız hizmetin geri yükleme seçeneklerine bakın.",
        },
        sourceLabel: "Microsoft Learn",
        sourceUrl: "https://learn.microsoft.com/en-us/microsoft-365/backup/backup-overview",
      },
      {
        copy: {
          en: "With a Flex-based backup policy and Teams post backup enabled, Veeam Data Cloud restores channel posts as an HTML attachment in a new tab in the original channel. It does not recreate posts in the conversation feed.",
          tr: "Flex tabanlı yedekleme ilkesi kullanılıyorsa ve Teams gönderi yedeklemesi açıksa Veeam Data Cloud, gönderileri aynı kanalda açtığı yeni bir sekmeye HTML dosyası olarak ekliyor. Gönderiler konuşma akışına tek tek geri dönmüyor.",
        },
        sourceLabel: "Veeam Help Center",
        sourceUrl: "https://helpcenter.veeam.com/docs/vdc/userguide/m365_restore_teams_posts.html",
      },
    ],
  },
};

export function getComparisonDecisionLead(productId: string): ComparisonDecisionLead | null {
  return Object.prototype.hasOwnProperty.call(LEADS, productId) ? LEADS[productId] : null;
}
