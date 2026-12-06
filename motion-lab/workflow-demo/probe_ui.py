# -*- coding: utf-8 -*-
"""探查 Video Workflow 页面在录制分辨率下的真实布局，输出截图用于定裁切区。"""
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
    w = int(sys.argv[1]) if len(sys.argv) > 1 else 1440
    h = int(sys.argv[2]) if len(sys.argv) > 2 else 900
    zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    tag = f"{w}x{h}z{zoom:g}"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=str(EXE))
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2500)
        if zoom != 1.0:
            page.evaluate(f"document.documentElement.style.zoom = '{zoom}';")
            page.wait_for_timeout(800)
        page.screenshot(path=str(OUT / f"list-{tag}.png"))
        info = page.evaluate(
            """() => {
              const pick = (sel) => { const e = document.querySelector(sel); if (!e) return null;
                const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; };
              return { body: pick('body'), scrollH: document.documentElement.scrollHeight,
                       cols: getComputedStyle(document.querySelector('body')).fontSize };
            }"""
        )
        print("list", info)
        # 打开项目详情
        page.get_by_text("wk48-editorial-sample", exact=True).first.click()
        page.wait_for_timeout(2500)
        page.screenshot(path=str(OUT / f"detail-{tag}.png"))
        print("detail scrollH", page.evaluate("document.documentElement.scrollHeight"))
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
