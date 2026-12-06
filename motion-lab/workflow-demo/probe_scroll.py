# -*- coding: utf-8 -*-
"""按滚动位置批量截图，用于规划 8 镜的裁切区域。"""
from __future__ import annotations

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "motion-lab/workflow-demo/probe"
EXE = Path(r"C:\Users\zhazha\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe")
URL = "http://120.78.1.49:8090/"


def token() -> str:
    for line in (ROOT / "backend/.env").read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.strip().startswith("ACCESS_TOKEN="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("ACCESS_TOKEN not found")


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    tok = token()
    pid = sys.argv[1] if len(sys.argv) > 1 else "wk48-editorial-sample"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=str(EXE))
        ctx = browser.new_context(viewport={"width": 1536, "height": 864}, device_scale_factor=2)
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2200)
        page.evaluate("document.documentElement.style.zoom = '2';")
        page.wait_for_timeout(600)
        page.screenshot(path=str(OUT / "z2-list.png"))
        page.get_by_text(pid, exact=True).first.click()
        page.wait_for_timeout(2200)
        for i, y in enumerate([0, 700, 1400, 2100, 2800, 3500]):
            page.evaluate(f"window.scrollTo(0, {y});")
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / f"z2-detail-{i}.png"))
            print("detail", i, y, page.evaluate("document.documentElement.scrollHeight"))
        # 流水线页
        page.evaluate("window.scrollTo(0, 0);")
        page.get_by_text("视频流水线").first.click()
        page.wait_for_timeout(2200)
        for i, y in enumerate([0, 700, 1400, 2100]):
            page.evaluate(f"window.scrollTo(0, {y});")
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / f"z2-pipe-{i}.png"))
        print("pipe scrollH", page.evaluate("document.documentElement.scrollHeight"))
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
