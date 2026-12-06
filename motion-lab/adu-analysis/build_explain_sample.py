# -*- coding: utf-8 -*-
"""Build a 10-shot explainer sample props + mixed voice track from the TTS line wavs.

用真实工作流证据重做“5 条口播流水线”：脚本/文件/波形/时间线/渲染进度/成品网格。
"""
from __future__ import annotations

import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
PID = "wk48-explain-sample"
PROJ = ROOT / "backend/storage/projects" / PID
VOICE = ROOT / "remotion-engine/public/voice/projects" / PID
OUT = ROOT / "backend/storage/renders" / PID
FPS = 30
SR = 44100

KINDS = [
    ("tasks", "结果", "一下午，5 条"),
    ("pipeline", "拆解", "三步，每步一次"),
    ("lock", "第一步", "锁稿"),
    ("voice", "第二步", "配音"),
    ("timeline", "第三步", "剪辑"),
    ("rework", "代价", "返工最贵"),
    ("outputs", "结果", "5 条成品"),
    ("assembly", "类比", "流水线换模"),
    ("recap", "顺序", "别反"),
    ("end", "下一条", "先锁稿"),
]


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        n = w.getnframes()
        data = w.readframes(n)
        ch = w.getnchannels()
        width = w.getsampwidth()
    if width != 2:
        raise ValueError(f"only 16-bit wav supported: {path}")
    arr = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        arr = arr.reshape(-1, ch).mean(axis=1)
    return arr


def main() -> int:
    script = json.loads((PROJ / "script.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    VOICE.mkdir(parents=True, exist_ok=True)

    shots_src = script["shots"]
    if len(shots_src) != len(KINDS):
        raise SystemExit(f"expect {len(KINDS)} shots, got {len(shots_src)}")

    lead = 0.0
    shot_gap = 0.55
    line_gap = 0.32
    tail = 0.55
    cursor = 0.0
    track = [np.zeros(int(lead * SR), dtype=np.float32)]
    shots = []
    total_lines = 0

    for i, (src, (kind, kicker, title)) in enumerate(zip(shots_src, KINDS), 1):
        shot_start = cursor
        captions = []
        line_cursor = 0.0
        for j, line in enumerate(src["lines"]):
            lid = f"s{i:02d}_{j}"
            wav = VOICE / f"{lid}.wav"
            if not wav.exists():
                raise SystemExit(f"missing {wav}")
            audio = read_wav(wav)
            dur = len(audio) / SR
            if j > 0:
                gap = np.zeros(int(line_gap * SR), dtype=np.float32)
                track.append(gap)
                line_cursor += line_gap
            track.append(audio)
            captions.append(
                {
                    "text": line["text"],
                    "start": round(line_cursor, 3),
                    "dur": round(dur, 3),
                }
            )
            line_cursor += dur
            total_lines += 1
        is_last = i == len(shots_src)
        shot_dur = round(line_cursor + tail + (0 if is_last else shot_gap), 3)
        shots.append(
            {
                "id": f"x{i:02d}",
                "kind": kind,
                "kicker": kicker,
                "title": title,
                "durationSec": shot_dur,
                "captions": captions,
            }
        )
        track.append(np.zeros(int(tail * SR), dtype=np.float32))
        if not is_last:
            track.append(np.zeros(int(shot_gap * SR), dtype=np.float32))
        cursor = shot_start + shot_dur

    mix = np.concatenate(track)
    peak = float(np.max(np.abs(mix))) if len(mix) else 0.0
    if peak > 0.99:
        mix *= 0.99 / peak
    track_path = VOICE / "track.wav"
    with wave.open(str(track_path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())

    # 240 段波形峰值（0~1），供 Remotion 画柱状波形
    buckets = 240
    step = max(1, len(mix) // buckets)
    wave_peaks = []
    for k in range(buckets):
        seg = mix[k * step : (k + 1) * step]
        wave_peaks.append(round(float(np.max(np.abs(seg))) if len(seg) else 0.0, 3))

    total = len(mix) / SR
    props = {
        "title": script["title"],
        "accent": "#7CFFB2",
        "composition": "ExplainVideo",
        "voice": {"src": f"voice/projects/{PID}/track.wav", "volume": 1.0},
        "bgm": {"src": "bgm/hove.mp3", "volume": 0.12},
        "wave": wave_peaks,
        "totalSec": round(total, 3),
        "shots": shots,
    }
    out = OUT / "props.json"
    out.write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        json.dumps(
            {
                "out": str(out),
                "track": str(track_path),
                "shots": len(shots),
                "lines": total_lines,
                "seconds": round(total, 2),
                "shot_durs": [s["durationSec"] for s in shots],
            },
            ensure_ascii=False,
            indent=1,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
