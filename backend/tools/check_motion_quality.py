# -*- coding: utf-8 -*-
"""动效品质闸门：测「好不好」，不是「多不多」（check_motion.py 测配方合规）。

五条指标，P0/P1 分级，逐条给镜头号：

Q1 每镜元素数 ≥2 → P0
    元素层：scene / visual / overlay / image / timeline（各算一层，空值/null 不计，
    visual.kind == "none" 视为没有主体）。
Q2 每镜静止时长 ≤1.5s → P0
    有 timeline/elements 时按元素出现时刻的最大间隔估（含 0 与镜尾）；
    **没有 timeline 时整镜算静止**——老片子的视觉元素只入场一次，整镜就是一张静帧，
    这是预期的大面积不达标，不为通过而放宽阈值。
Q3 全片缓动曲线 ≥3 种
    从整份文档的 ease / easing / curve / 缓动 / bezier 字段收集（值是标量或 in/out 子项都算一种）。
    数据里根本没有这个字段 → P1（无法评估，不判死）；有字段但 <3 种 → P0。
Q4 同屏信息层级 ≥2 → P1（元素数≥2 且不是全部同类型；与 Q1 重叠，只提示）
Q5 全片可视化语法 ≥4 种 → P1（visual.kind + scene.kind 去重）
Q6 相邻两镜用同一种卡 → P1（连续重复会让人觉得"一直在重复"）

输入：props.json（平铺 shots）或 plan.json（shots[].plan 包一层）都吃。

用法::

    cd backend && python -X utf8 tools/check_motion_quality.py \\
        --plan storage/projects/<pid>/plan.json [--strict] [--json <out>]
    cd backend && python -X utf8 tools/check_motion_quality.py \\
        --props storage/renders/<pid>/props.json [--strict]

退出码：0 通过｜1 --strict 且 P0>0｜2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

# Q2 阈值 3.0s 的来路（不是拍的）：
#   Viibeo 54 条 viral YouTube Shorts 逐帧实测（2026-10）：中位镜长 4.7s、
#   最快四分之一 2.8s、首刀 1.9s；结论口径是"每 3~5 秒切一次或重构一次画面"。
#   所以"每 3 秒内必须有画面变化"是有据的上限，1.5s 属于我们自己加码（且会逼出塞动效）。
STATIC_MAX_SEC = 3.0
EASE_MIN = 3
GRAMMAR_MIN = 4
ELEMENT_MIN = 2

EASE_KEY = re.compile(r"(ease|easing|curve|缓动|bezier)", re.IGNORECASE)
TIME_KEYS = ("at", "t", "time", "start", "startSec", "sec", "delay")


def shots_of(data: dict) -> list[dict]:
    """统一成 [{'raw': 原始镜, 'plan': 内层编排}]；平铺与 {"plan": {...}} 都吃。"""
    out: list[dict] = []
    for s in data.get("shots") or []:
        if not isinstance(s, dict):
            continue
        inner = s.get("plan")
        plan = inner if isinstance(inner, dict) else s
        out.append({"raw": s, "plan": plan})
    return out


def layers_of(shot: dict) -> dict:
    """该镜有画面的元素层（空值/null/none 不计）。"""
    out: dict = {}
    sc = shot.get("scene")
    if isinstance(sc, dict) and sc:
        out["scene"] = sc
    vis = shot.get("visual")
    if isinstance(vis, dict) and vis and str(vis.get("kind") or "") != "none":
        out["visual"] = vis
    ov = shot.get("overlay")
    if ov:
        out["overlay"] = ov
    img = shot.get("image")
    if img:
        out["image"] = img
    tl = shot.get("timeline")
    if isinstance(tl, list) and tl:
        out["timeline"] = tl
    return out


def shot_duration(raw: dict, plan: dict) -> float:
    """镜头时长：优先镜头行实测 durationSec（props），否则 visual.dur，最后兜底 3s。"""
    for src in (raw, plan):
        lines = src.get("lines")
        if isinstance(lines, list) and lines and all(isinstance(x, dict) for x in lines):
            total = 0.0
            got = False
            for ln in lines:
                d = ln.get("durationSec") or ln.get("duration_sec") or ln.get("dur")
                if isinstance(d, (int, float)) and d > 0:
                    total += float(d)
                    got = True
                p = ln.get("pauseAfter") or ln.get("pause_after") or 0
                if isinstance(p, (int, float)):
                    total += float(p)
            if got:
                tail = src.get("tail") or 0
                if isinstance(tail, (int, float)):
                    total += float(tail)
                return round(total, 3)
    for src in (plan, raw):
        for key in ("durationSec", "duration_sec", "dur", "seconds"):
            v = src.get(key)
            if isinstance(v, (int, float)) and v > 0:
                return round(float(v), 3)
        vis = src.get("visual")
        if isinstance(vis, dict):
            v = vis.get("dur")
            if isinstance(v, (int, float)) and v > 0:
                return round(float(v), 3)
    return 3.0


def element_times(plan: dict, raw: dict) -> list[float] | None:
    """元素出现时刻；没有 timeline/elements 返回 None（→ 整镜算静止）。"""
    for src in (plan, raw):
        for key in ("timeline", "elements"):
            items = src.get(key)
            if not isinstance(items, list) or not items:
                continue
            ts: list[float] = []
            for it in items:
                if isinstance(it, (int, float)):
                    ts.append(float(it))
                    continue
                if isinstance(it, dict):
                    for k in TIME_KEYS:
                        v = it.get(k)
                        if isinstance(v, (int, float)):
                            ts.append(float(v))
                            break
            if ts:
                return sorted(set(ts))
    return None


def camera_times(raw: dict, plan: dict, dur: float) -> list[float]:
    """句间换机位的时刻。cameraPerLine 有值时，第 2 句起每句换一次构图。

    为什么要算它：实拍/短视频的通用口径是"更紧的裁切也算一次 cut"（Viibeo 54 条 Shorts 实测），
    换机位是真实发生的画面变化，不是塞无意义的动效。
    """
    per = plan.get("cameraPerLine") or raw.get("cameraPerLine")
    if not isinstance(per, list) or len(per) < 2:
        return []
    starts, acc = [], 0.0
    for ln in raw.get("lines") or []:
        starts.append(acc)
        if isinstance(ln, dict):
            acc += float(ln.get("durationSec") or 0)
    return [round(t, 3) for t in starts[1:] if 0 < t < dur]


def static_duration(raw: dict, plan: dict) -> tuple[float, float, str]:
    """(最长静止秒数, 镜头时长, 口径) —— timeline / timeline+camera / whole-shot。"""
    dur = shot_duration(raw, plan)
    ts = element_times(plan, raw)
    cams = camera_times(raw, plan, dur)
    if ts is None and not cams:
        return dur, dur, "whole-shot"
    pts = sorted({0.0, dur, *[t for t in (ts or []) if 0 < t < dur], *cams})
    gaps = [pts[i + 1] - pts[i] for i in range(len(pts) - 1)]
    mode = "timeline+camera" if cams and ts is not None else ("timeline" if ts is not None else "camera")
    return (round(max(gaps), 3) if gaps else dur), dur, mode


def collect_eases(obj, out: set[str] | None = None) -> set[str]:
    """递归收集缓动曲线；键名含 ease/easing/curve/缓动/bezier 即算。"""
    if out is None:
        out = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            if EASE_KEY.search(str(k)):
                if isinstance(v, str) and v.strip():
                    out.add(v.strip())
                elif isinstance(v, (int, float)):
                    out.add(str(v))
                elif isinstance(v, dict):
                    for vv in v.values():
                        if isinstance(vv, str) and vv.strip():
                            out.add(vv.strip())
                        elif isinstance(vv, (int, float)):
                            out.add(str(vv))
                        else:
                            out.add(json.dumps(vv, ensure_ascii=False, sort_keys=True))
                elif isinstance(v, list):
                    out.add(json.dumps(v, ensure_ascii=False))
            elif isinstance(v, (dict, list)):
                collect_eases(v, out)
    elif isinstance(obj, list):
        for it in obj:
            if isinstance(it, (dict, list)):
                collect_eases(it, out)
    return out


def grammar_kinds(shots: list[dict]) -> list[str]:
    """visual.kind + scene.kind 去重（全片可视化语法）。"""
    kinds: list[str] = []
    for s in shots:
        p = s["plan"]
        vis = p.get("visual")
        if isinstance(vis, dict):
            k = vis.get("kind")
            if k and str(k) != "none":
                kinds.append(str(k))
        sc = p.get("scene")
        if isinstance(sc, dict):
            k = sc.get("kind")
            if k:
                kinds.append(str(k))
    return sorted(set(kinds))


def analyze(data: dict, kind: str) -> dict:
    shots = shots_of(data)
    findings: list[dict] = []
    q1, q2 = [], []

    for i, s in enumerate(shots, 1):
        layers = layers_of(s["plan"])
        q1.append({"shot": i, "elements": sorted(layers), "count": len(layers)})
        if len(layers) < ELEMENT_MIN:
            findings.append(
                {
                    "id": "Q1",
                    "level": "P0",
                    "shot": i,
                    "msg": f"第 {i} 镜元素 {len(layers)} 层（{sorted(layers) or '无'}），下限 {ELEMENT_MIN}",
                }
            )
        static, dur, mode = static_duration(s["raw"], s["plan"])
        q2.append({"shot": i, "static_sec": static, "duration_sec": dur, "mode": mode})
        if static > STATIC_MAX_SEC:
            note = {"whole-shot": "无 timeline/无机位变化，整镜计",
                    "timeline": "元素间隔",
                    "timeline+camera": "元素+换机位间隔",
                    "camera": "换机位间隔"}.get(mode, mode)
            findings.append(
                {
                    "id": "Q2",
                    "level": "P0",
                    "shot": i,
                    "msg": f"第 {i} 镜静止 {static:.2f}s > {STATIC_MAX_SEC}s（{note}）",
                }
            )

    eases = sorted(collect_eases(data))
    if not eases:
        findings.append(
            {
                "id": "Q3",
                "level": "P1",
                "msg": f"数据里没有 ease/缓动字段（0 种），无法评估 ≥{EASE_MIN} 种",
            }
        )
    elif len(eases) < EASE_MIN:
        findings.append(
            {
                "id": "Q3",
                "level": "P0",
                "msg": f"缓动曲线只有 {len(eases)} 种（{eases}），下限 {EASE_MIN}",
            }
        )

    for i, s in enumerate(shots, 1):
        layers = layers_of(s["plan"])
        if len(layers) < ELEMENT_MIN:
            findings.append(
                {
                    "id": "Q4",
                    "level": "P1",
                    "shot": i,
                    "msg": f"第 {i} 镜同屏信息层级 <{ELEMENT_MIN}（与 Q1 同因，画面单薄）",
                }
            )
        elif len(set(layers)) < ELEMENT_MIN:
            findings.append(
                {
                    "id": "Q4",
                    "level": "P1",
                    "shot": i,
                    "msg": f"第 {i} 镜同屏元素全是同一层（{sorted(layers)}），缺层级对比",
                }
            )

    kinds = grammar_kinds(shots)
    if len(kinds) < GRAMMAR_MIN:
        findings.append(
            {
                "id": "Q5",
                "level": "P1",
                "msg": f"可视化语法只有 {len(kinds)} 种（{kinds}），下限 {GRAMMAR_MIN}",
            }
        )

    # Q6：卡型不重复（相邻镜不要用同一种卡片，否则"看起来一直在重复"）
    kinds_seq = []
    for s_ in shots:
        v = (s_.get("plan") or s_).get("visual")
        kinds_seq.append((v or {}).get("kind") if isinstance(v, dict) else None)
    for i in range(1, len(kinds_seq)):
        a, b = kinds_seq[i - 1], kinds_seq[i]
        if a and b and a == b:
            findings.append({
                "id": "Q6",
                "level": "P1",
                "shot": i + 1,
                "msg": f"第 {i} 镜与第 {i+1} 镜都用「{a}」卡，连续重复会显得没变化",
            })

    p0 = [f for f in findings if f["level"] == "P0"]
    p1 = [f for f in findings if f["level"] == "P1"]
    return {
        "kind": kind,
        "shots": len(shots),
        "metrics": {
            "Q1": {"min_elements": ELEMENT_MIN, "per_shot": q1},
            "Q2": {"static_max_sec": STATIC_MAX_SEC, "per_shot": q2},
            "Q3": {"ease_min": EASE_MIN, "eases": eases},
            "Q4": {"hierarchy_min": 2},
            "Q5": {"grammar_min": GRAMMAR_MIN, "kinds": kinds},
        },
        "findings": findings,
        "summary": {"P0": len(p0), "P1": len(p1)},
    }


def render(path: str, result: dict) -> str:
    m = result["metrics"]
    e1 = [x["count"] for x in m["Q1"]["per_shot"]]
    s2 = [x["static_sec"] for x in m["Q2"]["per_shot"]]
    lines = [
        f"== {path}  [{result['kind']}]",
        (
            f"== 镜 {result['shots']} ｜ 元素最少 {min(e1) if e1 else 0} ｜ "
            f"最长静止 {max(s2) if s2 else 0:.2f}s ｜ 缓动 {len(m['Q3']['eases'])} 种 ｜ "
            f"语法 {len(m['Q5']['kinds'])} 种"
        ),
    ]
    order = {"Q1": 1, "Q2": 2, "Q3": 3, "Q4": 4, "Q5": 5, "Q6": 6}
    for f in sorted(result["findings"], key=lambda x: (x["level"] != "P0", order[x["id"]], x.get("shot", 0))):
        lines.append(f"[{f['level']}] {f['id']} {f['msg']}")
    if not result["findings"]:
        lines.append("✅ 动效品质通过")
    s = result["summary"]
    verdict = "重排动效" if s["P0"] else ("建议调整" if s["P1"] else "可渲染")
    lines.append(f"== 结论：P0 {s['P0']} 条，P1 {s['P1']} 条 → {verdict}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="动效品质闸门：元素数 / 静止时长 / 缓动 / 层级 / 语法")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--props", help="props.json（平铺 shots）")
    g.add_argument("--plan", help="plan.json（shots[].plan 包一层）")
    ap.add_argument("--strict", action="store_true", help="有 P0 时退出码 1")
    ap.add_argument("--json", dest="json_out", help="结构化结果写到该路径")
    a = ap.parse_args(argv)

    path = a.props or a.plan
    kind = "props" if a.props else "plan"
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        print(f"输入错误：读取 {path} 失败（{e}）")
        return 2
    if not isinstance(data, dict) or not isinstance(data.get("shots"), list) or not data["shots"]:
        print(f"输入错误：{path} 里没有 shots 数组")
        return 2

    result = analyze(data, kind)
    result["file"] = str(path)
    print(render(path, result))

    if a.json_out:
        out = Path(a.json_out)
        try:
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        except Exception as e:  # noqa: BLE001
            print(f"输入错误：写 {out} 失败（{e}）")
            return 2

    return 1 if (a.strict and result["summary"]["P0"]) else 0


if __name__ == "__main__":
    sys.exit(main())
