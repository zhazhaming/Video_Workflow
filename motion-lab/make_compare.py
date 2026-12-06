# -*- coding: utf-8 -*-
"""motion-lab 对比物料：切点拼图 + 10 版转场并排对比视频。

用法：python -X utf8 motion-lab/make_compare.py
依赖：ffmpeg/ffprobe 在 PATH；Pillow。
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "motion-lab"
VIDEOS = OUT / "videos"
TMP = OUT / "videos/_compare_tmp"
START = OUT / "props/starts.json"

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
]


def font(size: int):
    for p in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()


def variants() -> list[dict]:
    data = json.loads((OUT / "variants.json").read_text(encoding="utf-8"))
    return data


def first_transition(vid: str) -> float:
    starts = json.loads(START.read_text(encoding="utf-8"))
    return float(starts[f"motion-lab/props/{vid}.json"][1])


def grab(vid: str, t: float, path: Path) -> None:
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-ss", f"{max(0.0, t):.3f}",
            "-i", str(VIDEOS / f"{vid}.mp4"), "-frames:v", "1", "-y", str(path),
        ],
        check=True,
    )


def contact_sheet(items: list[dict]) -> None:
    W, H, LABEL = 320, 568, 40
    sheet = Image.new("RGB", (W * 5, (H + LABEL) * 2), (255, 255, 255))
    for i, v in enumerate(items):
        t = first_transition(v["id"])
        if v["id"] in ("09-kinetic-type", "10-countup-punch"):
            # 这两版是硬切 + 浮层，取第一镜 2s 处展示 kinetic/countup
            stamp = 2.0
        else:
            offset = {"03-luma-wipe": 0.32, "06-glitch-split": 0.25}.get(v["id"], 0.18)
            stamp = t + offset
        tmp = TMP / f"contact-{v['id']}.png"
        grab(v["id"], stamp, tmp)
        im = Image.open(tmp).convert("RGB").resize((W, H))
        x, y = (i % 5) * W, (i // 5) * (H + LABEL)
        sheet.paste(im, (x, y + LABEL))
        d = ImageDraw.Draw(sheet)
        d.rectangle([x, y, x + W, y + LABEL], fill=(250, 250, 250))
        d.text((x + 10, y + 8), v["id"], fill=(190, 20, 40), font=font(22))
    sheet.save(VIDEOS / "_contact-sheet.jpg", quality=84)
    print("=> videos/_contact-sheet.jpg")


def compare_video(items: list[dict]) -> None:
    inputs: list[str] = []
    parts: list[str] = []
    labels: list[str] = []
    for i, v in enumerate(items):
        t = max(0.0, first_transition(v["id"]) - 0.9)
        inputs += ["-ss", f"{t:.3f}", "-t", "2.2", "-i", str(VIDEOS / f"{v['id']}.mp4")]
        parts.append(f"[{i}:v]scale=360:640,setsar=1[v{i}]")
        labels.append(f"[v{i}]")
    layout = "|".join(f"{(i % 5) * 360}_{(i // 5) * 640}" for i in range(len(items)))
    fc = ";".join(parts) + ";" + "".join(labels) + f"xstack=inputs={len(items)}:layout={layout}:fill=white[out]"
    cmd = [
        "ffmpeg", "-y", "-v", "error", *inputs,
        "-filter_complex", fc, "-map", "[out]", "-r", "30", "-t", "2.2",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", str(VIDEOS / "_compare-transitions.mp4"),
    ]
    subprocess.run(cmd, check=True)
    print("=> videos/_compare-transitions.mp4")


def main() -> int:
    TMP.mkdir(parents=True, exist_ok=True)
    items = variants()
    missing = [v["id"] for v in items if not (VIDEOS / f"{v['id']}.mp4").exists()]
    if missing:
        print(f"缺少成片：{missing}")
        return 1
    contact_sheet(items)
    compare_video(items)
    return 0


if __name__ == "__main__":
    sys.exit(main())
