# -*- coding: utf-8 -*-
"""探测详情页关键元素的视口坐标（用于定 evidence.json 的裁切区）。"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "motion-lab/workflow-demo/probe"
EXE = Path(r"C:\Users\zhazha\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe")
URL = "http://120.78.1.49:8090/"

ANCHORS = [
    "100 页文档丢给 AI",
    "AI 到底会不会 02",
    "六步视频流水线",
    "搜索 → 编排 → 找图 → 定样式 → 检查 → 直出",
    "研究主题",
    "共 8 个节点",
    "12 句配音 2 分 13 秒",
    "今天 5 条的全流程",
    "单条草稿渲染 38 秒",
    "5 条验证片 ffprobe 实测",
    "预约发布（自动上传",
    "确认，进入编排",
    "配音工具文档的约定",
    "5 个环节",
]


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
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080})
        ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2200)
        page.evaluate("document.documentElement.style.zoom = '2';")
        page.wait_for_timeout(800)

        def boxes(label: str) -> list[dict]:
            return page.evaluate(
                """(anchors) => {
                  const out = [];
                  for (const a of anchors) {
                    const els = Array.from(document.querySelectorAll('body *')).filter(
                      (e) => e.children.length === 0 && (e.textContent || '').includes(a));
                    if (!els.length) { out.push({a, found:false}); continue; }
                    const e = els[0];
                    const r = e.getBoundingClientRect();
                    // 向上找卡片容器（class 含 card / rounded / border）
                    let p = e, box = r;
                    for (let i = 0; i < 6 && p.parentElement; i++) {
                      p = p.parentElement;
                      const pr = p.getBoundingClientRect();
                      if (pr.width > r.width + 40 && pr.height > r.height + 20) { box = pr; }
                      if (pr.width > 1300) break;
                    }
                    out.push({a, found:true, text:r, box:{x:box.x,y:box.y,w:box.width,h:box.height}});
                  }
                  return out;
                }""",
                ANCHORS,
            )

        print("== scroll 0 ==")
        for b in boxes("s0"):
            print(json.dumps(b, ensure_ascii=False))

        page.get_by_text(pid, exact=True).first.click()
        page.wait_for_timeout(2200)
        for i, y in enumerate([0, 700, 1400, 2100, 2800, 3500, 4200]):
            page.evaluate(f"window.scrollTo(0, {y});")
            page.wait_for_timeout(450)
            print(f"== detail scroll {y} ==")
            for b in boxes(f"s{y}"):
                if b.get("found"):
                    print(json.dumps(b, ensure_ascii=False))
        print("scrollH", page.evaluate("document.documentElement.scrollHeight"))
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
