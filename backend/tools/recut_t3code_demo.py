# -*- coding: utf-8 -*-
"""一次性重剪脚本：t3code-2026 → t3code-recut-2026（14 幕 / HUD / 章节配色 / 句级画面目标）。

为什么单独一个脚本：重剪不是"改参数"，而是把旧片的 9 幕 23 句重新切成 14 幕，
同时复用旧配音（按行拷贝 wav，不重新 TTS），所以需要一次显式的行映射。

用法:
    python -X utf8 backend/tools/recut_t3code_demo.py

产物:
    backend/storage/projects/t3code-recut-2026/{script,plan,build_config,durations}.json
    remotion-engine/public/voice/projects/t3code-recut-2026/sXX_Y.wav
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
OLD = BACKEND / "storage" / "projects" / "t3code-2026"
NEW = BACKEND / "storage" / "projects" / "t3code-recut-2026"
OLD_VOICE = BACKEND.parent / "remotion-engine" / "public" / "voice" / "projects" / "t3code-2026"
NEW_VOICE = BACKEND.parent / "remotion-engine" / "public" / "voice" / "projects" / "t3code-recut-2026"

# 旧片按顺序的 23 句（shot, line）→ 新 14 幕分组
OLD_LINES = [
    (1, 0), (1, 1), (1, 2),
    (2, 0), (2, 1), (2, 2),
    (3, 0), (3, 1), (3, 2),
    (4, 0), (4, 1), (4, 2),
    (5, 0), (5, 1), (5, 2),
    (6, 0), (6, 1),
    (7, 0), (7, 1),
    (8, 0), (8, 1),
    (9, 0), (9, 1),
]
GROUPS = [[0, 1], [2, 3], [4, 5, 6], [7, 8], [9, 10], [11, 12, 13], [14, 15], [16, 17, 18], [19, 20], [21, 22]]

SHOTS = [
    dict(scene="01", camera="push", intensity=1.0, transition="dissolve",
         visual=None, purpose="provided-evidence",
         grade={"contrast": 1.06, "saturate": 1.06, "brightness": 1.03, "tintOpacity": 0.06}),
    dict(scene="11", camera="pan_right", intensity=0.8, transition="cut",
         visual={"kind": "compare", "title": "谁发令，谁干活", "items": ["手机|发令", "电脑|干活"], "at": 0.1, "dur": 3.2},
         purpose="neutral-list",
         grade={"contrast": 1.04, "saturate": 1.0, "brightness": 1.02, "tintOpacity": 0.1}),
    dict(scene="04", camera="dolly_zoom", intensity=0.8, transition="zoom",
         visual=None, purpose="ordered-process",
         grade={"contrast": 1.05, "saturate": 1.02, "brightness": 1.02, "tintOpacity": 0.08}),
    dict(scene="03", camera="push", intensity=0.95, transition="dissolve",
         visual=None, purpose="ordered-process",
         grade={"contrast": 1.05, "saturate": 1.02, "brightness": 1.02, "tintOpacity": 0.08}),
    dict(scene="11", camera="still", intensity=0.8, transition="cut",
         visual=None, purpose="neutral-emphasis",
         grade={"contrast": 1.03, "saturate": 0.98, "brightness": 1.02, "tintOpacity": 0.12}),
    dict(scene="06", camera="dolly_zoom", intensity=0.8, transition="zoom",
         visual={"kind": "keyword", "title": "文件不出门", "items": ["代码|留在电脑", "diff|只回传"], "at": 0.1, "dur": 3.2},
         purpose="neutral-emphasis",
         grade={"contrast": 1.08, "saturate": 1.06, "brightness": 1.03, "tintOpacity": 0.04}),
    dict(scene="07", camera="push", intensity=0.9, transition="cut",
         visual=None, purpose="provided-evidence",
         grade={"contrast": 1.06, "saturate": 1.0, "brightness": 1.02, "tintOpacity": 0.1}),
    dict(scene="09", camera="pull", intensity=0.9, transition="flash",
         visual={"kind": "keyword", "title": "默认权限", "items": ["FULL ACCESS|默认全放开"], "at": 0.1, "dur": 3.2},
         purpose="neutral-emphasis",
         grade={"contrast": 1.08, "saturate": 0.82, "brightness": 0.98, "tintOpacity": 0.24}),
    dict(scene="02", camera="still", intensity=0.75, transition="dissolve",
         visual={"kind": "stat", "title": "T3 Connect 免费", "value": 3, "unit": "台机器", "at": 0.1, "dur": 3.2},
         purpose="provided-evidence",
         grade={"contrast": 1.02, "saturate": 1.0, "brightness": 1.02, "tintOpacity": 0.1}),
    dict(scene="12", camera="pull", intensity=0.9, transition="dissolve",
         visual=None, purpose="summary",
         grade={"contrast": 1.02, "saturate": 0.94, "brightness": 1.0, "tintOpacity": 0.16}),
]

CHAPTERS = [
    {"name": "遥控器", "shots": [1, 2], "surface": "light"},
    {"name": "三步机制", "shots": [3, 4, 5, 6, 7], "surface": "light"},
    {"name": "代价", "shots": [8], "surface": "dark"},
    {"name": "边界", "shots": [9], "surface": "light"},
    {"name": "判断", "shots": [10], "surface": "light"},
]


def main() -> int:
    old_script = json.loads((OLD / "script.json").read_text(encoding="utf-8"))
    old_dur = json.loads((OLD / "durations.json").read_text(encoding="utf-8"))
    old_lines = []
    for si, shot in enumerate(old_script["shots"], start=1):
        for li, line in enumerate(shot["lines"]):
            old_lines.append((f"s{si:02d}_{li}", line["text"]))

    assert len(old_lines) == 23 and sum(len(g) for g in GROUPS) == 23

    NEW.mkdir(parents=True, exist_ok=True)
    NEW_VOICE.mkdir(parents=True, exist_ok=True)
    for stale in NEW_VOICE.glob("s*.wav"):
        stale.unlink()

    script_shots, plan_shots, durations, missing = [], [], {}, []
    for ni, group in enumerate(GROUPS, start=1):
        lines = []
        for li, old_idx in enumerate(group):
            old_id, text = old_lines[old_idx]
            new_id = f"s{ni:02d}_{li}"
            src = OLD_VOICE / f"{old_id}.wav"
            if src.exists():
                shutil.copy2(src, NEW_VOICE / f"{new_id}.wav")
                durations[new_id] = old_dur[old_id]
            else:
                missing.append(old_id)
            lines.append({"text": text})
        meta = SHOTS[ni - 1]
        dark = CHAPTERS[[c for c in range(len(CHAPTERS)) if ni in CHAPTERS[c]["shots"]][0]]["surface"] == "dark"
        colors = ["#0F1218", "#1B2230"] if dark else ["#F4EFE6", "#E2D6C3"]
        script_shots.append({"year": "", "label": "", "colors": colors, "lines": lines})
        p = {
            "camera": meta["camera"],
            "intensity": meta["intensity"],
            "transition": meta["transition"],
            "grade": meta["grade"],
            "overlay": None,
            "emphasis": [],
            "purpose": meta["purpose"],
            "scene": {
                "kind": f"gen:t3code-2026:{meta['scene']}",
                "palette": colors,
                "accent": "#C8452D",
                "speed": 1.0,
            },
        }
        if meta["visual"]:
            p["visual"] = meta["visual"]
        plan_shots.append({"lines": [f"s{ni:02d}_{li}" for li in range(len(lines))], "plan": p})

    script = {
        "title": "T3 Code：手机发一句，电脑自己写代码（重剪版）",
        "shots": script_shots,
    }
    plan = {
        "template": json.loads((OLD / "plan.json").read_text(encoding="utf-8"))["template"],
        "look": json.loads((OLD / "plan.json").read_text(encoding="utf-8"))["look"],
        "safeScale": 0.8,
        "kicker": "开源项目 · 重剪版",
        "grain": 0.04,
        "header": {"series": "AI 干活", "episode": "EP.09", "tag": "#T3CODE"},
        "chapters": CHAPTERS,
        "surfaceSequence": ["light", "light", "dark", "dark", "light"],
        "pacing": "钩子（星标+遥控器）→ 机制三步（服务端/命令/diff 回传）→ 代价（常开+默认全权限）→ 边界（不卖 token/3 台）→ 判断句",
        "shots": plan_shots,
    }
    cfg = {
        "pid": "t3code-recut-2026",
        "bpm": 112.3,
        "beats_file": "remotion-engine/public/bgm/vibe_we_never.beats.json",
        "bgm_out": "vibe_we_never",
        "bgm_volume": 0.52,
        "title_card": False,
        "intro_frames": 0,
        "safe_scale": 0.8,
        "sfx": True,
    }

    (NEW / "script.json").write_text(json.dumps(script, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (NEW / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (NEW / "build_config.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (NEW / "durations.json").write_text(json.dumps(durations, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(json.dumps({
        "ok": not missing,
        "project": str(NEW),
        "shots": len(script_shots),
        "lines": len(durations),
        "duration": round(sum(durations.values()), 2),
        "missing_voice": missing,
    }, ensure_ascii=False, indent=1))
    return 0 if not missing else 1


if __name__ == "__main__":
    raise SystemExit(main())
