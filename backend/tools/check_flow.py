# -*- coding: utf-8 -*-
"""逻辑链闸门：查「句间承接、上下文连贯」——既有闸门的真空区。

为什么存在：把句子机械切到 20 字以内的原子化写法天然像清单；完整因果句（20–28 字）更抗跳跃。
「思维跳跃/上下文不连贯」是观众中途划走的第二大原因。因果推进率（check_explain）只查「有没有因果词」，
查不了「这句是否真的承接上一句」；check_tone 的正则词表抓的是 AI 味用词。
2026-11-22 起本闸门与 check_opening / check_tone / check_explain / facts_audit
同级：科普/讲解类必过，退出码非 0 不许交付。

三类问题（LLM 判读）：
  1. jumps        句间跳跃：下一句没有承接上一句（无共同话题/指代/因果转折）
  2. ungrounded   新概念无铺垫：首次出现的名词/概念/缩写，前文没交代
  3. order_problems 顺序混乱：机制/因果步骤先后不合理（--mechanism 给出时比对）

确定性预检（零 LLM）：
  - 台词逐字重复句（警告）
  - 相邻句既无共享词块也无任何连接词（弱衔接，警告）

判定口径：high 跳跃 ≥1，或 跳跃总数 ≥2，或 新概念无铺垫 ≥2，或 顺序问题 ≥1，
或 连贯分 ≤2 → 不通过。LLM 不可用 → 不通过（重试一次后仍失败即拦，
--offline 仅调试用，只跑确定性预检）。

用法：
    python -X utf8 backend/tools/check_flow.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/check_flow.py --script ... --mechanism .../mechanism.json --out .../flow_check.json
    python -X utf8 backend/tools/check_flow.py --script ... --advisory   # 只报告，退出码恒 0
退出码：0 通过（--advisory 时恒 0）｜ 1 不通过 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

try:  # pytest / cwd=backend 下走包导入；直接执行脚本时走同目录导入
    from tools.check_explain import CAUSAL_WORDS, CONTRAST_WORDS, load_shots
    from tools.judge_client import JudgeError, chat_json
except Exception:  # noqa: BLE001
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from check_explain import CAUSAL_WORDS, CONTRAST_WORDS, load_shots
    from judge_client import JudgeError, chat_json

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.lexicon import section  # noqa: E402

_FLOW = section("flow")
# 弱衔接启发式：相邻两句之间至少要有这些「接得上」的信号之一
CONNECT_WORDS = CAUSAL_WORDS + CONTRAST_WORDS + _FLOW["connect_extra"]
RUN_RE = re.compile(_FLOW["run_pattern"])
JUMPS_HIGH_MIN = int(_FLOW["jumps_high_min"])
JUMPS_TOTAL_MIN = int(_FLOW["jumps_total_min"])
UNGROUNDED_MIN = int(_FLOW["ungrounded_min"])
ORDER_MIN = int(_FLOW["order_min"])
COHERENCE_MAX = int(_FLOW["coherence_max"])

FLOW_PROMPT = """你是严格的口播稿逻辑审稿人。下面是一支竖屏短视频的全部台词（一行一句，行首是句子 id）。
它是「一屏一句话」的口播稿：句子短是刻意设计，**不要因为句子短就判跳跃**。
判断标准只有一个：观众顺着听下去，会不会在哪一句愣住。你要找三类真实存在的问题：

1. jumps 句间跳跃：下一句没有承接上一句——没有共同话题、没有指代、没有因果/转折过渡。
   severity：high=话题突变毫无过渡；mid=生硬但能懂。
2. ungrounded 新概念无铺垫：首次出现的名词/概念/缩写，前文完全没交代，观众不知道在说什么。
3. order_problems 顺序混乱：机制/因果步骤的先后顺序不合理{mech_note}。

