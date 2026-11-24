# -*- coding: utf-8 -*-
"""审稿人 v2：按 skill rubric 评审全稿（P1）。

与词表闸门的分工：
  check_opening / check_tone / check_explain / check_flow = **测量**，抓客观下限；
  review_script = **判断**，按 `.agents/skills/video-script/references/review-rubric.md`
  打分、逐句引用、给修改指令；科普/讲解类附带「只看台词复述机制」测试。

设计原则：
  - rubric 是文件，不是代码；换 agent/换账号只换 rubric，不改 Python。
  - 每条 finding 必须逐字引用台词；引用对不上就丢弃（防止模型编句子）。
  - 只批判不改稿；改稿由写稿 agent 按 findings 完成。

用法：
    python -X utf8 backend/tools/review_script.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/review_script.py --script ... --mechanism .../mechanism.json --out .../review.json
    python -X utf8 backend/tools/review_script.py --script ... --offline   # 只跑测量，不调 LLM

退出码：0 通过 ｜ 1 需要改稿 ｜ 2 输入错误/调用失败
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))
_TOOLS = Path(__file__).resolve().parent
if str(_TOOLS) not in sys.path:
    sys.path.insert(0, str(_TOOLS))

from app.lexicon import section  # noqa: E402
from app.timeline_spec import pause_after  # noqa: E402
from check_explain import judge as retell_judge  # noqa: E402
from check_explain import load_shots  # noqa: E402
from judge_client import JudgeError, chat_json  # noqa: E402

DIMS = ("hook", "clarity", "logic", "tone", "value")
DIM_LABEL = {"hook": "开场5秒", "clarity": "讲清", "logic": "逻辑", "tone": "口语", "value": "价值"}
DEFAULT_MIN_TOTAL = 18  # 25 分制
DEFAULT_RUBRIC = (
    Path(__file__).resolve().parents[2]
    / ".agents" / "skills" / "video-script" / "references" / "review-rubric.md"
)

_OPENING = section("opening")
_SHARED = section("shared")
_EXPLAIN = section("explain")
DIGIT_RE = re.compile(r"\d")
_PUNCT_RE = re.compile(r"[，。！？；：、,.!?:;…—\s]")


def _core(text: str) -> str:
    return _PUNCT_RE.sub("", text or "")


def _has_any(text: str, words: list[str]) -> bool:
    return any(w in (text or "") for w in words)


def load_json(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except Exception:  # noqa: BLE001
        return None


def measure(lines: list[dict], target_seconds: float | None = None) -> dict:
    """客观测量：只报数字，不做好坏判断。"""
    texts = [it["text"] for it in lines]
    core_lens = [len(_core(t)) for t in texts]
    chars = sum(core_lens)
    est = sum(max(1.0, c / _EXPLAIN["estimate_chars_per_sec"]) + pause_after(t)
              for c, t in zip(core_lens, texts))
    head = texts[:3]
    over_20 = [{"line_id": it["id"], "chars": len(_core(it["text"])), "text": it["text"]}
               for it in lines if len(_core(it["text"])) > 20]
    banned = [w for w in _OPENING["banned_meta"] if any(w in t for t in head)]
    causal = [it["id"] for it in lines if _has_any(it["text"], _EXPLAIN["causal_words"])]
    evidence_tagged = sum(1 for it in lines if it.get("evidence"))
    numeral = [it for it in lines if DIGIT_RE.search(it["text"])]
    return {
        "shots": len({it["shot"] for it in lines}),
        "lines": len(lines),
        "chars": chars,
        "max_line_chars": max(core_lens) if core_lens else 0,
        "over_20_chars": over_20,
        "estimated_seconds": round(est, 1),
        "target_seconds": target_seconds,
        "first_three": head,
        "has_number_in_head": any(DIGIT_RE.search(t) for t in head),
        "banned_meta_in_head": banned,
        "hook_signal_in_head": any(
            _has_any(t, _SHARED["contrast_words"] + _SHARED["cost_words"]) or "？" in t or "?" in t
            for t in head
        ),
        "ending_question": bool(texts and texts[-1].rstrip().endswith(("？", "?"))),
        "causal_rate": round(len(causal) / len(lines), 2) if lines else 0.0,
        "causal_lines": len(causal),
        "lines_with_number": len(numeral),
        "lines_with_evidence": evidence_tagged,
        "lines_with_number_without_evidence": sum(1 for it in numeral if not it.get("evidence")),
    }


def _meta_block(meta: dict | None) -> str:
    if not meta:
        return ""
    keys = ("problem", "value", "opening_device", "cut_reason", "mechanism_scope")
    parts = [f"- {k}：{meta.get(k)}" for k in keys if meta.get(k)]
    return "【选题定位（写稿时的承诺，验收对账）】\n" + "\n".join(parts) + "\n\n" if parts else ""


def _mech_block(mech: dict | None) -> str:
    if not mech:
        return ""
    names = [str(s.get("name") or "") for s in (mech.get("steps") or []) if isinstance(s, dict)]
    return (
        "【机制卡（判断台词有没有讲清，不要把卡原文当台词引用）】\n"
        f"- 机制：{str(mech.get('topic') or '')[:60]}\n"
        f"- 步骤：{' → '.join(names) or '（无）'}\n"
        f"- 为什么难：{str(mech.get('why_hard') or '')[:60]}\n"
        f"- 代价：{str(mech.get('cost') or '')[:60]}\n"
        f"- 类比：{str(mech.get('analogy') or '')[:60]}\n\n"
    )


def build_prompt(rubric: str, lines: list[dict], meta: dict | None, mech: dict | None) -> str:
    joined = "\n".join(f"{it['id']}: {it['text']}" for it in lines)
    return (
        "你是本账号的终审编辑：只认观众听感，不认写稿人的自我感觉。\n"
        "下面是一支竖屏口播稿（一屏一句，行首是句子 id）。请严格按 rubric 打分并逐句挑真问题。\n\n"
        f"【rubric】\n{rubric}\n\n"
        f"{_meta_block(meta)}{_mech_block(mech)}"
        "输出严格 JSON（不要 markdown 代码块）：\n"
        '{"scores": {"hook": n, "clarity": n, "logic": n, "tone": n, "value": n},\n'
        ' "total": 五维之和,\n'
        ' "findings": [{"line_id": "s01_0", "quote": "从该句逐字复制的一段", '
        '"severity": "high|medium|low", "issue": "不超过 24 字", "fix": "不超过 30 字"}],\n'
        ' "strongest": "全稿最好的一处，不超过 30 字",\n'
        ' "weakest": "最该改的一处，不超过 30 字",\n'
        ' "verdict": "一句话总评，不超过 40 字"}\n\n'
        "纪律：最多 8 条 finding；quote 必须是台词子串；没有真问题就少写；不要为凑数压分。\n\n"
        f"台词：\n{joined}\n"
    )


def normalize(raw: dict, lines: list[dict]) -> dict:
    scores_raw = raw.get("scores") or {}
    scores: dict[str, int] = {}
    for d in DIMS:
        try:
            scores[d] = max(0, min(5, int(scores_raw.get(d) or 0)))
        except (TypeError, ValueError):
            scores[d] = 0

    by_id = {it["id"]: it["text"] for it in lines}
    all_text = "\n".join(by_id.values())
    findings: list[dict] = []
    invalid_quotes = 0
    for f in raw.get("findings") or []:
        if not isinstance(f, dict):
            continue
        lid = str(f.get("line_id") or "all").strip()
        quote = str(f.get("quote") or "").strip()
        ok = bool(quote) and ((lid in by_id and quote in by_id[lid]) or (lid == "all" and quote in all_text))
        if not ok:
            invalid_quotes += 1
            continue
        severity = str(f.get("severity") or "medium").lower()
        if severity not in ("high", "medium", "low"):
            severity = "medium"
        findings.append({
            "line_id": lid,
            "quote": quote,
            "severity": severity,
            "issue": str(f.get("issue") or "").strip()[:60],
            "fix": str(f.get("fix") or "").strip()[:80],
        })
        if len(findings) >= 8:
            break

    return {
        "scores": scores,
        "total": sum(scores.values()),
        "findings": findings,
        "invalid_quotes": invalid_quotes,
        "strongest": str(raw.get("strongest") or "")[:80],
        "weakest": str(raw.get("weakest") or "")[:80],
        "verdict": str(raw.get("verdict") or "")[:120],
    }


def verdict(review: dict | None, retell: dict | None, min_total: int) -> tuple[bool | None, list[str]]:
    reasons: list[str] = []
    if review is None:
        return None, ["未评审（--offline 或未调用审稿人）"]
    if review:
        if review["total"] < min_total:
            weak = "、".join(f"{DIM_LABEL[d]}{review['scores'][d]}" for d in DIMS if review["scores"][d] <= 2)
            reasons.append(f"总分 {review['total']}/25 < {min_total}" + (f"（短板：{weak}）" if weak else ""))
        for d in DIMS:
            if review["scores"][d] <= 2:
                label = f"{DIM_LABEL[d]} {review['scores'][d]}/5"
                if label not in "".join(reasons):
                    reasons.append(f"{label} 明显缺陷")
        high = [f for f in review["findings"] if f["severity"] == "high"]
        if high:
            reasons.append(f"有 {len(high)} 条 high finding 未处理")
    if retell:
        if retell.get("judge_pass") is False:
            missing = "、".join(retell.get("missing") or [])
            reasons.append(f"复述测试不通过（{missing}）")
        elif retell.get("judge_pass") is None:
            reasons.append(f"复述测试未执行：{retell.get('note') or '未知原因'}")
    return (not reasons), reasons


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass

    ap = argparse.ArgumentParser(description="审稿人 v2：按 skill rubric 评审全稿")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--rubric", default=str(DEFAULT_RUBRIC), help="rubric markdown 路径")
    ap.add_argument("--meta", default=None, help="meta.json（缺省取同目录）")
    ap.add_argument("--mechanism", default=None, help="mechanism.json（缺省取同目录，可选）")
    ap.add_argument("--target-seconds", type=float, default=None, help="目标时长（可选，仅测量用）")
    ap.add_argument("--min-total", type=int, default=DEFAULT_MIN_TOTAL, help=f"总分下限（默认 {DEFAULT_MIN_TOTAL}/25）")
    ap.add_argument("--offline", action="store_true", help="不调 LLM：只输出测量结果（调试/无网）")
    ap.add_argument("--advisory", action="store_true", help="只报告，不用退出码拦截")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--out", default=None, help="把结果写入指定 json 文件")
    args = ap.parse_args()

    script_path = Path(args.script)
    if not script_path.exists():
        print(f"[review] 找不到脚本：{script_path}")
        return 2
    try:
        lines, title = load_shots(script_path)
    except Exception as e:  # noqa: BLE001
        print(f"[review] 读取失败：{e}")
        return 2

    rubric_path = Path(args.rubric)
    rubric = rubric_path.read_text(encoding="utf-8-sig") if rubric_path.exists() else ""
    if not rubric:
        print(f"[review] 找不到 rubric：{rubric_path}")
        return 2

    meta_path = Path(args.meta) if args.meta else script_path.parent / "meta.json"
    mech_path = Path(args.mechanism) if args.mechanism else script_path.parent / "mechanism.json"
    meta = load_json(meta_path) if meta_path.exists() else None
    mech = load_json(mech_path) if mech_path.exists() else None

    result: dict = {
        "script": str(script_path),
        "title": title,
        "rubric": str(rubric_path),
        "measurements": measure(lines, args.target_seconds),
        "review": None,
        "retell": None,
        "min_total": args.min_total,
    }

    if not args.offline:
        raw = None
        last_err: Exception | None = None
        for _attempt in range(2):  # 超时/网络抖动重试一次
            try:
                raw = chat_json(build_prompt(rubric, lines, meta, mech),
                                temperature=0.3, max_tokens=7000, timeout=120)
                break
            except JudgeError as e:
                last_err = e
        if raw is None:
            print(f"[review] 审稿人调用失败：{last_err}")
            print("  → 检查 backend/models.json 默认模型与网络；确要跳过只能 --offline（仅调试）")
            return 2
        result["review"] = normalize(raw, lines)

        if mech:
            try:
                result["retell"] = retell_judge(lines, mech)
            except Exception as e:  # noqa: BLE001
                result["retell"] = {"judge_pass": None, "note": f"复述测试异常：{type(e).__name__}: {e}"}

    ok, reasons = verdict(result["review"], result["retell"], args.min_total)
    result["pass"] = ok
    result["reasons"] = reasons

    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        m = result["measurements"]
        print(f"[review] {title or script_path.name}（{m['shots']} 镜 {m['lines']} 句 {m['chars']} 字，"
              f"估算 {m['estimated_seconds']}s）")
        print(f"  测量：数字开场 {m['has_number_in_head']}｜5s 回报 {m['hook_signal_in_head']}｜"
              f"因果 {m['causal_rate']:.0%}｜尾问句 {m['ending_question']}｜"
              f"超 20 字 {len(m['over_20_chars'])} 句")
        r = result.get("review")
        if r:
            s = r["scores"]
            print(f"  评分 {r['total']}/25：开场 {s['hook']} 讲清 {s['clarity']} 逻辑 {s['logic']} "
                  f"口语 {s['tone']} 价值 {s['value']}")
            if r["verdict"]:
                print(f"  总评：{r['verdict']}")
            for f in r["findings"]:
                print(f"  [{f['severity']}][{f['line_id']}] “{f['quote'][:28]}” {f['issue']} → {f['fix']}")
            if r["invalid_quotes"]:
                print(f"  （丢弃 {r['invalid_quotes']} 条引用对不上台词的 finding）")
        else:
            print("  审稿：--offline（只测量）")
        rt = result.get("retell")
        if rt:
            print(f"  复述测试：{'通过' if rt.get('judge_pass') else '不通过/未执行'}"
                  f"（{rt.get('step_coverage') or '—'}，置信度 {rt.get('confidence') or '—'}/5）")
        for x in reasons:
            print(f"  ✗ {x}")
        print("  结果：" + ("通过" if ok else ("未评审" if ok is None else "不通过——按 findings 改稿后重跑")))

    if args.advisory:
        return 0
    return 0 if ok is not False else 1


if __name__ == "__main__":
    raise SystemExit(main())
