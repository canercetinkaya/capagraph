import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  parseSafeHttpsUrl,
  sanitizeHeaderLine,
} from "@/lib/security";

export interface TierCDirectoryVendor {
  id: string;
  vendor: string;
  productName: string;
  domain: string;
  tier: "B" | "C";
  officialUrl: string;
  demandVotes: number;
  userSubmitted?: boolean;
}

const MAX_CUSTOM_VENDORS = 30;
let customVendorCount = 0;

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
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request" }, { status: 403 });
  }

  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`demand-signal:ip:${clientIp}`, 12, 10 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many queue requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const vendorId = sanitizeHeaderLine(String(body.vendorId || ""), 64);
    const customVendorName = sanitizeHeaderLine(String(body.customVendorName || ""), 80);
    const safeCustomUrl = parseSafeHttpsUrl(String(body.customVendorUrl || ""), 300);

    if (vendorId) {
      const target = directoryQueue.find((v) => v.id === vendorId);
      if (!target) {
        return NextResponse.json({ error: "Unknown vendorId" }, { status: 404 });
      }
      const perVendorVote = checkRateLimit(
        `demand-vote:${clientIp}:${vendorId}`,
        1,
        24 * 60 * 60 * 1000
      );
      if (perVendorVote.allowed) {
        target.demandVotes += 1;
      }
    } else if (customVendorName.length >= 2 && safeCustomUrl) {
      const slug = customVendorName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40);
      if (!slug) {
        return NextResponse.json({ error: "Invalid vendor name" }, { status: 400 });
      }
      const existing = directoryQueue.find((v) => v.id === slug);
      if (existing) {
        const perVendorVote = checkRateLimit(
          `demand-vote:${clientIp}:${slug}`,
          1,
          24 * 60 * 60 * 1000
        );
        if (perVendorVote.allowed) {
          existing.demandVotes += 1;
        }
      } else {
        if (customVendorCount >= MAX_CUSTOM_VENDORS) {
          return NextResponse.json(
            { error: "Community suggestion queue is currently full pending editorial review." },
            { status: 429 }
          );
        }
        customVendorCount += 1;
        directoryQueue.push({
          id: slug,
          vendor: customVendorName,
          productName: `${customVendorName} (Community Requested)`,
          domain: "Community Requested Queue",
          tier: "C",
          officialUrl: safeCustomUrl,
          demandVotes: 1,
          userSubmitted: true,
        });
      }
    } else {
      return NextResponse.json(
        { error: "Provide vendorId or customVendorName + valid HTTPS officialUrl" },
        { status: 400 }
      );
    }

    const sorted = [...directoryQueue].sort((a, b) => b.demandVotes - a.demandVotes);
    return NextResponse.json({ ok: true, vendors: sorted });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
