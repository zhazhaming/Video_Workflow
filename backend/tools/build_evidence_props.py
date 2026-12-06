# -*- coding: utf-8 -*-
"""evidence.json -> A 路线 DataVideo props.json（整屏证据镜头）。

这是「recipe + screen.crop + copy + captions」合同的唯一入口：
一条命令把设计镜头变成可渲染 props，不再手写 600 行 JSON，也不再新写合成。

用法:
    python -X utf8 backend/tools/build_evidence_props.py \
      --project wk50-workflow-evidence \
      --evidence motion-lab/workflow-demo/evidence.json

产物:
    backend/storage/renders/<pid>/props.json   （camelCase，可直接 render_video.py）

校验（失败退出码 2）:
    - screen.src 必须存在、crop 在 0~1、start < end
    - 每一幕都必须有 copy.title；items 不超过 4 条
    - 原脚本的每一句都必须被某个镜头覆盖（不许漏句）
"""
from __future__ import annotations

import argparse
import json
import sys
import wave
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
ROOT = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.timeline_spec import TRACK_TAIL, pause_after  # noqa: E402

PUBLIC = ROOT / "remotion-engine/public"
PROJECTS = BACKEND_DIR / "storage/projects"
RENDERS = BACKEND_DIR / "storage/renders"

DEFAULT_LOOK = {"mode": "dark", "bg": "dark", "accent": "#7CFFB2"}


def wav_seconds(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def fail(msg: str) -> None:
    print(json.dumps({"error": msg}, ensure_ascii=False))
    raise SystemExit(2)


def main() -> int:
    ap = argparse.ArgumentParser(description="evidence.json -> DataVideo props")
    ap.add_argument("--project", required=True, help="输出项目 id")
    ap.add_argument("--evidence", required=True, type=Path)
    ap.add_argument("--out", type=Path, default=None)
    args = ap.parse_args()

    ev = json.loads(args.evidence.read_text(encoding="utf-8"))
    src = ev.get("source") or {}
    src_pid = src.get("script") or ""
    voice_pid = src.get("voice") or src_pid
    script_path = PROJECTS / src_pid / "script.json"
    if not script_path.exists():
        fail(f"source script not found: {script_path}")
    script = json.loads(script_path.read_text(encoding="utf-8"))
    src_shots = script.get("shots") or []

    shots_out: list[dict] = []
    covered: list[int] = []
    warnings: list[str] = []

    for shot in ev.get("shots") or []:
        copy = shot.get("copy") or {}
        screen = shot.get("screen") or {}
        if not copy.get("title"):
            fail(f"{shot.get('id')}: copy.title is required")
        if len(copy.get("items") or []) > 4:
            fail(f"{shot.get('id')}: items > 4")
        if not screen.get("src"):
            fail(f"{shot.get('id')}: screen.src is required")
        if not (PUBLIC / screen["src"]).exists():
            fail(f"{shot.get('id')}: screen.src missing on disk: {screen['src']}")
        if screen.get("srcFps") is not None and float(screen["srcFps"]) <= 0:
            fail(f"{shot.get('id')}: screen.srcFps must be > 0")
        crop = screen.get("crop") or [0, 0, 1, 1]
        if len(crop) != 4 or any(not (0 <= float(v) <= 1) for v in crop):
            fail(f"{shot.get('id')}: crop must be 4 normalized values 0~1, got {crop}")
        start = float(screen.get("start") or 0)
        end = float(screen.get("end") or 0)
        if end <= start:
            fail(f"{shot.get('id')}: screen.end must be > start")

        lines: list[dict] = []
        for si in shot.get("scriptShots") or []:
            idx = int(si) - 1
            if idx < 0 or idx >= len(src_shots):
                fail(f"{shot.get('id')}: scriptShots out of range: {si}")
            if idx in covered:
                fail(f"script shot {si} covered twice")
            covered.append(idx)
            for j, line in enumerate(src_shots[idx].get("lines") or []):
                lid = f"s{si:02d}_{j}"
                wav = PUBLIC / "voice/projects" / voice_pid / f"{lid}.wav"
                if not wav.exists():
                    fail(f"missing voice line: {wav}")
                dur = wav_seconds(wav)
                text = line.get("text") or ""
                emp = [w for w in (shot.get("emphasis") or []) if w and w in text][:4]
                lines.append(
                    {
                        "id": lid,
                        "text": text,
                        "durationSec": round(dur, 3),
                        "audio": f"voice/projects/{voice_pid}/{lid}.wav",
                        "pauseAfter": pause_after(text),
                        "emphasis": emp or None,
                    }
                )
        if not lines:
            fail(f"{shot.get('id')}: no lines")

        shots_out.append(
            {
                "year": "",
                "label": "",
                "colors": ["#0B0E14", "#161B26"],
                "lines": lines,
                "tail": TRACK_TAIL,
                "camera": "still",
                "camIntensity": 0.9,
                "enterTransition": shot.get("enter") or "dissolve",
                "grade": {"contrast": 1.02, "saturate": 1.0, "brightness": 1.0, "tintOpacity": 0.0},
                "surface": "dark",
                "visual": {
                    "kind": "screen",
                    "variant": shot.get("variant") or "hero",
                    "layout": "full",
                    "label": copy.get("kicker") or "",
                    "title": copy.get("title") or "",
                    "items": copy.get("items") or [],
                    "screen": screen,
                    "at": 0.0,
                    # 整屏证据整镜常驻；dur 只是 schema 占位（full 版式不读它）
                    "dur": 1.0,
                },
            }
        )

    missing = [i + 1 for i in range(len(src_shots)) if i not in covered]
    if missing:
        fail(f"script shots not covered: {missing}")
    if len(shots_out) < 3:
        warnings.append(f"only {len(shots_out)} shots")

    props = {
        "title": ev.get("title") or script.get("title") or args.project,
        "accent": (ev.get("look") or DEFAULT_LOOK).get("accent") or DEFAULT_LOOK["accent"],
        "composition": "DataVideo",
        "look": ev.get("look") or DEFAULT_LOOK,
        "bgm": ev.get("bgm") or None,
        "titleCard": False,
        "safeScale": 1.0,
        "motionPulse": False,
        "shots": shots_out,
    }

    out = args.out or (RENDERS / args.project / "props.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")

    total = sum(
        sum(l["durationSec"] for l in s["lines"]) + sum(l["pauseAfter"] for l in s["lines"][:-1])
        for s in shots_out
    )
    print(
        json.dumps(
            {
                "out": str(out),
                "shots": len(shots_out),
                "lines": sum(len(s["lines"]) for s in shots_out),
                "speechSec": round(total, 2),
                "warnings": warnings,
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
