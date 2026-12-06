"""Product evidence acceptance and publication regressions."""
import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from capagraph_agent_pipeline import OfficialSourceRedirect, PolicyViolationError  # noqa: E402
from lib.product_evidence import (  # noqa: E402
    DEVICE_ISOLATION, DOCUMENT_BUDGET, INTERACTIVE_SHELL, MOBILE_THREAT_DEFENSE, PILOTS,
    RETIRED_DEVICE_NODE, RETIRED_RESPONSE_NODE, WORKSTATION_EDR, evidence_record,
    curated_document_bindings, extract_verified_facts, reconcile_evidence, verify_pilot,
)
from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired  # noqa: E402


class ProductEvidenceTests(unittest.TestCase):
    now = datetime(2026, 11, 27, tzinfo=timezone.utc)
    url = "https://official.example/product"
    product_id = "product"
    node_id = "domain.feature.atomic"
    quote = "Product Enterprise explicitly includes configurable external shared channels."
    notes = ("Enterprise, harici ortak kanalları destekler.", "Enterprise supports configurable external shared channels.")

    def target(self, **changes):
        return {"url": self.url, "vendor": "vendor", "ok": True, "cleaned_text": self.quote,
                "checked_at": self.now.isoformat(), "sha256": "a" * 64, **changes}

    def reconcile(self, *, previous=None, target=None, answers=(), bindings=None):
        target = target or self.target()
        items = iter(answers)
        calls = []

        def call(*_):
            calls.append(True)
            return next(items, (None, "unavailable"))

        result = reconcile_evidence(
            previous or {}, [target], bindings or {target["url"]: {self.product_id}},
            {self.product_id: {"id": self.product_id, "name": "Product Enterprise"}},
            {self.product_id: {self.node_id: "External shared channels"}},
            {self.node_id: "External shared channels"}, {"vendor": 7}, self.now, 6, call, lambda *_: True,
        )
        return (*result, len(calls))

    def claim(self, **changes):
        return {"nodeId": self.node_id, "quote": self.quote, "level": "full",
                "noteTr": self.notes[0], "noteEn": self.notes[1], **changes}

    def certified(self, **changes):
        return {"schemaVersion": 2, "facts": [{
            **evidence_record(self.target(), self.product_id, self.node_id, "full",
                              *self.notes, "extractor-critic"), **changes,
        }]}

    def test_redirect_cannot_leave_the_registered_publisher(self):
        policy = {"vendorSlug": "vendor"}
        redirect = OfficialSourceRedirect({"official.example": policy}, policy)
        with self.assertRaises(PolicyViolationError):
            redirect.redirect_request(None, None, 302, "", {}, "https://unregistered.example/redirect")

    def test_shared_hosts_use_exact_document_policy(self):
        from lib.source_policy import index_source_policies, policy_for_url

        root = Path(__file__).resolve().parents[2]
        registry = json.loads((root / "config" / "vendor_registry.json").read_text(encoding="utf-8"))
        policies = index_source_policies(registry)
        sentinelone = "https://aws.amazon.com/marketplace/pp/prodview-pmib5vdf6rmys"
        checkpoint = "https://aws.amazon.com/marketplace/pp/prodview-5v23pwcdewapi"
        sec_filing = "https://www.sec.gov/Archives/edgar/data/1583708/000158370826000020/s-20260131.htm"
        generic = "https://aws.amazon.com/marketplace/solutions/machine-learning/"
        sentinelone_policy = policy_for_url(sentinelone, policies)
        self.assertEqual(sentinelone_policy["vendorSlug"], "sentinelone")
        self.assertNotIn("aws.amazon.com", policies)
        self.assertNotIn("www.sec.gov", policies)
        self.assertEqual(policy_for_url(checkpoint, policies)["vendorSlug"], "checkpoint")
        self.assertEqual(policy_for_url(sec_filing, policies), sentinelone_policy)
        self.assertIsNone(policy_for_url(generic, policies))
        self.assertIsNone(policy_for_url(sec_filing.replace("1583708", "123"), policies))
        redirect = OfficialSourceRedirect(policies, sentinelone_policy)
        for url in (checkpoint, generic):
            with self.assertRaises(PolicyViolationError):
                redirect.redirect_request(None, None, 302, "", {}, url)

    def test_fact_from_wrong_publisher_is_not_carried_forward(self):
        result, _, _ = self.reconcile(previous=self.certified(vendorSlug="wrong-publisher"))
        self.assertEqual(result["facts"], [])

    def test_exact_product_node_uses_extractor_and_critic(self):
        result, quarantine, calls = self.reconcile(answers=[
            ({"facts": [self.claim()]}, "model"), ({"approved": [0]}, "model"),
        ])
        self.assertEqual(calls, 2)
        self.assertEqual(quarantine, [])
        self.assertEqual(result["facts"][0]["capabilityNodeId"], self.node_id)
        self.assertEqual(result["facts"][0]["productId"], self.product_id)
        self.assertEqual(result["facts"][0]["supportLevel"], "full")
        self.assertNotIn("quote", result["facts"][0])

    def test_invalid_node_bad_quote_and_model_fallback_are_never_promoted(self):
        for claim in (self.claim(nodeId="wrong"), self.claim(quote="Invented quotation not in the source passage.")):
            result, quarantine, calls = self.reconcile(answers=[({"facts": [claim]}, "model")])
            self.assertEqual(calls, 1)
            self.assertEqual(result["facts"], [])
            self.assertEqual(quarantine[0]["reason"], "claim-not-verified")
            self.assertEqual(quarantine[0]["preCriticRejected"], 1)
            self.assertEqual(quarantine[0]["criticRejected"], 0)
        result, quarantine, _ = self.reconcile(previous={"facts": self.certified()["facts"]})
        self.assertEqual(result["facts"], [])
        self.assertEqual(quarantine[0]["reason"], "extractor-or-critic-unavailable")

    def test_present_quote_is_not_enough_or_silence_cannot_be_promoted(self):
        result, quarantine, calls = self.reconcile(answers=[
            ({"facts": [self.claim(level="none")]}, "model"), ({"approved": []}, "model"),
        ])
        self.assertEqual(calls, 2)
        self.assertEqual(result["facts"], [])
        self.assertEqual(quarantine[0]["reason"], "claim-not-verified")
        self.assertEqual(quarantine[0]["preCriticRejected"], 0)
        self.assertEqual(quarantine[0]["criticRejected"], 1)

    def test_quarantine_links_identified_candidates_to_ontology_cells(self):
        _, quarantine, _ = self.reconcile(answers=[
            ({"facts": [
                self.claim(quote="Fabricated quote which is not in source"),
                self.claim(nodeId="invented-node"),
                self.claim(),
            ]}, "model"),
            ({"approved": []}, "model"),
        ])
        event = quarantine[0]
        self.assertEqual(event["ontologyIds"], [self.node_id])
        self.assertEqual(event["preCriticRejected"], 2)
        self.assertEqual(event["criticRejected"], 1)
        self.assertNotIn("quote", event)

    def test_critic_outage_does_not_label_candidates_as_rejected(self):
        _, quarantine, _ = self.reconcile(answers=[
            ({"facts": [self.claim()]}, "model"), (None, "unavailable"),
        ])
        self.assertEqual(quarantine[0]["ontologyIds"], [])
        self.assertEqual(quarantine[0]["candidateOntologyIds"], [self.node_id])

    def test_secondary_source_restriction_survives_readable_primary_and_deferral(self):
        from capagraph_agent_pipeline import blocked_sources

        urls = [self.url, self.url + "/secondary"]
        observed = {urls[0]: {"access_status": "ok"}, urls[1]: {"access_status": "http_429"}}
        first = blocked_sources(urls, observed, [], "first-check")
        self.assertEqual(first, [
            {"url": urls[1], "accessStatus": "http_429", "checkedAt": "first-check"},
        ])
        self.assertEqual(blocked_sources(urls, {urls[0]: observed[urls[0]]}, first, "deferred"), first)
        self.assertEqual(blocked_sources(urls, {urls[1]: {"access_status": "ok"}}, first, "recovered"), [])
        self.assertEqual(blocked_sources(urls[:1], {}, first, "unbound"), [])

    def test_changed_or_expired_source_removes_previous_certificate(self):
        for target, previous in [
            (self.target(sha256="b" * 64), self.certified()),
            (self.target(cleaned_text=""), self.certified(verifiedAt=(self.now - timedelta(days=8)).isoformat())),
            (self.target(ok=False), self.certified()),
        ]:
            result, _, _ = self.reconcile(previous=previous, target=target)
            self.assertEqual(result["facts"], [])

    def test_shared_product_sources_are_not_attributed_to_one_edition(self):
        result, _, calls = self.reconcile(previous=self.certified(), bindings={self.url: {self.product_id, "other"}})
        self.assertEqual(result["facts"], [])
        self.assertEqual(calls, 0)

    def test_legal_hold_pilot_is_related_and_never_inherits_a_level(self):
        url, pilot = next(iter(PILOTS.items()))
        product_id, node_id, _, anchors, *_ = pilot
        result, _, calls = self.reconcile(target=self.target(url=url, cleaned_text=" ".join(anchors)),
                                          bindings={url: {product_id}})
        self.assertEqual(calls, 0)
        self.assertEqual(result["facts"][0]["productId"], product_id)
        self.assertEqual(result["facts"][0]["capabilityNodeId"], node_id)
        self.assertEqual(result["facts"][0]["supportLevel"], "related")

    def test_long_document_reaches_relevant_evidence_beyond_first_ten_thousand_characters(self):
        official = "Product Enterprise requires external federation configuration. " + self.quote
        source = ("Unrelated administrative material. " * 400) + official
        prompts = []

        def call(_, payload):
            prompts.append(json.loads(payload))
            answer = {"facts": [self.claim()]} if len(prompts) == 1 else {"approved": [0]}
            return answer, "model"

        records, provider, counts, reviewed = extract_verified_facts(
            self.target(cleaned_text=source), {"id": self.product_id, "name": "Product Enterprise"},
            {self.node_id: "External shared channels"}, call, lambda *_: True,
        )
        self.assertEqual(len(records), 1)
        self.assertEqual(provider, "model")
        self.assertEqual(counts["criticReviewed"], 1)
        self.assertEqual(reviewed, {self.node_id})
        self.assertLessEqual(sum(map(len, prompts[0]["documentPassages"])), DOCUMENT_BUDGET)
        self.assertIn(official, prompts[1]["candidates"][0]["context"])

    def test_unchanged_sources_without_facts_are_retried_with_new_extraction_strategy(self):
        timestamp = self.now.isoformat()
        previous = {"schemaVersion": 2, "facts": [], "sourceChecks": {
            self.url: {"checkedHash": self.target()["sha256"], "checkedAt": timestamp, "attemptedAt": timestamp},
        }}
        result, _, calls = self.reconcile(previous=previous, answers=[({"facts": []}, "model")])
        self.assertEqual(calls, 1)
        check = result["sourceChecks"][self.url]
        self.assertEqual(check["extractedClaims"], 0)
        self.assertEqual(check["criticReviewed"], 0)
        _, _, calls = self.reconcile(previous=result)
        self.assertEqual(calls, 0)

    def test_safe_http_blocks_non_https_private_ips_and_redacts_secrets(self):
        from lib.safe_http import SafeHttpViolationError, assert_public_https_url, redact_secrets

        for blocked in ("http://learn.microsoft.com/en-us", "https://127.0.0.1/admin", "https://169.254.169.254/latest"):
            with self.assertRaises(SafeHttpViolationError):
                assert_public_https_url(blocked)

        scrubbed = redact_secrets(
            "Error calling https://api.example/v1?key=AIzaSyDummySecretValue1234567890 on postgresql://graphadmin:SuperSecretPass@host:5432/db"
        )
        self.assertNotIn("AIzaSyDummySecretValue1234567890", scrubbed)
        self.assertNotIn("SuperSecretPass", scrubbed)

    def test_endpoint_pilot_requires_remote_shell_licensing_language(self):
        url = "https://www.bitdefender.com/business/support/en/77209-111689-remote-shell.html"
        _, _, _, anchors, *_ = PILOTS[url]
        target = {**self.target(cleaned_text=" ".join(anchors)), "url": url}
        fact = verify_pilot(target, lambda *_: True)
        self.assertEqual(fact["supportLevel"], "partial")
        self.assertIn("add-on license", fact["factSummaryEn"])
        target["cleaned_text"] = target["cleaned_text"].replace("Remote Shell add-on license", "")
        self.assertIsNone(verify_pilot(target, lambda *_: True))

    def test_split_response_requires_new_feature_specific_evidence(self):
        url = "https://help.eset.com/protect_cloud/en-US/ct_isolate_computer.html"
        product, node, _, anchors, *_ = PILOTS[url]
        target = {**self.target(cleaned_text=" ".join(anchors)), "url": url}
        legacy = evidence_record(target, product, RETIRED_RESPONSE_NODE, "full", *self.notes, "source-rule")
        snapshot, quarantine = reconcile_evidence(
            {"schemaVersion": 2, "facts": [legacy]},
            [target], {url: {product}}, {product: {"id": product}},
            {product: {DEVICE_ISOLATION: "Device isolation", INTERACTIVE_SHELL: "Interactive shell"}},
            {DEVICE_ISOLATION: "Device isolation", INTERACTIVE_SHELL: "Interactive shell"},
            {"vendor": 7}, self.now, 0, lambda *_: self.fail("Matching source rule should bypass extraction"),
            lambda *_: True,
        )
        self.assertEqual(quarantine, [])
        self.assertEqual(node, DEVICE_ISOLATION)
        self.assertEqual([fact["capabilityNodeId"] for fact in snapshot["facts"]], [DEVICE_ISOLATION])

    def test_retired_cross_device_evidence_cannot_inherit_mobile_threat_defense(self):
        url = "https://help.eset.com/protect_cloud/en-US/cloud_mobile_device_management.html"
        product, _, _, anchors, *_ = PILOTS[url]
        target = {**self.target(cleaned_text=" ".join(anchors)), "url": url}
        legacy = evidence_record(target, product, RETIRED_DEVICE_NODE, "full", *self.notes, "source-rule")
        nodes = {WORKSTATION_EDR: "Workstation EDR", MOBILE_THREAT_DEFENSE: "Mobile threat defense"}
        snapshot, quarantine = reconcile_evidence(
            {"schemaVersion": 2, "facts": [legacy]},
            [target], {url: {product}}, {product: {"id": product}},
            {product: nodes}, nodes, {"vendor": 7}, self.now, 0,
            lambda *_: self.fail("Matching source rule should bypass extraction"), lambda *_: True,
        )
        self.assertEqual(quarantine, [])
        self.assertEqual([fact["capabilityNodeId"] for fact in snapshot["facts"]], [MOBILE_THREAT_DEFENSE])

    def test_empty_reextraction_preserves_still_current_unchanged_evidence(self):
        result, quarantine, calls = self.reconcile(
            previous=self.certified(), answers=[({"facts": []}, "model")],
        )
        self.assertEqual(calls, 1)
        self.assertEqual(quarantine, [])
        self.assertEqual(result["facts"][0]["capabilityNodeId"], self.node_id)

    def test_review_updates_only_features_presented_to_critic(self):
        other = "domain.feature.other"
        target = self.target()
        prior = self.certified()
        prior["facts"].append(evidence_record(target, self.product_id, other, "full",
                                              *self.notes, "extractor-critic"))
        answers = iter([({"facts": [self.claim(level="partial")]}, "model"), ({"approved": []}, "model")])
        nodes = {self.node_id: "External shared channels", other: "Other feature"}
        result, quarantine = reconcile_evidence(
            prior, [target], {self.url: {self.product_id}},
            {self.product_id: {"id": self.product_id, "name": "Product Enterprise"}},
            {self.product_id: nodes}, nodes, {"vendor": 7},
            self.now, 6, lambda *_: next(answers), lambda *_: True,
        )
        self.assertEqual([fact["capabilityNodeId"] for fact in result["facts"]], [other])
        self.assertEqual(quarantine[0]["criticRejected"], 1)

    def test_batch_prioritizes_catalog_source_for_distinct_uncovered_products(self):
        targets = [self.target() for _ in range(4)]
        for item, name in zip(targets, ("a-discovered", "b-discovered", "y-official", "z-official")):
            item["url"] = f"https://official.example/{name}"
        products = {
            "first": {"id": "first", "name": "First", "sources": [targets[2]["url"]]},
            "second": {"id": "second", "name": "Second", "sources": [targets[3]["url"]]},
        }
        bindings = {item["url"]: {pid} for item, pid in zip(targets, ("first", "first", "first", "second"))}
        selected = []

        def call(_, payload):
            selected.append(json.loads(payload)["url"])
            return {"facts": []}, "model"

        reconcile_evidence(
            {}, targets, bindings, products,
            {pid: {self.node_id: "External shared channels"} for pid in products},
            {self.node_id: "External shared channels"}, {"vendor": 7}, self.now, 3, call, lambda *_: True,
        )
        self.assertEqual(selected, [targets[2]["url"], targets[3]["url"], targets[0]["url"]])

    def test_cortex_xdr_bindings_reject_sources_for_other_vendor_products(self):
        from lib.product_evidence import CORTEX_XDR, CORTEX_TERMINAL_GUIDE, binding_index
        from lib.doc_discovery import merge_discovered_sources

        firewall = "https://www.paloaltonetworks.com/network-security/advanced-threat-prevention"
        products = {CORTEX_XDR: {"id": CORTEX_XDR, "sources": []}}
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "db").mkdir()
            merge_discovered_sources(
                root, [{"productId": CORTEX_XDR, "url": firewall, "score": 20}], {CORTEX_XDR},
            )
            bindings = binding_index(products, root)

        self.assertNotIn(firewall, bindings)
        self.assertEqual(bindings[CORTEX_TERMINAL_GUIDE], {CORTEX_XDR})

    def test_scoped_fortiedr_guides_supersede_generic_isolation_claims(self):
        from lib.product_evidence import FORTIEDR_ISOLATION_GUIDE

        product = "fortinet-fortiedr"
        guide = FORTIEDR_ISOLATION_GUIDE
        anchors = PILOTS[guide][3]
        dedicated = {**self.target(cleaned_text=" ".join(anchors)), "url": guide}
        generic = self.target()
        prior = {"schemaVersion": 2, "facts": [
            evidence_record(generic, product, DEVICE_ISOLATION, "full", *self.notes, "extractor-critic"),
        ]}
        nodes = {DEVICE_ISOLATION: "Device network isolation"}
        for target, expected in (
            (dedicated, ["partial"]),
            ({**dedicated, "cleaned_text": "Isolate device"}, []),
        ):
            result, _ = reconcile_evidence(
                prior, [generic, target], {self.url: {product}, guide: {product}},
                {product: {"id": product}}, {product: nodes}, nodes, {"vendor": 7},
                self.now, 2, lambda *_: self.fail("Generic extraction must not override the scope guide"),
                lambda *_: True,
            )
            self.assertEqual([fact["supportLevel"] for fact in result["facts"]], expected)

    def test_superseded_pilot_url_is_skipped_when_scoped_guide_exists(self):
        from lib.product_evidence import CORTEX_ISOLATION_GUIDE, CORTEX_XDR

        superseded_url = (
            "https://cortex-docs.paloaltonetworks.com/cortex-xdr/protect-your-endpoints/"
            "install-and-manage-endpoints/harden-endpoint-security/vulnerability-assessment"
        )
        superseded_target = {
            **self.target(cleaned_text=" ".join(PILOTS[superseded_url][3])),
            "url": superseded_url,
        }
        scoped_target = {
            **self.target(cleaned_text=" ".join(PILOTS[CORTEX_ISOLATION_GUIDE][3])),
            "url": CORTEX_ISOLATION_GUIDE,
        }
        nodes = {DEVICE_ISOLATION: "Device network isolation"}
        result, _ = reconcile_evidence(
            {},
            [superseded_target, scoped_target],
            {superseded_url: {CORTEX_XDR}, CORTEX_ISOLATION_GUIDE: {CORTEX_XDR}},
            {CORTEX_XDR: {"id": CORTEX_XDR}},
            {CORTEX_XDR: nodes},
            nodes,
            {"vendor": 7},
            self.now,
            2,
            lambda *_: self.fail("Superseded pilot URL must not fall through to extractor"),
            lambda *_: True,
        )
        self.assertEqual([f["officialSourceUrl"] for f in result["facts"]], [CORTEX_ISOLATION_GUIDE])
        self.assertEqual([f["supportLevel"] for f in result["facts"]], ["partial"])

    def test_deferred_scoped_guide_retains_only_fresh_verified_decision(self):
        from lib.product_evidence import FORTIEDR_ISOLATION_GUIDE

        product = "fortinet-fortiedr"
        guide = FORTIEDR_ISOLATION_GUIDE
        checked = (self.now - timedelta(days=1)).isoformat()
        target = {**self.target(), "url": guide, "checked_at": checked}
        fact = evidence_record(target, product, DEVICE_ISOLATION, "partial", *self.notes, "source-rule")
        nodes = {DEVICE_ISOLATION: "Device network isolation"}
        policy = {"vendorSlug": "vendor", "contentUsagePolicy": "facts_only"}
        for ttl, expected in ((7, [fact]), (1, [])):
            result, _ = reconcile_evidence(
                {"schemaVersion": 2, "facts": [fact]}, [], {guide: {product}},
                {product: {"id": product}}, {product: nodes}, nodes, {"vendor": ttl},
                self.now, 2, lambda *_: self.fail("Deferred guides must not be sent to a model"),
                lambda *_: True, deferred_sources={guide: policy},
            )
            self.assertEqual(result["facts"], expected)

    def test_curated_datasheets_precede_catalog_and_discovered_urls(self):
        pdfs = [f"{self.url}/z-curated.pdf", f"{self.url}/y-curated.pdf"]
        catalog = f"{self.url}/a-catalog"
        discovered = f"{self.url}/b-discovered"
        targets = [self.target(url=url) for url in [catalog, discovered, *reversed(pdfs)]]
        products = {self.product_id: {"id": self.product_id, "name": "Product Enterprise", "sources": [catalog]}}
        selected = []

        def call(_, payload):
            selected.append(json.loads(payload)["url"])
            return {"facts": []}, "model"

        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "config").mkdir()
            (root / "config" / "curated_datasheets.json").write_text(
                json.dumps({"products": {self.product_id: pdfs}}), encoding="utf-8",
            )
            curated = [url for _, url in curated_document_bindings(root)]
        reconcile_evidence(
            {}, targets, {target["url"]: {self.product_id} for target in targets}, products,
            {self.product_id: {self.node_id: "External shared channels"}}, {},
            {"vendor": 7}, self.now, 3, call, lambda *_: True, curated_urls=curated,
        )
        self.assertEqual(selected, [*pdfs, catalog])

    def test_budget_expiry_keeps_completed_facts_and_leaves_interrupted_source_unchecked(self):
        urls = [f"{self.url}/{suffix}" for suffix in ("a", "b", "c")]
        targets = [self.target(url=url) for url in urls]
        selected = []
        clock = 0.0
        policy = {"vendorSlug": "vendor", "contentUsagePolicy": "verified"}
        old_fact = self.certified(verifiedAt=(self.now - timedelta(days=1)).isoformat())

        def call(_, payload):
            nonlocal clock
            if budget is not None:
                budget.timeout(45)
            data = json.loads(payload)
            if "candidates" in data:
                selected.append("critic")
                return {"approved": [0]}, "model"
            selected.append(data["url"])
            if budget is not None and data["url"] == urls[1]:
                clock = budget.deadline
            return {"facts": [self.claim()]}, "model"

        with patch("lib.runtime_budget.time.monotonic", side_effect=lambda: clock):
            budget = RuntimeBudget(10)
            result, quarantine = reconcile_evidence(
                old_fact, targets, {url: {self.product_id} for url in [self.url, *urls]},
                {self.product_id: {"id": self.product_id, "name": "Product Enterprise"}},
                {self.product_id: {self.node_id: "External shared channels"}}, {},
                {"vendor": 7}, self.now, 3, call, lambda *_: True, budget=budget,
                deferred_sources={self.url: policy},
            )
        self.assertEqual(selected, [urls[0], "critic", urls[1]])
        self.assertEqual(quarantine, [])
        self.assertEqual(result["newlyPromotedInLastRun"], 1)
        self.assertEqual(result["facts"][0], old_fact["facts"][0])
        self.assertEqual(set(result["sourceChecks"]), {urls[0]})

        budget = None
        resumed, _ = reconcile_evidence(
            result, targets, {url: {self.product_id} for url in [self.url, *urls]},
            {self.product_id: {"id": self.product_id, "name": "Product Enterprise"}},
            {self.product_id: {self.node_id: "External shared channels"}}, {},
            {"vendor": 7}, self.now, 3, call, lambda *_: True, deferred_sources={self.url: policy},
        )
        self.assertEqual(selected[3:], [urls[1], "critic", urls[2], "critic"])
        self.assertEqual(set(resumed["sourceChecks"]), set(urls))

    def test_gemini_rate_limit_does_not_sleep_past_remaining_budget(self):
        from lib.llm_router import call_structured_llm

        with patch.dict("os.environ", {"GEMINI_API_KEY": "test", "GEMINI_MODEL": "example"}, clear=True), \
                patch("lib.llm_router._GEMINI_KEY_LAST_TS", {}), \
                patch("lib.runtime_budget.time.monotonic", return_value=100), \
                patch("lib.runtime_budget.time.sleep") as sleep, \
                patch("lib.llm_router.urllib.request.urlopen",
                      side_effect=HTTPError("https://example.com", 429, "limited", {}, None)) as fetch:
            self.assertIsNone(call_structured_llm("system", "user", budget=RuntimeBudget(120))[0])
            fetch.assert_called_once()
            self.assertEqual(fetch.call_args.kwargs["timeout"], 20)
            sleep.assert_not_called()
            with self.assertRaises(RuntimeBudgetExpired):
                call_structured_llm("system", "user", budget=RuntimeBudget(100))
            fetch.assert_called_once()

    def test_discovery_ranking_keeps_current_verified_sources(self):
        from lib.doc_discovery import merge_discovered_sources

        original = {"productId": self.product_id, "url": self.url, "score": 1}
        candidate = {"productId": self.product_id, "url": self.url + "/new", "score": 9}
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "db").mkdir()
            merge_discovered_sources(root, [original], {self.product_id}, max_per_product=1)
            result = merge_discovered_sources(
                root, [candidate], {self.product_id}, max_per_product=1,
                current_evidence_sources={(self.product_id, self.url)},
            )
            self.assertEqual([entry["url"] for entry in result["sources"]], [self.url])
            result = merge_discovered_sources(root, [candidate], {self.product_id}, max_per_product=1)
            self.assertEqual([entry["url"] for entry in result["sources"]], [candidate["url"]])

    def test_exhausted_zero_yield_urls_are_evicted_and_persisted_for_version(self):
        from lib.doc_discovery import load_exhausted_discovered_urls, merge_discovered_sources

        dead = {"productId": self.product_id, "url": self.url + "/dead", "score": 99}
        proved = {"productId": self.product_id, "url": self.url + "/proved", "score": 5}
        fresh = {"productId": self.product_id, "url": self.url + "/fresh", "score": 3}
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "db").mkdir()
            merge_discovered_sources(root, [dead, proved], {self.product_id}, max_per_product=2)
            # Evict dead (0-yield), protect proved even if listed in exhausted_urls
            result = merge_discovered_sources(
                root,
                [fresh],
                {self.product_id},
                max_per_product=2,
                current_evidence_sources={(self.product_id, proved["url"])},
                exhausted_urls={dead["url"], proved["url"]},
                extraction_version=6,
            )
            urls = [entry["url"] for entry in result["sources"]]
            self.assertEqual(set(urls), {proved["url"], fresh["url"]})
            self.assertEqual(load_exhausted_discovered_urls(root, 6), {dead["url"]})
            self.assertEqual(load_exhausted_discovered_urls(root, 7), set())

    def test_sitemap_discovery_requires_publisher_and_robots_permission(self):
        from lib.doc_discovery import rank_sitemap_documents, read_publisher_sitemaps

        prefix = "https://official.example"
        entry = "/docs/example-shield-endpoint-rollback.pdf"
        documents = {
            f"{prefix}/robots.txt": (
                f"User-agent: *\nDisallow: /private\nSitemap: {prefix}/index.xml\n"
                "Sitemap: https://other.example/index.xml"
            ),
            f"{prefix}/index.xml": (
                f"<sitemapindex xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'>"
                f"<sitemap><loc>{prefix}/sitemap-docs.xml</loc></sitemap></sitemapindex>"
            ),
            f"{prefix}/sitemap-docs.xml": (
                f"<urlset><url><loc>{prefix}{entry}</loc></url>"
                f"<url><loc>{prefix}/private{entry}</loc></url>"
                "<url><loc>https://other.example/docs/example-shield-endpoint-rollback.pdf</loc></url></urlset>"
            ),
        }
        fetched = []

        def fetch(url, **kwargs):
            self.assertEqual(kwargs["allowed_hosts"], {"official.example"})
            fetched.append(url)
            return documents[url].encode()

        with patch("lib.doc_discovery.safe_urlopen_bytes", side_effect=fetch):
            locations = read_publisher_sitemaps("official.example")
        self.assertEqual(fetched, list(documents))
        self.assertEqual(locations, [(prefix + entry, f"{prefix}/sitemap-docs.xml")])
        ranked = rank_sitemap_documents(locations, "Example Shield", ["Endpoint rollback"], set())
        self.assertEqual([item["url"] for item in ranked], [prefix + entry])
        self.assertEqual(rank_sitemap_documents(locations, "Other Product", ["Endpoint rollback"], set()), [])

    def test_sitemap_discovery_rejects_document_type_declarations(self):
        from lib.doc_discovery import _sitemap_locations

        sitemap = b"<!DOCTYPE urlset [<!ENTITY url 'https://official.example/'>]><urlset/>"
        self.assertEqual(_sitemap_locations(sitemap), ("", []))

    def test_doc_discovery_keeps_only_same_publisher_feature_docs(self):
        from lib.doc_discovery import extract_candidate_links

        html = """
        <a href="https://docs.vendor.example/articles/endpoint-dlp-usb-blocking">USB Removable Media Blocking Guide</a>
        <a href="https://docs.vendor.example/login">Sign in to USB DLP</a>
        <a href="https://other.example/articles/endpoint-dlp-usb-blocking">Off-host article</a>
        <a href="https://files.vendor.example/endpoint-dlp-usb-blocking.pdf">USB Removable Media Blocking Datasheet</a>
        <a href="https://other.example/endpoint-dlp-usb-blocking.pdf">Off-host USB Removable Media Blocking PDF</a>
        """
        found = extract_candidate_links(
            "https://docs.vendor.example/overview",
            html,
            {"docs.vendor.example", "files.vendor.example"},
            ["Content-Aware USB & Removable Media Blocking"],
            set(),
            max_per_source=3,
        )
        self.assertEqual(
            {item["url"] for item in found},
            {"https://docs.vendor.example/articles/endpoint-dlp-usb-blocking",
             "https://files.vendor.example/endpoint-dlp-usb-blocking.pdf"},
        )

    def test_multi_pilot_verifies_multiple_features_and_product_scope_filters_unrelated_groups(self):
        from lib.product_evidence import MULTI_PILOTS, is_node_in_product_scope, verify_multi_pilots

        url, rules = next(iter(MULTI_PILOTS.items()))
        text = " ".join(anchor for rule in rules for anchor in rule[3])
        verified = [fact for _, fact in verify_multi_pilots(self.target(url=url, cleaned_text=text), lambda *_: True) if fact]
        self.assertEqual(len(verified), len(rules))
        self.assertTrue(is_node_in_product_scope(
            "esign_docs_work_mgmt.esignature_clm.qualified_global_esignature",
            "bi-enterprise-analytics", ["bi-enterprise-analytics"], {"groups": {"esignature_clm"}, "leaves": set()},
        ))
        self.assertFalse(is_node_in_product_scope(
            "bi_lowcode_automation.enterprise_bi.lakehouse_unified_data_fabric",
            "bi-enterprise-analytics", ["bi-enterprise-analytics"], {"groups": {"esignature_clm"}, "leaves": set()},
        ))

    def test_repeated_or_typographically_quoted_verbatim_evidence_reaches_critic(self):
        source = (
            f"{self.quote} Overview table. "
            "Product\u00a0Enterprise\u2019s policy explicitly includes configurable external shared channels."
        )
        answers = iter([
            ({"facts": [self.claim(quote="Product Enterprise's policy explicitly includes configurable external shared channels.")]}, "model"),
            ({"approved": [0]}, "model"),
        ])
        records, _, counts, _ = extract_verified_facts(
            self.target(cleaned_text=source), {"id": self.product_id, "name": "Product Enterprise"},
            {self.node_id: "External shared channels"}, lambda *_: next(answers), lambda *_: True,
        )
        self.assertEqual(len(records), 1)
        self.assertEqual(counts["preCriticRejected"], 0)

    def test_google_workspace_suite_parity_and_pilot_multi_pilot_coexistence(self):
        from lib.product_evidence import MULTI_PILOTS, read_products

        vault_url = "https://knowledge.workspace.google.com/vault/getting-started/supported-services-and-data-types"
        pilot_anchors = PILOTS[vault_url][3]
        multi_anchors = [a for rule in MULTI_PILOTS[vault_url] for a in rule[3]]
        target = self.target(url=vault_url, vendor="google", cleaned_text=" ".join((*pilot_anchors, *multi_anchors)))
        result, quarantine = reconcile_evidence(
            {}, [target], {vault_url: {"google-workspace-ent"}},
            {"google-workspace-ent": {"id": "google-workspace-ent", "name": "Google Workspace Enterprise Standard"}},
            {"google-workspace-ent": {
                PILOTS[vault_url][1]: "Disposition",
                MULTI_PILOTS[vault_url][0][1]: "eDiscovery Hold & Export",
            }},
            {}, {"google": 7}, self.now, 0, lambda *_: self.fail("Source rules should bypass LLM"), lambda *_: True,
        )
        self.assertEqual(quarantine, [])
        self.assertEqual(len(result["facts"]), 2)
        prods = read_products(Path(__file__).resolve().parents[2])
        self.assertEqual(
            set(prods["google-workspace-ent"]["capabilities"]),
            {
                "core-office-desktop-apps",
                "core-exchange-mailbox",
                "collab-chat-meetings-webinars",
                "dlp-teams-endpoint",
                "core-entra-sso-mfa",
                "core-intune-mdm",
                "dlp-copilot-mip-dspm",
            },
        )

    def test_long_document_keeps_edition_and_distinct_response_passages(self):
        from lib.product_evidence import evidence_passages

        broad_copy = "Endpoint device malware detection incident response quarantine. " * 25
        separator = "Annual financial reporting and corporate accounting policies. " * 30
        edition = "Acme Cortex Complete includes response features for managed agents."
        shell = "The live console provides an interactive remote shell for managed endpoint sessions."
        hunting = "Deep visibility runs indexed historical hunting queries against endpoint telemetry."
        source = (broad_copy + separator) * 20 + edition + separator + shell + separator + hunting
        passages = evidence_passages(
            source, ["Endpoint device malware detection incident response quarantine",
                     "Interactive remote shell session", "Historical hunting queries telemetry"],
            "Acme Cortex Complete (EDR)",
        )
        self.assertLessEqual(sum(len(text) for _, text in passages), DOCUMENT_BUDGET)
        for statement in (edition, shell, hunting):
            self.assertTrue(any(statement in text for _, text in passages), statement)
        self.assertTrue(all(source[start:start + len(text)] == text for start, text in passages))

    def test_vendor_terminology_aliases_drive_discovery_passage_ranking_and_critic(self):
        from lib.doc_discovery import enrich_feature_queries, extract_candidate_links, load_capability_synonyms

        root = Path(__file__).resolve().parents[2]
        synonyms = load_capability_synonyms(root)
        zap_id = "email_collab_security.inbound_phish_malware.zero_hour_auto_purge"
        nodes = {zap_id: "Post-Delivery Zero-Hour Auto Purge (ZAP)"}
        queries = enrich_feature_queries(nodes, synonyms)
        html = '<a href="https://docs.vendor.example/help/threat-response-auto-pull-clawback">TRAP Clawback Guide</a>'
        found = extract_candidate_links(
            "https://docs.vendor.example/overview", html, {"docs.vendor.example"}, queries, set(), max_per_source=2,
        )
        self.assertEqual([item["url"] for item in found], ["https://docs.vendor.example/help/threat-response-auto-pull-clawback"])

        trap_quote = "Threat Response Auto-Pull (TRAP) retroactively quarantines malicious messages from user mailboxes."
        long_source = ("General corporate navigation header. " * 450) + trap_quote
        payloads = []

        def call(_, raw):
            payloads.append(json.loads(raw))
            if len(payloads) == 1:
                return {"facts": [{
                    "nodeId": zap_id, "level": "full", "quote": trap_quote,
                    "noteTr": "Üretici, TRAP ile teslim edilmiş zararlı e-postaları posta kutusundan otomatik geri çeker.",
                    "noteEn": "Vendor uses TRAP to retroactively claw back delivered malicious messages from user mailboxes.",
                }]}, "model"
            return {"approved": [0]}, "model"

        records, _, counts, _ = extract_verified_facts(
            self.target(cleaned_text=long_source), {"id": self.product_id, "name": "Vendor Email Shield"},
            nodes, call, lambda *_: True,
        )
        self.assertEqual(len(records), 1)
        self.assertEqual(counts["preCriticRejected"], 0)
        self.assertIn("Threat Response Auto-Pull", payloads[0]["atomicFeatures"][zap_id])
        self.assertIn("Threat Response Auto-Pull", payloads[1]["candidates"][0]["feature"])

    def test_poc_aliases_do_not_substitute_for_literal_quote(self):
        from lib.product_evidence import _find_verbatim_offset, format_vendor_neutral_feature

        node = "data_security.endpoint_dlp.printer_clipboard_block"
        self.assertIn("Printer Content Control", format_vendor_neutral_feature(node, "Print controls"))
        source = "Printer Content Control requires the designated printer driver."
        self.assertEqual(_find_verbatim_offset(source, [(0, source)], source), 0)
        invented = "Printer Content Control also blocks clipboard use."
        self.assertIsNone(_find_verbatim_offset(source, [(0, source)], invented))

    def test_aged_pdf_cannot_reach_the_evidence_pipeline(self):
        from email.message import Message
        from io import BytesIO
        from capagraph_agent_pipeline import _fetch_single_official_source
        from lib.runtime_budget import RuntimeBudget

        raw = BytesIO(b"%PDF-test")
        raw.headers = Message()
        raw.headers["Content-Type"] = "application/pdf"
        url = "https://official.example/old.pdf"
        policy = {"official.example": {"vendorSlug": "vendor"}}
        with (
            patch("capagraph_agent_pipeline.check_live_robots_txt", return_value=True),
            patch("capagraph_agent_pipeline._wait_polite_host_slot"),
            patch("capagraph_agent_pipeline.urllib.request.build_opener") as opener,
            patch("capagraph_agent_pipeline._extract_pdf_text", return_value=("Document text", "2025-10-04")),
            patch("capagraph_agent_pipeline._evaluate_pdf_freshness", return_value=("aging", "2025-10-04")),
        ):
            opener.return_value.open.return_value = raw
            result = _fetch_single_official_source(url, policy, {}, RuntimeBudget.from_environment())
        self.assertEqual(result["access_status"], "stale_pdf_aging")
        self.assertFalse(result["ok"])

    def test_pdf_network_failure_does_not_reuse_cached_digest(self):
        from capagraph_agent_pipeline import _fetch_single_official_source
        from lib.runtime_budget import RuntimeBudget

        url = "https://official.example/document"
        with (
            patch("capagraph_agent_pipeline.check_live_robots_txt", return_value=True),
            patch("capagraph_agent_pipeline._wait_polite_host_slot"),
            patch("capagraph_agent_pipeline.urllib.request.build_opener") as opener,
        ):
            opener.return_value.open.side_effect = OSError("test outage")
            result = _fetch_single_official_source(
                url, {"official.example": {"vendorSlug": "vendor"}}, {url: "a" * 64},
                RuntimeBudget.from_environment(), known_pdfs=frozenset({url}),
            )
        self.assertFalse(result["ok"])
        self.assertNotIn("sha256", result)

    def test_pdf_freshness_12_month_and_two_year_cutoff(self):
        from capagraph_agent_pipeline import _evaluate_pdf_freshness

        ref = datetime(2026, 12, 2, tzinfo=timezone.utc)
        self.assertEqual(
            _evaluate_pdf_freshness("2026-06-15", "", "https://vendor.example/ds.pdf", now=ref),
            ("fresh", "2026-06-15"),
        )
        self.assertEqual(
            _evaluate_pdf_freshness("2024-05-01", "", "https://vendor.example/ds.pdf", now=ref),
            ("aging", "2024-05-01"),
        )
        self.assertEqual(
            _evaluate_pdf_freshness("2023-11-30", "", "https://vendor.example/ds.pdf", now=ref),
            ("expired", "2023-11-30"),
        )
        self.assertEqual(
            _evaluate_pdf_freshness("", "", "https://vendor.example/wp-content/uploads/2020/03/old.pdf", now=ref),
            ("expired", "2020-01-01"),
        )

    def test_sanitize_snapshot_quarantines_only_anomalous_row(self):
        from lib.product_evidence import sanitize_snapshot_for_publication

        good = evidence_record(self.target(), self.product_id, self.node_id, "full", *self.notes, "extractor-critic")
        bad = {**good, "capabilityNodeId": "unknown.node.id"}
        products = {
            self.product_id: {
                "id": self.product_id,
                "capabilities": ["collab-teams-chat"],
                "atomicParents": {self.node_id: "collab-teams-chat"},
                "inScopeNodes": {self.node_id},
            }
        }
        policies = {
            "official.example": {
                "vendorSlug": "vendor",
                "tosReviewed": True,
                "robotsTxtAllowed": True,
                "contentUsagePolicy": "facts_only",
            }
        }
        cleaned, dropped = sanitize_snapshot_for_publication(
            {"schemaVersion": 2, "totalVerifiedFacts": 2, "facts": [good, bad]},
            products,
            {self.url: {self.product_id}},
            policies,
        )
        self.assertEqual(cleaned["totalVerifiedFacts"], 1)
        self.assertEqual(cleaned["facts"], [good])
        self.assertEqual(len(dropped), 1)
        self.assertTrue(dropped[0]["reason"].startswith("snapshot-guard:"))


if __name__ == "__main__":
    unittest.main()

