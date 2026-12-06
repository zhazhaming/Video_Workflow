# -*- coding: utf-8 -*-
"""竖屏 1080×1920 录屏：Video Workflow 真实操作。"""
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


CURSOR_JS = """
() => {
  if (window.__vwCursor) return;
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;width:20px;height:20px;z-index:2147483647;pointer-events:none;transform:translate(-4px,-2px)';
  el.innerHTML = '<svg width="20" height="20" viewBox="0 0 18 18"><path d="M2 1 L2 15 L6.5 11.2 L9.2 16.2 L11.4 15 L8.8 10.2 L14 9.6 Z" fill="white" stroke="#111" stroke-width="1"/></svg>';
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
            viewport={"width": 1080, "height": 1920},
            record_video_dir=str(RAW),
            record_video_size={"width": 1080, "height": 1920},
        )
        # 先注入 token，避免录到“未授权”首帧
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2600)

        page.evaluate(CURSOR_JS)
        page.mouse.move(540, 600)
        page.mouse.move(540, 600, steps=10)

        # 1) 项目列表
        page.wait_for_timeout(3200)
        page.mouse.wheel(0, 520)
        page.wait_for_timeout(2600)
        page.mouse.wheel(0, 520)
        page.wait_for_timeout(2600)
        page.mouse.wheel(0, -1040)
        page.wait_for_timeout(2200)

        # 2) 打开项目详情
        page.get_by_text("wk48-editorial-sample", exact=True).first.click()
        page.wait_for_timeout(3000)
        page.mouse.move(500, 700)

        # 3) 慢滚六步
        for _ in range(4):
            page.mouse.wheel(0, 420)
            page.wait_for_timeout(2600)
        page.wait_for_timeout(1200)
        page.mouse.wheel(0, -900)
        page.wait_for_timeout(2200)

        # 4) 自动化流水线页
        page.get_by_text("视频流水线").first.click()
        page.wait_for_timeout(3000)
        page.mouse.wheel(0, 620)
        page.wait_for_timeout(3000)
        page.mouse.wheel(0, -620)
        page.wait_for_timeout(2600)

        # 5) 收尾停留
        page.mouse.move(540, 900)
        page.wait_for_timeout(3200)

        video = page.video
        ctx.close()
        src = Path(video.path()) if video else None
        browser.close()

    if src is None:
        raise SystemExit("no video recorded")
    dst = RAW / "workflow-vertical.webm"
    shutil.copy2(src, dst)
    print(dst)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
