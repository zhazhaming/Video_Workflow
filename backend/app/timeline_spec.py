# -*- coding: utf-8 -*-
"""时间轴常量与停顿口径（Python 侧单一事实源）。

与 `remotion-engine/src/dv/timeline.ts` 一一对应；改这里必须同步 TS，
`backend/tests/test_timeline_spec.py` 会做跨语言比对。

之前 build_props / timeline_check / shot_timeline / check_visual_density / voice
各复制一份，数值漂移过一次（intro 66 vs 48）。现在统一从这里取。
"""
from __future__ import annotations

FPS = 30
INTRO_FRAMES = 48
TRACK_LEAD = 0.45
TRACK_TAIL = 0.4
TRACK_GAP = 0.22
TRACK_PAUSE_BONUS = 0.12
END_HOLD = 1.0

# 转场重叠帧（进入该镜）；未知转场按 dissolve
OVERLAP = {
    "whip": 11,
    "zoom": 13,
    "flash": 7,
    "cut": 3,
    "glitch": 10,
    "slide": 12,
    "dissolve": 16,
    # motion-lab 模板转场（与 remotion-engine/src/dv/timeline.ts 同步）
    "whip_pan": 12,
    "luma_wipe": 15,
    "mask_reveal": 16,
    "flip_3d": 13,
    "zoom_blur": 14,
    "glitch_split": 11,
    "blur_slide": 12,
    "light_leak": 10,
}
DEFAULT_OVERLAP = 16

SNAP_TOLERANCE = 0.35
OFFSET_SNAP_TOLERANCE = 0.45
CUT_GUARD = 0.3
MIN_SHOT_ADVANCE = 0.6
MIN_LINE_DUR = 0.3
DEFAULT_LINE_DUR = 1.5


def snap(t: float, beats: list[float], tol: float = SNAP_TOLERANCE) -> float:
    """把时间吸附到最近的拍；超出容差保持原值。"""
    if not beats:
        return t
    best, bd = t, 1e9
    for b in beats:
        d = abs(b - t)
        if d < bd:
            bd, best = d, b
    return best if bd <= tol else t


def pause_after(text: str) -> float:
    """按句尾标点给语义停顿（秒）。

    voice.py / timeline.ts 会再加 TRACK_PAUSE_BONUS；这里给的是“语义停顿”。
    """
    t = (text or "").strip()
    if not t:
        return 0.30
    if t[-1] in "？！?!":
        return 0.50
    if t[-1] == "…":
        return 0.55
    if t[-1] == "。":
        return 0.38
    if t[-1] in "，、；;,":
        return 0.20
    if t[-1].isdigit() or t[-1] == "%":
        return 0.40  # 让数字落地再走
    return 0.30


def overlap_frames(transition: str | None) -> int:
    return OVERLAP.get(str(transition or ""), DEFAULT_OVERLAP)
