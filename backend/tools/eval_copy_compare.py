# -*- coding: utf-8 -*-
"""统一测量标尺：文案对比评测（批次验证协议专用，2026-11-22 起）。

验证协议：每批次完成 → 历史 5 条视频同题对比 → 机械指标 + 盲评打分 →
无优化则二次改进 → 二次仍无效果回退该批次。本工具是那把尺子：

- 机械指标（零 LLM，可重复）：句数/字数/平均句长、数字句占比、锚定跟随率、
  因果推进率、反差句占比、实体密度、证据覆盖率（evidence 句占比）、类比句数
- 盲评模式 --old/--new：两支稿子随机匿名成 甲/乙（judge 不知道谁是新旧），
  按五维 rubric 判每维胜者 + 总评。胜负只认 judge 判断。

用法：
    python -X utf8 backend/tools/eval_copy_compare.py --script .../script.json [--json]
    python -X utf8 backend/tools/eval_copy_compare.py --old a/script.json --new b/script.v2.json \\
        --out .../eval_report.json
退出码：0 完成 ｜ 2 输入错误（评测本身不设 1——它是尺子，不是闸门）。
"""
from __future__ import annotations

import argparse
import json
import random
import re
import sys
from pathlib import Path

try:  # pytest / cwd=backend 下走包导入；直接执行脚本时走同目录导入
    from tools.check_explain import (ANCHOR_WORDS, CAUSAL_WORDS, CONTRAST_WORDS,
                                     EXPLAIN_WORDS, YEAR_RE, _core, _has_any,
                                     load_shots, estimate_times)
    from tools.facts_audit import extract_numbers
    from tools.judge_client import chat_json
except Exception:  # noqa: BLE001
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from check_explain import (ANCHOR_WORDS, CAUSAL_WORDS, CONTRAST_WORDS,
                               EXPLAIN_WORDS, YEAR_RE, _core, _has_any,
                               load_shots, estimate_times)
    from facts_audit import extract_numbers
    from judge_client import chat_json

BLIND_PROMPT = """你是短视频文案评审。下面是同一选题的两版口播稿（甲/乙，匿名随机顺序）。
按五个维度判每维谁更好（甲/乙/平），再给总评。判断只基于台词本身：
- specificity 具体度（数字/案例/名词密度，空话少）
- logic 逻辑连贯（句间承接，不会听着愣住）
- spoken 口语度（像给朋友讲事）
- value 价值交付（听完能复述什么；有没有一个数字/一个类比/一句可争论的判断）
- opening 开场5秒（数字→反差→代价，有没有「看完的回报」）

输出严格 JSON（不要 markdown）：
{"specificity": "甲|乙|平", "logic": "甲|乙|平", "spoken": "甲|乙|平",
 "value": "甲|乙|平", "opening": "甲|乙|平", "overall": "甲|乙|平",
 "reason": "不超过60字，说清关键差距"}

【选题】{topic}
【甲】
{a}
【乙】
{b}
"""


def mechanical(lines: list[dict], research: dict | None) -> dict:
    n = len(lines)
    timed = estimate_times(lines)
    num_lines, anchored, causal, contrast, analogy, evidence_n = 0, 0, 0, 0, 0, 0
    entity_set: set[str] = set()
    research_text = ""
    if research:
        research_text = " ".join(
            str(nd.get(k) or "") for nd in (research.get("nodes") or []) if isinstance(nd, dict)
            for k in ("title", "what", "why"))

    for i, it in enumerate(timed):
        t = it["text"]
        bare = YEAR_RE.sub("", t)
        has_num = bool(re.search(r"\d", bare)) or bool(extract_numbers(t))
        if has_num:
            num_lines += 1
            window = "".join(x["text"] for x in timed[max(0, i - 1): i + 3])
            if _has_any(t, EXPLAIN_WORDS + ANCHOR_WORDS) or _has_any(window, EXPLAIN_WORDS + ANCHOR_WORDS):
                anchored += 1
        if _has_any(t, CAUSAL_WORDS):
            causal += 1
        if _has_any(t, CONTRAST_WORDS):
            contrast += 1
        if _has_any(t, ("比如", "例如", "打个比方", "好比", "就像")):
            analogy += 1
        if it.get("evidence"):
            evidence_n += 1
        for run in re.findall(r"[\u4e00-\u9fff]{2,6}|[A-Za-z][A-Za-z0-9]{1,}", t):
            if re.match(r"^[A-Za-z]", run) or (research_text and run in research_text):
                entity_set.add(run)

    chars = sum(len(_core(it["text"])) for it in lines)
    return {
        "lines": n, "chars": chars, "avg_len": round(chars / max(1, n), 1),
        "num_line_ratio": round(num_lines / max(1, n), 2),
        "anchor_follow_rate": round(anchored / max(1, num_lines), 2) if num_lines else None,
        "causal_rate": round(causal / max(1, n), 2),
        "contrast_rate": round(contrast / max(1, n), 2),
        "entity_density": round(len(entity_set) / max(1, n), 2),
        "analogy_lines": analogy,
        "evidence_coverage": round(evidence_n / max(1, n), 2),
    }


