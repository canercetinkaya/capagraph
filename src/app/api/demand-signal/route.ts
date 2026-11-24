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
    id: "manageengine-endpoint",
    vendor: "ManageEngine (Zoho)",
    productName: "Endpoint Central & ADManager Plus",
    domain: "Endpoint UEM & Patching",
    tier: "B",
    officialUrl: "https://www.manageengine.com/",
    demandVotes: 38,
  },
  {
    id: "beyondtrust-pam",
    vendor: "BeyondTrust",
    productName: "BeyondTrust Privileged Remote Access & EPM",
    domain: "Identity, PAM & Remote Access",
    tier: "B",
    officialUrl: "https://www.beyondtrust.com/",
    demandVotes: 34,
  },
  {
    id: "bitdefender-gravityzone",
    vendor: "Bitdefender",
    productName: "GravityZone Business Security Enterprise (EDR/XDR)",
    domain: "Endpoint Security (EDR / XDR)",
    tier: "B",
    officialUrl: "https://www.bitdefender.com/business/",
    demandVotes: 31,
  },
  {
    id: "trellix-dlp-edr",
    vendor: "Trellix",
    productName: "Trellix Data Loss Prevention & Endpoint Security",
    domain: "Data Security & Endpoint DLP",
    tier: "B",
    officialUrl: "https://www.trellix.com/",
    demandVotes: 29,
  },
  {
    id: "ivanti-neurons-uem",
    vendor: "Ivanti",
    productName: "Ivanti Neurons for UEM & Patch Management",
    domain: "Endpoint UEM & ITSM",
    tier: "B",
    officialUrl: "https://www.ivanti.com/",
    demandVotes: 26,
  },
  {
    id: "asana-monday-work",
    vendor: "Asana / Monday.com",
    productName: "Enterprise Work Management (vs Planner / Project)",
    domain: "Work & Portfolio Management",
    tier: "C",
    officialUrl: "https://asana.com/",
    demandVotes: 24,
  },
  {
    id: "knowbe4-sat",
    vendor: "KnowBe4",
    productName: "Security Awareness Training & PhishER (vs Defender Attack Sim)",
    domain: "Email & Human Risk Management",
    tier: "C",
    officialUrl: "https://www.knowbe4.com/",
    demandVotes: 23,
  },
  {
    id: "keeper-pam",
    vendor: "Keeper Security",
    productName: "KeeperPAM & Enterprise Password Manager",
    domain: "Identity, Secrets & PAM",
    tier: "C",
    officialUrl: "https://www.keepersecurity.com/",
    demandVotes: 21,
  },
  {
    id: "notion-enterprise",
    vendor: "Notion",
    productName: "Notion Enterprise Wiki & AI (vs Microsoft Loop / SharePoint)",
    domain: "Collaboration & Knowledge",
    tier: "C",
    officialUrl: "https://www.notion.com/enterprise",
    demandVotes: 19,
  },
  {
    id: "freshservice-itsm",
    vendor: "Freshworks",
    productName: "Freshservice Enterprise ITSM",
    domain: "ITSM & Operations",
    tier: "C",
    officialUrl: "https://www.freshworks.com/freshservice/",
    demandVotes: 18,
  },
  {
    id: "smartsheet-work",
    vendor: "Smartsheet",
    productName: "Smartsheet Enterprise Collaborative Work Management",
    domain: "Work & Portfolio Management",
    tier: "C",
    officialUrl: "https://www.smartsheet.com/",
    demandVotes: 16,
  },
  {
    id: "1password-xam",
    vendor: "1Password",
    productName: "1Password Extended Access Management (XAM)",
    domain: "Identity & Device Trust",
    tier: "C",
    officialUrl: "https://1password.com/enterprise",
    demandVotes: 15,
  },
];

export async function GET() {
  const sorted = [...directoryQueue].sort((a, b) => b.demandVotes - a.demandVotes);
  return NextResponse.json({
    description:
      "Tier B/C Vendor Prioritization Queue — 10 previously top-voted vendors (Netskope, Mimecast, CyberArk, Rubrik, SailPoint, Sophos, Cloudflare, NinjaOne, Citrix, Atlassian) have been promoted to full Tier-A Capability Graph coverage!",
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
