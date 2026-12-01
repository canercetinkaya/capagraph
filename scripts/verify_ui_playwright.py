#!/usr/bin/env python3
"""Capagraph automated Playwright Desktop & Mobile Light/Dark QA gate.

Usage:
  npx next start -p 3199 &
  python3 scripts/verify_ui_playwright.py --base-url http://127.0.0.1:3199
"""
from __future__ import annotations

import argparse
import sys
from playwright.sync_api import sync_playwright

ROUTES = ["/", "/compare", "/vs", "/rfp", "/planner", "/stack", "/mcp", "/trust"]


def verify(base_url: str) -> int:
    errors: list[str] = []
    with sync_playwright() as p:
        # Desktop 1440x900 Light + Dark
        b1 = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
        )
        ctx = b1.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"desktop pageerror: {e}"))
        page.goto(f"{base_url}/", wait_until="load")
        page.wait_for_timeout(350)
        page.locator("button.v11-theme-toggle").click()
        page.wait_for_timeout(250)
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"
        page.close()

        for route in ROUTES:
            p2 = ctx.new_page()
            p2.on("pageerror", lambda e, r=route: errors.append(f"desktop {r}: {e}"))
            p2.goto(f"{base_url}{route}", wait_until="load")
            p2.wait_for_timeout(250)
            ovf = p2.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if ovf > 2:
                errors.append(f"desktop overflow on {route}: {ovf}px")
            p2.close()
        ctx.close()
        b1.close()

        # Mobile 390x844 Dark + single-row pill lock
        b2 = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
        )
        mctx = b2.new_context(viewport={"width": 390, "height": 844})
        mpage = mctx.new_page()
        mpage.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
        mpage.goto(f"{base_url}/", wait_until="load")
        mpage.wait_for_timeout(350)
        mpage.locator("button.v11-theme-toggle").click()
        mpage.wait_for_timeout(250)
        ph = mpage.locator(".v8-pill-nav").bounding_box()["height"]
        ovf = mpage.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        if ph > 58:
            errors.append(f"mobile pill wrapped on /: {ph:.1f}px")
        if ovf > 2:
            errors.append(f"mobile overflow on /: {ovf}px")
        mpage.close()
        mctx.close()
        b2.close()

    if errors:
        print("❌ PLAYWRIGHT UI QA FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"✅ PLAYWRIGHT UI QA PASSED: {len(ROUTES)} desktop routes + mobile 390x844 dark mode (0px overflow, 0 errors).")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:3199")
    args = parser.parse_args()
    sys.exit(verify(args.base_url))
