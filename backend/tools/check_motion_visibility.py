# -*- coding: utf-8 -*-
"""组件动效可见性闸门：抽 20%/80% 两帧，比较像素变化。

为什么存在：`check_motion_variety` 只查 plan 里声明的动作，查不到“动画是不是真在动”。
本工具直接从成片抽帧做像素差分：变化太小 = 动效不明显。

用法（在 backend/ 下）:
  python -X utf8 tools/check_motion_visibility.py --video storage/renders/<pid>/final.mp4 \
    --props storage/renders/<pid>/props.json --plan storage/projects/<pid>/plan.json \
    --out storage/renders/<pid>/motion_visibility.json

阈值：changed_ratio < 1.5% 或 mean_diff < 2.0 → P1；< 0.5% 或 <0.8 → P0。
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageChops


def ffprobe_duration(video: Path) -> float:
    ff = shutil.which("ffprobe") or "ffprobe"
    out = subprocess.check_output(
        [ff, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(video)],
        text=True,
    )
    return float(out.strip())


def extract(video: Path, t: float, out: Path) -> None:
    ff = shutil.which("ffmpeg") or "ffmpeg"
    subprocess.run(
        [ff, "-y", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1", str(out)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def compare_images(a: Path, b: Path) -> tuple[float, float]:
    ia = Image.open(a).convert("L")
    ib = Image.open(b).convert("L")
    diff = ImageChops.difference(ia, ib)
    hist = diff.histogram()
    total = sum(hist) or 1
    changed = sum(hist[12:]) / total
    mean = sum(i * h for i, h in enumerate(hist)) / total
    return changed, mean


def shot_spans(props: dict, duration: float) -> list[tuple[float, float]]:
    starts = props.get("sceneStarts")
    if not starts:
        # fallback: 从 lines 累加
        starts, t = [], 0.0
        for shot in props.get("shots") or []:
            starts.append(t)
            t += sum(float(l.get("durationSec") or 0) + float(l.get("pauseAfter") or 0) for l in shot.get("lines") or [])
            t += float(shot.get("tail") or 0)
        starts.append(t)
    spans = []
    for i, start in enumerate(starts):
        end = starts[i + 1] if i + 1 < len(starts) else duration
        if end > start:
            spans.append((float(start), float(end) - float(start)))
    return spans


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="组件动效可见性闸门（像素差分）")
    ap.add_argument("--video", required=True, type=Path)
    ap.add_argument("--props", required=True, type=Path)
    ap.add_argument("--plan", type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--min-changed", type=float, default=0.015)
    ap.add_argument("--min-mean", type=float, default=2.0)
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    props = json.loads(args.props.read_text(encoding="utf-8"))
    plan = json.loads(args.plan.read_text(encoding="utf-8")) if args.plan and args.plan.exists() else {}
    duration = ffprobe_duration(args.video)
    spans = shot_spans(props, duration)
    rows, issues = [], []
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        for i, (start, dur) in enumerate(spans, start=1):
            a = td / f"s{i:02d}_a.png"
            b = td / f"s{i:02d}_b.png"
            extract(args.video, start + dur * 0.2, a)
            extract(args.video, start + dur * 0.8, b)
            changed, mean = compare_images(a, b)
            motion = []
            if i - 1 < len(plan.get("shots") or []):
                motion = plan["shots"][i - 1].get("motion") or []
            rows.append({"shot": i, "start": round(start, 2), "dur": round(dur, 2),
                         "changed": round(changed, 4), "mean": round(mean, 2), "motion": motion})
            if changed < 0.005 or mean < 0.8:
                issues.append({"severity": "P0", "shot": i, "msg": f"动效几乎不可见 changed={changed:.2%} mean={mean:.2f}"})
            elif changed < args.min_changed or mean < args.min_mean:
                issues.append({"severity": "P1", "shot": i, "msg": f"动效偏弱 changed={changed:.2%} mean={mean:.2f}"})
    result = {"video": str(args.video), "duration": round(duration, 2), "rows": rows,
              "issues": issues, "p0": sum(1 for x in issues if x["severity"] == "P0"),
              "p1": sum(1 for x in issues if x["severity"] == "P1")}
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    for r in rows:
        print(f"镜{r['shot']}: changed={r['changed']:.2%} mean={r['mean']:.2f} | {', '.join(r['motion'])}")
    for it in issues:
        print(f"[{it['severity']}] 镜{it['shot']}: {it['msg']}")
    print(f"== 结论：P0 {result['p0']} / P1 {result['p1']} → " + ("动效可见性不足，先修" if result["p0"] else ("建议加强" if result["p1"] else "通过")))
    if args.strict and result["p0"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
