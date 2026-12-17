import sys
from pathlib import Path
import unittest
from unittest.mock import Mock, patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib.evidence_precision import document_nodes, matches_document, supports_quote, search_terms
from lib.product_evidence import extract_verified_facts, evidence_passages
from capagraph_agent_pipeline import _extract_pdf_text
from lib.doc_discovery import extract_candidate_links


class PrecisionTests(unittest.TestCase):
    def test_salesforce(self):
        url = "https://helpcenter.veeam.com/docs/vdc/userguide/sf_backup_copy_create_storage.html"
        self.assertFalse(matches_document('veeam-m365', url))
        call = Mock()
        for original in (url, 'https://helpcenter.veeam.com/docs/'):
            extract_verified_facts(dict(url=original, resolved_url=url, cleaned_text='test'),
                                   dict(id='veeam-m365'), {'n':'x'}, call, Mock())
        call.assert_not_called()
        self.assertFalse(supports_quote('veeam-m365','x','Salesforce Backup','Microsoft 365'))
        self.assertTrue(supports_quote('veeam-m365','x','Azure storage','Veeam for Microsoft 365'))

    def test_firewall_without_feature(self):
        for leaf in ('network_web_content_filtering','attack_surface_reduction'):
            self.assertFalse(supports_quote('crowdstrike-falcon','edr.'+leaf,'Centralized host firewall management',''))
        self.assertTrue(supports_quote('crowdstrike-falcon','network_web_content_filtering','URL filtering',''))

    def test_product_boundaries(self):
        self.assertFalse(matches_document('checkpoint-harmony-email','https://sc1.checkpoint.com/documents/HarmonyEndpoint/guide'))
        self.assertFalse(matches_document('kaspersky-next-edr','https://www.kaspersky.com/next-edr-foundations'))
        self.assertTrue(matches_document('kaspersky-next-edr','https://www.kaspersky.com/enterprise-security/endpoint-detection-response-edr'))

    def test_combined_sku(self):
        pid = 'checkpoint-harmony-endpoint'
        nodes = {'email_collab_security.inbound_phish_malware.ato':'Email', 'endpoint.epp_prevention.av':'Endpoint'}
        self.assertEqual(list(document_nodes(pid, 'https://sc1.checkpoint.com/HarmonyEndpoint/a', nodes).values()), ['Endpoint'])
        self.assertEqual(list(document_nodes(pid, 'https://sc1.checkpoint.com/Harmony_Email/a', nodes).values()), ['Email'])
        self.assertEqual(search_terms(pid, 'Combined', nodes)[1], 'Endpoint')

    def test_linux_endpoint_does_not_establish_server_edr(self):
        pid = 'checkpoint-harmony-endpoint'
        for leaf in ('server_edr', 'workstation_edr'):
            self.assertFalse(supports_quote(pid, 'edr.' + leaf, 'EDR for Linux endpoints', 'Linux servers'))
        self.assertFalse(supports_quote(pid, 'edr.server_edr', 'EDR sends events to the management server', ''))
        self.assertTrue(supports_quote(pid, 'edr.server_edr', 'EDR for Linux servers', ''))
        self.assertTrue(supports_quote(pid, 'edr.workstation_edr', 'EDR for workstations', ''))

    def test_remote_command_is_not_interactive(self):
        pid = 'checkpoint-harmony-endpoint'
        node = 'edr.interactive_remote_shell'
        self.assertFalse(supports_quote(pid, node, 'Remote Command and Kill Process operations', ''))
        self.assertTrue(supports_quote(pid, node, 'Open an interactive remote shell', ''))

    def test_pdf(self):
        pages=[Mock() for _ in range(62)]
        for i,page in enumerate(pages):
            page.extract_text.return_value = f"Content {i+1}"
        pages[2].extract_text.side_effect=ValueError()
        reader = Mock(pages=pages, metadata={"/ModDate":"D:20261105"})
        with patch.dict(sys.modules, {"pypdf": Mock(PdfReader=Mock(return_value=reader))}):
            body, date = _extract_pdf_text(b'x', max_pages=60)
        self.assertIn('[PDF page 60] Content 60',body)
        self.assertNotIn('[PDF page 61]',body)
        self.assertNotIn('[PDF page 3]',body)
        self.assertEqual(date,'2026-11-05')

    def test_deep_pdf_sections(self):
        source = ''.join(f'[PDF page {n}] ' + 'preface text ' * 180 for n in range(1, 621))
        source += '[PDF page 621] Interactive remote shell commands for the endpoint.'
        windows = evidence_passages(source, ['Interactive remote shell'], 'Endpoint')
        self.assertTrue(any('remote shell' in t for _, t in windows))
        self.assertLessEqual(sum(len(t) for _, t in windows), 24000)
        for offset, t in windows:
            self.assertEqual(source[offset:offset+len(t)], t)
            self.assertNotIn('[PDF page', t)

    def test_search_scope(self):
        self.assertEqual(search_terms('checkpoint-harmony-endpoint','Endpoint & Email',{'b':'B','a':'A'}),
                         ('Check Point Harmony Endpoint','A B'))

    def test_guide_search_rotates_only_missing_features(self):
        gaps = {'x.dynamic_e911_location': 'Locations', 'x.other': 'Other'}
        self.assertEqual(search_terms('cisco-webex-suite', 'Suite', gaps),
                         ('Webex', 'enhanced emergency calling E911'))
        self.assertEqual(search_terms('cisco-webex-suite', 'Suite', gaps, cycle=1), ('Webex', 'Other'))
        del gaps['x.dynamic_e911_location']
        self.assertEqual(search_terms('cisco-webex-suite', 'Suite', gaps), ('Webex', 'Other'))
        self.assertEqual(search_terms('one-identity-manager', 'IGA', {})[1], '')

    def test_topic_links(self):
        items=extract_candidate_links('https://www.ibm.com/docs/start',
            '<a href="/docs/security/endpoint-protection?utm_campaign=z&amp;topic=abc">endpoint protection</a>',
            {'www.ibm.com'},['endpoint protection'],set())
        self.assertEqual(items[0]['url'],'https://www.ibm.com/docs/security/endpoint-protection?topic=abc')
