# -*- coding: utf-8 -*-
"""AI 味闸门：扫描 script.json 全部台词，抓 AI 稿典型特征。

为什么存在：2026-11-15 用户实测反馈成片 AI 味浓——书面语转场、零信息自报家门、
名词化堆砌、句子等长。video-script 的 AI 味禁令（script-rules.md）靠模型自检会漏，
这里用退出码兜底：文案写完、渲染之前必须过（与 check_opening.py / facts_audit.py 同级）。

检查项：
  硬伤（默认拦截）：空洞大词、填充词/书面语、名词化堆砌、台词含引号/书名号、emoji、
                    零信息自报家门（它叫X，简称Y）、「不是A而是B」超限
  警告（--strict 时拦截）：排比三连（连续 ≥3 句同头/同尾）、
                           等长节奏（≥80% 句长集中在 ±3 字，AI 稿最典型的听感特征）

用法：
    python -X utf8 backend/tools/check_tone.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/check_tone.py --script ... --json
    python -X utf8 backend/tools/check_tone.py --script ... --strict   # 警告也拦截

退出码：0 通过 ｜ 1 有硬伤（--strict 时含警告）｜ 2 输入错误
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

from app.lexicon import section  # noqa: E402

# 词表是创作数据，不是代码：统一从 video-script skill 的 lexicon.json 读取。
_TONE = section("tone")
# 空洞大词（AI 味禁令 1：一律改成具体动作或后果）
BIG_WORDS = _TONE["big_words"]
# 填充词 / 书面语（禁令 3 + 用户中心规则 3：口播一听就假，空转场也算）
FILLER_WORDS = _TONE["filler_words"]

# 名词化堆砌（禁令 5：动词被吞掉）
NOMINAL_RE = re.compile(_TONE["nominalization_pattern"])

# 「不是A而是B」（禁令 4：全片最多 1 次）
NOT_A_B_RE = re.compile(_TONE["not_a_but_b_pattern"])
NOT_A_B_MAX = int(_TONE.get("not_a_but_b_max") or 1)

# 台词禁标点：引号 / 书名号（script-rules 句子级 3：强调走 emphasis 机制）
QUOTE_CHARS = _TONE["quote_chars"]

# 零信息自报家门：只给名字不给定义（用户中心规则 1）
ZERO_INFO_RE = re.compile(_TONE["zero_info_pattern"])

EMOJI_RE = re.compile(_TONE["emoji_pattern"])

_PUNCT_RE = re.compile(r"[，。！？；：、,.!?:;…—\s]")


def _core(text: str) -> str:
    """去掉标点的句子主干（用于长度/排比统计）。"""
    return _PUNCT_RE.sub("", text)


def load_lines(script_path: Path) -> list[dict]:
    """按渲染约定取全部台词，附带 line_id（s{镜2位}_{句序}）。"""
    raw = json.loads(script_path.read_text(encoding="utf-8-sig"))
    shots = raw.get("shots") or []
    if not shots:
        raise ValueError("script.json 里没有 shots")
    out: list[dict] = []
    for si, shot in enumerate(shots, start=1):
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            if text:
                out.append({"id": f"s{si:02d}_{li}", "shot": si, "text": text})
    return out


def check(lines: list[dict], strict: bool = False) -> dict:
    """全片扫描：逐句硬伤 + 全局节奏警告。"""
    issues: list[dict] = []
    warnings: list[dict] = []

    for item in lines:
        t = item["text"]

        def _fail(code: str, msg: str, hint: str) -> None:
            issues.append({"line_id": item["id"], "code": code, "text": t, "msg": msg, "hint": hint})

        for w in BIG_WORDS:
            if w in t:
                _fail("big_word", f"空洞大词「{w}」", "改成具体动作或后果，如「快了3倍」「做出来了」")
        for w in FILLER_WORDS:
            if w in t:
                _fail("filler", f"填充词/书面语「{w}」", "换口语或直接删：「反观」→「再看」；空转场改成信息性锚定")
        if NOMINAL_RE.search(t):
            _fail("nominal", "名词化堆砌（进行了/实现了+名词）", "换动词和具体结果：「进行了优化」→「快了3倍」")
        if any(ch in t for ch in QUOTE_CHARS):
            _fail("quote", "台词含引号/书名号", "强调词走 props 的 emphasis 机制，不用标点")
        if EMOJI_RE.search(t):
            _fail("emoji", "台词含 emoji", "口播与字幕都不吃 emoji")
        if ZERO_INFO_RE.match(t):
            _fail("zero_info", "零信息自报家门（只给名字不给定义）", "名字后面必须跟一句人话定义，外行第一次听就要懂")

    # 「不是A而是B」全片 ≤1 次
    nab = sum(len(NOT_A_B_RE.findall(it["text"])) for it in lines)
    if nab > NOT_A_B_MAX:
        issues.append({
            "line_id": "all", "code": "not_ab_over",
            "msg": f"「不是A而是B」全片 {nab} 次（上限 {NOT_A_B_MAX} 次）",
            "hint": "保留最有力的一处，其余改成直陈",
        })

    # 排比三连（连续 ≥3 句同头 / 同尾）
    head_len = int(_TONE.get("parallel_head_len") or 2)
    run_len = int(_TONE.get("parallel_run") or 3)
    cores = [_core(it["text"]) for it in lines]
    for i in range(run_len - 1, len(cores)):
        heads = tuple(cores[i - run_len + 1 + j][:head_len] for j in range(run_len))
        if all(len(h) == head_len for h in heads) and len(set(heads)) == 1 and heads[0]:
            warnings.append({
                "line_id": lines[i]["id"], "code": "parallel_head",
                "msg": f"连续 {run_len} 句同头「{heads[0]}…」",
                "hint": "排比三连是 AI 稿节奏特征，改写其中一句",
            })
        tails = tuple(cores[i - run_len + 1 + j][-head_len:] for j in range(run_len))
        if all(len(x) == head_len for x in tails) and len(set(tails)) == 1 and tails[0]:
            warnings.append({
                "line_id": lines[i]["id"], "code": "parallel_tail",
                "msg": f"连续 {run_len} 句同尾「…{tails[0]}」",
                "hint": "收尾词重复，改写其中一句",
            })

    # 等长节奏：≥10 句、≥80% 集中在中位 ±3 字，且整体跨度 ≤6 字（拉丁字符也算长度，Maus 类词会稀释，故带宽取 ±3）
    min_len = int(_TONE.get("uniform_min_line_len") or 4)
    min_lines = int(_TONE.get("uniform_min_lines") or 10)
    band_width = int(_TONE.get("uniform_band") or 3)
    ratio_max = float(_TONE.get("uniform_ratio") or 0.8)
    span_max = int(_TONE.get("uniform_span_max") or 6)
    lens = [len(c) for c in cores if len(c) >= min_len]
    if len(lens) >= min_lines:
        med = sorted(lens)[len(lens) // 2]
        band = sum(1 for L in lens if abs(L - med) <= band_width)
        span = max(lens) - min(lens)
        if span <= span_max and band / len(lens) >= ratio_max:
            warnings.append({
                "line_id": "all", "code": "uniform_rhythm",
                "msg": f"{band}/{len(lens)} 句长度集中在 {med}±{band_width} 字（等长节奏）",
                "hint": "句子长短交错：背景/定义/因果句 16~28 字、结论句 6~10 字；不要为凑 20 字拆散完整因果。",
            })

    blocked = bool(issues) or (strict and bool(warnings))
    lens_all = [len(_core(it["text"])) for it in lines]
    return {
        "pass": not blocked,
        "issues": issues,
        "warnings": warnings,
        "stats": {
            "shots": len({it["shot"] for it in lines}),
            "lines": len(lines),
            "chars": sum(len(it["text"]) for it in lines),
            "len_distribution": sorted(lens_all),
        },
    }


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001 — 老终端不支持时忽略
        pass

    ap = argparse.ArgumentParser(description="校验视频文案的 AI 味（空洞大词/填充词/节奏）")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--strict", action="store_true", help="警告也拦截（排比三连/等长节奏）")
    ap.add_argument("--advisory", action="store_true", help="只报告不拦截（退出码恒 0，供审稿人参考）")
    args = ap.parse_args()

    path = Path(args.script)
    if not path.exists():
        print(f"[check_tone] 找不到脚本：{path}")
        return 2
    try:
        lines = load_lines(path)
    except Exception as e:  # noqa: BLE001
        print(f"[check_tone] 读取失败：{e}")
        return 2

    result = check(lines, strict=args.strict)
    result["script"] = str(path)
    result["strict"] = args.strict
    result["advisory"] = args.advisory

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(f"[check_tone] {path.name}  （{result['stats']['shots']} 镜 {result['stats']['lines']} 句 "
              f"{result['stats']['chars']} 字）")
        for item in result["issues"]:
            where = f"  ✗ [{item['line_id']}] " if item.get("line_id") else "  ✗ "
            print(f"{where}{item['msg']}  → {item['hint']}")
        for item in result["warnings"]:
            where = f"  ! [{item['line_id']}] " if item.get("line_id") else "  ! "
            print(f"{where}{item['msg']}  → {item['hint']}")
        print("  结果：" + ("通过" if result["pass"] else "不通过")
              + ("" if result["issues"] or result["warnings"] else "（全片无 AI 味特征命中）"))

    if args.advisory:
        return 0
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
