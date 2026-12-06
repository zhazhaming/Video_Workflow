# -*- coding: utf-8 -*-
"""重排分镜：把过长的镜头按"实测台词时长"切成合规短镜（改进计划 A 方案）。

为什么要它：
`plan.json` 的一个镜头可以横跨很多句台词，实测 wk49 平均 11.5 秒/镜——正好等于
"典型 AI 视频场景 12 秒"（Viibeo 54 条 viral Shorts 实测的对照值）。
而 viral Shorts 的中位镜长是 4.7 秒、最快的四分之一是 2.8 秒，第一刀落在 1.9 秒。
镜头太长时，再怎么塞动效都救不回来（见 docs/决策-镜头时长与动效密度.md）。

本工具只做一件事：**按时间重新分组台词**，不改一个字。
分组规则：
  · 累积时长 ≤ --target（默认 4.6s，取 viral 中位数 4.7 的略低值）
  · 每镜 ≤ --max-lines 句（默认 2）
  · 单句本身超过 target 的，独占一镜（切不动，交给语速/文案改）
镜头视觉的继承：
  · 原镜的 scene / visual / grade / atmosphere 留在**第一段**（保住主体）
  · 后续段沿用同一个 scene 但换运镜（`camera` 轮换），并在报告里标 needs_design，
    提示"这一段需要补自己的画面"

用法：
  python -X utf8 backend/tools/recut_plan.py --project wk49-ai-training --out-plan tmp/plan.recut.json
  python -X utf8 backend/tools/recut_plan.py --project <pid> --target 4.0 --max-lines 2 --json
退出码：0 成功｜2 输入错误
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

BACKEND = Path(__file__).resolve().parents[1]
PROJECTS = BACKEND / "storage" / "projects"

# 同场景换机位：让"同一主体"看起来有变化（Viibeo：更紧的裁切也算一次 cut）
CAMERA_ROTATION = ["still", "push", "pan_right", "pull", "pan_left", "tilt_up", "diag_in"]
# 话题切换句：这些开头通常意味着"换一层意思"，适合在那里收镜
TOPIC_SHIFT = __import__("re").compile(
    r"^(接下来|再看|再说|最后|先说|所以|因此|但是|可|不过|其实|换句话说|举个例子|比如|"
    r"第一步|第二步|第三步|另外|顺带|总之|回到)"
)
TRANSITION_ROTATION = ["cut", "dissolve", "cut", "whip", "dissolve"]


def _plan_body(shot: dict) -> dict:
    body = shot.get("plan") if isinstance(shot.get("plan"), dict) else shot
    return dict(body or {})


def _line_ids(shot: dict) -> list[str]:
    out = []
    for x in shot.get("lines") or []:
        if isinstance(x, str):
            out.append(x)
        elif isinstance(x, dict) and x.get("id"):
            out.append(str(x["id"]))
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description="按实测时长把长镜切成合规短镜（不改台词）")
    ap.add_argument("--project", required=True)
    ap.add_argument("--plan", default=None, help="输入 plan.json（缺省 <project>/plan.json）")
    ap.add_argument("--durations", default=None, help="实测时长 json（缺省 <project>/durations.json）")
    ap.add_argument("--script", default=None, help="script.json（缺省 <project>/script.json，用于判断话题切换）")
    ap.add_argument("--target", type=float, default=4.6, help="每镜目标时长（秒），默认 4.6")
    ap.add_argument("--max-lines", type=int, default=3, help="每镜最多几句，默认 3（语义优先）")
    ap.add_argument("--max-sec", type=float, default=6.5, help="单镜硬上限（秒），默认 6.5")
    ap.add_argument("--min-sec", type=float, default=2.5, help="满这么多秒才允许在话题切换处收镜")
    ap.add_argument("--by-duration", action="store_true",
                    help="退化回纯时长分组（不推荐：会把一句一镜切成电报体）")
    ap.add_argument("--out-plan", default=None, help="输出 plan 路径（缺省只打印报告）")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    proj = PROJECTS / args.project
    plan_path = Path(args.plan) if args.plan else proj / "plan.json"
    dur_path = Path(args.durations) if args.durations else proj / "durations.json"
    if not plan_path.is_file():
        print(f"[exit 2] 找不到 plan：{plan_path}", file=sys.stderr)
        return 2
    if not dur_path.is_file():
        print(f"[exit 2] 找不到实测时长：{dur_path}（先跑 tts_gen）", file=sys.stderr)
        return 2

    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    durations = json.loads(dur_path.read_text(encoding="utf-8"))
    script_path = Path(args.script) if args.script else proj / "script.json"
    script = json.loads(script_path.read_text(encoding="utf-8")) if script_path.is_file() else {}
    shots = plan.get("shots") or []
    if not shots:
        print("[exit 2] plan 里没有 shots", file=sys.stderr)
        return 2

    # 台词原文（script 的 line 常无 id，按 s<幕>_<句> 生成，与 build_props 一致）
    id2text: dict[str, str] = {}
    for si, ssh in enumerate((script.get("shots") if isinstance(script, dict) else None) or [], start=1):
        for li, ln in enumerate(ssh.get("lines") or []):
            if isinstance(ln, dict) and ln.get("text"):
                id2text[str(ln.get("id") or f"s{si:02d}_{li}")] = str(ln["text"])

    def _text_of_line(lid: str) -> str:
        return id2text.get(lid, "")

    def dur_of(lid: str) -> float:
        return float(durations.get(lid) or 0) or max(0.8, 0.0)

    new_shots: list[dict] = []
    groups: list[dict] = []  # 报告用
    for old_idx, sh in enumerate(shots, start=1):
        body = _plan_body(sh)
        ids = _line_ids(sh)
        if not ids:
            continue
        # 分组：语义优先（默认）或纯时长（--by-duration）
        buckets: list[list[str]] = []
        cur: list[str] = []
        cur_dur = 0.0

        def close() -> None:
            nonlocal cur, cur_dur
            if cur:
                buckets.append(cur)
            cur, cur_dur = [], 0.0

        for lid in ids:
            d = dur_of(lid)
            too_long = d > args.max_sec
            if cur:
                over_cap = cur_dur + d > args.max_sec
                over_lines = len(cur) >= args.max_lines
                if args.by_duration:
                    over_cap = cur_dur + d > args.target
                    over_lines = len(cur) >= args.max_lines
                # 语义断开点：满 min_sec 之后遇到"话题切换句"，可以收镜
                topic_shift = bool(TOPIC_SHIFT.match(_text_of_line(lid)))
                # 只有"已经攒够 2 句 + 满 min_sec"才允许在话题切换处收镜；
                # 一句一镜=电报体，会把上下文切碎（这是踩过的坑）
                semantic_break = (
                    (not args.by_duration) and len(cur) >= 2 and cur_dur >= args.min_sec and topic_shift
                )
                if over_cap or over_lines or semantic_break:
                    close()
            cur.append(lid)
            cur_dur += d
            if too_long:  # 单句本身超过硬上限：独占一镜（改文案才治本）
                close()
        close()

        for bi, bucket in enumerate(buckets):
            nb = dict(body)
            if bi > 0:
                # 后续段：保留场景，换机位/转场；清掉只在第一段成立的事件卡
                nb["camera"] = CAMERA_ROTATION[bi % len(CAMERA_ROTATION)]
                nb["transition"] = TRANSITION_ROTATION[bi % len(TRANSITION_ROTATION)]
                nb["visual"] = None
                nb["overlay"] = None
                nb["intensity"] = round(0.75 + 0.1 * (bi % 3), 2)
            # 句间换机位：Viibeo 54 条 viral Shorts 的实测口径里，"更紧的裁切也算一次 cut"。
            # 这不是塞动效，是不让同一构图停满整镜。
            if len(bucket) >= 2:
                nb["cameraPerLine"] = [
                    "push" if (bi % 2 == 0) else "still",
                    "pull" if (bi % 2 == 0) else "diag_in",
                ][: len(bucket)]
            new_shots.append({"plan": nb, "lines": bucket, "recut": {"from_shot": old_idx, "part": bi + 1}})
            groups.append({
                "from_shot": old_idx, "part": bi + 1, "lines": bucket,
                "dur": round(sum(dur_of(x) for x in bucket), 2),
                "needs_design": bi > 0,
            })

    old_durs = [round(sum(dur_of(x) for x in _line_ids(s)), 2) for s in shots]
    new_durs = [g["dur"] for g in groups]
    report = {
        "project": args.project,
        "target": args.target,
        "max_lines": args.max_lines,
        "shots_before": len(shots),
        "shots_after": len(new_shots),
        "avg_before": round(sum(old_durs) / max(1, len(old_durs)), 2),
        "avg_after": round(sum(new_durs) / max(1, len(new_durs)), 2),
        "max_before": max(old_durs) if old_durs else 0,
        "max_after": max(new_durs) if new_durs else 0,
        "over_target": [g for g in groups if g["dur"] > args.target + 0.3],
        "need_design": sum(1 for g in groups if g["needs_design"]),
        "groups": groups,
    }

    print(f"项目 {args.project}｜目标 {args.target}s / ≤{args.max_lines} 句")
    print(f"镜数 {report['shots_before']} → {report['shots_after']}｜"
          f"平均 {report['avg_before']}s → {report['avg_after']}s｜"
          f"最长 {report['max_before']}s → {report['max_after']}s")
    if report["need_design"]:
        print(f"[note] {report['need_design']} 段是继承场景的后续段（换机位），需要补自己的画面")
    if report["over_target"]:
        print(f"[warn] {len(report['over_target'])} 段仍超目标：单句本身太长，得改文案或提语速")

    if args.out_plan:
        out = Path(args.out_plan)
        out.parent.mkdir(parents=True, exist_ok=True)
        new_plan = dict(plan)
        new_plan["shots"] = new_shots
        out.write_text(json.dumps(new_plan, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"新 plan 写入 {out}")
        rep = out.with_suffix(".report.json")
        rep.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"报告写入 {rep}")

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
