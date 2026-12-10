"""Shared reviewed-content dispatcher. Only explicit LinkedIn and Instagram adapters."""
import datetime as dt
from hashlib import sha256
import json
import os
import re
import sys
from zoneinfo import ZoneInfo
from scripts.social_x_publisher import Ledger, Halt
from scripts.social_evidence_preview import build_preview, QUEUE, EVIDENCE
from scripts.linkedin_channel import LinkedInConfig, linkedin_send
from scripts.instagram_channel import instagram_send

CHANNELS = {"linkedin": "publishLinkedin", "instagram": "publishInstagram"}

def eligible(channel, day, entries, records, book):
    seen = set()
    candidates = []
    flag = CHANNELS[channel]
    for entry in entries:
        if entry.get(flag) is not True:
            continue
        topic = entry.get("id", "")
        if not isinstance(topic, str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,70}", topic) or topic in seen:
            raise Halt("Invalid or duplicate approved topic ID.")
        seen.add(topic)
        future = dt.date.fromisoformat(entry["notBefore"]) > day
        age = (day - dt.date.fromisoformat(entry["reviewedOn"])).days
        if not future and 0 <= age <= 30:
            candidates.append((topic, entry))
    for topic, entry in candidates:
        if not book.read(f"{channel}/topic/{topic}"):
            try:
                draft = build_preview([{**entry, "previewOn": day.isoformat()}], records, day)
            except (KeyError, ValueError, TypeError):
                raise Halt("Approved source record changed; review before dispatch.") from None
            return topic, entry, draft
    return None

def token(env, prefix, day):
    value = env.get(prefix + "_ACCESS_TOKEN", "")
    expiry = dt.date.fromisoformat(env.get(prefix + "_TOKEN_EXPIRES_ON", ""))
    if not value or (expiry - day).days < 3:
        raise Halt(f"{prefix.title()} authorization missing or near expiry; no send.")
    return value

def dispatch(channel, day, entries, records, book, env, li=linkedin_send, ig=instagram_send):
    if channel not in CHANNELS or env.get("SOCIAL_" + channel.upper() + "_ENABLED") != "true":
        return {"status": "disabled"}
    key = f"{channel}/date/{day.isoformat()}"
    if book.read(key):
        return {"status": "day_already_claimed"}
    picked = eligible(channel, day, entries, records, book)
    if not picked:
        return {"status": "no_eligible_post"}
    topic, entry, draft = picked
    def reserve():
        return book.claim(key) and book.claim(f"{channel}/topic/{topic}")
    if channel == "linkedin":
        conf = LinkedInConfig(token(env, "LINKEDIN", day),
                              env.get("LINKEDIN_ORGANIZATION_ID", ""), env.get("LINKEDIN_VERSION", ""))
        remote_id, url = li(conf, entry.get("linkedinText"), draft["landing_pages"]["linkedin"], reserve)
        state = {"status": "published", "url": url}
    else:
        clip = entry.get("instagramClip")
        if not isinstance(clip, dict):
            raise Halt("No reviewed Instagram video manifest; no send.")
        def record_container(cid):
            if not book.claim(f"instagram/container/{topic}/{cid}"):
                raise Halt("Could not record the Instagram container; no publish attempted.")
        remote_id = ig(env.get("INSTAGRAM_ACCOUNT_ID", ""), env.get("INSTAGRAM_API_VERSION", ""),
                       token(env, "INSTAGRAM", day), clip, reserve, record_container)
        state = {"status": "published", "media_id": remote_id}
    receipt = sha256(remote_id.encode()).hexdigest()
    if not book.claim(f"{channel}/published/{topic}/{receipt}"):
        raise Halt("The confirmed post could not be recorded; reconcile before retries.")
    return state

def main():
    if len(sys.argv) != 2 or sys.argv[1] not in CHANNELS:
        print("Only linkedin or instagram dispatch is supported.", file=sys.stderr)
        return 2
    env = os.environ
    ch = sys.argv[1]
    if env.get("SOCIAL_" + ch.upper() + "_ENABLED") != "true":
        print("Publication disabled.")
        return 0
    try:
        today = dt.datetime.now(ZoneInfo("Europe/Istanbul")).date()
        book = Ledger(env["GITHUB_REPOSITORY"], env["GITHUB_SHA"], env["SOCIAL_GITHUB_TOKEN"])
        result = dispatch(ch, today, json.loads(QUEUE.read_text())["entries"],
                          json.loads(EVIDENCE.read_text())["records"], book, env)
        summary = ch + ": " + json.dumps(result)
        print(summary)
        if env.get("GITHUB_STEP_SUMMARY"):
            with open(env["GITHUB_STEP_SUMMARY"], "a") as out:
                out.write(summary + "\n")
        return 0
    except Halt as err:
        print(str(err), file=sys.stderr)
    except (OSError, ValueError, KeyError, TypeError, TimeoutError):
        print("Publish stopped safely; verify configuration and reconcile any reserved attempt.",
              file=sys.stderr)
    return 1

if __name__ == "__main__":
    raise SystemExit(main())
