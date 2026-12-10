"""Instagram Login Reels publisher restricted to @capagraph and immutable media."""
from hashlib import sha256
import re
import time
from urllib.request import Request, build_opener
from scripts.social_x_publisher import NoRedirect, Halt, http

PREFIX = "https://capagraph.com/social-assets/"
MAX_BYTES = 64 * 1024 * 1024

def verify_media_bytes(url, expected):
    digest = sha256()
    try:
        req = Request(url, headers={"Accept": "video/mp4", "Accept-Encoding": "identity"})
        with build_opener(NoRedirect()).open(req, timeout=15) as r:
            if (r.status != 200 or r.headers.get_content_type() != "video/mp4"
                    or r.headers.get("Content-Encoding", "identity") != "identity"):
                raise Halt("Instagram asset must be a direct, public Capagraph MP4.")
            declared = r.headers.get("Content-Length")
            if declared and not 12 <= int(declared) <= MAX_BYTES:
                raise Halt("Instagram asset is outside size limits.")
            first = r.read(12)
            if len(first) != 12 or first[4:8] != b"ftyp":
                raise Halt("Instagram asset is not an MP4.")
            digest.update(first)
            seen = len(first)
            for chunk in iter(lambda: r.read(65536), b""):
                seen += len(chunk)
                if seen > MAX_BYTES:
                    raise Halt("Instagram asset exceeds the allowed size.")
                digest.update(chunk)
    except (OSError, ValueError):
        raise Halt("Could not verify Instagram asset bytes.") from None
    if digest.hexdigest() != expected:
        raise Halt("Instagram asset does not match the reviewed SHA-256.")

def numeric(x):
    return isinstance(x, str) and re.fullmatch(r"[0-9]{4,32}", x) is not None

def instagram_verify_identity(account_id, version, token, call=http):
    if (not numeric(account_id) or not re.fullmatch(r"v[0-9]{2,3}\.0", version or "") or
            not token or any(c.isspace() for c in token)):
        raise Halt("Instagram account or authorization is not configured.")
    status, ident = call("GET", f"https://graph.instagram.com/{version}/me?fields=user_id,username,account_type", token=token)
    if status != 200 or not isinstance(ident, dict) or "error" in ident:
        raise Halt(f"Instagram account check failed (HTTP {status}).")
    if "data" in ident:
        rows = ident["data"]
        if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict):
            raise Halt("Instagram did not return exactly one verified identity.")
        ident = rows[0]
    if (str(ident.get("user_id")) != account_id or ident.get("username") != "capagraph" or
            str(ident.get("account_type", "")).casefold() not in {"business", "media_creator"}):
        raise Halt("Instagram access does not match the configured professional @capagraph identity.")

def instagram_send(account_id, version, token, clip, reserve, record_container,
                   call=http, verify=verify_media_bytes, sleep=time.sleep):
    if (not numeric(account_id) or not re.fullmatch(r"v[0-9]{2,3}\.0", version or "") or
            not token or any(c.isspace() for c in token)):
        raise Halt("Instagram account or authorization is not configured.")
    url, sha, caption = (clip.get(k) for k in ("video_url", "sha256", "caption"))
    if not isinstance(sha, str) or not re.fullmatch(r"[a-f0-9]{64}", sha) or url != f"{PREFIX}{sha}.mp4":
        raise Halt("Instagram requires a reviewed content-addressed Capagraph MP4.")
    if (not isinstance(caption, str) or not 1 <= len(caption.strip()) <= 2000 or
            re.search(r"https?://|@|[\x00-\x09\x0b-\x1f\x7f]", caption, re.I)):
        raise Halt("Instagram requires clean reviewed caption text; use a profile link.")
    base = "https://graph.instagram.com/" + version
    def api(method, path, payload=None):
        st, body = call(method, base + path, token=token, **({"payload": payload} if payload else {}))
        if st not in (200, 201) or not isinstance(body, dict) or "error" in body:
            raise Halt(f"Meta request rejected (HTTP {st}); reconcile before retrying a write.")
        return body
    instagram_verify_identity(account_id, version, token, call)
    verify(url, sha)
    if not reserve():
        raise Halt("Instagram topic or date already reserved; no upload attempted.")
    container = api("POST", f"/{account_id}/media",
                    {"media_type": "REELS", "video_url": url, "caption": caption.strip()}).get("id")
    if not numeric(container):
        raise Halt("Meta did not return a valid container ID; reconcile first.")
    record_container(container)
    for i in range(5):
        code = api("GET", f"/{container}?fields=status_code").get("status_code")
        if code == "FINISHED":
            break
        if code != "IN_PROGRESS":
            raise Halt("Instagram container is not publishable; reconcile its recorded ID.")
        if i < 4:
            sleep(60)
    else:
        raise Halt("Instagram is still processing the recorded container; no publish attempted.")
    media = api("POST", f"/{account_id}/media_publish", {"creation_id": container}).get("id")
    if not numeric(media):
        raise Halt("Instagram did not confirm a media ID; do not replay.")
    return media
