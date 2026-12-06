# -*- coding: utf-8 -*-
"""P2：按“区域”录 8 段证据素材（每段一个独立 video，裁切区随素材一起写进 evidence.json）。

为什么不用一段长录屏：竖屏里整页桌面 UI 等于没设计。这里每段只录一个语义区域，
1920×1080 视口 + CSS zoom 2（等效 960 布局宽），主栏约 1080px 宽，落到 936px 面板 ≈ 0.87x，字不糊。
"""
from __future__ import annotations

import json
import shutil
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "motion-lab/workflow-demo/raw/shots"
OUT = ROOT / "remotion-engine/public/screen/projects/wk50-workflow-evidence"
META = ROOT / "motion-lab/workflow-demo/evidence-raw.json"
EXE = Path(r"C:\Users\zhazha\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe")
URL = "http://120.78.1.49:8090/"
PID = "wk48-editorial-sample"
VW, VH = 1920, 1080
ZOOM = 2
PRE = 4.2  # 录屏开头留给“加载 + 定位”的时长（秒）
DUR = 8.0  # 每段有效时长（秒）

# crop = [x, y, w, h]（视口像素）；y 为滚动到位后的视口坐标
SHOTS = [
    {"id": "01-hook-result", "page": "list", "scroll": 0, "crop": [48, 298, 1214, 700], "pan": 70},
    {"id": "02-pipeline", "page": "detail", "pageY": 120, "crop": [48, 100, 1080, 600], "pan": 60},
    {"id": "03-step-lock", "page": "detail", "pageY": 560, "crop": [48, 100, 1080, 440], "pan": 50},
    {"id": "04-waveform", "page": "detail", "pageY": 1040, "crop": [48, 100, 1080, 410], "pan": 45},
    {"id": "05-timeline", "page": "detail", "pageY": 3620, "crop": [48, 100, 1080, 470], "pan": 45},
    {"id": "06-beforeafter", "page": "detail", "pageY": 1480, "crop": [48, 100, 1080, 330], "pan": 40},
    {"id": "07-outputs", "page": "list", "scroll": 620, "crop": [48, 298, 1214, 700], "pan": 70},
    {"id": "08-recap", "page": "detail", "pageY": 4150, "crop": [48, 100, 1080, 850], "pan": 40},
]


def token() -> str:
    for line in (ROOT / "backend/.env").read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.strip().startswith("ACCESS_TOKEN="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("ACCESS_TOKEN not found")


def record(p, shot: dict, tok: str) -> Path:
    RAW.mkdir(parents=True, exist_ok=True)
    d = RAW / shot["id"]
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(
        viewport={"width": VW, "height": VH},
        record_video_dir=str(d),
        record_video_size={"width": VW, "height": VH},
    )
    ctx.add_init_script(script=f"localStorage.setItem('vw.token', {tok!r});")
    page = ctx.new_page()
    page.goto(URL, wait_until="networkidle", timeout=60000)
    page.wait_for_timeout(1800)
    page.evaluate(f"document.documentElement.style.zoom = '{ZOOM}';")
    page.wait_for_timeout(700)
    if shot["page"] == "detail":
        page.get_by_text(PID, exact=True).first.click()
        page.wait_for_timeout(1600)
        scroll_to = max(0, shot["pageY"] - shot["crop"][1])
    else:
        scroll_to = shot["scroll"]
    page.evaluate(f"window.scrollTo(0, {scroll_to});")
    page.wait_for_timeout(1200)
    page.mouse.move(shot["crop"][0] + shot["crop"][2] / 2, shot["crop"][1] + shot["crop"][3] / 2)
    # 缓慢平移，让证据“有生命”但不抢字幕
    steps = 24
    per = DUR / steps
    dy = shot["pan"] / steps
    for _ in range(steps):
        page.mouse.wheel(0, dy)
        page.wait_for_timeout(int(per * 1000))
    page.wait_for_timeout(600)
    video = page.video
    ctx.close()
    src = Path(video.path()) if video else None
    browser.close()
    if src is None:
        raise SystemExit(f"no video for {shot['id']}")
    dst = d / "raw.webm"
    shutil.copy2(src, dst)
    return dst


def main() -> int:
    tok = token()
    OUT.mkdir(parents=True, exist_ok=True)
    metas = []
    with sync_playwright() as p:
        for shot in SHOTS:
            t0 = time.time()
            src = record(p, shot, tok)
            metas.append({**shot, "raw": str(src.relative_to(ROOT))})
            print(f"{shot['id']} ok ({time.time()-t0:.1f}s)")
    META.write_text(json.dumps(metas, ensure_ascii=False, indent=1), encoding="utf-8")
    print(META)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
