import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from lib.functional_queries import catalog, facets, queries, review_target
import vendor_review as review


class FunctionalQueries(unittest.TestCase):
    def test_catalog(self):
        self.assertEqual(len(catalog()),193)
        for node,parts in catalog().items():
            self.assertTrue(parts and all(x.strip() for x in parts))
            self.assertEqual(len(parts),len(set(parts)))
            self.assertNotRegex(" ".join(parts),r"(?i)Microsoft|Intune|Purview|SharePoint|Defender|OneDrive|Autopilot")

    def test_search_does_not_require_brand(self):
        node=next(n for n in catalog() if n.endswith(".zero_hour_auto_purge"))
        searches=queries("Test",facets(node,"ZAP"),"remediation",["TRAP","clawback"])
        self.assertIn("after delivery",searches[0])
        self.assertIn("Test TRAP configuration",searches)
        self.assertIn("Test clawback configuration",searches)

    def test_platform_scope(self):
        node=next(n for n in catalog() if n.endswith(".sharepoint_onedrive_dlp"))
        target=review_target(node,"SharePoint & OneDrive")
        self.assertIn("personal cloud drives",target)
        self.assertIn("SharePoint & OneDrive",target)

    @patch.object(review,"router")
    def test_partial_cannot_become_full(self,router):
        quote="The component monitors the Linux kernel for unauthorized changes."
        payload=dict(checks=["firmware","BIOS","kernel"],sections=[dict(text=quote,start=0,url="u",digest="d")])
        response=dict(decision="direct",section=0,quote=quote,supportedChecks=[2])
        router.return_value=(response,"deepseek_flash")
        self.assertEqual(review.vote("extractor",payload,None)["decision"],"invalid_scope")
        response["decision"]="partial"
        vote=review.vote("extractor",payload,None)
        self.assertEqual(vote["supportedChecks"],[2])
        self.assertEqual(review.verdict(vote,dict(vote,supportedChecks=[1])),"disagreement")
