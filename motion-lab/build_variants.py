# -*- coding: utf-8 -*-
"""motion-lab：基于历史成片 co-20261125-1（比亚迪 427 万辆）生成 10 个动效模板变体。

每个变体：
  1) 复制历史 props（文案/画面/配音/音乐不变）；
  2) 只改逐镜 enterTransition / camera / camIntensity / overlay（动效层）；
  3) 因为转场重叠帧变化会改变镜头起点，所以逐变体重预混旁白 track.wav；
  4) 输出 props 到 motion-lab/props/<id>.json，音频到 public/voice/.../motion-lab/<id>.wav。

用法：python -X utf8 motion-lab/build_variants.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
PID = "co-20261125-1"
BASE_PROPS = ROOT / "backend/storage/renders" / PID / "props.json"
OUT = ROOT / "motion-lab"
PROPS_DIR = OUT / "props"
WORK_DIR = OUT / "props/work"
VOICE_PUBLIC = ROOT / "remotion-engine/public/voice/projects" / PID
VOICE_LAB = VOICE_PUBLIC / "motion-lab"
TRACK = VOICE_PUBLIC / "track.wav"
TRACK_BACKUP = OUT / "audio" / f"track-original-{PID}.wav"

# 9 个历史镜头的语义（用于给动效选型，不改画面内容）
SHOT_NAMES = [
    "427 万辆 / 新能源第一",
    "只赚 9400 / 顶配手机",
    "电池成本 / 起家靠电池",
    "1995 王传福创业",
    "2002 诺基亚供应商",
    "2022 停燃油车",
    "垂直整合 / 种菜砌灶",
    "研发 541 亿",
    "车尾印成就梦想",
]

# 变体定义：transitions[0] 固定 dissolve（首镜），其余 8 镜套模板
VARIANTS = [
    {
        "id": "01-whip-pan",
        "name": "甩镜位移 Whip Pan",
        "borrow": "remocn · whip-pan / gl-transitions · WhipPan",
        "transitions": ["dissolve"] + ["whip_pan"] * 8,
        "cameras": ["push", "pan_left", "pan_right", "push", "pan_left", "pan_right", "pan_left", "push", "pull"],
        "intensity": [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.9],
        "camera_per_line": {
            0: ["push", "pan_right"],
            2: ["pan_right", "pan_left"],
            5: ["pan_left", "pan_right"],
        },
    },
    {
        "id": "02-zoom-blur",
        "name": "光学变焦模糊 Zoom Blur",
        "borrow": "remocn · zoom-blur / gl-transitions · CrossZoom",
        "transitions": ["dissolve"] + ["zoom_blur"] * 8,
        "cameras": ["dolly_zoom", "push", "pull", "dolly_zoom", "push", "pull", "dolly_zoom", "push", "pull"],
        "intensity": [0.85, 1.0, 0.95, 0.85, 1.0, 0.95, 0.85, 1.0, 0.9],
    },
    {
        "id": "03-luma-wipe",
        "name": "亮度擦除 Luma Wipe",
        "borrow": "gl-transitions · LumaWipe",
        "transitions": ["dissolve"] + ["luma_wipe"] * 8,
        "cameras": ["parallax", "orbit", "parallax", "orbit", "parallax", "orbit", "parallax", "orbit", "pull"],
        "intensity": [0.9] * 8 + [0.85],
    },
    {
        "id": "04-mask-reveal",
        "name": "圆形遮罩展开 Mask Reveal",
        "borrow": "remocn · mask-reveal-up",
        "transitions": ["dissolve"] + ["mask_reveal"] * 8,
        "cameras": ["orbit", "push", "orbit", "tracking", "orbit", "push", "orbit", "tracking", "pull"],
        "intensity": [0.9, 0.95, 0.9, 0.9, 0.9, 0.95, 0.9, 0.9, 0.85],
    },
    {
        "id": "05-flip-3d",
        "name": "3D 翻页 Page Flip",
        "borrow": "remocn · page-turn / gl-transitions · InvertedPageCurl",
        "transitions": ["dissolve"] + ["flip_3d"] * 8,
        "cameras": ["tracking", "orbit", "tracking", "push", "tracking", "orbit", "tracking", "push", "pull"],
        "intensity": [0.9] * 8 + [0.85],
    },
    {
        "id": "06-glitch-split",
        "name": "RGB 故障错位 Glitch Split",
        "borrow": "gl-transitions · GlitchMemories / remocn · rgb-glitch-text",
        "transitions": ["dissolve"] + ["glitch_split"] * 8,
        "cameras": ["handheld", "punch", "handheld", "punch", "handheld", "punch", "handheld", "punch", "pull"],
        "intensity": [1.0] * 8 + [0.9],
        "camera_per_line": {0: ["handheld", "punch"], 4: ["handheld", "punch"]},
    },
    {
        "id": "07-blur-slide",
        "name": "纵向模糊推移 Blur Slide",
        "borrow": "shorts-kit · wipe-transitions",
        "transitions": ["dissolve"] + ["blur_slide"] * 8,
        "cameras": ["tilt_up", "tilt_down", "tilt_up", "tilt_down", "tilt_up", "tilt_down", "tilt_up", "tilt_down", "pull"],
        "intensity": [0.9] * 8 + [0.85],
    },
    {
        "id": "08-light-leak",
        "name": "漏光过渡 Light Leak",
        "borrow": "remocn · light-leak",
        "transitions": ["dissolve"] + ["light_leak"] * 8,
        "cameras": ["push", "pull", "push", "dolly_zoom", "pull", "push", "pull", "dolly_zoom", "push"],
        "intensity": [0.95, 0.9, 0.95, 0.85, 0.9, 0.95, 0.9, 0.85, 0.9],
    },
    {
        "id": "09-kinetic-type",
        "name": "逐词弹入 Kinetic Type",
        "borrow": "codrops-kinetic-typo · Type.js / shorts-kit 字幕卡",
        "transitions": ["dissolve"] + ["cut"] * 8,
        "cameras": ["punch"] * 8 + ["push"],
        "intensity": [1.0] * 8 + [0.9],
        "camera_per_line": {0: ["punch", "push"], 4: ["punch", "push"]},
        "overlays": {
            0: {"kind": "kinetic", "text": "427 万辆 新能源第一", "label": "KINETIC / 01"},
            2: {"kind": "kinetic", "text": "每台只赚 9400", "label": "KINETIC / 03"},
            6: {"kind": "kinetic", "text": "垂直整合 成本压住", "label": "KINETIC / 07"},
        },
    },
    {
        "id": "10-countup-punch",
        "name": "数字冲击 Count-up Punch",
        "borrow": "remotion-bits · BasicCounter / shorts-kit · beat-cut-moves",
        "transitions": ["dissolve"] + ["cut"] * 6 + ["flash", "cut"],
        "cameras": ["punch"] * 8 + ["push"],
        "intensity": [1.0] * 8 + [0.9],
        "overlays": {
            0: {"kind": "countup", "value": 427, "unit": "万辆", "label": "新能源销量 / 第一"},
            1: {"kind": "countup", "value": 9400, "unit": "元", "label": "每台车净利"},
            7: {"kind": "countup", "value": 541, "unit": "亿", "label": "一年研发投入"},
        },
    },
]


def fill_line_audio(props: dict) -> None:
    for sh in props["shots"]:
        for line in sh["lines"]:
            line["audio"] = f"voice/projects/{PID}/{line['id']}.wav"


def apply_variant(base: dict, v: dict) -> dict:
    p = json.loads(json.dumps(base))
    fill_line_audio(p)
    for i, sh in enumerate(p["shots"]):
        sh["enterTransition"] = v["transitions"][i]
        sh["camera"] = v["cameras"][i]
        sh["camIntensity"] = v["intensity"][i]
        sh["cameraPerLine"] = v.get("camera_per_line", {}).get(i)
        sh["overlay"] = (v.get("overlays") or {}).get(i)
    p["motionTemplate"] = v["id"]
    p["motionTemplateName"] = v["name"]
    return p


def premix(pid: str, props_path: Path) -> dict:
    cmd = [
        sys.executable,
        "-X",
        "utf8",
        str(BACKEND / "tools/premix_track.py"),
        "--pid",
        pid,
        "--props",
        str(props_path),
        "--out",
        str(props_path),
    ]
    res = subprocess.run(cmd, cwd=str(BACKEND), capture_output=True, text=True, encoding="utf-8")
    if res.returncode != 0:
        raise RuntimeError(f"premix failed for {props_path.name}: {res.stdout}\n{res.stderr}")
    return json.loads(res.stdout.strip().splitlines()[-1])


def main() -> int:
    if not BASE_PROPS.exists():
        raise SystemExit(f"missing base props: {BASE_PROPS}")
    base = json.loads(BASE_PROPS.read_text(encoding="utf-8"))
    for d in (PROPS_DIR, WORK_DIR, VOICE_LAB, OUT / "audio"):
        d.mkdir(parents=True, exist_ok=True)

    if TRACK.exists() and not TRACK_BACKUP.exists():
        shutil.copy2(TRACK, TRACK_BACKUP)

    manifest = []
    for v in VARIANTS:
        p = apply_variant(base, v)
        work = WORK_DIR / f"{v['id']}.json"
        work.write_text(json.dumps(p, ensure_ascii=False, indent=2), encoding="utf-8")
        info = premix(PID, work)
        shutil.copy2(TRACK, VOICE_LAB / f"{v['id']}.wav")
        p2 = json.loads(work.read_text(encoding="utf-8"))
        p2["narrationAudio"] = {
            "src": f"voice/projects/{PID}/motion-lab/{v['id']}.wav",
            "volume": 1.0,
        }
        p2["motionTemplate"] = v["id"]
        p2["motionTemplateName"] = v["name"]
        p2["motionBorrow"] = v["borrow"]
        out = PROPS_DIR / f"{v['id']}.json"
        out.write_text(json.dumps(p2, ensure_ascii=False, indent=2), encoding="utf-8")
        manifest.append(
            {
                "id": v["id"],
                "name": v["name"],
                "borrow": v["borrow"],
                "props": str(out.relative_to(ROOT)),
                "audio": f"voice/projects/{PID}/motion-lab/{v['id']}.wav",
            }
        )
        print(f"[ok] {v['id']} -> {out}")

    (OUT / "variants.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    if TRACK_BACKUP.exists():
        shutil.copy2(TRACK_BACKUP, TRACK)
    print(f"done: {len(manifest)} variants")
    return 0


if __name__ == "__main__":
    sys.exit(main())
