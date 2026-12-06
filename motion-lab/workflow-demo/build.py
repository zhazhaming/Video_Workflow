# -*- coding: utf-8 -*-
"""构建 wk49-workflow-screen：竖屏浏览器录屏 + 昨天口播 + 全句字幕。"""
from __future__ import annotations

import json
import shutil
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PID = "wk49-workflow-screen"
SRC_PID = "wk48-explain-sample"
PROJ = ROOT / "backend/storage/projects" / PID
RENDERS = ROOT / "backend/storage/renders" / PID
PUBLIC = ROOT / "remotion-engine/public"
VOICE = PUBLIC / "voice/projects" / PID
SCREEN = PUBLIC / "screen/projects" / PID
RAW = ROOT / "motion-lab/workflow-demo/raw"
VIDEO_IN = RAW / "workflow-vertical.mp4"


def wav_seconds(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / w.getframerate()


def main() -> int:
    for d in (PROJ, RENDERS, VOICE, SCREEN):
        d.mkdir(parents=True, exist_ok=True)

    src_props = json.loads((ROOT / "backend/storage/renders" / SRC_PID / "props.json").read_text(encoding="utf-8"))
    src_voice = PUBLIC / "voice/projects" / SRC_PID / "track.wav"
    target = round(wav_seconds(src_voice), 3)

    # 录屏原本 51s，按配音时长轻微放慢，避免裁掉操作
    dur = float(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(VIDEO_IN)
    ]).decode().strip())
    factor = target / dur
    out_video = SCREEN / "workflow.mp4"
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(VIDEO_IN),
        "-filter:v", f"setpts={factor:.5f}*PTS,fps=30",
        "-t", f"{target:.3f}", "-an", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p",
        str(out_video),
    ], check=True)

    shutil.copy2(src_voice, VOICE / "track.wav")
    shutil.copy2(ROOT / "backend/storage/projects" / SRC_PID / "script.json", PROJ / "script.json")

    # 把 10 镜相对字幕摊平成全片绝对字幕
    captions = []
    cursor = 0.0
    for shot in src_props["shots"]:
        for c in shot.get("captions", []):
            captions.append({
                "start": round(cursor + c["start"], 3),
                "dur": round(c["dur"], 3),
                "text": c["text"],
            })
        cursor += shot["durationSec"]

    chapters = [
        {"start": 0.0, "end": 10.5, "label": "01 / 项目列表"},
        {"start": 10.5, "end": 30.0, "label": "02 / 六步流水线"},
        {"start": 30.0, "end": 45.0, "label": "03 / 检查与直出"},
        {"start": 45.0, "end": target, "label": "04 / 自动化收尾"},
    ]
    props = {
        "composition": "WorkflowScreen",
        "title": "我一天做 5 条口播的流水线",
        "kicker": "WK49 / WORKFLOW LOG",
        "video": {"src": f"screen/projects/{PID}/workflow.mp4"},
        "voice": {"src": f"voice/projects/{PID}/track.wav", "volume": 1.0},
        "bgm": {"src": "bgm/hove.mp3", "volume": 0.10},
        "playbackRate": 1,
        "captions": captions,
        "chapters": chapters,
    }
    (RENDERS / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")
    (PROJ / "screen.json").write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"target": target, "video": str(out_video), "props": str(RENDERS / "props.json"), "captions": len(captions)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