def blind_compare(old_lines: list[dict], new_lines: list[dict],
                  topic: str, seed: int) -> dict:
    """两版匿名盲评。返回 judge 判定 + 洗牌映射（报告里还原甲乙谁是新旧）。"""
    pair = [("old", old_lines), ("new", new_lines)]
    rng = random.Random(seed)
    rng.shuffle(pair)
    label_of = {"old": "乙", "new": "甲"} if pair[0][0] == "new" else {"old": "甲", "new": "乙"}
    a = "\n".join(it["text"] for it in pair[0][1])
    b = "\n".join(it["text"] for it in pair[1][1])
    prompt = BLIND_PROMPT.replace("{topic}", topic).replace("{a}", a).replace("{b}", b)
    raw = chat_json(prompt, temperature=0.2, max_tokens=6000)  # 推理模型 reasoning 开销大，给足
    verdict_raw = {k: str(raw.get(k) or "平") for k in
                   ("specificity", "logic", "spoken", "value", "opening", "overall")}
    # 甲乙 → 新旧
    revert = {v: k for k, v in label_of.items()}
    verdict = {k: revert.get(v, "平") for k, v in verdict_raw.items()}
    return {"verdict": verdict, "reason": str(raw.get("reason") or ""),
            "shuffle": label_of, "seed": seed}


def _load_with_research(script_path: Path):
    lines, title = load_shots(script_path)
    research = None
    rpath = script_path.parent / ("research.v2.json" if script_path.name.startswith("script.v2")
                                  else "research.json")
    if rpath.exists():
        try:
            research = json.loads(rpath.read_text(encoding="utf-8-sig"))
        except Exception:  # noqa: BLE001
            research = None
    return lines, title, research


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="文案对比评测标尺（机械指标 + 盲评）")
    ap.add_argument("--script", default=None, help="单稿模式：script.json 路径")
    ap.add_argument("--old", default=None, help="对比模式：旧稿 script.json")
    ap.add_argument("--new", default=None, help="对比模式：新稿 script.v2.json")
    ap.add_argument("--topic", default="", help="选题一句话（盲评用，缺省取旧稿 title）")
    ap.add_argument("--seed", type=int, default=7, help="盲评洗牌种子（报告可复现）")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    if bool(args.old) != bool(args.new):
        print("[eval] 对比模式需要同时给 --old 和 --new")
        return 2

    if args.old and args.new:
        old_p, new_p = Path(args.old), Path(args.new)
        if not old_p.exists() or not new_p.exists():
            print(f"[eval] 找不到输入：{old_p if not old_p.exists() else new_p}")
            return 2
        old_lines, old_title, old_r = _load_with_research(old_p)
        new_lines, new_title, new_r = _load_with_research(new_p)
        topic = args.topic or old_title or new_title
        result = {
            "mode": "compare",
            "topic": topic,
            "old": {"script": str(old_p), "metrics": mechanical(old_lines, old_r)},
            "new": {"script": str(new_p), "metrics": mechanical(new_lines, new_r)},
        }
        try:
            result["blind"] = blind_compare(old_lines, new_lines, topic, args.seed)
        except Exception as e:  # noqa: BLE001
            result["blind"] = {"error": f"{type(e).__name__}: {e}"}
        if not args.json:
            m_old, m_new = result["old"]["metrics"], result["new"]["metrics"]
            print(f"[eval] 对比：{topic}")
            keys = ("lines", "chars", "avg_len", "num_line_ratio", "anchor_follow_rate",
                    "causal_rate", "contrast_rate", "entity_density", "analogy_lines",
                    "evidence_coverage")
            print("  指标            旧稿    新稿")
            for k in keys:
                print(f"  {k:<14}  {m_old.get(k)!s:<6}  {m_new.get(k)!s:<6}")
            bl = result.get("blind") or {}
            if "verdict" in bl:
                print(f"  盲评（seed={bl.get('seed')}）："
                      + " ".join(f"{k}={v}" for k, v in bl["verdict"].items()))
                print(f"  评语：{bl.get('reason')}")
            elif "error" in bl:
                print(f"  盲评失败：{bl['error']}")
    elif args.script:
        sp = Path(args.script)
        if not sp.exists():
            print(f"[eval] 找不到输入：{sp}")
            return 2
        lines, title, research = _load_with_research(sp)
        result = {"mode": "single", "title": title, "script": str(sp),
                  "metrics": mechanical(lines, research)}
        if not args.json:
            print(f"[eval] {title}：{json.dumps(result['metrics'], ensure_ascii=False)}")
    else:
        print("[eval] 需要 --script（单稿）或 --old + --new（对比）")
        return 2

    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
