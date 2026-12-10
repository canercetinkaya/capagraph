"""Render one dated Capagraph social preview from a pinned editorial record. No network or credentials."""
import argparse
import datetime as dt
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, urlencode, urlsplit, urlunsplit

QUEUE = Path("config/social-evidence-queue.json")
EVIDENCE = Path("config/catalog_editorial_evidence.json")

def build_preview(entries, evidence, day):
    matches = [e for e in entries if e["previewOn"] == day.isoformat()]
    if not matches:
        return {"status": "no_eligible_draft", "date": day.isoformat()}
    if len(matches) != 1:
        raise ValueError("Exactly one scheduled topic is allowed per day")
    e = matches[0]
    rows = [r for r in evidence if (r.get("productId"), r.get("featureId")) ==
            (e["productId"], e["featureId"])]
    if len(rows) != 1:
        raise ValueError("Unique source record required")
    row = rows[0]
    if (row.get("decision") not in {"documented", "verified", "partial"} or
        row.get("reviewedOn") != e["reviewedOn"] or
        row.get("vendor", {}).get("url") != e["vendorUrl"] or
        not 0 <= (day - dt.date.fromisoformat(e["reviewedOn"])).days <= 30):
        raise ValueError("Source decision/date/link changed or review is stale")
    dest = urlsplit(e["comparisonUrl"])
    if (dest.scheme, dest.netloc, dest.query, dest.fragment) != ("https", "capagraph.com", "", ""):
        raise ValueError("Use a canonical first-party destination")
    def link(platform):
        return urlunsplit((*dest[:3], urlencode({
            "utm_source": platform, "utm_medium": "social",
            "utm_campaign": "evidence_notes", "utm_content": e["id"],
        }), ""))
    return {"status": "draft_only", "date": day.isoformat(), "topic": e["id"],
            "title": e["title"], "text": e["text"], "source": e["vendorUrl"],
            "evidence_scope": e["disclosure"], "landing_pages": {
            p: link(p) for p in ["x", "linkedin", "youtube", "instagram", "reddit"]}}

def render_reddit_draft(preview):
    if preview.get("status") != "draft_only":
        raise ValueError("Reddit requires an eligible draft-only preview")
    source, page = preview["source"], preview["landing_pages"]["reddit"]
    if any(ord(c) <= 32 or c in "<>" for c in source + page):
        raise ValueError("Unsafe characters in a source or destination URL")
    s, p = urlsplit(source), urlsplit(page)
    if (s.scheme != "https" or not s.hostname or s.username or s.password or
            (p.scheme, p.netloc, p.fragment) != ("https", "capagraph.com", "") or
            parse_qs(p.query).get("utm_source") != ["reddit"]):
        raise ValueError("Reddit draft needs an HTTPS source and tracked first-party page")
    def escape(v):
        return re.sub(r'([\\`*_{}\[\]<>()#+.!|>~])', lambda m: "\\" + m.group(1), v)
    return ("# Reddit draft — manual only\n\n"
            "Target: https://www.reddit.com/user/capagraph/ (own profile only).\n"
            "Confirm the source and disclose your Capagraph affiliation before posting manually.\n\n"
            f"## {escape(preview['title'])}\n\n{escape(preview['text'])}\n\n"
            f"Official source: <{source}>\n\n"
            f"Capagraph comparison: <{page}>\n")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--date", type=dt.date.fromisoformat,
                   default=dt.datetime.now(dt.timezone.utc).date())
    p.add_argument("--out", default="out/social-evidence/preview.json")
    args = p.parse_args()
    o = build_preview(json.loads(QUEUE.read_text())["entries"],
                      json.loads(EVIDENCE.read_text())["records"], args.date)
    path = Path(args.out)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(o, indent=2, ensure_ascii=False) + "\n")
    if o["status"] == "draft_only":
        path.with_name("reddit-draft.md").write_text(render_reddit_draft(o), encoding="utf-8")
    print(o["status"])

if __name__ == "__main__":
    main()
