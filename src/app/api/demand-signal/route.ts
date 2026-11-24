import { NextRequest, NextResponse } from "next/server";

export interface TierCDirectoryVendor {
  id: string;
  vendor: string;
  productName: string;
  domain: string;
  tier: "B" | "C";
  officialUrl: string;
  demandVotes: number;
}

const directoryQueue: TierCDirectoryVendor[] = [
  {
    id: "netskope-sse",
    vendor: "Netskope",
    productName: "Netskope One SSE / CASB / DLP",
    domain: "Identity & Zero Trust (SSE)",
    tier: "B",
    officialUrl: "https://www.netskope.com/",
    demandVotes: 42,
  },
  {
    id: "mimecast-email",
    vendor: "Mimecast",
    productName: "Mimecast Advanced Email & Collaboration Security",
    domain: "Email & Collaboration Security",
    tier: "B",
    officialUrl: "https://www.mimecast.com/",
    demandVotes: 39,
  },
  {
    id: "cyberark-pam",
    vendor: "CyberArk",
    productName: "CyberArk Privileged Access & Identity Security",
    domain: "Identity, IGA & PAM",
    tier: "B",
    officialUrl: "https://www.cyberark.com/",
    demandVotes: 36,
  },
  {
    id: "rubrik-m365",
    vendor: "Rubrik",
    productName: "Rubrik Security Cloud for Microsoft 365",
    domain: "SaaS Backup & Continuity",
    tier: "B",
    officialUrl: "https://www.rubrik.com/",
    demandVotes: 31,
  },
  {
    id: "sophos-intercept-x",
    vendor: "Sophos",
    productName: "Sophos Intercept X EDR / MDR",
    domain: "Endpoint Security (EDR / MDR)",
    tier: "B",
    officialUrl: "https://www.sophos.com/",
    demandVotes: 29,
  },
  {
    id: "sailpoint-iga",
    vendor: "SailPoint",
    productName: "SailPoint Identity Security Cloud (IGA)",
    domain: "Identity Governance (IGA)",
    tier: "C",
    officialUrl: "https://www.sailpoint.com/",
    demandVotes: 27,
  },
  {
    id: "manageengine-endpoint",
    vendor: "ManageEngine (Zoho)",
    productName: "Endpoint Central & ADManager Plus",
    domain: "Endpoint UEM & Patching",
    tier: "C",
    officialUrl: "https://www.manageengine.com/",
    demandVotes: 25,
  },
  {
    id: "atlassian-jira-confluence",
    vendor: "Atlassian",
    productName: "Jira & Confluence Cloud Enterprise",
    domain: "Work & Knowledge Management",
    tier: "C",
    officialUrl: "https://www.atlassian.com/",
    demandVotes: 24,
  },
  {
    id: "cloudflare-zero-trust",
    vendor: "Cloudflare",
    productName: "Cloudflare One (ZTNA / SWG / CASB)",
    domain: "Identity & Zero Trust (SSE)",
    tier: "C",
    officialUrl: "https://www.cloudflare.com/zero-trust/",
    demandVotes: 22,
  },
  {
    id: "citrix-daas",
    vendor: "Citrix",
    productName: "Citrix DaaS & Virtual Apps (vs Windows 365 / AVD)",
    domain: "Cloud VDI & DaaS",
    tier: "C",
    officialUrl: "https://www.citrix.com/",
    demandVotes: 20,
  },
  {
    id: "ninjaone-rmm",
    vendor: "NinjaOne",
    productName: "NinjaOne Endpoint Management & Patching",
    domain: "Endpoint UEM & RMM",
    tier: "C",
    officialUrl: "https://www.ninjaone.com/",
    demandVotes: 19,
  },
  {
    id: "asana-monday-work",
    vendor: "Asana / Monday.com",
    productName: "Enterprise Work Management (vs Planner / Project)",
    domain: "Work & Portfolio Management",
    tier: "C",
    officialUrl: "https://asana.com/",
    demandVotes: 17,
  },
];

export async function GET() {
  const sorted = [...directoryQueue].sort((a, b) => b.demandVotes - a.demandVotes);
  return NextResponse.json({
    description:
      "Tier B/C Vendor Prioritization Queue — User demand votes automatically promote directory entries to Tier A deep editorial verification.",
    vendors: sorted,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const vendorId = String(body.vendorId || "").trim();
    const customVendorName = String(body.customVendorName || "").trim();
    const customVendorUrl = String(body.customVendorUrl || "").trim();

    if (vendorId) {
      const target = directoryQueue.find((v) => v.id === vendorId);
      if (!target) {
        return NextResponse.json({ error: "Unknown vendorId" }, { status: 404 });
      }
      target.demandVotes += 1;
    } else if (customVendorName && customVendorUrl.startsWith("https://")) {
      const slug = customVendorName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
      const existing = directoryQueue.find((v) => v.id === slug);
      if (existing) {
        existing.demandVotes += 1;
      } else {
        directoryQueue.push({
          id: slug,
          vendor: customVendorName,
          productName: `${customVendorName} (User Requested)`,
          domain: "Community Requested Queue",
          tier: "C",
          officialUrl: customVendorUrl,
          demandVotes: 1,
        });
      }
    } else {
      return NextResponse.json(
        { error: "Provide vendorId or customVendorName + HTTPS officialUrl" },
        { status: 400 }
      );
    }

    const sorted = [...directoryQueue].sort((a, b) => b.demandVotes - a.demandVotes);
    return NextResponse.json({ ok: true, vendors: sorted });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
