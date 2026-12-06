# -*- coding: utf-8 -*-
"""镜内编排提议器：给每个镜头生成 2~3 个 timeline 元素（数字滚动 / 标题落版 / 逐词）。

为什么需要它（改进计划 P1-A2 最后一公里）：
引擎已经能渲染 `shot.timeline`，但没有任何工具会**生成**它，于是所有片子的 props 里
这个字段都是空的 → 每镜仍然只有"背景 + 一张卡" → check_motion_quality 的 Q2
（最长静止 ≤1.5s）永远不过。

本工具做的是"保守的第一版提议"，不是最终审美：
  · 有数字 → 一个 count（数字逐位滚动 + 单位后缀）
  · 有 emphasis 关键词 → 一个 cascade（逐词落位）
  · 有 visual.title → 一个 mask（标题按行揭示）
  · 三样都没有 → 用台词首句前 8 字做一个 mask，保证每镜至少 2 个元素
提议只写到 sidecar `timeline.proposal.json`，**默认不改 plan.json**；
确认后可用 --apply 写回，或用 build_props.py --timeline 直接预览。

用法：
  python -X utf8 backend/tools/gen_timeline.py --project <pid>
  python -X utf8 backend/tools/gen_timeline.py --project <pid> --apply      # 写回 plan.json
  python -X utf8 backend/tools/gen_timeline.py --project <pid> --json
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

# 数字 + 单位：只认能当"开场数字"的那类（跟 facts_audit 的口径一致）
NUM_RE = re.compile(
    r"(\d+(?:\.\d+)?)\s*(万亿|亿|万|千|%|％|倍|美元|元|块|星|人|家|台|款|条|页|天|年|个月|GB|MB|[kKwW])"
)
# 一句台词里最多取 3 个关键词做 cascade
WORD_SPLIT = re.compile(r"[，。！？、；：,.!?;:\s]+")


def _lines_of_shot(shot: dict) -> list[str]:
    out = []
    for ln in shot.get("lines") or []:
        if isinstance(ln, dict) and ln.get("text"):
            out.append(str(ln["text"]))
        elif isinstance(ln, str):
            out.append(ln)
    return out


def _plan_body(shot: dict) -> dict:
    """plan.json 的镜头可能是 {"plan": {...}} 包一层，也可能是平的。"""
    body = shot.get("plan") if isinstance(shot.get("plan"), dict) else shot
    return body or {}


def _first_number(texts: list[str]) -> tuple[float, str] | None:
    for t in texts:
        m = NUM_RE.search(t)
        if m:
            raw, unit = m.group(1), m.group(2)
            try:
                val = float(raw)
            except ValueError:
                continue
            # 万/亿 这类中文量级不换算：屏幕上要显示原文的数字 + 单位
            return val, unit
    return None


def propose_for_shot(shot: dict, shot_dur: float | None = None) -> list[dict]:
    """一个镜头 → 2~3 个 timeline 元素（镜内秒）。

    shot_dur 给了就按整镜时长把元素铺开（结尾不留大段死寂）；
    没给就按默认 6 秒估。
    """
    body = _plan_body(shot)
    texts = _lines_of_shot(shot)
    items: list[dict] = []

    num = _first_number(texts)
    if num:
        val, unit = num
        items.append({
            "el": "count",
            "at": 0.15,
            "dur": 2.6,
            "ease": "softOut",
            "props": {"to": val, "suffix": f" {unit}", "size": 128},
        })

    emphasis = [str(x) for x in (body.get("emphasis") or []) if str(x).strip()]
    if emphasis:
        words: list[str] = []
        for e in emphasis[:3]:
            for w in WORD_SPLIT.split(e):
                if 2 <= len(w) <= 6:
                    words.append(w)
        words = words[:5]
        if len(words) >= 2:
            items.append({
                "el": "cascade",
                "at": 0.9,
                "dur": 2.4,
                "ease": "softOut",
                "props": {"words": words[:6], "size": 72, "accentFrom": -1},
            })

    visual = body.get("visual") or {}
    title = str(visual.get("title") or "").strip()
    if title:
        parts = [p for p in re.split(r"[\n|｜]", title) if p.strip()][:2] or [title[:10]]
        items.append({
            "el": "mask",
            "at": 2.4,
            "dur": 2.4,
            "ease": "softOut",
            "props": {"lines": parts, "size": 64, "align": "center"},
        })

    # 兜底 1：一个元素都没有 → 用台词做标题
    if not items and texts:
        seed = texts[0][:10]
        items.append({
            "el": "mask",
            "at": 1.2,
            "dur": 2.2,
            "ease": "softOut",
            "props": {"lines": [seed], "size": 56, "align": "center"},
        })

    # 兜底 2：只有 1 个元素 → 从台词里再取两个词做 cascade（不编内容，只用原话）
    if len(items) == 1 and texts:
        words: list[str] = []
        for t in texts[:2]:
            for w in WORD_SPLIT.split(t):
                if 2 <= len(w) <= 5:  # 只收 2~5 字的词块，长分句是字幕的活，不是动效的活
                    words.append(w)
        words = words[:4]
        if len(words) >= 2:
            items.append({
                "el": "cascade",
                "at": 0.9,
                "dur": 2.2,
                "ease": "snap",
                "props": {"words": words, "size": 60, "accentFrom": -1},
            })
        else:
            # 没有 2~5 字的短词块：从原话里再取一段做标题揭示（不编内容）
            tail = texts[1][:10] if len(texts) > 1 else ""
            if not tail and len(texts) == 1:
                # 只有一句时：先按标点切分句，取第二分句；再不行就取后半句
                clauses = [c for c in WORD_SPLIT.split(texts[0]) if len(c) >= 2]
                tail = clauses[1][:10] if len(clauses) > 1 else texts[0][8:20].strip()
            if tail and tail != texts[0][:10]:
                items.append({
                    "el": "mask",
                    "at": 1.2,
                    "dur": 2.0,
                    "ease": "softOut",
                    "props": {"lines": [tail], "size": 52, "align": "center"},
                })

    # 用"镜内编排"代替"频繁切镜"）。上限 8，下限 2。
    # 约每 1.1 秒一个节拍（参考片实测：卡片/高亮大约每 1~1.5 秒一次）。
    want_beats = max(3, min(8, round((shot_dur or 6.0) / 1.1)))
    # 补足节拍：从本镜台词里按分句取"真实内容"当元素（不编造、不注水）
    if want_beats > len(items):
        used = "".join(json.dumps(it, ensure_ascii=False) for it in items)
        clauses: list[str] = []
        for t in texts:
            for c in WORD_SPLIT.split(t):
                c = c.strip()
                if not c or c in used:
                    continue
                if 2 <= len(c) <= 8:
                    if c not in clauses:
                        clauses.append(c)
                elif len(c) > 8:
                    # 长分句再切两段，保证节拍够用（仍是原话，不编）
                    for cut in (c[:8], c[8:16]):
                        cut = cut.strip()
                        if 2 <= len(cut) and cut not in clauses and cut not in used:
                            clauses.append(cut)
        k = 0
        while len(items) < want_beats and k < len(clauses):
            c = clauses[k]; k += 1
            if k % 2 == 0:
                words = [w for w in WORD_SPLIT.split(c) if 2 <= len(w) <= 6][:4] or [c]
                if len(words) >= 2:
                    items.append({"el": "cascade", "at": 0.5, "dur": 1.8, "ease": "snap",
                                  "props": {"words": words, "size": 64, "accentFrom": -1}})
                else:
                    items.append({"el": "mask", "at": 0.5, "dur": 1.8, "ease": "softOut",
                                  "props": {"lines": [c], "size": 56, "align": "center"}})
            else:
                items.append({"el": "mask", "at": 0.5, "dur": 1.8, "ease": "softOut",
                              "props": {"lines": [c], "size": 56, "align": "center"}})

    # 节拍数按整镜时长定：约每 2 秒一个元素（用户 2026-12-03 要求：多元素进场，
    items = items[:want_beats]

    # 长镜补第三个节拍：只有整镜 >5 秒才补，且必须来自原话（不编内容）。
    # 6~7 秒的镜头只有两个节拍时，最长空档会超过 3 秒——那是"长且静"，不是"节奏从容"。
    if len(items) == 2 and (shot_dur or 0) > 5.0 and texts:
        tail_src = texts[-1]
        clauses = [c for c in WORD_SPLIT.split(tail_src) if 2 <= len(c) <= 10]
        extra = clauses[-1] if clauses else tail_src[8:20].strip()
        if extra and all(extra not in json.dumps(it, ensure_ascii=False) for it in items):
            items.append({
                "el": "mask",
                "at": 0.9, "dur": 1.6, "ease": "softOut",
                "props": {"lines": [extra], "size": 56, "align": "center"},
            })

    if not items:
        return []

    # 均匀铺开：n 个元素落在 D/(n+1), 2D/(n+1), … 上。
    # 这是"最长空档最小"的分法——不增加元素数量，只改位置，就能把空档压到 D/(n+1)。
    # （一镜 12 秒时全挤在前 5 秒、后 7 秒死寂，正是 PPT 感的物理来源。）
    dur_total = shot_dur if (shot_dur and shot_dur > 1.0) else 6.0
    n = len(items)
    elem_dur = round(min(2.6, max(1.0, dur_total / (n + 1) * 1.15)), 2)
    # 三条曲线轮换：全片只有 softOut 会让所有元素"一个味道"（Q3 也会判死）
    EASE_ROTATION = ("softOut", "snap", "overshoot")
    for i, it in enumerate(items):
        it["ease"] = EASE_ROTATION[i % len(EASE_ROTATION)]
        at = round(dur_total * (i + 1) / (n + 1), 2)
        it["at"] = at
        it["dur"] = elem_dur
        if at + elem_dur > dur_total:  # 元素不能越过镜尾
            it["dur"] = round(max(0.8, dur_total - at - 0.05), 2)
    return items


def main() -> int:
    ap = argparse.ArgumentParser(description="为 plan.json 的每个镜头生成 timeline 提议（sidecar，默认不改 plan）")
    ap.add_argument("--project", required=True, help="项目 id")
    ap.add_argument("--out", default=None, help="sidecar 输出路径（缺省 <project>/timeline.proposal.json）")
    ap.add_argument("--apply", action="store_true", help="写回 plan.json 的每个 shot.plan.timeline")
    ap.add_argument("--props", default=None,
                    help="已渲染的 props.json（次要来源；缺省读 renders/<pid>/props.json）")
    ap.add_argument("--durations", default=None,
                    help="实测时长 json（首选来源：按 plan 的台词 id 累加出镜长）")
    ap.add_argument("--json", action="store_true", help="把提议打印到 stdout")
    args = ap.parse_args()

    proj = PROJECTS / args.project
    plan_path = proj / "plan.json"
    script_path = proj / "script.json"
    if not plan_path.is_file():
        print(f"[exit 2] 找不到 plan.json：{plan_path}", file=sys.stderr)
        return 2
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    # 镜长优先取已渲染的 props（台词实测时长 + tail）；没有就按台词字数估
    props_path = BACKEND / "storage" / "renders" / args.project / "props.json"
    shot_durs: list[float] = []
    if getattr(args, "props", None):
        props_path = Path(args.props)

    # 首选：durations.json（台词 id → 实测秒数），按 plan 的分镜累加，不依赖已渲染的 props
    dur_path = Path(args.durations) if getattr(args, "durations", None) else (proj / "durations.json")
    if dur_path.is_file():
        try:
            _d = json.loads(dur_path.read_text(encoding="utf-8"))
            for sh in shots:
                tot = 0.0
                for x in sh.get("lines") or []:
                    lid = x if isinstance(x, str) else (x.get("id") if isinstance(x, dict) else None)
                    tot += float(_d.get(str(lid)) or 0)
                shot_durs.append(round(tot, 2) if tot > 0 else 0.0)
        except Exception:
            shot_durs = []
    if props_path.is_file():
        try:
            _p = json.loads(props_path.read_text(encoding="utf-8"))
            for sh in _p.get("shots") or []:
                d = sum(float(l.get("durationSec") or 0) for l in (sh.get("lines") or []))
                d += float(sh.get("tail") or 0)
                shot_durs.append(round(d, 2))
        except Exception:
            shot_durs = []
    script = json.loads(script_path.read_text(encoding="utf-8")) if script_path.is_file() else {}

    shots = plan.get("shots") or []
    if not shots:
        print("[exit 2] plan.json 里没有 shots", file=sys.stderr)
        return 2

    # script 的幕与 plan 的镜是多对一（plan.shots[].lines 指向台词 id），
    # 这里只按镜取台词文本：优先用 plan 里内联的 lines，没有就按 script 顺序铺。
    script_shots = script.get("shots") or []
    # plan.shots[].lines 存的是台词 id（如 s02_0），必须先经 script 解析成文本，
    # 否则会把 id 当台词印到画面上。
    # 台词 id 的规则与 build_props 一致：s<幕号:02d>_<句号>。
    # script.json 里的 line 通常只有 text、没有 id，所以按位置生成，否则 plan 里的 id 解析不到原文。
    id2text: dict[str, str] = {}
    for si, ssh in enumerate(script_shots, start=1):
        for li, ln in enumerate(ssh.get("lines") or []):
            if not isinstance(ln, dict):
                continue
            lid = str(ln.get("id") or f"s{si:02d}_{li}")
            if ln.get("text"):
                id2text[lid] = str(ln["text"])
    proposal: dict[str, list[dict]] = {}
    for i, sh in enumerate(shots, start=1):
        body = _plan_body(sh)
        text_lines = _lines_of_shot(sh)
        # 如果拿到的是 id，换成原文；换不到就丢弃（绝不把 id 印到画面上）
        text_lines = [id2text.get(t, "") for t in text_lines] or []
        text_lines = [t for t in text_lines if t]
        if not text_lines:
            # 回退：按第 i 个 script 幕取
            if i - 1 < len(script_shots):
                text_lines = _lines_of_shot(script_shots[i - 1])
        merged = dict(sh)
        merged["lines"] = [{"text": t} for t in text_lines]
        merged["plan"] = body
        shot_dur = shot_durs[i - 1] if i - 1 < len(shot_durs) else None
        items = propose_for_shot(merged, shot_dur)
        # 按镜轮换曲线组：全片至少出现 3 种缓动（同一组曲线全片复用会显得"一个味道"）
        EASE_SETS = (("softOut", "snap"), ("snap", "overshoot"), ("anticipate", "softOut"))
        for k, it in enumerate(items):
            it["ease"] = EASE_SETS[(i - 1) % len(EASE_SETS)][k % 2]
        if items:
            proposal[str(i)] = items

    out_path = Path(args.out) if args.out else proj / "timeline.proposal.json"
    out_path.write_text(json.dumps(proposal, ensure_ascii=False, indent=2), encoding="utf-8")

    long_shots = [(i + 1, d) for i, d in enumerate(shot_durs) if d and d > 7.0]
    if long_shots:
        detail = "，".join(f"#{i}={d}s" for i, d in long_shots)
        print(f"[warn] {len(long_shots)} 个镜头超过 7 秒（{detail}）："
              f"这种情况下编排再密也会显稀，建议先按 2 句一镜把镜长压到 ≤6s。", file=sys.stderr)

    counts = {k: len(v) for k, v in proposal.items()}
    print(f"项目 {args.project}｜{len(shots)} 个镜头，{len(proposal)} 个有提议")
    print("每镜元素数：" + "，".join(f"#{k}={v}" for k, v in counts.items()))
    print(f"sidecar 写入 {out_path}")

    if args.apply:
        for i, sh in enumerate(shots, start=1):
            key = str(i)
            if key not in proposal:
                continue
            body = _plan_body(sh)
            body["timeline"] = proposal[key]
            if isinstance(sh.get("plan"), dict):
                sh["plan"] = body
            else:
                sh.update(body)
        plan["shots"] = shots
        plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")
        print("[apply] 已写回 plan.json（原文件未备份，可用 git 回滚）")

    if args.json:
        print(json.dumps(proposal, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
