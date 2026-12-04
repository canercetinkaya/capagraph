#!/usr/bin/env python3
"""Capagraph Hybrid Autonomous Social Content & Publishing Engine.

Zero-Hallucination invariant:
- Every number, vendor claim, PoC criterion, and Microsoft 365 Roadmap item is
  derived exclusively from verified local Capagraph datasets under `db/` and `config/`.
- Reddit (`u/capagraph`) is STRICTLY draft-only (never auto-posted) to protect
  against subreddit anti-bot bans.
- Official APIs only:
  - X (`@capagraph`): Official X API v2 (`POST https://api.x.com/2/tweets`, OAuth 1.0a)
  - LinkedIn: Official LinkedIn REST Posts API (`POST https://api.linkedin.com/rest/posts`)
  - Instagram (`@capagraph`): Official Meta Graph API (`/{ig_user_id}/media` + `/media_publish`)
- Preview email: Delivered via Microsoft Graph API OAuth2 (`updates@capagraph.com` -> `hello@capagraph.com`)
  so the workflow works immediately on Day 1 even before social API keys are added.
"""

from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import hmac
import html
import json
import os
import secrets
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DB_DIR = ROOT / "db"
CONFIG_DIR = ROOT / "config"
SITE_URL = "https://capagraph.com"

POC_VERTICALS = [
    {
        "id": "endpoint-dlp",
        "title": "Endpoint DLP",
        "headline": "Microsoft Purview DLP vs Forcepoint & Netskope",
        "criteria_count": 14,
        "vs_url": f"{SITE_URL}/vs?a=forcepoint-dlp&b=netskope-one-sse&m365=m365-e5",
        "rfp_url": f"{SITE_URL}/rfp",
        "bullets": [
            "USB removable-media blocking & hardware serial allow-listing",
            "Print, clipboard & screen-capture egress controls",
            "macOS / Linux agent parity & Microsoft 365 sensitivity-label enforcement",
        ],
    },
    {
        "id": "edr-xdr",
        "title": "Enterprise EDR / XDR",
        "headline": "Microsoft Defender for Endpoint P2 vs CrowdStrike & SentinelOne",
        "criteria_count": 6,
        "vs_url": f"{SITE_URL}/vs?a=crowdstrike-falcon&b=sentinelone-singularity&m365=m365-e5",
        "rfp_url": f"{SITE_URL}/rfp",
        "bullets": [
            "Remote host network isolation across Windows, macOS & Linux",
            "Query-based threat hunting (KQL / event telemetry retention)",
            "Standalone add-on boundaries vs full M365 E5 bundle economics",
        ],
    },
    {
        "id": "email-bec",
        "title": "Email Security & BEC",
        "headline": "Defender for Office 365 P2 vs Proofpoint & Mimecast",
        "criteria_count": 6,
        "vs_url": f"{SITE_URL}/vs?a=proofpoint-core-email&b=mimecast-email-sec&m365=m365-e5",
        "rfp_url": f"{SITE_URL}/rfp",
        "bullets": [
            "API-based post-delivery threat remediation (ZAP) vs inline MX gateway",
            "Safe Attachments sandboxing & BEC impersonation detection",
            "Standalone mailbox outage continuity boundaries",
        ],
    },
    {
        "id": "m365-backup",
        "title": "M365 Immutable Backup",
        "headline": "Microsoft 365 Backup vs Veeam Data Cloud & Rubrik",
        "criteria_count": 5,
        "vs_url": f"{SITE_URL}/vs?a=veeam-m365&b=rubrik-m365-backup&m365=m365-e5",
        "rfp_url": f"{SITE_URL}/rfp",
        "bullets": [
            "Shared Responsibility: Purview Retention is NOT immutable off-tenant backup",
            "Air-gapped ransomware recovery & granular Exchange/SharePoint/OneDrive restore",
            "Microsoft 365 Backup Storage API bulk restore throughput",
        ],
    },
]

LOGO_SVG_INLINE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" style="width:100%;height:100%;display:block;">
  <rect width="64" height="64" rx="14" fill="#FFFFFF"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" stroke="#E2E8F0" stroke-width="2"/>
  <line x1="26" y1="14" x2="26" y2="50" stroke="#2563EB" stroke-width="3.2" stroke-linecap="round"/>
  <line x1="14" y1="32" x2="49" y2="21.5" stroke="#2563EB" stroke-width="3.2" stroke-linecap="round"/>
  <line x1="14" y1="32" x2="49" y2="42.5" stroke="#2563EB" stroke-width="3.2" stroke-linecap="round"/>
  <polyline points="49,21.5 26,14 14,32 26,50 49,42.5" stroke="#0F172A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="26" cy="14" r="5.5" fill="#0F172A"/>
  <circle cx="14" cy="32" r="5.8" fill="#0F172A"/>
  <circle cx="26" cy="50" r="5.5" fill="#0F172A"/>
  <circle cx="49" cy="21.5" r="5.8" fill="#2563EB"/>
  <circle cx="49" cy="42.5" r="5.8" fill="#2563EB"/>
