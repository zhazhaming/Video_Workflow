# -*- coding: utf-8 -*-
"""用 Playwright 录一段 Video Workflow 的真实浏览器操作。

输出：motion-lab/workflow-demo/raw/workflow-recording.webm（1920×1080）
"""
from __future__ import annotations

import shutil
import time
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


CURSOR_JS = """
() => {
  if (window.__vwCursor) return;
  const el = document.createElement('div');
  el.id = '__vw_cursor';
  el.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;z-index:2147483647;pointer-events:none;transform:translate(-4px,-2px);transition:transform .05s linear';
  el.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 1 L2 15 L6.5 11.2 L9.2 16.2 L11.4 15 L8.8 10.2 L14 9.6 Z" fill="white" stroke="#111" stroke-width="1"/></svg>';
  document.documentElement.appendChild(el);
  window.__vwCursor = el;
  window.__vwMove = (x, y) => { el.style.transform = `translate(${x - 4}px, ${y - 2}px)`; };
}
"""


def main() -> int:
    RAW.mkdir(parents=True, exist_ok=True)
    tok = token()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=str(EXE))
        ctx = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            record_video_dir=str(RAW),
            record_video_size={"width": 1920, "height": 1080},
        )
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(1200)
        page.locator("input").first.fill(tok)
        page.locator("button").first.click()
        page.wait_for_timeout(900)
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(2200)

        page.evaluate(CURSOR_JS)
        page.mouse.move(960, 500)
        page.mouse.move(960, 500, steps=10)

        # 1) 项目列表：停留 + 轻滚动
        page.wait_for_timeout(2600)
        page.mouse.move(960, 500)
        page.mouse.wheel(0, 420)
        page.wait_for_timeout(2200)
        page.mouse.wheel(0, -420)
        page.wait_for_timeout(1600)

        # 2) 打开项目详情
        page.get_by_text("wk48-editorial-sample", exact=True).first.click()
        page.wait_for_timeout(2600)
        page.mouse.move(700, 560)

        # 3) 慢滚六步流水线
        for _ in range(3):
            page.mouse.wheel(0, 360)
            page.wait_for_timeout(2400)
        page.wait_for_timeout(1200)
        page.mouse.wheel(0, -720)
        page.wait_for_timeout(2000)

        # 4) 打开自动化流水线页
        page.get_by_text("视频流水线").first.click()
        page.wait_for_timeout(2600)
        page.mouse.move(900, 480)
        page.mouse.wheel(0, 560)
        page.wait_for_timeout(2600)
        page.mouse.wheel(0, -560)
        page.wait_for_timeout(1800)

        # 5) 在自动化页收尾（不再点顶部导航，避免录制尾帧丢失）
        page.mouse.move(900, 520)
        page.wait_for_timeout(2600)

        video = page.video
        ctx.close()
        src = Path(video.path()) if video else None
        browser.close()

    if src is None:
        raise SystemExit("no video recorded")
    dst = RAW / "workflow-recording.webm"
    shutil.copy2(src, dst)
    print(dst)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
