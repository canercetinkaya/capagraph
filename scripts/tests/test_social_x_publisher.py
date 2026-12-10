import datetime as dt
import json
from pathlib import Path
import unittest

from scripts.social_x_publisher import Halt, publish_one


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


class XPublish(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 11)
        self.q = json.loads(Path("config/social-evidence-queue.json").read_text())["entries"]
        self.e = json.loads(Path("config/catalog_editorial_evidence.json").read_text())["records"]
        self.book = Book()
        self.posts = []
        self.handle = "capagraph"
        self.send_status = 201

    def api(self, method, url, **kw):
        if method == "GET":
            return 200, {"data": {"username": self.handle, "id": "1245"}}
        self.posts.append(kw["payload"])
        return self.send_status, {"data": {"id": "1144123"}}

    def go(self, day=None, expected="1245"):
        return publish_one(day or self.day, self.q, self.e, self.book, lambda: "mock", expected, self.api)

    def test_publish_once_per_day_and_topic(self):
        self.assertEqual(self.go()["status"], "published")
        self.assertIn("utm_source=x", self.posts[0]["text"])
        self.assertEqual(self.go()["status"], "day_already_claimed")
        self.assertEqual(self.go(dt.date(2026, 12, 12))["status"], "no_eligible_post")
        self.assertEqual(len(self.posts), 1)

    def test_fails_closed_on_wrong_id_or_handle(self):
        with self.assertRaises(Halt):
            self.go(expected="5432")
        self.handle = "somebodyelse"
        with self.assertRaises(Halt):
            self.go()
        self.assertFalse(self.posts or self.book.refs)

    def test_no_replay_after_failed_publication(self):
        self.send_status = 503
        with self.assertRaises(Halt):
            self.go()
        self.assertEqual(self.go()["status"], "day_already_claimed")
        self.assertEqual(len(self.posts), 1)

    def test_changed_source_blocked_with_no_reservation(self):
        self.q[0]["vendorUrl"] = "https://example.com/"
        with self.assertRaises(Halt):
            self.go()
        self.assertFalse(self.posts or self.book.refs)

    def test_no_auth_or_post_without_approval(self):
        self.q[0]["publishX"] = False
        self.assertEqual(publish_one(self.day, self.q, self.e, self.book,
                                     lambda: self.fail("no approved topic; don't authenticate"),
                                     "1245", self.api)["status"], "no_eligible_post")
        self.assertFalse(self.posts or self.book.refs)
