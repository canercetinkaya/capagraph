"""Account preflight only. Provider calls cannot use a write method."""
import os
import re
import sys
from scripts.social_x_publisher import Halt, http
from scripts.linkedin_channel import LinkedInConfig, linkedin_verify, linkedin_request
from scripts.instagram_channel import instagram_verify_identity

def read_only(call):
    def request(method, *args, **kw):
        if method != "GET" or kw.get("payload") is not None or kw.get("form") is not None:
            raise Halt("Verify-only workflows cannot send writes.")
        return call(method, *args, **kw)
    return request

def check(channel, env, get=http, li=linkedin_request):
    provider = read_only(get)
    if channel == "x":
        if env.get("ALLOW_X_VERIFY_PAID_READ") != "true":
            raise Halt("X identity lookup may cost credits; cost authorization is required.")
        expected = env.get("X_VERIFY_ACCOUNT_ID", "")
        token = env.get("X_VERIFY_ACCESS_TOKEN", "")
        if not re.fullmatch(r"[0-9]{4,32}", expected) or not token or any(c.isspace() for c in token):
            raise Halt("An already-issued X access token and expected account ID are required. No refresh attempted.")
        status, data = provider("GET", "https://api.x.com/2/users/me", token=token)
        row = data.get("data") if isinstance(data, dict) else None
        if (status != 200 or not isinstance(row, dict) or row.get("id") != expected or
                str(row.get("username", "")).casefold() != "capagraph"):
            raise Halt(f"X identity not verified (HTTP {status}).")
        return "X account identity verified; write permission and refresh not tested."
    if channel == "linkedin":
        config = LinkedInConfig(env.get("LINKEDIN_ACCESS_TOKEN", ""),
                                env.get("LINKEDIN_ORGANIZATION_ID", ""), env.get("LINKEDIN_VERSION", ""))
        linkedin_verify(config, read_only(li))
        return "LinkedIn Company Page role verified; posting scope not tested."
    if channel == "instagram":
        instagram_verify_identity(env.get("INSTAGRAM_ACCOUNT_ID", ""), env.get("INSTAGRAM_API_VERSION", ""),
                                  env.get("INSTAGRAM_ACCESS_TOKEN", ""), provider)
        return "Instagram professional identity verified; media upload and posting scope not tested."
    raise Halt("Choose one supported channel.")

def main():
    if len(sys.argv) != 2:
        return 2
    try:
        print(check(sys.argv[1], os.environ))
        return 0
    except Halt as exc:
        print(str(exc), file=sys.stderr)
        return 1
    except (TypeError, ValueError, KeyError):
        print("Invalid verification data; nothing was posted.", file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
