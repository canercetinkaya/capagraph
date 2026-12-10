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
      en: "Veeam Backup vs Microsoft 365 Backup",
      tr: "Veeam ve Microsoft 365 Backup karşılaştırması",
    },
    description: "Compare Veeam Backup for Microsoft 365 with native Microsoft 365 Backup. Check Exchange, SharePoint, OneDrive and Teams restore outcomes before choosing.",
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
          en: "Veeam Backup for Microsoft 365 documents Teams channel-post recovery in Veeam Explorer, but not back to the posts' original location in the channel. Test that outcome separately if it matters to your team.",
          tr: "Veeam Backup for Microsoft 365, Veeam Explorer ile Teams kanal gönderilerini kurtarmayı belgeliyor; ancak gönderiler kanaldaki özgün konumlarına dönmüyor. Bu sonuç sizin için önemliyse ayrı bir test maddesi yapın.",
        },
        sourceLabel: "Veeam Help Center",
        sourceUrl: "https://helpcenter.veeam.com/docs/vbo365/explorers/vet_restore_posts.html",
      },
    ],
  },
};

export function getComparisonDecisionLead(productId: string): ComparisonDecisionLead | null {
  return Object.prototype.hasOwnProperty.call(LEADS, productId) ? LEADS[productId] : null;
}
