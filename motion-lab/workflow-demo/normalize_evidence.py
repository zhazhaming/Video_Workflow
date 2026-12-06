# -*- coding: utf-8 -*-
"""把 raw.webm 规范成 30fps mp4（裁掉预滚），并生成 evidence.json 的 screen 字段。"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "motion-lab/workflow-demo/raw/shots"
OUT = ROOT / "remotion-engine/public/screen/projects/wk50-workflow-evidence"
META = ROOT / "motion-lab/workflow-demo/evidence-raw.json"
EVID = ROOT / "motion-lab/workflow-demo/evidence.json"
PRE = 4.2
DUR = 8.0
VW, VH = 1920, 1080


def probe(path: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height,r_frame_rate,duration", "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    s = json.loads(out)["streams"][0]
    return {"w": s["width"], "h": s["height"], "fps": s["r_frame_rate"], "dur": float(s["duration"])}


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    metas = json.loads(META.read_text(encoding="utf-8"))
    screens = {}
    for m in metas:
        src = ROOT / m["raw"]
        dst = OUT / f"{m['id']}.mp4"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-ss", str(PRE), "-t", str(DUR), "-i", str(src),
             "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
             "-pix_fmt", "yuv420p", "-an", str(dst)],
            check=True,
        )
        info = probe(dst)
        x, y, w, h = m["crop"]
        screens[m["id"]] = {
            "src": f"screen/projects/wk50-workflow-evidence/{m['id']}.mp4",
            "srcW": info["w"],
            "srcH": info["h"],
            "crop": [round(x / VW, 4), round(y / VH, 4), round(w / VW, 4), round(h / VH, 4)],
            "start": 0,
            "end": round(min(DUR, info["dur"]), 2),
        }
        print(m["id"], info, screens[m["id"]]["crop"])
    EVID.write_text(json.dumps({"screens": screens}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(EVID)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