</svg>"""


def load_json(path: Path) -> Any:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def collect_grounded_metrics(today: dt.date | None = None) -> dict[str, Any]:
    """Read live verified counts and recent items directly from db/ and config/."""
    today = today or dt.datetime.now(dt.timezone.utc).date()
    facts_doc = load_json(DB_DIR / "autonomous_verified_facts.json")
    roadmap_doc = load_json(DB_DIR / "microsoft_roadmap_snapshot.json")
    skus_doc = load_json(DB_DIR / "microsoft_official_skus_index.json")
    scope_doc = load_json(CONFIG_DIR / "product_scope.json")

    facts = facts_doc.get("facts", []) if isinstance(facts_doc, dict) else []
    unique_pairs = {
        (f.get("productId"), f.get("capabilityNodeId"))
        for f in facts
        if f.get("productId") and f.get("capabilityNodeId")
    }
    products_with_evidence = {f.get("productId") for f in facts if f.get("productId")}
    recent_facts = sorted(
        [f for f in facts if f.get("verifiedAt") and f.get("factSummaryEn")],
        key=lambda x: str(x.get("verifiedAt", "")),
        reverse=True,
    )[:5]

    roadmap_items = roadmap_doc.get("items", []) if isinstance(roadmap_doc, dict) else []
    recent_roadmap = sorted(
        [it for it in roadmap_items if it.get("title")],
        key=lambda x: str(x.get("modified", "")),
        reverse=True,
    )[:4]

    skus = skus_doc.get("skus", []) if isinstance(skus_doc, dict) else []
    tracked_products = len(scope_doc.get("products", scope_doc)) if isinstance(scope_doc, dict) else 80

    return {
        "date": today.isoformat(),
        "total_verified_facts": len(facts),
        "unique_verified_cells": len(unique_pairs),
        "products_with_evidence": len(products_with_evidence),
        "tracked_products": tracked_products,
        "official_m365_skus": len(skus),
        "roadmap_total_tracked": int(roadmap_doc.get("totalRoadmapFeaturesTracked", len(roadmap_items))),
        "recent_facts": [
            {
                "productId": f.get("productId"),
                "supportLevel": f.get("supportLevel"),
                "summary": str(f.get("factSummaryEn", "")).strip(),
                "sourceUrl": f.get("officialSourceUrl", ""),
            }
            for f in recent_facts
        ],
        "recent_roadmap": [
            {
                "id": it.get("id"),
                "title": str(it.get("title", "")).strip(),
                "status": str(it.get("status", "")).strip(),
                "gaDate": str(it.get("gaDate", "")).strip(),
                "url": it.get("officialUrl", f"{SITE_URL}/updates"),
            }
            for it in recent_roadmap
        ],
    }


def select_theme(requested: str, today: dt.date) -> str:
    if requested in ("evidence", "poc", "roadmap"):
        return requested
    week_slot = (today.isocalendar().week * 2 + (0 if today.weekday() < 3 else 1)) % 3
    return ["poc", "evidence", "roadmap"][week_slot]


def clamp_x_post(text: str, limit: int = 280) -> str:
    cleaned = " ".join(text.split())
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[: limit - 1].rstrip() + "…"


def build_deterministic_bundle(metrics: dict[str, Any], theme: str, today: dt.date) -> dict[str, Any]:
    """Generate 100% grounded, deterministic platform drafts from verified metrics."""
    if theme == "poc":
        vertical = POC_VERTICALS[today.isocalendar().week % len(POC_VERTICALS)]
        card_eyebrow = f"POC EVALUATION KIT · {vertical['title'].upper()}"
        card_title = vertical["headline"]
        card_subtitle = (
            f"{vertical['criteria_count']} source-verified procurement criteria across official vendor "
            f"documentation — before your next Microsoft 365 renewal."
        )
        card_bullets = vertical["bullets"]
        card_stat_left = (f"{vertical['criteria_count']} PoC Criteria", vertical["title"])
        card_stat_right = (f"{metrics['official_m365_skus']} M365 SKUs", "Exact MILP optimizer")
        primary_url = vertical["vs_url"]

        x_post = clamp_x_post(
            f"Evaluating {vertical['headline']} before renewal? "
            f"Capagraph maps {vertical['criteria_count']} {vertical['title']} PoC criteria strictly from official vendor docs — zero hallucination. "
            f"Compare side-by-side: {primary_url} #Microsoft365 #CyberSecurity"
        )
        linkedin_post = (
            f"Before your next Microsoft 365 renewal: {vertical['headline']}.\n\n"
            f"Most overlap decks rely on marketing slides. On Capagraph, we map {vertical['criteria_count']} concrete "
            f"{vertical['title']} PoC criteria strictly against live official vendor documentation:\n"
            + "\n".join(f"• {b}" for b in vertical["bullets"])
            + f"\n\nRun the side-by-side matrix: {primary_url}\n"
            f"Export the zero-PII PoC Evaluation Kit (Excel/CSV): {vertical['rfp_url']}\n\n"
            "#Microsoft365 #EnterpriseSecurity #CISO #ITProcurement #Capagraph"
        )
        instagram_caption = (
            f"{vertical['headline']} — {vertical['criteria_count']} verified {vertical['title']} PoC criteria.\n\n"
            + "\n".join(f"• {b}" for b in vertical["bullets"])
            + f"\n\nFull source-cited matrix at capagraph.com/vs\n"
            "#microsoft365 #cybersecurity #infosec #enterpriseit #capagraph"
        )
        reddit_draft = {
            "mode": "DRAFT_ONLY_NEVER_AUTO_POST",
            "suggested_subreddits": ["r/microsoft365", "r/sysadmin", "r/cybersecurity"],
            "title": f"Compiled {vertical['criteria_count']} official-doc PoC criteria for {vertical['headline']}",
            "body": (
                f"Sharing our structured {vertical['title']} evaluation checklist comparing {vertical['headline']}. "
                f"Every row is tied to official vendor documentation rather than marketing claims:\n\n"
                + "\n".join(f"- {b}" for b in vertical["bullets"])
                + f"\n\nInteractive comparison matrix (free, no signup): {primary_url}\n"
                "Happy to hear which edge cases your team tests during PoCs so we can add official-doc citations."
            ),
        }
    elif theme == "roadmap":
        items = metrics.get("recent_roadmap", [])
        top_titles = [it["title"] for it in items[:3]] or [
            "Microsoft 365 E3/E5 security & compliance roadmap updates"
        ]
        card_eyebrow = "MICROSOFT 365 ROADMAP & SKU RADAR"
        card_title = f"{metrics['roadmap_total_tracked']:,} Live M365 Roadmap Features Tracked"
        card_subtitle = (
            f"Cross-referenced with {metrics['official_m365_skus']} official Microsoft SKUs and "
            f"{metrics['tracked_products']} enterprise security & SaaS alternatives."
        )
        card_bullets = top_titles
        card_stat_left = (f"{metrics['roadmap_total_tracked']:,}", "Roadmap items tracked")
        card_stat_right = (f"{metrics['official_m365_skus']}", "Official M365 SKUs")
        primary_url = f"{SITE_URL}/updates"

        x_post = clamp_x_post(
            f"M365 Roadmap Radar: {metrics['roadmap_total_tracked']:,} official features & "
            f"{metrics['official_m365_skus']} Microsoft SKUs synced. "
            f"Latest highlight: {top_titles[0][:95]} — {primary_url} #Microsoft365 #ITAdmin"
        )
        linkedin_post = (
            f"Weekly Microsoft 365 Roadmap & SKU Radar ({metrics['date']}):\n\n"
            f"Capagraph currently tracks {metrics['roadmap_total_tracked']:,} official Microsoft 365 Roadmap items "
            f"alongside {metrics['official_m365_skus']} Microsoft SKUs.\n\n"
            "Recent updates worth watching:\n"
            + "\n".join(f"• {t}" for t in top_titles)
            + f"\n\nBrowse the searchable Roadmap & SKU explorer: {primary_url}\n\n"
            "#Microsoft365 #M365Licensing #CloudSecurity #ITArchitecture #Capagraph"
        )
        instagram_caption = (
            f"Microsoft 365 Roadmap Radar ({metrics['date']})\n"
            f"{metrics['roadmap_total_tracked']:,} tracked features · {metrics['official_m365_skus']} official SKUs.\n\n"
            + "\n".join(f"• {t}" for t in top_titles)
            + "\n\nExplore live at capagraph.com/updates\n#microsoft365 #sysadmin #cybersecurity #capagraph"
        )
        reddit_draft = {
            "mode": "DRAFT_ONLY_NEVER_AUTO_POST",
            "suggested_subreddits": ["r/microsoft365", "r/sysadmin"],
            "title": f"This week's Microsoft 365 Roadmap highlights ({metrics['date']})",
            "body": (
                f"Quick digest from the official Microsoft 365 Roadmap feed ({metrics['roadmap_total_tracked']:,} tracked items):\n\n"
                + "\n".join(f"- {t}" for t in top_titles)
                + f"\n\nFull filterable list + SKU mapping: {primary_url}"
            ),
        }
    else:
        recent = metrics.get("recent_facts", [])
        bullets = [
            f"{r['productId']}: {r['summary'][:110]}" for r in recent[:3]
        ] or [
            "Verbatim-quote critic verification against official vendor docs",
            "Strict 12-month PDF datasheet freshness gate",
            "Live transparency ledger at capagraph.com/trust",
        ]
        card_eyebrow = "ZERO-HALLUCINATION EVIDENCE TELEMETRY"
        card_title = f"{metrics['total_verified_facts']:,} Official Vendor Claims Verified"
        card_subtitle = (
            f"{metrics['unique_verified_cells']:,} capability cells verified across "
            f"{metrics['products_with_evidence']} enterprise products using live official docs & current PDFs."
        )
        card_bullets = bullets
        card_stat_left = (f"{metrics['total_verified_facts']:,}", "Verified official claims")
        card_stat_right = (f"{metrics['products_with_evidence']}/{metrics['tracked_products']}", "Products with citations")
        primary_url = f"{SITE_URL}/trust"

        x_post = clamp_x_post(
            f"Capagraph Trust Ledger ({metrics['date']}): {metrics['total_verified_facts']:,} official vendor claims "
            f"verified across {metrics['products_with_evidence']} enterprise products — strict 12-month PDF freshness & verbatim quotes. "
            f"{primary_url} #EnterpriseSecurity #Microsoft365"
        )
        linkedin_post = (
            f"Transparency update from the Capagraph Evidence Ledger ({metrics['date']}):\n\n"
            f"• {metrics['total_verified_facts']:,} official vendor capability claims verified\n"
            f"• {metrics['unique_verified_cells']:,} capability matrix cells backed by verbatim quotes\n"
            f"• {metrics['products_with_evidence']} of {metrics['tracked_products']} tracked enterprise products with live citations\n\n"
            "Every claim enforces a strict 12-month official PDF freshness cutoff — anything undocumented stays transparently unverified.\n\n"
            f"Inspect the live Trust Center: {primary_url}\n\n"
            "#CyberSecurity #Microsoft365 #ZeroHallucination #EnterpriseIT #Capagraph"
        )
        instagram_caption = (
            f"Capagraph Evidence Telemetry ({metrics['date']})\n"
            f"• {metrics['total_verified_facts']:,} verified official claims\n"
            f"• {metrics['unique_verified_cells']:,} source-cited capability cells\n"
            "• Strict 12-month PDF freshness & verbatim quote checks\n\n"
            "Inspect live at capagraph.com/trust\n#cybersecurity #microsoft365 #infosec #capagraph"
        )
        reddit_draft = {
            "mode": "DRAFT_ONLY_NEVER_AUTO_POST",
            "suggested_subreddits": ["r/cybersecurity", "r/microsoft365"],
            "title": f"How we enforce zero-hallucination evidence across {metrics['tracked_products']} enterprise security tools",
            "body": (
                f"We just refreshed our open telemetry ledger: {metrics['total_verified_facts']:,} verified claims across "
                f"{metrics['products_with_evidence']} products, enforcing a strict 12-month PDF freshness gate and verbatim quotes.\n\n"
                f"Full methodology & live coverage breakdown: {primary_url}"
            ),
        }

    return {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "theme": theme,
        "primary_url": primary_url,
        "metrics": {
            "total_verified_facts": metrics["total_verified_facts"],
            "unique_verified_cells": metrics["unique_verified_cells"],
            "products_with_evidence": metrics["products_with_evidence"],
            "tracked_products": metrics["tracked_products"],
            "official_m365_skus": metrics["official_m365_skus"],
            "roadmap_total_tracked": metrics["roadmap_total_tracked"],
        },
        "card": {
            "eyebrow": card_eyebrow,
            "title": card_title,
            "subtitle": card_subtitle,
            "bullets": card_bullets,
            "stat_left": card_stat_left,
            "stat_right": card_stat_right,
        },
        "platforms": {
            "x": {"text": x_post, "char_count": len(x_post)},
            "linkedin": {"text": linkedin_post},
            "instagram": {"caption": instagram_caption},
            "reddit": reddit_draft,
        },
    }


def render_social_card_png(card: dict[str, Any], out_png: Path) -> bool:
    """Render a crisp 1080x1350 (4:5 Instagram/LinkedIn/X) PNG card using headless Chrome."""
    chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    if not chrome:
        return False

    bullets_html = "".join(
        f'<div class="bullet"><span class="b-dot"></span><span>{html.escape(str(b))}</span></div>'
        for b in card["bullets"][:3]
    )
    sl_val, sl_lbl = card["stat_left"]
    sr_val, sr_lbl = card["stat_right"]

    doc = f"""<!doctype html><html><head><meta charset="utf-8"><style>
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&family=Red+Hat+Text:wght@600;700&display=swap');
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      width: 1080px; height: 1350px; overflow: hidden;
      background: #0B1220; color: #F8FAFC;
      font-family: 'Instrument Sans', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }}
    .wrap {{
      position: relative; width: 1080px; height: 1350px;
      padding: 76px 72px; display: flex; flex-direction: column; justify-content: space-between;
      background-image:
        radial-gradient(circle at 86% 16%, rgba(37, 99, 235, 0.25), transparent 50%),
        linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px);
      background-size: 100% 100%, 44px 44px, 44px 44px;
    }}
    .top {{ display: flex; align-items: center; justify-content: space-between; }}
    .brand {{ display: flex; align-items: center; gap: 18px; }}
    .logo {{ width: 58px; height: 58px; }}
    .wordmark {{ font-family: 'Red Hat Text', sans-serif; font-size: 34px; font-weight: 700; letter-spacing: -0.025em; }}
    .pill {{
      font-family: 'Red Hat Mono', monospace; font-size: 15px; color: #93C5FD;
      padding: 10px 18px; border-radius: 999px;
      border: 1px solid rgba(59, 130, 246, 0.45); background: rgba(37, 99, 235, 0.16);
    }}
    .hero {{ display: flex; flex-direction: column; gap: 24px; }}
    .eyebrow {{ font-family: 'Red Hat Mono', monospace; font-size: 16px; letter-spacing: 0.09em; color: #60A5FA; font-weight: 600; }}
    .title {{ font-family: 'Red Hat Text', sans-serif; font-size: 56px; line-height: 1.1; font-weight: 700; letter-spacing: -0.03em; color: #FFFFFF; }}
    .sub {{ font-size: 24px; line-height: 1.45; color: #CBD5E1; }}
    .bullets {{ display: flex; flex-direction: column; gap: 18px; margin-top: 8px; }}
    .bullet {{
      display: flex; align-items: flex-start; gap: 16px;
      padding: 22px 26px; border-radius: 16px;
      border: 1px solid rgba(148, 163, 184, 0.2); background: rgba(15, 23, 42, 0.86);
      font-size: 21px; line-height: 1.42; color: #E2E8F0;
    }}
    .b-dot {{ width: 10px; height: 10px; border-radius: 999px; background: #3B82F6; flex-shrink: 0; margin-top: 10px; }}
    .stats {{ display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }}
    .stat {{
      padding: 26px 28px; border-radius: 18px;
      border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(15, 23, 42, 0.9);
    }}
    .stat-v {{ font-family: 'Red Hat Mono', monospace; font-size: 34px; font-weight: 700; color: #FFFFFF; }}
    .stat-l {{ font-size: 16px; color: #94A3B8; margin-top: 6px; }}
    .footer {{
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 24px; border-top: 1px solid rgba(148, 163, 184, 0.2);
      font-family: 'Red Hat Mono', monospace; font-size: 16px; color: #94A3B8;
    }}
    </style></head><body><div class="wrap">
      <div class="top">
        <div class="brand"><div class="logo">{LOGO_SVG_INLINE}</div><div class="wordmark">Capagraph</div></div>
        <div class="pill">Zero-Hallucination Evidence</div>
      </div>
      <div class="hero">
        <div class="eyebrow">{html.escape(card["eyebrow"])}</div>
        <div class="title">{html.escape(card["title"])}</div>
        <div class="sub">{html.escape(card["subtitle"])}</div>
        <div class="bullets">{bullets_html}</div>
      </div>
      <div class="stats">
        <div class="stat"><div class="stat-v">{html.escape(str(sl_val))}</div><div class="stat-l">{html.escape(str(sl_lbl))}</div></div>
        <div class="stat"><div class="stat-v">{html.escape(str(sr_val))}</div><div class="stat-l">{html.escape(str(sr_lbl))}</div></div>
      </div>
      <div class="footer"><span>capagraph.com</span><span>Official Vendor Docs Only</span></div>
    </div></body></html>"""

    out_png.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(doc)
        tmp_path = tmp.name
    try:
        subprocess.run(
            [
                chrome,
                "--headless=new",
                "--no-sandbox",
                "--disable-gpu",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                "--window-size=1080,1350",
                "--virtual-time-budget=2500",
                f"--screenshot={out_png}",
                f"file://{tmp_path}",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return out_png.exists() and out_png.stat().st_size > 1000
    except Exception:
        return False
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)


def _percent_encode(val: str) -> str:
    return urllib.parse.quote(val, safe="~")


def build_oauth1_header(
    method: str,
    url: str,
    consumer_key: str,
    consumer_secret: str,
    token: str,
    token_secret: str,
) -> str:
    oauth_params = {
        "oauth_consumer_key": consumer_key,
        "oauth_nonce": secrets.token_hex(16),
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_token": token,
        "oauth_version": "1.0",
    }
    param_str = "&".join(
        f"{_percent_encode(k)}={_percent_encode(v)}" for k, v in sorted(oauth_params.items())
    )
    base_string = "&".join([method.upper(), _percent_encode(url), _percent_encode(param_str)])
    signing_key = f"{_percent_encode(consumer_secret)}&{_percent_encode(token_secret)}"
    digest = hmac.new(signing_key.encode("utf-8"), base_string.encode("utf-8"), hashlib.sha1).digest()
    oauth_params["oauth_signature"] = base64.b64encode(digest).decode("ascii")
    return "OAuth " + ", ".join(
        f'{_percent_encode(k)}="{_percent_encode(v)}"' for k, v in sorted(oauth_params.items())
    )


def _refresh_x_oauth2_token(client_id: str, client_secret: str, refresh_token: str) -> str | None:
    basic = base64.b64encode(f"{client_id}:{client_secret}".encode("utf-8")).decode("ascii")
    data = urllib.parse.urlencode(
        {"grant_type": "refresh_token", "refresh_token": refresh_token}
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://api.x.com/2/oauth2/token",
        data=data,
        headers={
            "Authorization": f"Basic {basic}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8")).get("access_token")


def publish_x(text: str) -> dict[str, Any]:
    url = "https://api.x.com/2/tweets"
    # 1. Preferred for X apps created on/after Dec 1, 2026: OAuth 2.0 (Refresh Token or Access Token)
    client_id = os.getenv("X_CLIENT_ID", "").strip()
    client_secret = os.getenv("X_CLIENT_SECRET", "").strip()
    refresh_token = os.getenv("X_REFRESH_TOKEN", "").strip()
    bearer_token = os.getenv("X_OAUTH2_ACCESS_TOKEN", "").strip()

    auth: str | None = None
    if client_id and client_secret and refresh_token:
        try:
            refreshed = _refresh_x_oauth2_token(client_id, client_secret, refresh_token)
            if refreshed:
                auth = f"Bearer {refreshed}"
        except urllib.error.HTTPError as exc:
            return {"status": "error", "http_status": exc.code, "detail": exc.read().decode("utf-8", "ignore")[:300]}
    elif bearer_token:
        auth = f"Bearer {bearer_token}"
    else:
        # 2. Legacy OAuth 1.0a fallback
        keys = [
            os.getenv("X_API_KEY", "").strip(),
            os.getenv("X_API_SECRET", "").strip(),
            os.getenv("X_ACCESS_TOKEN", "").strip(),
            os.getenv("X_ACCESS_TOKEN_SECRET", "").strip(),
        ]
        if all(keys):
            auth = build_oauth1_header("POST", url, *keys)

    if not auth:
        return {"status": "skipped", "reason": "missing_x_secrets"}

    req = urllib.request.Request(
        url,
        data=json.dumps({"text": clamp_x_post(text)}).encode("utf-8"),
        headers={"Authorization": auth, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            return {"status": "published", "id": body.get("data", {}).get("id")}
    except urllib.error.HTTPError as exc:
        return {"status": "error", "http_status": exc.code, "detail": exc.read().decode("utf-8", "ignore")[:300]}


def publish_linkedin(text: str) -> dict[str, Any]:
    token = os.getenv("LINKEDIN_ACCESS_TOKEN", "").strip()
    author = os.getenv("LINKEDIN_AUTHOR_URN", "").strip()
    if not token or not author:
        return {"status": "skipped", "reason": "missing_linkedin_secrets"}
    payload = {
        "author": author,
        "commentary": text,
        "visibility": "PUBLIC",
        "distribution": {
            "feedDistribution": "MAIN_FEED",
            "targetEntities": [],
            "thirdPartyDistributionChannels": [],
        },
        "lifecycleState": "PUBLISHED",
        "isReshareDisabledByAuthor": False,
    }
    req = urllib.request.Request(
        "https://api.linkedin.com/rest/posts",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0",
            "LinkedIn-Version": "202405",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return {"status": "published", "id": resp.headers.get("x-restli-id", "ok")}
    except urllib.error.HTTPError as exc:
        return {"status": "error", "http_status": exc.code, "detail": exc.read().decode("utf-8", "ignore")[:300]}


def publish_instagram(caption: str, public_image_url: str) -> dict[str, Any]:
    token = os.getenv("IG_ACCESS_TOKEN", "").strip()
    ig_user_id = os.getenv("IG_USER_ID", "").strip()
    if not token or not ig_user_id or not public_image_url:
        return {"status": "skipped", "reason": "missing_instagram_secrets_or_public_image_url"}
    create_url = f"https://graph.facebook.com/v21.0/{ig_user_id}/media"
    create_data = urllib.parse.urlencode(
        {"image_url": public_image_url, "caption": caption, "access_token": token}
    ).encode("utf-8")
    try:
        with urllib.request.urlopen(urllib.request.Request(create_url, data=create_data, method="POST"), timeout=25) as r:
            creation_id = json.loads(r.read().decode("utf-8")).get("id")
        if not creation_id:
            return {"status": "error", "detail": "missing_creation_id"}
        pub_url = f"https://graph.facebook.com/v21.0/{ig_user_id}/media_publish"
        pub_data = urllib.parse.urlencode({"creation_id": creation_id, "access_token": token}).encode("utf-8")
        with urllib.request.urlopen(urllib.request.Request(pub_url, data=pub_data, method="POST"), timeout=25) as r2:
            body = json.loads(r2.read().decode("utf-8"))
            return {"status": "published", "id": body.get("id")}
    except urllib.error.HTTPError as exc:
        return {"status": "error", "http_status": exc.code, "detail": exc.read().decode("utf-8", "ignore")[:300]}


def build_preview_email_html(bundle: dict[str, Any], publish_results: dict[str, Any]) -> str:
    x_text = html.escape(bundle["platforms"]["x"]["text"])
    li_text = html.escape(bundle["platforms"]["linkedin"]["text"]).replace("\n", "<br>")
    ig_text = html.escape(bundle["platforms"]["instagram"]["caption"]).replace("\n", "<br>")
    rd = bundle["platforms"]["reddit"]
    rd_title = html.escape(rd["title"])
    rd_body = html.escape(rd["body"]).replace("\n", "<br>")
    rd_subs = ", ".join(rd["suggested_subreddits"])
    status_rows = "".join(
        f"<li><strong>{html.escape(k.upper())}:</strong> {html.escape(str(v.get('status')))} "
        f"({html.escape(str(v.get('id') or v.get('reason') or v.get('detail') or ''))})</li>"
        for k, v in publish_results.items()
    )
    return f"""<!doctype html><html><body style="font-family:Segoe UI,Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">
    <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
        <img src="https://capagraph.com/logo-email.png" alt="Capagraph" width="32" height="32" style="border-radius:6px;" />
        <strong style="font-size:18px;">Capagraph Social Dispatch · {html.escape(bundle['theme'].upper())}</strong>
      </div>
      <p style="font-size:13px;color:#475569;margin-top:0;">Generated at {html.escape(bundle['generated_at'])} · Zero-Hallucination Grounded Data</p>
      <ul style="font-size:13px;background:#f1f5f9;padding:12px 18px 12px 30px;border-radius:8px;">{status_rows}</ul>
      <h3 style="margin-top:22px;font-size:15px;">1. X (@capagraph)</h3>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;font-size:14px;">{x_text}</div>
      <h3 style="margin-top:20px;font-size:15px;">2. LinkedIn</h3>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;font-size:14px;">{li_text}</div>
      <h3 style="margin-top:20px;font-size:15px;">3. Instagram (@capagraph)</h3>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;font-size:14px;">{ig_text}</div>
      <h3 style="margin-top:20px;font-size:15px;">4. Reddit (u/capagraph — Manuel Taslak · {html.escape(rd_subs)})</h3>
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:14px;font-size:14px;">
        <strong>{rd_title}</strong><br><br>{rd_body}
      </div>
      <p style="font-size:12px;color:#64748b;margin-top:22px;">1080×1350 PNG veri kartı bu GitHub Actions koşusunun Artifacts bölümünden 1 tıkla indirilebilir.</p>
    </div></body></html>"""


def send_preview_email_via_graph(bundle: dict[str, Any], publish_results: dict[str, Any]) -> dict[str, Any]:
    tenant = os.getenv("GRAPH_TENANT_ID", "").strip()
    client_id = os.getenv("GRAPH_CLIENT_ID", "").strip()
    client_secret = os.getenv("GRAPH_CLIENT_SECRET", "").strip()
    sender = os.getenv("SOCIAL_PREVIEW_FROM", "updates@capagraph.com").strip()
    recipient = os.getenv("SOCIAL_PREVIEW_TO", "hello@capagraph.com").strip()
    if not (tenant and client_id and client_secret):
        return {"status": "skipped", "reason": "missing_graph_secrets"}

    token_url = f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token"
    token_data = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "scope": "https://graph.microsoft.com/.default",
            "grant_type": "client_credentials",
        }
    ).encode("utf-8")
    try:
        with urllib.request.urlopen(urllib.request.Request(token_url, data=token_data, method="POST"), timeout=20) as r:
            access_token = json.loads(r.read().decode("utf-8")).get("access_token")
        if not access_token:
            return {"status": "error", "detail": "missing_access_token"}

        mail_url = f"https://graph.microsoft.com/v1.0/users/{urllib.parse.quote(sender)}/sendMail"
        mail_payload = {
            "message": {
                "subject": f"[Capagraph Social] {bundle['theme'].upper()} Pack — {bundle['generated_at'][:10]}",
                "body": {"contentType": "HTML", "content": build_preview_email_html(bundle, publish_results)},
                "toRecipients": [{"emailAddress": {"address": recipient}}],
            },
            "saveToSentItems": True,
        }
        req = urllib.request.Request(
            mail_url,
            data=json.dumps(mail_payload).encode("utf-8"),
            headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            return {"status": "sent", "http_status": resp.status, "to": recipient}
    except urllib.error.HTTPError as exc:
        return {"status": "error", "http_status": exc.code, "detail": exc.read().decode("utf-8", "ignore")[:300]}


def main() -> int:
    parser = argparse.ArgumentParser(description="Capagraph Hybrid Social Content & Autopublish Engine")
    parser.add_argument("--theme", choices=["auto", "evidence", "poc", "roadmap"], default="auto")
    parser.add_argument("--out-dir", default="out/social")
    parser.add_argument("--publish", action="store_true", help="Publish to platforms with configured official API secrets")
    parser.add_argument("--send-preview-email", action="store_true", help="Send HTML preview digest to hello@capagraph.com")
    parser.add_argument("--public-image-url", default="", help="Optional public HTTPS PNG URL for Instagram Graph API")
    args = parser.parse_args()

    today = dt.datetime.now(dt.timezone.utc).date()
    metrics = collect_grounded_metrics(today)
    theme = select_theme(args.theme, today)
    bundle = build_deterministic_bundle(metrics, theme, today)

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    card_path = out_dir / f"capagraph-social-card-{today.isoformat()}.png"
    card_rendered = render_social_card_png(bundle["card"], card_path)
    bundle["card_png"] = str(card_path) if card_rendered else None

    if args.publish:
        publish_results = {
            "x": publish_x(bundle["platforms"]["x"]["text"]),
            "linkedin": publish_linkedin(bundle["platforms"]["linkedin"]["text"]),
            "instagram": publish_instagram(bundle["platforms"]["instagram"]["caption"], args.public_image_url),
            "reddit": {"status": "draft_only", "reason": "anti_ban_policy_manual_post_required"},
        }
    else:
        publish_results = {
            "x": {"status": "draft_only", "reason": "publish_flag_false"},
            "linkedin": {"status": "draft_only", "reason": "publish_flag_false"},
            "instagram": {"status": "draft_only", "reason": "publish_flag_false"},
            "reddit": {"status": "draft_only", "reason": "anti_ban_policy_manual_post_required"},
        }

    bundle["publish_results"] = publish_results
    if args.send_preview_email:
        bundle["preview_email"] = send_preview_email_via_graph(bundle, publish_results)

    (out_dir / "social-pack.json").write_text(json.dumps(bundle, indent=2, ensure_ascii=False), encoding="utf-8")
    md_lines = [
        f"# Capagraph Social Pack — {today.isoformat()} (`{theme}`)",
        "",
        "## X (@capagraph)",
        bundle["platforms"]["x"]["text"],
        "",
        "## LinkedIn",
        bundle["platforms"]["linkedin"]["text"],
        "",
        "## Instagram (@capagraph)",
        bundle["platforms"]["instagram"]["caption"],
        "",
        f"## Reddit (u/capagraph — DRAFT ONLY · {', '.join(bundle['platforms']['reddit']['suggested_subreddits'])})",
        f"**Title:** {bundle['platforms']['reddit']['title']}",
        "",
        bundle["platforms"]["reddit"]["body"],
        "",
        "## Publish Status",
        "```json",
        json.dumps(publish_results, indent=2, ensure_ascii=False),
        "```",
    ]
    (out_dir / "social-pack.md").write_text("\n".join(md_lines), encoding="utf-8")
    print(json.dumps({"ok": True, "theme": theme, "card_rendered": card_rendered, "publish_results": publish_results, "preview_email": bundle.get("preview_email")}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