只报真实存在的问题，不要为凑数硬挑；没有问题就给高分。输出严格 JSON（不要 markdown）：
{{"jumps": [{{"after": "s02_1", "severity": "high", "reason": "不超过40字"}}],
 "ungrounded": [{{"line": "s03_0", "concept": "EUV", "reason": "不超过40字"}}],
 "order_problems": ["不超过40字"],
 "coherence_score": 1到5的整数（3=及格，4=连贯，5=环环相扣）}}

{mech_block}
台词：
{lines}
"""


def _runs(text: str) -> set[str]:
    return set(RUN_RE.findall(text))


def deterministic_checks(lines: list[dict]) -> list[dict]:
    """零 LLM 预检，返回警告列表。"""
    warnings: list[dict] = []
    seen: dict[str, str] = {}
    for it in lines:
        key = re.sub(r"[\s，。！？；：、,.!?:;…—]", "", it["text"])
        if key in seen:
            warnings.append({
                "line_id": it["id"], "code": "duplicate_line",
                "msg": f"与 {seen[key]} 逐字重复：{it['text'][:20]}",
                "hint": "口播稿里复读同一句通常是无话可说，改成推进或删掉",
            })
        else:
            seen[key] = it["id"]
    for a, b in zip(lines, lines[1:]):
        if _runs(a["text"]) & _runs(b["text"]):
            continue
        joined = a["text"] + b["text"]
        if any(w in joined for w in CONNECT_WORDS):
            continue
        warnings.append({
            "line_id": b["id"], "code": "weak_link",
            "msg": f"{a['id']} → {b['id']} 无共享词块也无连接词（弱衔接，供参考）",
        })
    return warnings


def judge_flow(lines: list[dict], mech: dict | None) -> dict:
    """LLM 判读；失败抛 JudgeError（由调用方决定降级/拦截）。"""
    mech_block = ""
    mech_note = "（未提供机制卡，跳过此项）"
    if mech:
        names = [str(s.get("name") or "") for s in (mech.get("steps") or []) if isinstance(s, dict)]
        if names:
            mech_note = "——机制步骤顺序应为：" + " → ".join(names)
            mech_block = "机制卡步骤（顺序参考）：\n" + "\n".join(
                f"- {n}：{str(s.get('what') or '')[:40]}"
                for n, s in zip(names, mech.get("steps") or []) if isinstance(s, dict))
    joined = "\n".join(f"{it['id']}: {it['text']}" for it in lines)
    prompt = FLOW_PROMPT.replace("{mech_note}", mech_note).replace("{mech_block}", mech_block).replace("{lines}", joined)
    return chat_json(prompt, temperature=0.2, max_tokens=6000)  # 推理模型 reasoning 开销大，给足


def evaluate(lines: list[dict], judge_result: dict | None) -> dict:
    """把 judge 结果转成 issues；judge_result=None 表示未判读。"""
    issues: list[dict] = []
    if judge_result is None:
        return issues
    jumps = [j for j in (judge_result.get("jumps") or []) if isinstance(j, dict)]
    high = [j for j in jumps if str(j.get("severity") or "").lower() == "high"]
    ungrounded = [u for u in (judge_result.get("ungrounded") or []) if isinstance(u, dict)]
    order = [o for o in (judge_result.get("order_problems") or []) if str(o).strip()]
    if len(high) >= JUMPS_HIGH_MIN:
        for j in high:
            issues.append({
                "line_id": str(j.get("after") or ""),
                "code": "flow_jump_high",
                "msg": f"句间跳跃（high）：{j.get('reason') or '话题突变无过渡'}",
                "hint": "补一句承接（指代上一句的词 / 因为-所以 / 转折），再进新话题",
            })
    if len(jumps) >= JUMPS_TOTAL_MIN:
        issues.append({
            "code": "flow_jumps_many",
            "msg": f"句间跳跃共 {len(jumps)} 处（含 mid）——观众跟不上",
            "hint": "把跳跃点改成「先接住上一句，再开新话题」",
        })
    if len(ungrounded) >= UNGROUNDED_MIN:
        for u in ungrounded:
            issues.append({
                "line_id": str(u.get("line") or ""),
                "code": "concept_ungrounded",
                "msg": f"新概念无铺垫：「{u.get('concept') or ''}」——{u.get('reason') or ''}",
                "hint": "首次出现的名词当场讲人话（定义或比方 ≤2 句），或删掉",
            })
    for o in order:
        issues.append({
            "code": "flow_order",
            "msg": f"顺序混乱：{o}",
            "hint": "机制步骤按 台阶1→台阶N 的因果顺序重排",
        })
    score = judge_result.get("coherence_score")
    try:
        score = int(score)
    except (TypeError, ValueError):
        score = 0
    if 0 < score <= COHERENCE_MAX:
        issues.append({
            "code": "coherence_low",
            "msg": f"审稿人连贯分 {score}/5（≤{COHERENCE_MAX} 不通过）",
            "hint": "整体重排：每句只做三件事之一——给新事实 / 解释上一句 / 给代价",
        })
    return issues


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="逻辑链闸门：句间承接 / 新概念铺垫 / 顺序")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--mechanism", default=None, help="mechanism.json 路径（可选，用于顺序比对）")
    ap.add_argument("--offline", action="store_true", help="跳过 LLM 判读（只跑确定性预检，调试用）")
    ap.add_argument("--advisory", action="store_true", help="只报告不拦截（退出码恒 0，供审稿人参考）")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--out", default=None, help="把结果写入指定 json 文件")
    args = ap.parse_args()

    script_path = Path(args.script)
    if not script_path.exists():
        print(f"[check_flow] 找不到脚本：{script_path}")
        return 2
    try:
        lines, title = load_shots(script_path)
    except Exception as e:  # noqa: BLE001
        print(f"[check_flow] 读取失败：{e}")
        return 2

    mech = None
    if args.mechanism:
        mech_path = Path(args.mechanism)
        if mech_path.exists():
            try:
                mech = json.loads(mech_path.read_text(encoding="utf-8-sig"))
            except Exception:  # noqa: BLE001
                mech = None

    warnings = deterministic_checks(lines)
    issues: list[dict] = []
    judge_result = None
    note = ""
    if len(lines) >= 3 and not args.offline:
        try:
            judge_result = judge_flow(lines, mech)
        except JudgeError as e:
            # 重试一次；仍失败则拦（硬闸门不许静默放行）
            try:
                judge_result = judge_flow(lines, mech)
            except JudgeError as e2:
                issues.append({
                    "code": "flow_judge_unavailable",
                    "msg": f"逻辑判读两次调用失败，不通过（{type(e2).__name__}）",
                    "hint": f"检查 backend/models.json 的默认模型；确认可用后重跑。首错：{e}",
                })
                note = str(e)
    elif args.offline:
        note = "--offline：只跑确定性预检"

    issues += evaluate(lines, judge_result)
    result = {
        "pass": not issues,
        "issues": issues,
        "warnings": warnings,
        "stats": {"lines": len(lines), "coherence_score": (judge_result or {}).get("coherence_score")},
        "script": str(script_path),
        "note": note,
        "advisory": args.advisory,
    }
    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        st = result["stats"]
        print(f"[check_flow] {title or script_path.name}（{st['lines']} 句，连贯分 {st['coherence_score'] or '—'}/5）")
        for it in issues:
            where = f"  ✗ [{it.get('line_id')}] " if it.get("line_id") else "  ✗ "
            print(f"{where}{it['msg']}  → {it['hint']}")
        for it in warnings:
            where = f"  ! [{it.get('line_id')}] " if it.get("line_id") else "  ! "
            print(f"{where}{it['msg']}")
        if note:
            print(f"  {note}")
        print("  结果：" + ("通过" if result["pass"] else "不通过"))
    if args.advisory:
        return 0
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
