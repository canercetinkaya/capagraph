"""Conservative source boundaries for newly discovered documents and quoted claims."""
import re
from urllib.parse import unquote, urlsplit

SEARCH_NAMES = {
    "sentinelone-singularity": "SentinelOne Singularity Complete",
    "cybereason-edr": "Cybereason EDR",
    "broadcom-symantec-endpoint": "Symantec Endpoint Security Complete",
    "symantec-dlp": "Symantec Data Loss Prevention",
    "bigid-dspm": "BigID DSPM",
    "trellix-endpoint-edr": "Trellix Endpoint Detection and Response",
    "withsecure-elements": "WithSecure Elements EDR",
    "kaseya-vsa": "Kaseya VSA 10",
    "one-identity-manager": "One Identity Manager",
    "fortinet-fortiedr": "FortiEDR",
    "fortinet-fortimail": "FortiMail",
    "cisco-secure-email": "Cisco Secure Email Threat Defense",
    "paloalto-prisma-access": "Prisma Access",
    "darktrace-email": "Darktrace Email",
    "forcepoint-dlp": "Forcepoint DLP",
    "cisco-webex-suite": "Webex",
    "box-enterprise": "Box Enterprise",
    "openai-chatgpt-ent": "ChatGPT Enterprise",
    "checkpoint-harmony-endpoint": "Check Point Harmony Endpoint",
    "checkpoint-harmony-email": "Check Point Harmony Email & Collaboration",
    "ibm-guardium-dsp": "IBM Guardium Data Security Center",
    "veeam-m365": "Veeam Data Cloud for Microsoft 365",
    "crowdstrike-falcon": "CrowdStrike Falcon Insight XDR",
    "kaspersky-next-edr": "Kaspersky Next EDR Expert",
}


GUIDE_TERMS = {
    "one-identity-manager": {
        "periodic_access_reviews": "attestation recertification"
    },
    "kaseya-vsa": {
        "automated_patch_remediation": "patch management software deployment",
        "thirdparty_app_patch_catalog": "third-party application catalog"
    },
    "sentinelone-singularity": {
        "automated_ransomware_rollback": "ransomware rollback restore files"
    },
    "fortinet-fortiedr": {
        "automated_ransomware_rollback": "ransomware rollback restore files"
    },
    "cisco-webex-suite": {
        "dynamic_e911_location": "enhanced emergency calling E911",
        "sbc_direct_routing_operator": "local gateway PSTN trunk",
        "mobile_sim_unified_number": "Webex Go mobile operator"
    },
    "box-enterprise": {
        "realtime_office_coauthoring": "Microsoft Office co-authoring"
    },
    "openai-chatgpt-ent": {
        "meeting_recap_action_items": "record meeting notes action items",
        "lowcode_agent_builder": "creating GPTs"
    },
    "fortinet-fortimail": {
        "time_of_click_url_protection": "time of click URL protection"
    },
    "forcepoint-dlp": {
        "network_span_tap_appliance": "network monitor SPAN TAP"
    },
    "darktrace-email": {
        "outbound_misdirected_email_guard": "misdirected email prevention"
    }
}


def search_terms(pid, name, missing, *, cycle=0):
    # In-scope nodes are built from sets. Keep searches reproducible and concise.
    labels = list(dict.fromkeys(missing[n] for n in sorted(missing)))
    product = SEARCH_NAMES.get(pid, name)
    if pid == "checkpoint-harmony-endpoint":
        endpoint = {k: v for k, v in missing.items() if not k.startswith("email_collab_security.")}
        if endpoint:
            labels = [endpoint[k] for k in sorted(endpoint)]
        else:
            product = SEARCH_NAMES["checkpoint-harmony-email"]
    if pid in GUIDE_TERMS:
        hints = GUIDE_TERMS[pid]
        available = {n.rsplit(".", 1)[-1] for n in missing}
        targeted = [hint for leaf, hint in hints.items() if leaf in available]
        generic = [missing[n] for n in sorted(missing) if n.rsplit(".", 1)[-1] not in hints]
        labels = list(dict.fromkeys(targeted + generic))
        if labels:
            return product, labels[cycle % len(labels)][:140]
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
