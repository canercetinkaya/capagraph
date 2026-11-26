import roadmapSnapshot from "../../db/microsoft_roadmap_snapshot.json";

export interface LinkedRoadmapItem {
  id: number;
  title: string;
  status: string;
  gaDate: string;
  officialUrl: string;
  products: string[];
}

interface RawRoadmapEntry {
  id: number;
  title: string;
  description: string;
  status: string;
  gaDate: string;
  products: string[];
  officialUrl: string;
}

const RAW_ITEMS = ((roadmapSnapshot as { items?: RawRoadmapEntry[] }).items || []).filter(
  (it) => it.status.toLowerCase() !== "cancelled"
);

function matchItemToCapabilities(item: RawRoadmapEntry): string[] {
  const prods = item.products.map((p) => p.toLowerCase());
  const text = `${item.title} ${item.description} ${prods.join(" ")}`.toLowerCase();
  const matched = new Set<string>();

  // Purview / DLP / Compliance / Audit / eDiscovery
  if (prods.some((p) => p.includes("purview"))) {
    if (
      text.includes("copilot") ||
      text.includes("ai ") ||
      text.includes("sensitivity") ||
      text.includes("label") ||
      text.includes("dspm")
    ) {
      matched.add("dlp-copilot-mip-dspm");
    } else if (
      text.includes("ediscovery") ||
      text.includes("audit") ||
      text.includes("retention") ||
      text.includes("archive")
    ) {
      matched.add("core-exchange-mailbox");
    } else if (text.includes("on-premises") || text.includes("scanner") || text.includes("ocr")) {
      matched.add("dlp-onprem-network-ocr");
    } else {
      matched.add("dlp-teams-endpoint");
    }
  }

  // Copilot & AI Agents
  if (
    prods.some((p) => p.includes("copilot")) ||
    text.includes("copilot") ||
    text.includes("agent")
  ) {
    matched.add("dlp-copilot-mip-dspm");
  }

  // Voice & Contact Center
  if (
    prods.some((p) => p.includes("contact center")) ||
    text.includes("teams phone") ||
    text.includes("pstn") ||
    text.includes("call queue") ||
    text.includes("auto attendant")
  ) {
    matched.add("voice-cloud-pbx");
  }

  // Teams Collaboration & Meetings
  if (
    prods.some((p) => p === "microsoft teams" || p.includes("sharepoint") || p.includes("viva")) &&
    !matched.has("voice-cloud-pbx")
  ) {
    matched.add("collab-chat-meetings-webinars");
  }

  // Exchange / Outlook / OneDrive
  if (prods.some((p) => p.includes("outlook") || p.includes("exchange") || p.includes("onedrive"))) {
    matched.add("core-exchange-mailbox");
  }

  // Core Desktop Apps (Word, Excel, PowerPoint, OneNote, M365 app, Edge)
  if (
    prods.some((p) =>
      ["excel", "word", "powerpoint", "onenote", "microsoft 365 app", "microsoft edge"].some((k) =>
        p.includes(k)
      )
    )
  ) {
    matched.add("core-office-desktop-apps");
  }

  // Intune / Endpoint / Cloud PC
  if (
    prods.some((p) => p.includes("intune") || p.includes("windows 365") || p.includes("autopatch")) ||
    text.includes("intune") ||
    text.includes("cloud pc")
  ) {
    if (text.includes("remote") || text.includes("privilege") || text.includes("macos")) {
      matched.add("uem-mdm-remote-apple");
    } else {
      matched.add("core-intune-mdm");
    }
  }

  // Defender EDR / XDR / Email Phishing
  if (prods.some((p) => p.includes("defender")) || text.includes("defender")) {
    if (text.includes("phish") || text.includes("safe links") || text.includes("email")) {
      matched.add("sec-email-phish-sandbox");
    } else {
      matched.add("sec-edr-xdr");
    }
  }

  // Entra / Identity / Zero Trust
  if (prods.some((p) => p.includes("entra")) || text.includes("entra") || text.includes("conditional access")) {
    if (text.includes("governance") || text.includes("private access") || text.includes("internet access")) {
      matched.add("iam-ztna-sse-governance");
    } else {
      matched.add("core-entra-sso-mfa");
    }
  }

  // Power BI / Power Platform / Planner
  if (
    prods.some((p) =>
      ["power apps", "power automate", "power bi", "planner", "fabric"].some((k) => p.includes(k))
    )
  ) {
    matched.add("bi-enterprise-analytics");
  }

  // Backup
  if (text.includes("microsoft 365 backup") || text.includes("restore point")) {
    matched.add("backup-immutable-pitr");
  }

  return Array.from(matched);
}

const CAPABILITY_ROADMAP_MAP: Record<string, LinkedRoadmapItem[]> = {};
for (const item of RAW_ITEMS) {
  const capIds = matchItemToCapabilities(item);
  for (const cid of capIds) {
    if (!CAPABILITY_ROADMAP_MAP[cid]) CAPABILITY_ROADMAP_MAP[cid] = [];
    CAPABILITY_ROADMAP_MAP[cid].push({
      id: item.id,
      title: item.title,
      status: item.status,
      gaDate: item.gaDate,
      officialUrl: item.officialUrl,
      products: item.products,
    });
  }
}

// Prioritize "Rolling out" and "In development" first so upcoming launches surface immediately
function statusRank(st: string): number {
  const s = st.toLowerCase();
  if (s.includes("rolling")) return 0;
  if (s.includes("develop")) return 1;
  return 2;
}

for (const cid of Object.keys(CAPABILITY_ROADMAP_MAP)) {
  CAPABILITY_ROADMAP_MAP[cid].sort((a, b) => statusRank(a.status) - statusRank(b.status));
}

export function getRoadmapForCapability(capId: string): {
  upcomingCount: number;
  topItems: LinkedRoadmapItem[];
} {
  const all = CAPABILITY_ROADMAP_MAP[capId] || [];
  const upcoming = all.filter(
    (x) =>
      x.status.toLowerCase().includes("rolling") ||
      x.status.toLowerCase().includes("develop")
  );
  return {
    upcomingCount: upcoming.length,
    topItems: (upcoming.length > 0 ? upcoming : all).slice(0, 4),
  };
}
