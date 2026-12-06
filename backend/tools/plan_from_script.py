# -*- coding: utf-8 -*-
"""从 script.json 自动生成一个可渲染的 plan.json（分镜底稿）。

用途：把"写稿 → 分镜"之间的空白补上，让一条新片能在没有人工分镜的情况下跑通全链路。
它不是"好分镜"，是"合格分镜"：切点按语义、机位/转场/调色轮换、时间轴交给 gen_timeline。

规则：
  · 每镜 2 句以内，累计时长 ≤ --max-sec（默认 6.0s），只在句子边界切（不切碎一句）
  · 满 2 句 + 满 2.5s，遇到话题转折词可以收镜（与 recut_plan 同口径）
  · 机位 / 转场 / 调色按镜号轮换，避免全片一个味道
  · 有数字的镜给一张 stat 卡（值取该镜第一个"数字+单位"），其余镜靠 timeline 元素

用法：
  python -X utf8 backend/tools/plan_from_script.py --project <pid> [--out plan.json] [--json]
退出码：0 成功｜2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

BACKEND = Path(__file__).resolve().parents[1]
PROJECTS = BACKEND / "storage" / "projects"

CJK = re.compile(r"[\u4e00-\u9fff]")
NUM_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(万亿|亿|万|千|%|％|倍|美元|元|星|人|家|天|年|个|次|token/s|tokens/s|token)")
STEPS_RE = re.compile(r"先|再|然后|第一步|第二步|第三步|接着")
TOPIC_SHIFT = re.compile(r"^(接下来|再看|再说|最后|先说|所以|因此|但是|可|不过|其实|换句话说|举个例子|比如|另外|总之|回到)")
# 机位/转场/调色轮换表：避免"全片一个味道"
CAMERAS = ["push", "still", "pan_right", "pull", "pan_left", "diag_in", "tilt_up"]
TRANSITIONS = ["cut", "dissolve", "cut", "whip", "dissolve", "cut"]
GRADES = [
    {"contrast": 1.06, "saturate": 1.03, "brightness": 1.02, "tintOpacity": 0.05},
    {"contrast": 1.04, "saturate": 1.0, "brightness": 1.0, "tintOpacity": 0.06},
    {"contrast": 1.08, "saturate": 0.97, "brightness": 0.99, "tintOpacity": 0.04},
]
DEFAULT_LOOK = {
    "mode": "light", "bg": "paper", "accent": "#C8452D",
    "palette": ["#F4EFE6", "#E6DCCB"], "ink": "#1B1B22", "vignette": 0.08, "subtitleStyle": "bold",
}


def _lines(script: dict) -> list[tuple[str, str]]:
    """[(line_id, text)]，line_id 与 build_props 同规则：s<幕:02d>_<句>。"""
    out = []
    for si, shot in enumerate(script.get("shots") or [], start=1):
        for li, ln in enumerate(shot.get("lines") or []):
            if isinstance(ln, dict):
                lid = str(ln.get("id") or f"s{si:02d}_{li}")
                text = str(ln.get("text") or "")
            else:
                lid, text = f"s{si:02d}_{li}", str(ln)
            if text:
                out.append((lid, text))
    return out


def _secs(text: str, durations: dict) -> float:
    for lid, t in [(None, text)]:
        pass
    return max(0.8, len(CJK.findall(text)) / 4.5)


def build_plan(script: dict, durations: dict, max_sec: float, min_sec: float, max_lines: int) -> dict:
    items = _lines(script)
    groups: list[list[tuple[str, str]]] = []
    cur: list[tuple[str, str]] = []
    cur_dur = 0.0
    for lid, text in items:
        d = float(durations.get(lid) or 0) or _secs(text, durations)
        if cur:
            over = cur_dur + d > max_sec or len(cur) >= max_lines
            shift = len(cur) >= 2 and cur_dur >= min_sec and bool(TOPIC_SHIFT.match(text))
            if over or shift:
                groups.append(cur)
                cur, cur_dur = [], 0.0
        cur.append((lid, text))
        cur_dur += d
    if cur:
        groups.append(cur)

    shots = []
    for i, g in enumerate(groups, start=1):
        ids = [lid for lid, _ in g]
        text = "".join(t for _, t in g)
        # 选卡：按内容挑，且不跟上一镜撞（Q6）
        nums = NUM_RE.findall(text)
        if len(nums) >= 3:
            kind = "kpi"
        elif len(nums) == 2:
            kind = "versus"
        elif len(nums) == 1:
            kind = "stat"
        elif STEPS_RE.search(text):
            kind = "steps"
        elif len(g) >= 3:
            kind = "list" if False else "tasks"
        else:
            kind = "keyword"
        if shots and (shots[-1].get("plan") or {}).get("visual") and shots[-1]["plan"]["visual"].get("kind") == kind:
            kind = "keyword" if kind != "keyword" else "stat"
        visual = None
        if nums:
            val_s, unit = nums[0]
            try:
                val = float(val_s)
            except ValueError:
                val = None
            if val is not None and kind in ("stat", "kpi", "versus"):
                visual = {"kind": kind, "title": str(script.get("title") or "")[:12],
                          "value": val, "unit": unit, "at": 0.12, "dur": 2.4}
            else:
                visual = {"kind": kind, "items": [t[:6] for t in nums[:4]], "at": 0.12, "dur": 2.4}
        else:
            visual = {"kind": kind, "items": [t[:8] for t in text.split("，")][:4] or [text[:8]],
                      "at": 0.12, "dur": 2.4}
        shots.append({
            "plan": {
                "camera": CAMERAS[(i - 1) % len(CAMERAS)],
                "intensity": round(0.8 + 0.1 * (i % 3), 2),
                "transition": TRANSITIONS[(i - 1) % len(TRANSITIONS)],
                "grade": GRADES[(i - 1) % len(GRADES)],
                "overlay": None,
                "sfxMoment": "impact" if i == 1 else None,
                "atmosphere": None,
                "visual": visual,
            },
            "lines": ids,
        })

    return {
        "template": {
            "mode": "from_scratch",
            "reason": "新片无历史模板；按台词语义自动分组，画面由 timeline 元素承担",
            "reusable": ["paper-clean look", "机位/转场轮换表", "gen_timeline 元素编排"],
        },
        "firstFrameEvent": bool(groups),
        "look": DEFAULT_LOOK,
        "safeScale": 0.8,
        "kicker": None,
        "grain": 0.05,
        "header": None,
        "chapters": [],
        "surfaceSequence": [],
        "pacing": {"target": round(sum(s for s in [0]), 2)},
        "shots": shots,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="从 script.json 生成可渲染的 plan.json 底稿")
    ap.add_argument("--project", required=True)
    ap.add_argument("--script", default=None)
    ap.add_argument("--durations", default=None)
    ap.add_argument("--out", default=None, help="缺省写 <project>/plan.json")
    ap.add_argument("--max-sec", type=float, default=8.5)
    ap.add_argument("--min-sec", type=float, default=2.5)
    ap.add_argument("--max-lines", type=int, default=3)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    proj = PROJECTS / args.project
    script_path = Path(args.script) if args.script else proj / "script.json"
    if not script_path.is_file():
        print(f"[exit 2] 找不到 script：{script_path}", file=sys.stderr)
        return 2
    dur_path = Path(args.durations) if args.durations else proj / "durations.json"
    durations = json.loads(dur_path.read_text(encoding="utf-8")) if dur_path.is_file() else {}
    script = json.loads(script_path.read_text(encoding="utf-8"))

    plan = build_plan(script, durations, args.max_sec, args.min_sec, args.max_lines)
    out = Path(args.out) if args.out else proj / "plan.json"
    out.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"项目 {args.project}｜{plan['shots'] and len(plan['shots'])} 镜（{len(_lines(script))} 句）→ {out}")
    if args.json:
        print(json.dumps(plan, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
