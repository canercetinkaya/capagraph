import datetime as dt
import json
from pathlib import Path
import unittest
from scripts.social_evidence_preview import build_preview, render_reddit_draft
from scripts.social_x_publisher import Halt
from scripts.linkedin_channel import LinkedInConfig, linkedin_send
from scripts.instagram_channel import instagram_send, PREFIX
from scripts.social_channel_dispatch import dispatch

class Book:
    def __init__(self):
        self.refs = set()
    def read(self, path):
        return path in self.refs
    def claim(self, path):
        if path in self.refs:
            return False
        self.refs.add(path)
        return True

class SocialChannels(unittest.TestCase):
    day = dt.date(2026, 12, 11)

    def setUp(self):
        self.queue = json.loads(Path("config/social-evidence-queue.json").read_text())["entries"]
        self.evidence = json.loads(Path("config/catalog_editorial_evidence.json").read_text())["records"]
        self.book = Book()
        self.auth = {"SOCIAL_LINKEDIN_ENABLED": "true", "LINKEDIN_ACCESS_TOKEN": "fixture",
                     "LINKEDIN_ORGANIZATION_ID": "1234", "LINKEDIN_VERSION": "202612",
                     "LINKEDIN_TOKEN_EXPIRES_ON": "2027-01-01"}
        self.clip = {"video_url": PREFIX + "a"*64 + ".mp4", "sha256": "a"*64, "caption": "Read the evidence."}

    def test_linkedin_verifies_company_and_confirms_receipt(self):
        calls = []
        def api(m, p, cfg, payload=None):
            calls.append(m)
            if m == "GET":
                return 200, {"elements": [{"organizationTarget": cfg.urn, "role": "CONTENT_ADMINISTRATOR", "state": "APPROVED"}]}, {}
            self.assertEqual(payload["author"], "urn:li:organization:1234")
            return 201, {}, {"X-RestLi-ID": "urn:li:ugcPost:9999"}
        id_, url = linkedin_send(LinkedInConfig("fixture","1234","202612"), "Evidence.", "https://capagraph.com/compare", lambda: True, api)
        self.assertEqual(calls, ["GET", "POST"])
        self.assertEqual(id_, "urn:li:ugcPost:9999")
        self.assertIn("/feed/update/", url)

    def test_linkedin_member_and_unapproved_role_fail_closed(self):
        with self.assertRaises(Halt):
            LinkedInConfig("fixture", "urn:li:person:1234", "202612")
        def api(method, *args):
            self.assertEqual(method, "GET")
            return 200, {"elements": [{"organization": "urn:li:organization:1234", "role": "DIRECT_SPONSORED_CONTENT_POSTER", "state": "APPROVED"}]}, {}
        with self.assertRaises(Halt):
            linkedin_send(LinkedInConfig("fixture","1234","202612"), "Evidence.", "https://capagraph.com/compare", lambda: self.fail(), api)

    def test_linkedin_expired_no_write_and_disabled_no_access(self):
        self.assertEqual(dispatch("linkedin", self.day,self.queue,self.evidence,None,{}), {"status":"disabled"})
        self.auth["LINKEDIN_TOKEN_EXPIRES_ON"] = "2026-12-12"
        with self.assertRaises(Halt):
            dispatch("linkedin", self.day, self.queue,self.evidence,self.book,self.auth,li=lambda *_:self.fail())

    def test_daily_and_topic_locks_and_safe_linkedin_receipt(self):
        def send(company, text, landing, reserve):
            self.assertTrue(reserve())
            self.assertIn("utm_source=linkedin", landing)
            return "urn:li:share:1234", "https://www.linkedin.com/feed/update/urn:li:share:1234/"
        self.assertEqual(dispatch("linkedin",self.day,self.queue,self.evidence,self.book,self.auth,li=send)["status"],"published")
        self.assertEqual(dispatch("linkedin",self.day,self.queue,self.evidence,self.book,self.auth,li=send)["status"],"day_already_claimed")
        self.assertEqual(dispatch("linkedin",dt.date(2026,12,12),self.queue,self.evidence,self.book,self.auth,li=send)["status"],"no_eligible_post")
        self.assertTrue(any(r.startswith("linkedin/published/") and ":" not in r for r in self.book.refs))

    def instagram(self, *, state="FINISHED", user="capagraph", asset=None, refuse=False, complete=True):
        events = []
        def api(method, url, **kw):
            events.append(("remote", method, url.rsplit("/",1)[-1]))
            if "/me?" in url:
                return 200, {"data":[{"user_id":"1234","username":user,"account_type":"BUSINESS"}]}
            if url.endswith("fields=status_code"):
                return 200, {"status_code":state}
            if url.endswith("/media"):
                return 200, {"id":"6789"}
            return (200, {"id":"8901"}) if complete else (503,{})
        def run():
            return instagram_send("1234","v27.0","fixture",asset or self.clip,
                                  lambda:not refuse, lambda x:events.append(("record",x)),
                                  api, lambda *x:events.append(("media_verified",)),lambda _:None)
        return events, run

    def test_instagram_requires_container_record_and_finished(self):
        ev, run = self.instagram()
        self.assertEqual(run(),"8901")
        self.assertLess(ev.index(("record","6789")),ev.index(("remote","POST","media_publish")))
        ev, run = self.instagram(state="ERROR")
        with self.assertRaises(Halt):
            run()
        self.assertNotIn(("remote","POST","media_publish"),ev)

    def test_instagram_wrong_identity_reservation_or_asset_no_writes(self):
        for kwargs in ({"user":"other"},{"refuse":True},{"asset":{**self.clip,"video_url":self.clip["video_url"]+"?token=1"}}):
            ev, run = self.instagram(**kwargs)
            with self.assertRaises(Halt):
                run()
            self.assertFalse(any(x[:2]==("remote","POST") for x in ev))

    def test_instagram_never_retries_ambiguous_publication(self):
        ev, run = self.instagram(complete=False)
        with self.assertRaises(Halt):
            run()
        self.assertEqual(ev.count(("remote","POST","media_publish")),1)

    def test_no_instagram_asset_no_call(self):
        r = dispatch("instagram",self.day,self.queue,self.evidence,self.book,
                     {"SOCIAL_INSTAGRAM_ENABLED":"true"},ig=lambda *_:self.fail())
        self.assertEqual(r,{"status":"no_eligible_post"})

    def test_reddit_manual_tracked_draft_only(self):
        draft = build_preview(self.queue,self.evidence,self.day)
        out = render_reddit_draft(draft)
        self.assertIn("reddit.com/user/capagraph/",out)
        self.assertIn("utm_source=reddit",out)
        self.assertIn("manual only",out)
        self.assertNotIn("reddit.com/r/",out)
        with self.assertRaises(ValueError):
            render_reddit_draft({**draft,"source":"https://vendor.example/\n<script>"})
        with self.assertRaises(ValueError):
            render_reddit_draft({"status":"no_eligible_draft"})
