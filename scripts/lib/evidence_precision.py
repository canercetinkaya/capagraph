"""Conservative source boundaries for newly discovered documents and quoted claims."""
import re
from urllib.parse import unquote, urlsplit

SEARCH_NAMES = {
    "checkpoint-harmony-endpoint": "Check Point Harmony Endpoint",
    "checkpoint-harmony-email": "Check Point Harmony Email & Collaboration",
    "ibm-guardium-dsp": "IBM Guardium Data Security Center",
    "veeam-m365": "Veeam Data Cloud for Microsoft 365",
    "crowdstrike-falcon": "CrowdStrike Falcon Insight XDR",
    "kaspersky-next-edr": "Kaspersky Next EDR Expert",
}


def search_terms(pid, name, missing):
    # In-scope nodes are built from sets. Keep searches reproducible and concise.
    labels = list(dict.fromkeys(missing[n] for n in sorted(missing)))
    return SEARCH_NAMES.get(pid, name), " ".join(labels[:2])[:140]


def matches_document(pid, url):
    parsed = urlsplit(url)
    path = unquote(parsed.path).lower()
    if pid == "veeam-m365":
        return not re.search(r"(?:^|[/_-])(?:sf|salesforce|azure-backup|google-workspace)(?:[/_.-]|$)", path)
    if pid == "checkpoint-harmony-endpoint":
        return not re.search(r"harmony[-_]?email|/email[-_]security/", path)
    if pid == "checkpoint-harmony-email":
        return not re.search(r"harmony[-_]?endpoint|/endpoint[-_]security/", path)
    if pid == "kaspersky-next-edr":
        return not re.search(r"(?:^|/)next-edr-foundations(?:/|$)", path)
    return True


def supports_quote(pid, node, quote, context):
    # Only the source passage can establish the product or capability.
    if pid == "veeam-m365":
        if re.search(r"\bsalesforce\b", quote, re.I):
            return False
        if not re.search(r"\b(?:(?:microsoft|office)\s*365|m365|vbo365)\b", context, re.I):
            return False
    if pid == "kaspersky-next-edr" and re.search(r"\bEDR Foundations\b", quote, re.I):
        return False
    if pid == "crowdstrike-falcon":
        leaf = node.split(".")[-1]
        if leaf == "network_web_content_filtering":
            return bool(re.search(r"\b(?:web|url|dns|domain|content|categor\w*)\b.{0,50}\b(?:filter\w*|block\w*)\b|\b(?:filter\w*|block\w*)\b.{0,45}\b(?:websites?|urls?|domains?)\b", quote, re.I))
        if leaf == "attack_surface_reduction":
            return bool(re.search(r"\b(?:attack surface reduction|ASR rules?|reduce\w* (?:the )?attack surface)\b", quote, re.I))
    return True
