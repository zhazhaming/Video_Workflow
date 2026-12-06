# -*- coding: utf-8 -*-
"""验证 Playwright 录制分辨率：viewport 1440x900 + record_video_size 2880x1800。"""
from __future__ import annotations

import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "motion-lab/workflow-demo/raw"
EXE = Path(r"C:\Users\zhazha\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe")
URL = "http://120.78.1.49:8090/"


def token() -> str:
    for line in (ROOT / "backend/.env").read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.strip().startswith("ACCESS_TOKEN="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("ACCESS_TOKEN not found")


def main() -> int:
    RAW.mkdir(parents=True, exist_ok=True)
    tok = token()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=str(EXE))
        ctx = browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=2,
            record_video_dir=str(RAW),
            record_video_size={"width": 2880, "height": 1800},
        )
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(1500)
        page.evaluate("document.documentElement.style.zoom = '1.5';")
        page.wait_for_timeout(600)
        page.mouse.move(700, 500)
        page.wait_for_timeout(2500)
        video = page.video
        ctx.close()
        src = Path(video.path()) if video else None
        browser.close()
    if src is None:
        raise SystemExit("no video")
    dst = RAW / "probe-2880.webm"
    shutil.copy2(src, dst)
    print(dst)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
