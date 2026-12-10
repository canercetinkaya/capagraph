"""Company Page only. OAuth/brand proof is mandatory and POST is never replayed."""
from dataclasses import dataclass, field
import json
import re
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener
from scripts.social_x_publisher import NoRedirect, Halt

@dataclass(frozen=True)
class LinkedInConfig:
    token: str = field(repr=False)
    org: str
    version: str

    def __post_init__(self):
        if not self.token or re.search(r"\s", self.token):
            raise Halt("LinkedIn token missing or malformed.")
        if not re.fullmatch(r"[1-9][0-9]{0,19}", self.org):
            raise Halt("A verified numeric LinkedIn Company Page ID is required.")
        if not re.fullmatch(r"20[2-9][0-9](?:0[1-9]|1[0-2])", self.version):
            raise Halt("Configure a supported LinkedIn API version (YYYYMM).")

    @property
    def urn(self):
        return f"urn:li:organization:{self.org}"

def linkedin_request(method, path, config, payload=None):
    if not (method == "GET" and path.startswith("/rest/organizationAcls?")
            or method == "POST" and path == "/rest/posts"):
        raise Halt("Unsupported LinkedIn request.")
    request = Request("https://api.linkedin.com" + path, method=method, headers={
        "Authorization": "Bearer " + config.token, "X-Restli-Protocol-Version": "2.0.0",
        "Linkedin-Version": config.version, "Accept": "application/json",
        "Content-Type": "application/json",
    }, data=json.dumps(payload).encode() if payload is not None else None)
    try:
        with build_opener(NoRedirect()).open(request, timeout=25) as response:
            return response.status, json.load(response) if method == "GET" else {}, response.headers
    except HTTPError as err:
        return err.code, {}, {}
    except (OSError, ValueError):
        raise Halt("LinkedIn response uncertain. Reconcile before retrying.") from None

def linkedin_verify(config, call=linkedin_request):
    for start in range(0, 100, 10):
        q = urlencode({"q": "roleAssignee", "state": "APPROVED", "start": start, "count": 10})
        status, result, _ = call("GET", "/rest/organizationAcls?" + q, config)
        if status != 200 or not isinstance(result, dict) or not isinstance(result.get("elements"), list):
            raise Halt(f"LinkedIn Page authorization not verified (HTTP {status}).")
        for row in result["elements"]:
            if not isinstance(row, dict):
                raise Halt("Invalid LinkedIn organization role response.")
            targets = [row[k] for k in ("organization", "organizationTarget") if k in row]
            if (targets and all(x == config.urn for x in targets) and row.get("state") == "APPROVED"
                    and row.get("role") in {"ADMINISTRATOR", "CONTENT_ADMINISTRATOR"}):
                return
        paging = result.get("paging") or {}
        if not any(isinstance(x, dict) and x.get("rel") == "next" for x in paging.get("links", [])):
            break
    raise Halt("No approved organic publishing role for the configured LinkedIn Page.")

def linkedin_send(config, text, url, reserve, call=linkedin_request):
    if not isinstance(text, str) or not text.strip() or re.search(r"https?://|@|[\x00-\x09\x0b-\x1f\x7f]", text, re.I):
        raise Halt("LinkedIn text must be reviewed plain text without mentions or embedded URLs.")
    dest = urlsplit(url)
    if (dest.scheme, dest.netloc, dest.fragment) != ("https", "capagraph.com", "") or re.search(r"[\s\\]", url):
        raise Halt("LinkedIn post requires a tracked Capagraph URL.")
    full = text.strip() + "\n\n" + url
    if len(full) > 2400:
        raise Halt("LinkedIn draft exceeds the safety length limit.")
    linkedin_verify(config, call)
    if not reserve():
        raise Halt("LinkedIn topic or date already reserved; no post attempted.")
    payload = {"author": config.urn, "commentary": full, "visibility": "PUBLIC",
               "distribution": {"feedDistribution": "MAIN_FEED", "targetEntities": [],
                                "thirdPartyDistributionChannels": []},
               "lifecycleState": "PUBLISHED", "isReshareDisabledByAuthor": False}
    st, _, h = call("POST", "/rest/posts", config, payload)
    post_id = next((v for k, v in h.items() if k.casefold() == "x-restli-id"), "")
    if st != 201 or not re.fullmatch(r"urn:li:(?:share|ugcPost):[0-9]{1,25}", post_id):
        raise Halt(f"LinkedIn publication requires reconciliation (HTTP {st}); do not replay.")
    return post_id, "https://www.linkedin.com/feed/update/" + post_id + "/"
