# -*- coding: utf-8 -*-
"""列出详情页所有文本块（页面坐标），用于挑 8 个镜头的锚点。"""
from __future__ import annotations

import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
EXE = Path(r"C:\Users\zhazha\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe")
URL = "http://120.78.1.49:8090/"


def token() -> str:
    for line in (ROOT / "backend/.env").read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.strip().startswith("ACCESS_TOKEN="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("ACCESS_TOKEN not found")


def main() -> int:
    tok = token()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=str(EXE))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080})
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2000)
        page.evaluate("document.documentElement.style.zoom = '2';")
        page.wait_for_timeout(600)
        page.get_by_text("wk48-editorial-sample", exact=True).first.click()
        page.wait_for_timeout(2000)
        rows = page.evaluate(
            """() => {
              const out = [];
              for (const e of document.querySelectorAll('body *')) {
                if (e.children.length) continue;
                const t = (e.textContent || '').trim();
                if (!t || t.length > 90) continue;
                const r = e.getBoundingClientRect();
                if (r.width < 30 || r.height < 12) continue;
                out.push({t, x: Math.round(r.x), y: Math.round(r.y + window.scrollY), w: Math.round(r.width), h: Math.round(r.height)});
              }
              return out.sort((a,b) => a.y - b.y);
            }"""
        )
        out = ROOT / "motion-lab/workflow-demo/probe/detail-texts.json"
        out.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
        for r in rows[:120]:
            print(f"{r['y']:5d} x{r['x']:4d} w{r['w']:4d} | {r['t'][:60]}")
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
