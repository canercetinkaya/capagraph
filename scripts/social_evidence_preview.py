"""Render one dated Capagraph social preview from a pinned editorial record. No network or credentials."""
import argparse
import datetime as dt
import json
from pathlib import Path
from urllib.parse import urlencode, urlsplit, urlunsplit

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
            p: link(p) for p in ["x", "linkedin", "youtube", "instagram"]}}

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
    print(o["status"])

if __name__ == "__main__":
    main()
