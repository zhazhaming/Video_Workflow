# -*- coding: utf-8 -*-
"""切镜语义闸门：保证「切短」是在不破坏意思的前提下做的。

为什么存在（2026-12-02 用户明确约束）：
之前踩过坑——为了让每镜变短，稿子被切成 8~12 字的碎句，分镜之间失去上下文，
观众看完不知道这条视频在讲什么、要表达什么，于是划走。
所以「每镜 ≤5 秒」只能当**兜底上限**，前提是**每个镜仍然承载一个完整意思、镜间有承接**。

本闸门只查四件可量化的事：
  B1（P0）切镜切在句中：某镜最后一句不以 。！？ 结尾 → 意思被拦腰截断
  B2（P1）镜间断链：本镜末句与下一镜首句无共享词块、且下一镜不以连接词开头
           （词面不重合不一定是断链——真正的语义跳要 check_flow 的 LLM 判读，这里只提示）
  B3（P1）长镜无节拍：单镜 >6s 且 timeline 元素 <2（时间长又没有画面变化）
  B4（P1）碎片化：连续 3 镜都是单句（容易变成"一句一跳"的电报体）

用法：
  python -X utf8 backend/tools/check_shot_boundary.py --project <pid> [--strict] [--json out.json]
  python -X utf8 backend/tools/check_shot_boundary.py --plan plan.json --script script.json
退出码：0 通过｜1 P0>0（--strict 时）｜2 输入错误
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
TERMINAL = "。！？!?"
CONNECT = re.compile(
    r"^(这|那|它|其|此|该|所以|因此|因为|但|但是|可|却|而|于是|接着|结果|也就是|换句话说|更|反而|"
    r"然后|如果|当|为了|比如|同时|不过|其实|最后|总之|现在|以前|之后|下一步|接下来|反过来)"
)
PUNCT = re.compile(r"[，。！？、；：,.!?;:\s]")

LONG_SHOT_SEC = 6.0
FRAGMENT_RUN = 3  # 连续多少镜单句算碎片化


def _text_of(ln) -> str:
    if isinstance(ln, dict):
        return str(ln.get("text") or "")
    return str(ln or "")


def _body(shot: dict) -> dict:
    return shot.get("plan") if isinstance(shot.get("plan"), dict) else shot


def _tokens(text: str) -> set[str]:
    """粗粒度词块：去掉标点后按 2 字滑窗，用于判断两句是否有共享内容。"""
    s = PUNCT.sub("", text)
    return {s[i:i + 2] for i in range(max(0, len(s) - 1))}


def _shot_seconds(shot: dict, durations: dict | None, id2text: dict[str, str]) -> float:
    """镜长：优先实测 durations（按台词 id），其次按原文估（4.5 字/秒）。"""
    durations = durations or {}
    total = 0.0
    for ln in shot.get("lines") or []:
        if isinstance(ln, dict) and ln.get("durationSec"):
            total += float(ln["durationSec"])
            continue
        lid = ln if isinstance(ln, str) else (ln.get("id") if isinstance(ln, dict) else None)
        if lid and str(lid) in durations:
            total += float(durations[str(lid)])
            continue
        text = id2text.get(str(lid), "") if lid else _text_of(ln)
        total += max(0.8, len(CJK.findall(text)) / 4.5)
    return round(total, 2)


def analyze(plan: dict, script: dict | None = None, durations: dict | None = None,
            props: dict | None = None) -> dict:
    shots = plan.get("shots") or []
    # 台词 id → 原文（script 的 line 常常没有 id，按 s<幕>_<句> 的规则生成，与 build_props 一致）
    id2text: dict[str, str] = {}
    if script:
        for si, ssh in enumerate(script.get("shots") or [], start=1):
            for li, ln in enumerate(ssh.get("lines") or []):
                lid = str((ln.get("id") if isinstance(ln, dict) else None) or f"s{si:02d}_{li}")
                t = _text_of(ln)
                if t:
                    id2text[lid] = t
    if not durations:
        durations = {}
    # 元素数优先从 props 读（timeline 走 sidecar 时 plan 里没有）
    prop_shots = (props or {}).get("shots") or []

    per_shot: list[dict] = []
    for i, sh in enumerate(shots, start=1):
        body = _body(sh)
        texts = []
        for x in sh.get("lines") or []:
            if isinstance(x, str):
                t = id2text.get(x, "")
            else:
                t = _text_of(x)
            if t:
                texts.append(t)
        dur = _shot_seconds(sh, durations, id2text)
        tl = body.get("timeline")
        elements = len(tl) if isinstance(tl, list) else 0
        if i - 1 < len(prop_shots):
            ptl = (prop_shots[i - 1] or {}).get("timeline")
            if isinstance(ptl, list) and ptl:
                elements = max(elements, len(ptl))
            elif elements == 0:
                # props 里没有 timeline，但可能有 scene/visual 层
                ps = prop_shots[i - 1] or {}
                elements = sum(1 for k in ("scene", "visual", "overlay", "image") if ps.get(k))
        per_shot.append({
            "shot": i,
            "texts": texts,
            "duration": dur,
            "elements": elements,
        })

    p0, p1 = [], []

    # B1 切镜切在句中
    for s in per_shot:
        if not s["texts"]:
            continue
        if not s["texts"][-1].rstrip().endswith(tuple(TERMINAL)):
            p0.append({
                "code": "B1", "shot": s["shot"],
                "msg": f"第 {s['shot']} 镜最后一句不以句末标点结尾，意思被截断：{s['texts'][-1][:24]}",
            })

    # B2 镜间断链
    for a, b in zip(per_shot, per_shot[1:]):
        if not a["texts"] or not b["texts"]:
            continue
        last, first = a["texts"][-1], b["texts"][0]
        shared = _tokens(last) & _tokens(first)
        if shared or CONNECT.match(first.strip()):
            continue
        p1.append({
            "code": "B2", "shot": b["shot"],
            "msg": f"第 {a['shot']} 镜 → 第 {b['shot']} 镜断链："
                   f"「{last[-12:]}」与「{first[:12]}」无共享词、下一镜也不以连接词开头",
        })

    # B3 长镜无节拍
    for s in per_shot:
        if s["duration"] > LONG_SHOT_SEC and s["elements"] < 2:
            p1.append({
                "code": "B3", "shot": s["shot"],
                "msg": f"第 {s['shot']} 镜 {s['duration']}s 但只有 {s['elements']} 个画面元素（长且静）",
            })

    # B4 碎片化：连续单句镜
    run = 0
    for s in per_shot:
        if len(s["texts"]) == 1:
            run += 1
            if run == FRAGMENT_RUN:
                p1.append({
                    "code": "B4", "shot": s["shot"],
                    "msg": f"第 {s['shot'] - FRAGMENT_RUN + 1}~{s['shot']} 镜连续 {FRAGMENT_RUN} 镜都是单句，"
                           f"容易变成一句一跳的电报体",
                })
        else:
            run = 0

    return {
        "shots": len(shots),
        "p0": p0,
        "p1": p1,
        "stats": {
            "avg_shot_sec": round(sum(s["duration"] for s in per_shot) / max(1, len(per_shot)), 2),
            "max_shot_sec": max((s["duration"] for s in per_shot), default=0),
            "single_sentence_shots": sum(1 for s in per_shot if len(s["texts"]) == 1),
            "shots_without_text": sum(1 for s in per_shot if not s["texts"]),
        },
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="切镜语义闸门：切在句末 + 镜间有承接 + 长镜有节拍")
    ap.add_argument("--project", default=None, help="项目 id（自动找 plan/script/durations）")
    ap.add_argument("--plan", default=None)
    ap.add_argument("--script", default=None)
    ap.add_argument("--durations", default=None)
    ap.add_argument("--props", default=None, help="props.json（有它就从渲染口径读元素数）")
    ap.add_argument("--strict", action="store_true", help="P0>0 时退出码 1")
    ap.add_argument("--json", default=None, help="把结果写到指定 json")
    args = ap.parse_args()

    def _p(x: str | None, name: str) -> Path | None:
        if x:
            return Path(x)
        if args.project:
            return PROJECTS / args.project / name
        return None

    plan_path = _p(args.plan, "plan.json")
    if not plan_path or not plan_path.is_file():
        print(f"[exit 2] 找不到 plan：{plan_path}", file=sys.stderr)
        return 2
    plan = json.loads(plan_path.read_text(encoding="utf-8"))

    script_path = _p(args.script, "script.json")
    script = json.loads(script_path.read_text(encoding="utf-8")) if script_path and script_path.is_file() else None
    dur_path = _p(args.durations, "durations.json")
    durations = json.loads(dur_path.read_text(encoding="utf-8")) if dur_path and dur_path.is_file() else None

    props_path = _p(args.props, "props.json") if args.props else None
    props = json.loads(props_path.read_text(encoding="utf-8")) if props_path and props_path.is_file() else None
    if props_path is None and args.project:
        cand = BACKEND / "storage" / "renders" / args.project / "props.json"
        if cand.is_file():
            props = json.loads(cand.read_text(encoding="utf-8"))
    res = analyze(plan, script, durations, props)
    st = res["stats"]
    print(f"== {plan_path} ｜ {res['shots']} 镜 ｜ 平均 {st['avg_shot_sec']}s ｜ 最长 {st['max_shot_sec']}s ｜ "
          f"单句镜 {st['single_sentence_shots']}")
    for f in res["p0"]:
        print(f"[P0] {f['msg']}")
    for f in res["p1"]:
        print(f"[P1] {f['msg']}")
    verdict = "打回：切镜破坏了语义" if res["p0"] else ("建议调整" if res["p1"] else "通过")
    print(f"== 结论：P0 {len(res['p0'])} 条，P1 {len(res['p1'])} 条 → {verdict}")

    if args.json:
        out = Path(args.json)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"== 已写入 {out}")

    if args.strict and res["p0"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
