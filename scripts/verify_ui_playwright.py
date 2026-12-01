#!/usr/bin/env python3
"""Capagraph automated Playwright Desktop & Mobile Light/Dark QA gate.

Usage:
  npx next start -p 3199 &
  python3 scripts/verify_ui_playwright.py --base-url http://127.0.0.1:3199
"""
from __future__ import annotations

import argparse
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROUTES = [
    "/",
    "/compare",
    "/compare/crowdstrike-falcon-vs-microsoft-365",
    "/vs",
    "/rfp",
    "/planner",
    "/stack",
    "/mcp",
    "/trust",
]
SCREENSHOT_ROUTES = {
    "/": "desktop-home-dark.png",
    "/planner": "desktop-planner-dark.png",
    "/rfp": "desktop-rfp-dark.png",
    "/trust": "desktop-trust-dark.png",
    "/compare/crowdstrike-falcon-vs-microsoft-365": "desktop-compare-detail-dark.png",
}


def verify(base_url: str, screenshots_dir: str | None = None) -> int:
    errors: list[str] = []
    shot_root: Path | None = None
    if screenshots_dir:
        shot_root = Path(screenshots_dir)
        shot_root.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        # Desktop 1440x900 Light + Dark toggle verification
        launch_args = [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--disable-extensions",
        ]
        b1 = p.chromium.launch(headless=True, args=launch_args)
        ctx = b1.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"desktop pageerror: {e}"))
        page.goto(f"{base_url}/", wait_until="load")
        page.wait_for_timeout(900)
        if shot_root:
            page.screenshot(path=str(shot_root / "desktop-home-light.png"))
        toggle_btn = page.locator("button.v11-theme-toggle:not(.v11-cmdk-btn)")
        for _ in range(3):
            toggle_btn.click()
            page.wait_for_timeout(400)
            if page.evaluate("document.documentElement.dataset.theme") == "dark":
                break
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"
        storage_state = ctx.storage_state()
        page.close()
        ctx.close()
        b1.close()

        # Isolate desktop routes with transient renderer crash retry (for constrained containers)
        import time

        for route in ROUTES:
            for attempt in range(3):
                browser = p.chromium.launch(headless=True, args=launch_args)
                bctx = browser.new_context(
                    viewport={"width": 1440, "height": 900},
                    storage_state=storage_state,
                )
                p2 = bctx.new_page()
                route_errors: list[str] = []
                p2.on("pageerror", lambda e, r=route: route_errors.append(f"desktop {r}: {e}"))
                try:
                    p2.goto(f"{base_url}{route}", wait_until="load")
                    p2.wait_for_timeout(250)
                    ovf = p2.evaluate(
                        "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                    )
                    if ovf > 2:
                        route_errors.append(f"desktop overflow on {route}: {ovf}px")
                    if shot_root and route in SCREENSHOT_ROUTES:
                        p2.screenshot(path=str(shot_root / SCREENSHOT_ROUTES[route]))
                    errors.extend(route_errors)
                    break
                except Exception as exc:
                    msg = str(exc).lower()
                    if attempt < 2 and any(k in msg for k in ("crashed", "err_aborted", "target closed")):
                        time.sleep(0.35)
                        continue
                    errors.append(f"desktop {route}: {exc}")
                finally:
                    try:
                        p2.close()
                    except Exception:
                        pass
                    try:
                        bctx.close()
                    except Exception:
                        pass
                    browser.close()

        # Mobile 390x844 Dark + single-row pill lock (with transient crash retry)
        for attempt in range(3):
            b2 = p.chromium.launch(headless=True, args=launch_args)
            mctx = b2.new_context(viewport={"width": 390, "height": 844}, storage_state=storage_state)
            mpage = mctx.new_page()
            mobile_errors: list[str] = []
            mpage.on("pageerror", lambda e: mobile_errors.append(f"mobile pageerror: {e}"))
            try:
                mpage.goto(f"{base_url}/", wait_until="load")
                mpage.wait_for_timeout(400)
                ph = mpage.locator(".v8-pill-nav").bounding_box()["height"]
                ovf = mpage.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                if ph > 58:
                    mobile_errors.append(f"mobile pill wrapped on /: {ph:.1f}px")
                if ovf > 2:
                    mobile_errors.append(f"mobile overflow on /: {ovf}px")
                if shot_root:
                    mpage.screenshot(path=str(shot_root / "mobile-home-dark-390x844.png"))
                errors.extend(mobile_errors)
                break
            except Exception as exc:
                msg = str(exc).lower()
                if attempt < 2 and any(k in msg for k in ("crashed", "err_aborted", "target closed")):
                    time.sleep(0.35)
                    continue
                errors.append(f"mobile /: {exc}")
            finally:
                try:
                    mpage.close()
                except Exception:
                    pass
                try:
                    mctx.close()
                except Exception:
                    pass
                b2.close()

    if errors:
        print("❌ PLAYWRIGHT UI QA FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"✅ PLAYWRIGHT UI QA PASSED: {len(ROUTES)} desktop routes + mobile 390x844 dark mode (0px overflow, 0 errors)."
    )
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:3199")
    parser.add_argument("--screenshots-dir", default=None)
    args = parser.parse_args()
    sys.exit(verify(args.base_url, args.screenshots_dir))
