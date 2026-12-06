# -*- coding: utf-8 -*-
"""生成 BGM 曲库索引（public/bgm/INDEX.md）。

为什么：曲库会被替换，skill 里写死曲名一定会过期（旧 warm_piano/tense_pad 早已删除）。
索引从目录和 .beats.json 现场生成，选曲先看索引。

用法：
    cd backend && python tools/bgm_index.py
退出码：0 成功 ｜ 2 目录不存在
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

ROOT = Path(__file__).resolve().parents[2]
BGM = ROOT / "remotion-engine" / "public" / "bgm"


def duration_sec(mp3: Path) -> float:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1", str(mp3)],
            capture_output=True, text=True, timeout=30,
        ).stdout
        return float(out.strip().split("=")[-1])
    except Exception:  # noqa: BLE001
        return 0.0


def main() -> int:
    if not BGM.is_dir():
        print(f"曲库不存在：{BGM}")
        return 2
    rows = []
    for mp3 in sorted(BGM.glob("*.mp3")):
        bpm = n = "-"
        bj = BGM / f"{mp3.stem}.beats.json"
        if bj.exists():
            try:
                d = json.loads(bj.read_text(encoding="utf-8"))
                bpm, n = d.get("bpm", "-"), d.get("n_beats", len(d.get("beats") or []))
            except Exception:  # noqa: BLE001
                bpm = "bad-json"
        rows.append((mp3.name, duration_sec(mp3), bpm, n, round(mp3.stat().st_size / 1e6, 1)))
    lines = [
        "# BGM 曲库索引（自动生成，勿手改）",
        "",
        "> 由 `backend/tools/bgm_index.py` 从目录 + `.beats.json` 生成；选曲前先看这张表。",
        "",
        "| 曲目 | 时长 | BPM | 拍数 | 大小 |",
        "|---|---|---|---|---|",
    ]
    for name, dur, bpm, n, mb in rows:
        lines.append(f"| `{name}` | {dur:.1f}s | {bpm} | {n} | {mb} MB |")
    lines += [
        "",
        "用法：`props.bgm = {\"src\": \"bgm/<name>.mp3\", \"volume\": 0.5~0.7, \"bpm\": <bpm>, \"beats\": [...]}`，",
        "beats 从同名 `.beats.json` 读取；非 CC 授权的曲目请自行确认版权后再发布。",
    ]
    out = BGM / "INDEX.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {out}（{len(rows)} 首）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
