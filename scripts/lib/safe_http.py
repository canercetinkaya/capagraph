#!/usr/bin/env python3
"""
Shared Defensive HTTP & Secret Redaction Utilities (scripts/lib/safe_http.py)

Enforces:
  1. Strict HTTPS-only scheme & optional publisher host allowlist.
  2. DNS resolution verification blocking loopback, private, link-local, and metadata IPs.
  3. Redirect validation across every HTTP 30x hop.
  4. Bounded response reads to prevent memory exhaustion (DoS).
  5. Secret redaction for logs and public sync ledgers.
"""

from __future__ import annotations

import ipaddress
import os
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser

from lib.runtime_budget import RuntimeBudget, RuntimeBudgetExpired, read_response


class SafeHttpViolationError(RuntimeError):
    pass


def assert_public_https_url(url: str, allowed_hosts: set[str] | None = None) -> urllib.parse.ParseResult:
    parsed = urllib.parse.urlparse((url or "").strip())
    if parsed.scheme != "https":
        raise SafeHttpViolationError(f"Non-HTTPS URL blocked: {url}")
    if parsed.username or parsed.password:
        raise SafeHttpViolationError("Embedded URL credentials blocked")

    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise SafeHttpViolationError("Missing hostname in URL")

    if allowed_hosts is not None and hostname not in allowed_hosts and parsed.netloc.lower() not in allowed_hosts:
        raise SafeHttpViolationError(f"Unwhitelisted host blocked: {hostname}")

    try:
        infos = socket.getaddrinfo(hostname, parsed.port or 443, proto=socket.IPPROTO_TCP)
    except socket.gaierror as exc:
        raise SafeHttpViolationError(f"DNS resolution failed for {hostname}: {exc}") from exc

    if not infos:
        raise SafeHttpViolationError(f"No DNS records returned for {hostname}")

    for info in infos:
        raw_ip = info[4][0]
        ip_obj = ipaddress.ip_address(raw_ip)
        if not ip_obj.is_global:
            raise SafeHttpViolationError(f"Blocked non-global IP resolution ({raw_ip}) for {hostname}")

    return parsed


class SafeHttpsRedirectHandler(urllib.request.HTTPRedirectHandler):
    def __init__(self, allowed_hosts: set[str] | None = None, budget: RuntimeBudget | None = None):
        super().__init__()
        self.allowed_hosts = allowed_hosts
        self.budget = budget

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        resolved = urllib.parse.urljoin(req.full_url, newurl)
        if self.budget is not None:
            self.budget.timeout(req.timeout)
        assert_public_https_url(resolved, self.allowed_hosts)
        if self.budget is not None:
            req.timeout = self.budget.timeout(req.timeout)
        return super().redirect_request(req, fp, code, msg, headers, resolved)


def safe_urlopen_bytes(
    url: str,
    *,
    allowed_hosts: set[str] | None = None,
    headers: dict[str, str] | None = None,
    timeout: int = 15,
    max_bytes: int = 5_000_000,
    budget: RuntimeBudget | None = None,
) -> bytes:
    if budget is not None:
        budget.timeout(timeout)
    assert_public_https_url(url, allowed_hosts)
    opener = urllib.request.build_opener(SafeHttpsRedirectHandler(allowed_hosts, budget))
    req = urllib.request.Request(url, headers=headers or {})
    with opener.open(req, timeout=budget.timeout(timeout) if budget is not None else timeout) as resp:
        data = read_response(resp, max_bytes + 1, budget)
    if len(data) > max_bytes:
        raise SafeHttpViolationError(f"Response from {url} exceeded {max_bytes} bytes cap")
    return data


def check_robots_fail_closed(
    url: str,
    *,
    allowed_hosts: set[str] | None = None,
    user_agent: str = "CapagraphBot/1.0",
    timeout: int = 8,
    budget: RuntimeBudget | None = None,
) -> bool:
    if budget is not None:
        budget.timeout(timeout)
    parsed = assert_public_https_url(url, allowed_hosts)
    robots_url = f"https://{parsed.netloc}/robots.txt"
    rp = urllib.robotparser.RobotFileParser()
    try:
        raw = safe_urlopen_bytes(
            robots_url,
            allowed_hosts=allowed_hosts,
            headers={"User-Agent": user_agent},
            timeout=timeout,
            max_bytes=512_000,
            budget=budget,
        )
        rp.parse(raw.decode("utf-8", errors="replace").splitlines())
        return rp.can_fetch(user_agent, url)
    except urllib.error.HTTPError as exc:
        return exc.code in (404, 410)
    except RuntimeBudgetExpired:
        raise
    except Exception:
        if budget is not None:
            budget.timeout(timeout)
        return False


_SECRET_ENV_NAMES = (
    "GEMINI_API_KEY",
    "GEMINI_API_KEY_2",
    "GEMINI_API_KEY_3",
    "GEMINI_API_KEYS",
    "OPENAI_API_KEY",
    "AZURE_OPENAI_API_KEY",
    "POSTGRES_ADMIN_PASSWORD",
    "GRAPH_CLIENT_SECRET",
    "ADMIN_DISPATCH_SECRET",
    "DATABASE_URL",
)


def redact_secrets(raw: str) -> str:
    if not raw:
        return ""
    out = raw
    for env_name in _SECRET_ENV_NAMES:
        val = os.getenv(env_name, "").strip()
        if not val:
            continue
        for token in val.split(","):
            tok = token.strip()
            if len(tok) >= 6:
                out = out.replace(tok, "[REDACTED]")

    out = re.sub(r"([?&]key=)[^&\s\"']+", r"\1[REDACTED]", out, flags=re.IGNORECASE)
    out = re.sub(r"\bAIza[0-9A-Za-z_-]{20,}\b", "[REDACTED_GEMINI_KEY]", out)
    out = re.sub(r"\bsk-[0-9A-Za-z_-]{16,}\b", "[REDACTED_API_KEY]", out)
    out = re.sub(r"\bgh[pousr]_[0-9A-Za-z_]{20,}\b", "[REDACTED_GH_TOKEN]", out)
    out = re.sub(r"postgresql://([^:\s/]+):([^@\s]+)@", r"postgresql://\1:[REDACTED]@", out)
    return out
