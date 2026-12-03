"""Resolve publisher policy by exact URL or publisher-owned host."""
import urllib.parse


def index_source_policies(registry: dict) -> dict[str, dict]:
    policies = {}
    for policy in registry["policies"]:
        if not policy.get("tosReviewed") or not policy.get("robotsTxtAllowed"):
            continue
        for key in (*policy.get("allowedHosts", []), *policy.get("allowedUrls", [])):
            if key in policies:
                raise ValueError(f"Duplicate publisher policy for {key}")
            policies[key] = policy
    policies["techcommunity.microsoft.com"] = registry["policies"][0]
    return policies


def policy_for_url(url: str, policies: dict[str, dict]) -> dict | None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https":
        return None
    return policies.get(url) or policies.get(parsed.netloc)
