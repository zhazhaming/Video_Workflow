# -*- coding: utf-8 -*-
"""精确复刻 remotion-engine/src/dv/timeline.ts 的 buildDataVideoTimeline（含节拍吸附），
输出每镜在成片中的 [start,end] 秒区间，供 acceptance_frames 抽帧验收使用。

同步义务（AGENTS.md）：timeline.ts / app/services/voice.py / 本文件（与 timeline_check.py）
任何一边改动必须同步另外几边。2026-11-15 对齐当前常量并补上 titleCard=False → offset=0
（无片头卡时整轨与画面都从 0 展开，首镜即画面事件）。

用法: python tools/shot_timeline.py <props.json>
"""
import json
import sys

FPS = 30
INTRO_FRAMES = 48
TRACK_LEAD, TRACK_TAIL, TRACK_GAP, TRACK_PAUSE_BONUS = 0.45, 0.4, 0.22, 0.12
OVERLAP = {"whip": 11, "zoom": 13, "flash": 7, "cut": 3, "glitch": 10, "slide": 12, "dissolve": 16}
END_HOLD = 1.0  # durationSec 里的收尾留白（timeline.ts: offset + bodySec + 1.0）


def snap(t, beats, tol=0.35):
    if not beats:
        return t
    best, bd = t, 1e9
    for b in beats:
        d = abs(b - t)
        if d < bd:
            bd, best = d, b
    return best if bd <= tol else t


def build(props):
    """计算每镜全局秒区间（与 timeline.ts buildDataVideoTimeline 逐帧对齐）。

    返回 (shots, offset_sec, end_sec)：
    shots = [{"start","end","mid","kind"}]（全局秒，含 offset）；
    end_sec ≈ 成片总时长（offset + 末镜结束 + 1.0 收尾）。
    """
    shots = props["shots"]
    beats = (props.get("bgm") or {}).get("beats") or []

    intro_frames = 0 if props.get("titleCard") is False else INTRO_FRAMES
    # 与 timeline.ts 一致：无片头卡时 offset=0（画面与整轨配音都从 0 展开）
    offset = (
        0.0
        if intro_frames == 0
        else snap(max(2.0, max(0.0, (intro_frames - 15) / FPS)), beats, 0.45)
    )

    # 镜内布局（TRACK_LEAD 起步；句间 pauseAfter + TRACK_PAUSE_BONUS，末句不加）
    durs, unsnapped, scene_lines = [], [], []
    cursor = 0.0
    for s in shots:
        lines, t = [], TRACK_LEAD
        for i, l in enumerate(s.get("lines") or []):
            dur = max(0.3, l.get("durationSec") or 1.5)
            is_last = i == len(s["lines"]) - 1
            pause = 0 if is_last else (l.get("pauseAfter") if l.get("pauseAfter") is not None else TRACK_GAP) + TRACK_PAUSE_BONUS
            lines.append({"start": t, "dur": dur})
            t += dur + pause
        d = t + (s.get("tail") or TRACK_TAIL)
        scene_lines.append(lines)
        durs.append(d)
        unsnapped.append(cursor)
        cursor += d

    # 切镜起点：保底（不侵入上一镜）→ 吸附 → 保底后下一拍（与 timeline.ts 完全一致）
    starts = [0.0]
    for i in range(1, len(durs)):
        enter = (shots[i].get("enterTransition") or "dissolve")
        ov = (OVERLAP.get(enter) or 16) / FPS
        guard = starts[i - 1] + durs[i - 1] - ov + 0.3
        raw = max(unsnapped[i], guard, starts[i - 1] + 0.6)
        snapped = snap(raw, beats)
        if snapped < guard:
            later = next((b for b in beats if b >= guard), None)
            snapped = later if later is not None else raw
        starts.append(snapped)

    out = []
    for i, s in enumerate(shots):
        start = offset + starts[i]
        dur = durs[i]
        next_start = offset + starts[i + 1] if i + 1 < len(starts) else None
        # 本镜画面至少活到下一镜完成入场（引擎会延长 Sequence，取交集防越界）
        end = min(start + dur, next_start) if next_start is not None else start + dur
        kind = (s.get("scene") or {}).get("kind")
        out.append({
            "start": round(start, 4),
            "end": round(end, 4),
            "mid": round((start + end) / 2, 4),
            "kind": kind,
        })

    body_end = offset + starts[-1] + durs[-1]
    return out, offset, round(body_end + END_HOLD, 4)


def main(path):
    props = json.load(open(path, encoding="utf-8"))
    shots, offset, end = build(props)
    print(f"offset={offset:.2f}s  total_shots={len(shots)}")
    for i, s in enumerate(shots):
        print(f"shot{i+1:02d}  [{s['start']:7.2f} ~ {s['end']:7.2f}]s  mid={s['mid']:6.2f}  scene={s['kind']}")
    print(f"video_end~{end:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1])
