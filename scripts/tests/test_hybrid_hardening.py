#!/usr/bin/env python3
"""
Comprehensive unit & integration tests for Capagraph Hybrid Pipeline Runtime Verification
& Telemetry Completion (P0-1..P0-6, P1-7..P1-10).
"""
from datetime import datetime, timezone
import io
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import unittest
from unittest import mock
import urllib.error

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib import discovery_and_embed as dae
from lib import llm_router
from lib import product_evidence as pe
from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired


class _FakeHttpResp:
    def __init__(self, payload: dict):
        self._buf = io.BytesIO(json.dumps(payload).encode("utf-8"))

    def read(self, size: int = -1) -> bytes:
        return self._buf.read(size)

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False


class HybridHardeningTests(unittest.TestCase):
    def setUp(self):
        llm_router.reset_router_state()

    def tearDown(self):
        llm_router.reset_router_state()

    def test_p0_3_disable_paid_providers_blocks_primary_and_azure(self):
        env = {
            "DISABLE_PAID_PROVIDERS": "1",
            "OPENAI_PRIMARY": "1",
            "OPENAI_API_KEY": "sk-test",
            "ANTHROPIC_PRIMARY": "1",
            "ANTHROPIC_API_KEY": "sk-ant-test",
            "XAI_PRIMARY": "1",
            "XAI_API_KEY": "xai-test",
            "AZURE_OPENAI_ENDPOINT": "https://example.openai.azure.com",
            "AZURE_OPENAI_API_KEY": "az-test",
            "GEMINI_API_KEY": "",
            "GEMINI_API_KEY_2": "",
            "GROQ_API_KEY": "",
            "OPENROUTER_API_KEY": "",
        }
        with mock.patch.dict(os.environ, env, clear=False):
            with mock.patch("urllib.request.urlopen") as m_open:
                parsed, provider = llm_router.call_structured_llm("sys", "usr")
        self.assertIsNone(parsed)
        self.assertEqual(provider, "deterministic_extractive_fallback")
        m_open.assert_not_called()

    def test_p0_2_real_token_usage_from_gemini_groq_and_openrouter(self):
        gem_body = {
            "candidates": [{"content": {"parts": [{"text": "{\"ok\": 1}"}]}}],
            "usageMetadata": {"promptTokenCount": 410, "candidatesTokenCount": 85, "thoughtsTokenCount": 15},
        }
        with mock.patch.dict(
            os.environ,
            {
                "DISABLE_PAID_PROVIDERS": "1",
                "GEMINI_API_KEY": "g1",
                "GEMINI_API_KEY_2": "",
                "GEMINI_MODEL": "gemini-3.1-flash-lite-preview",
                "GROQ_API_KEY": "",
                "OPENROUTER_API_KEY": "",
            },
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResp(gem_body)):
            parsed, prov = llm_router.call_structured_llm("sys", "usr")
        self.assertEqual(parsed, {"ok": 1})
        self.assertEqual(prov, "google_gemini_3.1_flash_lite_preview")

        groq_body = {
            "model": "openai/gpt-oss-120b",
            "choices": [{"message": {"content": "{\"approved\": [0]}"}}],
            "usage": {"prompt_tokens": 320, "completion_tokens": 24},
        }
        with mock.patch.dict(
            os.environ,
            {
                "DISABLE_PAID_PROVIDERS": "1",
                "GEMINI_API_KEY": "",
                "GROQ_API_KEY": "gsk-test",
                "GROQ_MODEL": "openai/gpt-oss-120b",
                "OPENROUTER_API_KEY": "",
            },
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResp(groq_body)):
            parsed2, prov2 = llm_router.call_structured_llm("sys", "usr", role="critic", exclude_family="google")
        self.assertEqual(parsed2, {"approved": [0]})
        self.assertEqual(prov2, "groq_openai_gpt_oss_120b")

        or_body = {
            "model": "meta-llama/llama-3.3-70b-instruct:free",
            "choices": [{"message": {"content": "{\"approved\": [0]}"}}],
            "usage": {"prompt_tokens": 290, "completion_tokens": 19},
        }
        with mock.patch.dict(
            os.environ,
            {
                "DISABLE_PAID_PROVIDERS": "1",
                "GEMINI_API_KEY": "",
                "GROQ_API_KEY": "",
                "OPENROUTER_API_KEY": "or-test",
            },
            clear=False,
        ), mock.patch("urllib.request.urlopen", return_value=_FakeHttpResp(or_body)):
            parsed3, prov3 = llm_router.call_structured_llm(
                "sys", "usr", role="critic", exclude_families=["google", "openai"]
            )
        self.assertEqual(parsed3, {"approved": [0]})
        self.assertIn("meta_llama", prov3)

        snap = llm_router.get_router_telemetry()
        self.assertEqual(snap["gemini:gemini-3.1-flash-lite-preview:k1"]["prompt_tokens"], 410)
        self.assertEqual(snap["gemini:gemini-3.1-flash-lite-preview:k1"]["completion_tokens"], 100)
        self.assertEqual(snap["groq:openai/gpt-oss-120b"]["prompt_tokens"], 320)
        self.assertEqual(snap["groq:openai/gpt-oss-120b"]["completion_tokens"], 24)
        self.assertEqual(snap["openrouter:meta-llama/llama-3.3-70b-instruct:free"]["prompt_tokens"], 290)
        self.assertEqual(snap["openrouter:meta-llama/llama-3.3-70b-instruct:free"]["completion_tokens"], 19)

    def test_p0_3_timeout_errors_recorded_in_separate_category(self):
        env = {
            "DISABLE_PAID_PROVIDERS": "1",
            "GEMINI_API_KEY": "g1",
            "GEMINI_API_KEY_2": "",
            "GEMINI_MODEL": "gemini-3.1-flash-lite-preview",
            "GROQ_API_KEY": "gsk-1",
            "GROQ_MODEL": "openai/gpt-oss-120b",
            "OPENROUTER_API_KEY": "",
        }
        with mock.patch.dict(os.environ, env, clear=False), mock.patch(
            "urllib.request.urlopen",
            side_effect=[
                socket.timeout("timed out waiting for Gemini"),
                urllib.error.URLError(TimeoutError("Groq read timed out")),
            ],
        ):
            parsed, _ = llm_router.call_structured_llm("sys", "usr")
        self.assertIsNone(parsed)
        snap = llm_router.get_router_telemetry()
        self.assertEqual(snap["gemini:gemini-3.1-flash-lite-preview:k1"]["timeout"], 1)
        self.assertEqual(snap["gemini:gemini-3.1-flash-lite-preview:k1"]["other_error"], 0)
        self.assertEqual(snap["groq:openai/gpt-oss-120b"]["timeout"], 1)
        self.assertEqual(snap["groq:openai/gpt-oss-120b"]["other_error"], 0)

    def test_p0_4_flush_router_telemetry_is_idempotent_and_deduplicates_summary(self):
        llm_router._record_telemetry("gemini:gemini-3.1-flash-lite-preview:k1", "success", prompt_tokens=200, completion_tokens=50)
        llm_router.record_verified_mapping("gemini:gemini-3.1-flash-lite-preview:k1", "crowdstrike-falcon", "endpoint_security.edr_xdr_hunting.server_edr")
        # Duplicate cell must not increment verified_unique_mappings twice
        llm_router.record_verified_mapping("gemini:gemini-3.1-flash-lite-preview:k1", "crowdstrike-falcon", "endpoint_security.edr_xdr_hunting.server_edr")

        day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "telemetry.json"
            summary_path = Path(tmp) / "summary.md"

            first = llm_router.flush_router_telemetry(str(json_path), str(summary_path))
            second = llm_router.flush_router_telemetry(str(json_path), str(summary_path))

            slot_stats_1 = first["days"][day]["gemini:gemini-3.1-flash-lite-preview:k1"]
            slot_stats_2 = second["days"][day]["gemini:gemini-3.1-flash-lite-preview:k1"]
            self.assertEqual(slot_stats_1["success"], 1)
            self.assertEqual(slot_stats_2["success"], 1)
            self.assertEqual(slot_stats_2["prompt_tokens"], 200)
            self.assertEqual(slot_stats_2["verified_unique_mappings"], 1)

            # Record one more request in the same process and flush again -> only +1 delta added
            llm_router._record_telemetry("gemini:gemini-3.1-flash-lite-preview:k1", "success", prompt_tokens=100, completion_tokens=25)
            third = llm_router.flush_router_telemetry(str(json_path), str(summary_path))
            slot_stats_3 = third["days"][day]["gemini:gemini-3.1-flash-lite-preview:k1"]
            self.assertEqual(slot_stats_3["success"], 2)
            self.assertEqual(slot_stats_3["prompt_tokens"], 300)
            self.assertEqual(slot_stats_3["completion_tokens"], 75)

            md = summary_path.read_text(encoding="utf-8")
            self.assertEqual(md.count("<!-- CAPAGRAPH_ROUTER_TELEMETRY_START -->"), 1)
            self.assertIn("| `gemini:gemini-3.1-flash-lite-preview:k1` | `google_gemini` | `google` | 2 |", md)

    def test_p0_6_persistent_daily_quota_skips_exhausted_project_and_prioritizes_remaining_capacity(self):
        day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        with tempfile.TemporaryDirectory() as tmp:
            tpath = Path(tmp) / "router_daily_telemetry.json"
            # k1 has exhausted 500/500 RPD; k2 has used 12/500 RPD
            persisted = {
                "schemaVersion": 2,
                "days": {
                    day: {
                        "gemini:gemini-3.1-flash-lite-preview:k1": {
                            "success": 495, "http_429": 5, "http_503": 0, "timeout": 0, "other_error": 0,
                            "prompt_tokens": 100000, "completion_tokens": 20000, "verified_unique_mappings": 40,
                        },
                        "gemini:gemini-3.1-flash-lite-preview:k2": {
                            "success": 12, "http_429": 0, "http_503": 0, "timeout": 0, "other_error": 0,
                            "prompt_tokens": 2400, "completion_tokens": 500, "verified_unique_mappings": 5,
                        },
                    }
                },
            }
            tpath.write_text(json.dumps(persisted), encoding="utf-8")

            called_keys = []

            def fake_urlopen(req, timeout=None):
                called_keys.append(req.headers.get("X-goog-api-key"))
                return _FakeHttpResp({
                    "candidates": [{"content": {"parts": [{"text": "{\"selected\": \"k2\"}"}]}}],
                    "usageMetadata": {"promptTokenCount": 50, "candidatesTokenCount": 10},
                })

            env = {
                "DISABLE_PAID_PROVIDERS": "1",
                "CAPAGRAPH_TELEMETRY_PATH": str(tpath),
                "GEMINI_API_KEY": "key-project-1-exhausted",
                "GEMINI_API_KEY_2": "key-project-2-available",
                "GEMINI_MODEL": "gemini-3.1-flash-lite-preview",
                "GROQ_API_KEY": "",
                "OPENROUTER_API_KEY": "",
            }
            with mock.patch.dict(os.environ, env, clear=False), mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
                parsed, _ = llm_router.call_structured_llm("sys", "usr")
            self.assertEqual(parsed, {"selected": "k2"})
            self.assertEqual(called_keys, ["key-project-2-available"])

    def test_p1_8_true_model_family_blocks_same_family_across_different_gateways(self):
        # 1. Gemini (google) extracted -> OpenRouter dynamically routes 'openrouter/free' to 'google/gemma-3-27b-it:free'
        # Router MUST reject the Google-family response from OpenRouter and continue or fail closed!
        or_google_body = {
            "model": "google/gemma-3-27b-it:free",
            "choices": [{"message": {"content": "{\"approved\": [0]}"}}],
            "usage": {"prompt_tokens": 100, "completion_tokens": 10},
        }
        env = {
            "DISABLE_PAID_PROVIDERS": "1",
            "GEMINI_API_KEY": "",
            "GEMINI_API_KEY_2": "",
            "GROQ_API_KEY": "",
            "OPENROUTER_API_KEY": "or-key",
            "OPENROUTER_MODEL": "openrouter/free",
        }
        with mock.patch.dict(os.environ, env, clear=False), mock.patch(
            "urllib.request.urlopen", return_value=_FakeHttpResp(or_google_body)
        ):
            parsed, provider = llm_router.call_structured_llm("critic", "usr", role="critic", exclude_family="google")
        self.assertIsNone(parsed)
        self.assertEqual(provider, "deterministic_extractive_fallback")

        # 2. Groq (openai/gpt-oss-120b -> true family 'openai') extracted -> Critic with exclude_family='openai'
        # must NOT call Groq's openai/gpt-oss-20b even though transport is 'groq'!
        env2 = {
            "DISABLE_PAID_PROVIDERS": "1",
            "GEMINI_API_KEY": "",
            "GEMINI_API_KEY_2": "",
            "GROQ_API_KEY": "gsk-key",
            "GROQ_MODEL": "openai/gpt-oss-120b,openai/gpt-oss-20b",
            "OPENROUTER_API_KEY": "",
        }
        with mock.patch.dict(os.environ, env2, clear=False), mock.patch("urllib.request.urlopen") as m_open:
            parsed2, provider2 = llm_router.call_structured_llm("critic", "usr", role="critic", exclude_family="openai")
        self.assertIsNone(parsed2)
        self.assertEqual(provider2, "deterministic_extractive_fallback")
        m_open.assert_not_called()

    def test_p1_9_no_typeerror_fallback_bypass_on_two_arg_real_provider_callable(self):
        quote = "Endpoint DLP blocks unauthorized USB removable media copying of sensitive files."
        source = f"Enterprise Guide. {quote} Applies to Windows and macOS agents."
        target = {
            "url": "https://docs.example.com/dlp",
            "cleaned_text": source,
            "vendor": "example",
            "sha256": "b" * 64,
            "checked_at": "2026-12-15T12:00:00Z",
        }
        product = {"id": "example-dlp", "name": "Example DLP"}
        nodes = {"data_security.endpoint_dlp.usb_block": "USB Device Control"}

        # Legacy 2-arg wrapper returning a REAL provider name ('google_gemini_3.1_flash_lite_preview')
        # MUST NOT be called a second time without exclude_family to self-approve!
        calls = []

        def unsafe_two_arg_wrapper(sys_prompt, usr_prompt):
            calls.append(sys_prompt)
            return {
                "facts": [{
                    "nodeId": "data_security.endpoint_dlp.usb_block",
                    "level": "full",
                    "quote": quote,
                    "noteTr": "Example DLP, yetkisiz USB çıkarılabilir medya dosya kopyalamasını engeller.",
                    "noteEn": "Example DLP blocks unauthorized USB removable media copying of sensitive files.",
                }]
            }, "google_gemini_3.1_flash_lite_preview"

        records, provider, counts, _ = pe.extract_verified_facts(
            target, product, nodes, unsafe_two_arg_wrapper, lambda _n, _s: True
        )
        self.assertEqual(records, [])
        self.assertIsNone(provider)
        self.assertTrue(counts.get("independentCriticMissing"))
        self.assertEqual(len(calls), 1)

    def test_p1_10_realistic_over_24k_char_document_invokes_embedding_ranker_with_strings(self):
        # Construct a realistic >32,000-character multi-chapter enterprise security admin guide
        # where each chapter names 'Example DLP' (edition match) so evidence_passages yields >10 windows,
        # and Chapter 14 (~26,000 chars deep) contains the specific USB Removable Media Device Control section
        # that select_relevant_paragraphs promotes into the Top-10 documentPassages.
        chapter_topics = [
            "Architecture overview and management server high-availability topology",
            "Agent deployment prerequisites for Windows Server and desktop fleets",
            "Role-based access control and console administrator authentication",
            "Database maintenance schedules and encrypted audit log retention",
            "SIEM syslog streaming and webhook alert notification templates",
            "Network ICAP proxy integration and TLS inspection certificates",
            "SMTP mail transfer agent quarantine workflows and bounce handling",
            "Cloud storage API connectors and repository scanning schedules",
            "Endpoint agent health monitoring and telemetry heartbeat intervals",
            "Optical character recognition language packs for scanned images",
            "Exact data match schema hashing and structured record indexing",
            "Incident triage workflow queues and executive dashboard widgets",
            "Browser extension deployment and session upload monitoring",
            "USB Removable Media Device Control and hardware peripheral allowlisting",
            "Printer and clipboard exfiltration blocking on managed workstations",
            "Troubleshooting agent upgrades and diagnostic bundle collection",
            "Disaster recovery backup procedures for policy management servers",
            "Appendix of supported operating system kernels and release notes",
        ]
        verbatim_quote = (
            "Example DLP Agent enforces granular USB removable storage blocking by hardware vendor ID and serial number."
        )
        sections = []
        for idx, topic in enumerate(chapter_topics):
            body = (
                f"Chapter {idx + 1}: Example DLP Enterprise Administration — {topic}. "
                f"Administrators configure Example DLP policies across distributed enterprise endpoints "
                f"with centralized auditing, versioned policy revisions, and offline enforcement. "
            ) * 9  # ~2,000 chars per chapter -> ~36,000 chars total (> 24,000 DOCUMENT_BUDGET)
            if idx == 13:
                body = body[:500] + " " + verbatim_quote + " Removable media USB device control rules apply immediately. " + body[500:]
            sections.append(body)

        long_source = "\n\n".join(sections)
        self.assertGreater(len(long_source), 30_000)

        target = {
            "url": "https://docs.example.com/admin-guide/device-control",
            "cleaned_text": long_source,
            "vendor": "example",
            "sha256": "c" * 64,
            "checked_at": "2026-12-15T12:00:00Z",
        }
        product = {"id": "example-dlp", "name": "Example DLP"}
        nodes = {
            "data_security.endpoint_dlp.usb_device_control": "USB Removable Media Device Control",
            "data_security.endpoint_dlp.printer_clipboard_block": "Printer and Clipboard Exfiltration Block",
        }

        seen_payloads = []
        seen_critic_kwargs = []

        def fake_call(sys_prompt, usr_prompt, **kwargs):
            if kwargs.get("role") == "critic":
                seen_critic_kwargs.append(kwargs)
                return {"approved": [0]}, "groq_openai_gpt_oss_120b"
            seen_payloads.append(json.loads(usr_prompt))
            return {
                "facts": [{
                    "nodeId": "data_security.endpoint_dlp.usb_device_control",
                    "level": "full",
                    "quote": verbatim_quote,
                    "noteTr": "Example DLP Agent, donanım üretici kimliği ve seri numarasına göre USB depolama engellemesi uygular.",
                    "noteEn": "Example DLP Agent enforces USB removable storage blocking by hardware vendor ID and serial number.",
                }]
            }, "google_gemini_3.1_flash_lite_preview"

        with mock.patch.dict(
            os.environ,
            {"CLOUDFLARE_ACCOUNT_ID": "", "CLOUDFLARE_API_TOKEN": "", "GEMINI_API_KEY": "", "GEMINI_API_KEY_2": "", "OPENROUTER_API_KEY": ""},
            clear=False,
        ), mock.patch(
            "lib.discovery_and_embed.select_relevant_paragraphs",
            wraps=dae.select_relevant_paragraphs,
        ) as spy_ranker:
            records, provider, counts, _ = pe.extract_verified_facts(
                target, product, nodes, fake_call, lambda _n, _s: True
            )

        spy_ranker.assert_called_once()
        passed_paragraphs = spy_ranker.call_args[0][1]
        self.assertGreater(len(passed_paragraphs), 10)
        self.assertTrue(all(isinstance(p, str) for p in passed_paragraphs))
        self.assertEqual(len(seen_payloads), 1)
        self.assertEqual(len(seen_payloads[0]["documentPassages"]), 10)
        self.assertEqual(len(records), 1)
        self.assertEqual(provider, "google_gemini_3.1_flash_lite_preview")
        self.assertEqual(seen_critic_kwargs[0].get("exclude_family"), "google")
        self.assertEqual(counts.get("criticRejected"), 0)

    def test_groq_user_agent_and_new_openrouter_model_families(self):
        self.assertEqual(llm_router.infer_model_family("openrouter:meta/muse-ember-1.1:free"), "meta")
        self.assertEqual(llm_router.infer_model_family("openrouter_meta_muse_ember_1_1_free"), "meta")
        self.assertEqual(llm_router.infer_model_family("openrouter:liquid/lfm-3-1.7b:free"), "liquid")
        self.assertEqual(llm_router.infer_model_family("openrouter:recursive/flint-v1.1:free"), "recursive")
        self.assertEqual(llm_router.infer_model_family("openrouter:google/gemma-3-27b-it:free"), "google")

        captured_headers = {}

        def fake_groq(req, timeout=None):
            captured_headers.update(dict(req.header_items()))
            return _FakeHttpResp({
                "model": "openai/gpt-oss-120b",
                "choices": [{"message": {"content": "{\"approved\": [0]}"}}],
                "usage": {"prompt_tokens": 90, "completion_tokens": 12},
            })

        with mock.patch.dict(
            os.environ,
            {
                "DISABLE_PAID_PROVIDERS": "1",
                "GEMINI_API_KEY": "",
                "GEMINI_API_KEY_2": "",
                "GROQ_API_KEY": "gsk-live-test",
                "GROQ_MODEL": "openai/gpt-oss-120b",
                "OPENROUTER_API_KEY": "",
            },
            clear=False,
        ), mock.patch("urllib.request.urlopen", side_effect=fake_groq):
            parsed, prov = llm_router.call_structured_llm("sys", "usr", role="critic", exclude_family="google")
        self.assertEqual(parsed, {"approved": [0]})
        self.assertEqual(prov, "groq_openai_gpt_oss_120b")
        self.assertTrue(captured_headers.get("User-agent", "").startswith("Capagraph/1.0"))

    def test_budget_exhausted_preserves_unreached_drifted_facts_and_quarantines_cross_url_conflicts(self):
        now = datetime(2026, 12, 17, 12, 0, tzinfo=timezone.utc)
        url_a = "https://docs.example.com/guide-a"
        url_b = "https://docs.example.com/guide-b"
        pid = "example-dlp"
        nid = "data_security.endpoint_dlp.usb_block"
        prior = {
            "schemaVersion": 2,
            "facts": [
                {
                    "productId": pid,
                    "vendorSlug": "example",
                    "capabilityNodeId": nid,
                    "supportLevel": "full",
                    "factSummaryTr": "Example DLP USB engelleme saglar.",
                    "factSummaryEn": "Example DLP enforces USB blocking.",
                    "officialSourceUrl": url_a,
                    "sourceSha256": "a" * 64,
                    "verifiedAt": now.isoformat(),
                    "verificationMethod": "extractor-critic",
                }
            ],
            "sourceChecks": {},
        }
        # url_a HTML drifted (sha256 changed to 'b'*64), but limit=0 (or exhausted budget) prevents reaching it
        targets = [
            {"url": url_a, "vendor": "example", "ok": True, "cleaned_text": "Updated header text.", "checked_at": now.isoformat(), "sha256": "b" * 64},
            {"url": url_b, "vendor": "example", "ok": True, "cleaned_text": "Example DLP supports partial USB blocking on Windows only.", "checked_at": now.isoformat(), "sha256": "c" * 64},
        ]
        bindings = {url_a: {pid}, url_b: {pid}}
        products = {pid: {"id": pid, "name": "Example DLP", "sources": [url_a]}}
        fsets = {pid: {nid: "USB Device Control"}}

        # 1. With limit=0 (unreached due to budget/limit), drifted url_a's prior fact MUST be preserved
        snap_deferred, _ = pe.reconcile_evidence(
            prior, targets, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 0, lambda *_, **__: self.fail("should not call LLM when limit=0"), lambda *_: True,
        )
        self.assertEqual(len(snap_deferred["facts"]), 1)
        self.assertEqual(snap_deferred["facts"][0]["officialSourceUrl"], url_a)

        # 2. When url_a is unchanged (full) and url_b proposes conflicting 'partial', url_b must be quarantined
        targets_unchanged = [
            {**targets[0], "sha256": "a" * 64},
            targets[1],
        ]

        def fake_conflict_call(sys_p, usr_p, **kwargs):
            if kwargs.get("role") == "critic":
                return {"approved": [0]}, "groq_openai_gpt_oss_120b"
            return {
                "facts": [{
                    "nodeId": nid,
                    "level": "partial",
                    "quote": "Example DLP supports partial USB blocking on Windows only.",
                    "noteTr": "Example DLP yalnizca Windows uzerinde kismi USB engelleme saglar.",
                    "noteEn": "Example DLP supports partial USB blocking on Windows endpoints only.",
                }]
            }, "google_gemini_3.1_flash_lite_preview"

        snap_conflict, q = pe.reconcile_evidence(
            prior, targets_unchanged, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, fake_conflict_call, lambda *_: True,
        )
        levels = {f["supportLevel"] for f in snap_conflict["facts"] if f["capabilityNodeId"] == nid}
        self.assertEqual(levels, {"full"})
        self.assertTrue(any(item.get("reason") == "cross-url-conflicting-claims" for item in q))

    def test_transient_outage_retains_fact_within_sla_while_source_removed_drops_it(self):
        now = datetime(2026, 12, 17, 12, 0, tzinfo=timezone.utc)
        url_a = "https://docs.example.com/guide-a"
        pid = "example-dlp"
        nid = "data_security.endpoint_dlp.usb_block"
        prior = {
            "schemaVersion": 2,
            "facts": [{
                "productId": pid,
                "vendorSlug": "example",
                "capabilityNodeId": nid,
                "supportLevel": "full",
                "factSummaryTr": "Example DLP USB engelleme saglar.",
                "factSummaryEn": "Example DLP enforces USB blocking.",
                "officialSourceUrl": url_a,
                "sourceSha256": "a" * 64,
                "verifiedAt": now.isoformat(),
                "verificationMethod": "extractor-critic",
            }],
            "sourceChecks": {},
        }
        bindings = {url_a: {pid}}
        products = {pid: {"id": pid, "name": "Example DLP", "sources": [url_a]}}
        fsets = {pid: {nid: "USB Device Control"}}

        # Transient HTTP 403 within SLA (no vendor key, matching real _fetch_single_official_source ok=False output)
        t_403 = [{"url": url_a, "ok": False, "access_status": "http_403", "reason": "http_403"}]
        snap_403, _ = pe.reconcile_evidence(
            prior, t_403, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, lambda *_, **__: self.fail("should not call LLM on 403"), lambda *_: True,
        )
        self.assertEqual(len(snap_403["facts"]), 1)

        # Permanent source_removed (404/410) -> drop fact
        t_404 = [{"url": url_a, "vendor": "example", "ok": False, "access_status": "source_removed", "cleaned_text": "", "checked_at": now.isoformat()}]
        snap_404, _ = pe.reconcile_evidence(
            prior, t_404, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, lambda *_, **__: self.fail("should not call LLM on 404"), lambda *_: True,
        )
        self.assertEqual(snap_404["facts"], [])

    def test_live_bounded_run_retains_in_sla_facts_on_critic_outage_and_noisy_drift(self):
        """Transient Critic outage or noisy re-extraction on drifted live HTML must not wipe in-SLA facts."""
        import time
        from datetime import datetime, timezone
        from lib import product_evidence as pe

        now = datetime(2026, 12, 17, 14, 0, tzinfo=timezone.utc)
        url_a = "https://docs.example.com/dlp"
        nid = "data_security.endpoint_dlp.usb_removable_block"
        quote = "Example DLP blocks copying sensitive files to removable USB storage devices on managed endpoints."
        note_tr = "Example DLP, yonetilen uc noktalarda USB depolama aygitlarina dosya kopyalamayi engeller."
        note_en = "Example DLP blocks copying sensitive files to removable USB storage devices on managed endpoints."
        prior_fact = {
            "productId": "example-dlp", "vendorSlug": "example", "capabilityNodeId": nid,
            "supportLevel": "full", "officialSourceUrl": url_a, "sourceSha256": "a" * 64,
            "verificationMethod": "extractor-critic", "verifiedAt": now.isoformat(),
            "noteTr": note_tr, "noteEn": note_en,
        }
        prior = {"schemaVersion": 2, "facts": [prior_fact], "sourceChecks": {}}
        drifted_target = [{
            "url": url_a, "vendor": "example", "ok": True, "access_status": "ok",
            "cleaned_text": f"{quote} {quote}",
            "checked_at": now.isoformat(), "sha256": "b" * 64,
        }]
        bindings = {url_a: {"example-dlp"}}
        products = {"example-dlp": {"id": "example-dlp", "name": "Example DLP", "sources": [url_a]}}
        fsets = {"example-dlp": {nid: "USB Device Control"}}
        budget = pe.RuntimeBudget(time.monotonic() + 60)

        # Case 1: Extractor returns claim, Critic is unavailable -> quarantined, but prior fact retained
        def call_critic_down(system, payload, **kwargs):
            if kwargs.get("role") == "critic":
                return None, "unavailable"
            return {"facts": [{"nodeId": nid, "level": "full", "quote": quote, "noteTr": note_tr, "noteEn": note_en}]}, "gemini:gemini-3.1-flash-lite-preview:k1"

        snap_critic_down, q1 = pe.reconcile_evidence(
            prior, drifted_target, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, call_critic_down, lambda *_: True, budget=budget,
        )
        self.assertEqual(len(snap_critic_down["facts"]), 1)
        self.assertEqual(q1[0]["reason"], "extractor-or-critic-unavailable")

        # Case 2: Critic rejects noisy re-extraction -> quarantined, but prior fact retained on live bounded run
        def call_critic_rejects(system, payload, **kwargs):
            if kwargs.get("role") == "critic":
                return {"approved": []}, "groq:openai/gpt-oss-120b"
            return {"facts": [{"nodeId": nid, "level": "full", "quote": quote, "noteTr": note_tr, "noteEn": note_en}]}, "gemini:gemini-3.1-flash-lite-preview:k1"

        snap_rejected, q2 = pe.reconcile_evidence(
            prior, drifted_target, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, call_critic_rejects, lambda *_: True, budget=budget,
        )
        self.assertEqual(len(snap_rejected["facts"]), 1)
        self.assertEqual(snap_rejected["facts"][0]["sourceSha256"], "a" * 64)
        self.assertEqual(q2[0]["reason"], "claim-not-verified")

        # Case 3: Fresh re-extraction succeeds with updated level -> replaces prior fact
        def call_fresh_partial(system, payload, **kwargs):
            if kwargs.get("role") == "critic":
                return {"approved": [0]}, "groq:openai/gpt-oss-120b"
            return {"facts": [{"nodeId": nid, "level": "partial", "quote": quote, "noteTr": note_tr, "noteEn": note_en}]}, "gemini:gemini-3.1-flash-lite-preview:k1"

        snap_fresh, _ = pe.reconcile_evidence(
            prior, drifted_target, bindings, products, fsets, {nid: "USB Device Control"},
            {"example": 7}, now, 2, call_fresh_partial, lambda *_: True, budget=budget,
        )
        self.assertEqual(len(snap_fresh["facts"]), 1)
        self.assertEqual(snap_fresh["facts"][0]["supportLevel"], "partial")
        self.assertEqual(snap_fresh["facts"][0]["sourceSha256"], "b" * 64)

    def test_deepseek_flash_non_thinking_routing_and_paid_guard(self):
        """DeepSeek V4.1 Flash uses non-thinking JSON mode, respects DISABLE_PAID_PROVIDERS unless ENABLE_DEEPSEEK=1, and preserves cross-family independence."""
        from unittest import mock
        from lib import llm_router

        llm_router.reset_router_state()
        seen_urls = []
        seen_payloads = []

        class _FakeResp:
            def __init__(self, body: dict):
                self._raw = json.dumps(body).encode("utf-8")
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def read(self, n=-1): return self._raw

        def fake_urlopen(req, timeout=30):
            seen_urls.append(req.full_url)
            seen_payloads.append(json.loads(req.data.decode("utf-8")))
            if "deepseek.com" in req.full_url:
                return _FakeResp({
                    "model": "deepseek-flash",
                    "choices": [{"message": {"content": '{"ok": true}'}}],
                    "usage": {"prompt_tokens": 120, "completion_tokens": 30},
                })
            return _FakeResp({
                "model": "openai/gpt-oss-120b",
                "choices": [{"message": {"content": '{"approved": [0]}'}}],
                "usage": {"prompt_tokens": 80, "completion_tokens": 20},
            })

        # 1. Blocked when DISABLE_PAID_PROVIDERS=1 and ENABLE_DEEPSEEK not set
        with mock.patch.dict(os.environ, {"DISABLE_PAID_PROVIDERS": "1", "DEEPSEEK_API_KEY": "sk-test"}, clear=True):
            self.assertEqual(llm_router.detect_active_provider(), "deterministic_extractive_fallback")
            ans, prov = llm_router.call_structured_llm("sys", "usr")
            self.assertIsNone(ans)
            self.assertEqual(prov, "deterministic_extractive_fallback")

        # 2. Enabled when ENABLE_DEEPSEEK=1 -> routes to deepseek-flash with thinking disabled
        llm_router.reset_router_state()
        env = {"DISABLE_PAID_PROVIDERS": "1", "ENABLE_DEEPSEEK": "1", "DEEPSEEK_API_KEY": "sk-test", "GROQ_API_KEY": "gsk-test"}
        with mock.patch.dict(os.environ, env, clear=True), mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
            self.assertEqual(llm_router.detect_active_provider(), "deepseek_flash")
            ans, prov = llm_router.call_structured_llm("sys", "usr", role="extractor")
            self.assertEqual(ans, {"ok": True})
            self.assertEqual(prov, "deepseek_deepseek_flash")
            self.assertEqual(llm_router.infer_model_family(prov), "deepseek")
            self.assertEqual(llm_router.infer_transport_provider("deepseek:deepseek-flash"), "deepseek")
            self.assertEqual(seen_payloads[-1]["model"], "deepseek-flash")
            self.assertEqual(seen_payloads[-1]["thinking"], {"type": "disabled"})

            # 3. Cross-family Critic when Extractor was DeepSeek -> skips DeepSeek, uses Groq
            c_ans, c_prov = llm_router.call_structured_llm("sys", "usr", role="critic", exclude_families=["deepseek"])
            self.assertEqual(c_ans, {"approved": [0]})
            self.assertEqual(llm_router.infer_model_family(c_prov), "openai")
            tel = llm_router.get_router_telemetry()
            self.assertEqual(tel["deepseek:deepseek-flash"]["prompt_tokens"], 120)
            self.assertEqual(tel["deepseek:deepseek-flash"]["completion_tokens"], 30)


if __name__ == "__main__":
    unittest.main()
