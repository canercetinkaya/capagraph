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
    product = SEARCH_NAMES.get(pid, name)
    if pid == "checkpoint-harmony-endpoint":
        endpoint = {k: v for k, v in missing.items() if not k.startswith("email_collab_security.")}
        if endpoint:
            labels = [endpoint[k] for k in sorted(endpoint)]
        else:
            product = SEARCH_NAMES["checkpoint-harmony-email"]
    return product, " ".join(labels[:2])[:140]


def matches_document(pid, url):
    parsed = urlsplit(url)
    path = unquote(parsed.path).lower()
    if pid == "veeam-m365":
        return not re.search(r"(?:^|[/_-])(?:sf|salesforce|azure-backup|google-workspace)(?:[/_.-]|$)", path)
    if pid == "checkpoint-harmony-email":
        return not re.search(r"harmony[-_]?endpoint|/endpoint[-_]security/", path)
    if pid == "kaspersky-next-edr":
        return not re.search(r"(?:^|/)next-edr-foundations(?:/|$)", path)
    return True


def document_nodes(pid, url, nodes):
    """Keep the combined catalog SKU but restrict each dedicated guide to its own workload."""
    if pid != "checkpoint-harmony-endpoint":
        return nodes
    path = unquote(urlsplit(url).path).lower()
    endpoint = re.search(r"harmony[-_]?endpoint|/endpoint[-_]security/", path)
    mail = re.search(r"harmony[-_]?email|/email[-_]security/", path)
    if not endpoint and not mail:
        return nodes
    if endpoint and mail:
        return {}
    return {k: v for k, v in nodes.items()
            if k.startswith("email_collab_security.") == bool(mail)}


def supports_quote(pid, node, quote, context):
    # A generic OS or "endpoint" claim does not identify the deployment target.
    if pid == "checkpoint-harmony-endpoint":
        if node.endswith(".interactive_remote_shell") and not re.search(
            r"\b(?:interactive (?:remote )?(?:shell|terminal|console|session)|remote (?:shell|terminal)|live terminal)\b", quote, re.I
        ):
            return False
        if node.endswith(".server_edr") and not re.search(
            r"\b(?:windows server|linux servers?|server (?:endpoints?|protection|operating systems?|edr|workloads?)|on servers?|for servers?)\b", quote, re.I
        ):
            return False
        if node.endswith(".workstation_edr") and not re.search(
            r"\b(?:workstations?|desktops?|laptops?|windows (?:10|11))\b", quote, re.I
        ):
            return False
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
