# -*- coding: utf-8 -*-
"""pick_best_script：同题多版 script.json → 离线机械打分 → 选出 1 版（改进计划 P2-B4）。

为什么离线：盲评如果靠 LLM，两次跑给出两个答案，无法复现也无法进 CI。
本工具只用**可复算的统计量**打分，把"哪版更具体 / 更有对谈感 / 开场更给承诺"
变成数字 + 一句人话理由；它替代不了人眼，只负责把明显弱的版本先筛掉。

5 个维度（满分各 100，权重见 WEIGHTS，加权和对齐到 100）：
  ① 具体度     每百字具体名词数（数字+单位 / 拉丁专名 / 「」《》引号词），目标 ≥6.0
     —— 启发式抄 backend/tools/baseline_audit.py 的口径（复制思路，不 import）
  ② 句长节奏   句长标准差，目标 ≥7.0；平均句长 >20 字或超 28 字硬上限会打折
     —— 标准差大 = 长短句交错；但"为长而长"不加分，故封顶 + 长度折扣
  ③ 人称对谈度 "我们/你/我" 次数 ÷ 句数，目标 ≥0.8（baseline_audit 里 >0.8 视为对谈体）
  ④ 开场承诺度 前 2 句的收益承诺词命中率（0.7 权重）+ 开场是否有数字（0.3 权重）
  ⑤ 数字证据   带「数字+单位」的句子占比，目标 ≥35%（硬闸门要求数字能溯源，前提是句子里有数字）

判定口径（刻意保守）：
  总分最高者为 picked；若第一、二名分差 ≤2.0（NEAR_TIE_GAP），仍然给出排序，
  但在 reasons 里明说"三版接近，建议人工盲评"——不假装机械指标能分出胜负。
  三版标题不一致时会额外提示"不是同题盲评"，避免把不同题的稿子当成一次盲评结论。

用法:
    python -X utf8 backend/tools/pick_best_script.py --scripts a.json b.json c.json
    python -X utf8 backend/tools/pick_best_script.py --dir backend/storage/projects/wk49-ai-training
    python -X utf8 backend/tools/pick_best_script.py --scripts a.json b.json --out select.json
    python -X utf8 backend/tools/pick_best_script.py --scripts a.json b.json --json
    # 给 --out 时默认只落盘（安静）；要同时打印再加 --json
输出 select.json = {picked, scores, reasons, versions}：scores 的 key 用文件名，
  文件名重名时退回「父目录/文件名」（三个项目都叫 script.json 时不会互相覆盖）；
  每版含 total / rank / metrics / dimensions（每维度 score + value + note）；
  reasons 是逐版逐维度的中文理由 + 结论 + 接近/不同题提示。
退出码：0 成功（不论分差大小）｜2 输入错误（文件不存在 / JSON 读不动 / 少于 2 版 / 写盘失败）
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

# 去标点后再量句长（与 baseline_audit.py 同一套字符表）
PUNCT = "，。！？、；：,.!?;:「」“”‘’（）()《》—…· "

UNIT_RE = re.compile(
    r"\d+(?:\.\d+)?\s*(?:亿|万|千|百|个|次|天|年|月|小时|分钟|秒|%|％|倍|美元|元|块|星|人|家|台|款|条|页|GB|MB|k|K|w|W)"
)
LATIN_RE = re.compile(r"[A-Za-z][A-Za-z0-9\-_.+]{1,}")
QUOTE_RE = re.compile(r"「([^」]{1,20})」|《([^》]{1,20})》|“([^”]{1,20})”")
PRONOUN_RE = re.compile(r"我们|咱们|你|我")

# 开场收益承诺词表：前 2 句命中即算"给观众一个留下来的理由"。
# 只收"承诺型"说法，不收疑问句（空提问在开场是硬伤），也不收自我介绍。
PROMISE_RE = re.compile(
    r"这能帮你|能帮你|帮你|你会知道|你就会知道|你会看到|你会明白|你能|你会"
    r"|今天讲清|讲清|说清|一次讲清|一次说清|讲明白|说明白|搞懂|看懂|看清"
    r"|教你|带你|让你|告诉你|看完|总结成|拆开讲|省下|省掉|避开|不踩坑|学会"
)

DIMENSIONS = ("specificity", "rhythm", "dialogue", "opening", "evidence")
LABELS = {
    "specificity": "具体度",
    "rhythm": "句长节奏",
    "dialogue": "人称对谈度",
    "opening": "开场承诺度",
    "evidence": "数字证据",
}
WEIGHTS = {
    "specificity": 0.30,
    "rhythm": 0.20,
    "dialogue": 0.20,
    "opening": 0.15,
    "evidence": 0.15,
}

# 目标值（全是"够用就好"的下限/上限，取自工作区既有口径，不是按样本调出来的）
SPECIFIC_TARGET = 6.0     # 每百字具体名词数
STD_TARGET = 7.0          # 句长标准差
LINE_SOFT = 20            # 单句软目标（video-script：约 20 字）
LINE_HARD = 28            # 单句硬上限（超了要扣）
PRONOUN_TARGET = 0.8      # 人称/句数
DIGIT_TARGET = 0.35       # 数字句占比
NEAR_TIE_GAP = 2.0        # 分差 ≤ 此值视为同档，要求人工盲评


# --------------------------------------------------------------------------
# 读数：兼容 {shots:[{lines:[{text}]}]} 与 {lines:[{text}]} 两种结构
# --------------------------------------------------------------------------
def read_script(path: Path) -> dict:
    """读一个 script.json；失败抛 ValueError（由 main 转成退出码 2）。"""
    try:
        raw = path.read_text(encoding="utf-8-sig")
    except OSError as exc:
        raise ValueError(f"读取失败：{path}（{exc}）") from exc
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"JSON 解析失败：{path}（{exc}）") from exc
    if not isinstance(data, dict):
        raise ValueError(f"script.json 顶层应为对象：{path}")
    return data


def lines_of(script: dict) -> list[str]:
    out: list[str] = []
    for shot in script.get("shots") or []:
        if not isinstance(shot, dict):
            continue
        for ln in shot.get("lines") or []:
            text = ln.get("text") if isinstance(ln, dict) else None
            if text:
                out.append(str(text))
    if not out:
        for ln in script.get("lines") or []:
            text = ln.get("text") if isinstance(ln, dict) else None
            if text:
                out.append(str(text))
    return out


def _clean(text: str) -> str:
    return "".join(ch for ch in text if ch not in PUNCT)


# --------------------------------------------------------------------------
# 5 个维度：每个返回 {"score": 0-100, "value": 原始值, "note": 一句人话}
# --------------------------------------------------------------------------
def _score_specificity(concrete: int, chars: int) -> dict:
    per100 = concrete / chars * 100 if chars else 0.0
    score = min(per100 / SPECIFIC_TARGET, 1.0) * 100
    note = (
        f"每百字 {per100:.1f} 个具体名词（数字+单位/拉丁专名/引号词共 {concrete} 处，{chars} 字），"
        f"目标 ≥{SPECIFIC_TARGET:.1f}；越高越不像「讲道理」而像「讲事实」"
    )
    return {"score": round(score, 1), "value": round(per100, 2), "note": note}


def _score_rhythm(lens: list[int]) -> dict:
    n = len(lens) or 1
    mean = sum(lens) / n
    std = (sum((x - mean) ** 2 for x in lens) / n) ** 0.5
    base = min(std / STD_TARGET, 1.0) * 100

    # 封顶之后再加"长度折扣"：句子越长不等于节奏越好，均长超软目标、或撞硬上限都要还回去。
    over_soft = sum(1 for x in lens if x > LINE_SOFT) / n
    over_hard = sum(1 for x in lens if x > LINE_HARD)
    penalty = 0.0
    bits: list[str] = []
    if mean > LINE_SOFT:
        excess = (mean - LINE_SOFT) / LINE_SOFT
        penalty += min(excess, 0.35)
        bits.append(f"均长 {mean:.1f} 字超软目标 {LINE_SOFT} 字")
    if over_hard:
        penalty += min(over_hard / n * 0.5, 0.2)
        bits.append(f"{over_hard} 句超 {LINE_HARD} 字硬上限")
    score = base * max(0.0, 1.0 - penalty)

    if bits:
        tail = "；" + "，".join(bits) + f"，折扣 {penalty:.0%}"
    else:
        tail = "；均长在软目标内、无句超硬上限，未触发长度折扣（不为长而长加分）"
    note = (
        f"句长标准差 {std:.1f}（目标 ≥{STD_TARGET:.1f}，均长 {mean:.1f} 字、"
        f"{over_soft:.0%} 句超 {LINE_SOFT} 字）{tail}"
    )
    return {
        "score": round(score, 1),
        "value": round(std, 2),
        "note": note,
        "metrics": {"len_mean": round(mean, 2), "len_std": round(std, 2)},
    }


def _score_dialogue(pronouns: int, sentences: int) -> dict:
    per = pronouns / sentences if sentences else 0.0
    score = min(per / PRONOUN_TARGET, 1.0) * 100
    note = (
        f"人称密度 {per:.2f} 次/句（「我们/你/我」共 {pronouns} 次、{sentences} 句），"
        f"目标 ≥{PRONOUN_TARGET}；达标才像对谈，否则像念说明书"
    )
    return {"score": round(score, 1), "value": round(per, 2), "note": note}


def _score_opening(opening: list[str]) -> dict:
    if not opening:
        return {"score": 0.0, "value": 0.0, "note": "没有台词，开场承诺度无法评估"}
    promise_hits = [x for x in opening if PROMISE_RE.search(x)]
    promise_ratio = len(promise_hits) / len(opening)
    number_line = next((x for x in opening if UNIT_RE.search(x)), "")
    score = 70 * promise_ratio + (30 if number_line else 0)
    hit_word = ""
    if promise_hits:
        m = PROMISE_RE.search(promise_hits[0])
        hit_word = f"（首个命中词：{(m.group(0) if m else '')}）"
    note = (
        f"开场 {len(opening)} 句里 {len(promise_hits)} 句给了收益承诺{hit_word}，"
        f"{'有' if number_line else '没有'}开场数字；"
        f"承诺 70 分权重 + 数字 30 分权重，0-5 秒要说清「你为什么要听」"
    )
    return {
        "score": round(score, 1),
        "value": round(promise_ratio, 2),
        "note": note,
    }


def _score_evidence(digit_lines: int, sentences: int) -> dict:
    ratio = digit_lines / sentences if sentences else 0.0
    score = min(ratio / DIGIT_TARGET, 1.0) * 100
    note = (
        f"数字句占比 {ratio:.0%}（{digit_lines}/{sentences} 句带「数字+单位」），"
        f"目标 ≥{DIGIT_TARGET:.0%}；没有数字的句子没法溯源，也没法当开场钩子"
    )
    return {"score": round(score, 1), "value": round(ratio, 3), "note": note}


# --------------------------------------------------------------------------
# 单版分析
# --------------------------------------------------------------------------
def analyze(script: dict) -> dict:
    """把一版 script 变成 {title, sentence_count, metrics, dimensions, total}。"""
    lines = lines_of(script)
    sentences = len(lines)
    clean = [_clean(x) for x in lines]
    lens = [len(x) for x in clean if x]
    chars = sum(lens)
    n = sentences or 1

    concrete = 0
    pronoun_count = 0
    digit_lines = 0
    for x in lines:
        concrete += len(UNIT_RE.findall(x))
        concrete += len(LATIN_RE.findall(x))
        concrete += sum(1 for m in QUOTE_RE.finditer(x) if any(m.groups()))
        pronoun_count += len(PRONOUN_RE.findall(x))
        if UNIT_RE.search(x):
            digit_lines += 1

    dims = {
        "specificity": _score_specificity(concrete, chars),
        "rhythm": _score_rhythm(lens),
        "dialogue": _score_dialogue(pronoun_count, n),
        "opening": _score_opening(lines[:2]),
        "evidence": _score_evidence(digit_lines, n),
    }
    total = sum(dims[k]["score"] * WEIGHTS[k] for k in DIMENSIONS)

    rhythm_metrics = dims["rhythm"].pop("metrics", {})
    return {
        "title": str(script.get("title") or ""),
        "sentence_count": sentences,
        "metrics": {
            "sentences": sentences,
            "chars": chars,
            "len_mean": rhythm_metrics.get("len_mean", 0.0),
            "len_std": rhythm_metrics.get("len_std", 0.0),
            "specific_per_100": dims["specificity"]["value"],
            "pronoun_per_sentence": dims["dialogue"]["value"],
            "digit_sentence_ratio": dims["evidence"]["value"],
            "concrete_nouns": concrete,
            "pronouns": pronoun_count,
            "digit_sentences": digit_lines,
        },
        "dimensions": dims,
        "total": round(total, 1),
    }


# --------------------------------------------------------------------------
# 多版打分 + 择优
# --------------------------------------------------------------------------
def _keys_for(paths: list[Path]) -> list[str]:
    """scores 的 key 用文件名；重名时退回"父目录/文件名"，保证不互相覆盖。"""
    names = [p.name for p in paths]
    dup = {nm for nm in names if names.count(nm) > 1}
    keys: list[str] = []
    for p in paths:
        keys.append(f"{p.parent.name}/{p.name}" if p.name in dup else p.name)
    return keys


def _strength_weakness(dims: dict) -> tuple[str, str]:
    order = sorted(DIMENSIONS, key=lambda k: -dims[k]["score"])
    best, worst = order[0], order[-1]
    return LABELS[best], LABELS[worst]


def select(paths: list[Path]) -> dict:
    """核心：读 N 版 → 打分 → 排序 → 组装 select.json 载荷。"""
    keys = _keys_for(paths)
    versions: list[dict] = []
    scores: dict[str, dict] = {}
    for key, path in zip(keys, paths):
        rec = analyze(read_script(path))
        versions.append(
            {
                "file": str(path),
                "title": rec["title"],
                "sentence_count": rec["sentence_count"],
            }
        )
        scores[key] = {
            "total": rec["total"],
            "rank": 0,  # 下面统一填
            "title": rec["title"],
            "sentence_count": rec["sentence_count"],
            "metrics": rec["metrics"],
            "dimensions": {
                k: {"score": rec["dimensions"][k]["score"], "value": rec["dimensions"][k]["value"], "note": rec["dimensions"][k]["note"]}
                for k in DIMENSIONS
            },
        }

    # 稳定排序：总分降序，同分按文件名（不让输入顺序决定胜负）
    ranked = sorted(keys, key=lambda k: (-scores[k]["total"], k))
    for i, key in enumerate(ranked, start=1):
        scores[key]["rank"] = i
    picked = ranked[0]
    gap = round(scores[ranked[0]]["total"] - scores[ranked[1]]["total"], 1) if len(ranked) > 1 else 0.0

    # ---------- reasons：先总述，再逐版逐维度，再给结论 ----------
    weight_txt = " / ".join(f"{LABELS[k]} {WEIGHTS[k]:.2f}" for k in DIMENSIONS)
    reasons: list[str] = [
        f"共 {len(paths)} 版，按 5 个可复算维度打分（满分 100，加权：{weight_txt}）；"
        f"全程离线、不调 LLM，同一输入必得同一结果"
    ]

    for key in ranked:
        rec = scores[key]
        dims = rec["dimensions"]
        best, worst = _strength_weakness(dims)
        reasons.append(
            f"【{key}】总分 {rec['total']}（第 {rec['rank']} 名，{rec['sentence_count']} 句 / "
            f"{rec['metrics']['chars']} 字）：最强「{best}」，最弱「{worst}」"
        )
        for dim in DIMENSIONS:
            d = dims[dim]
            reasons.append(f"【{key}】{LABELS[dim]} {d['score']} 分：{d['note']}")

    reasons.append(
        f"选出【{picked}】（{scores[picked]['title'] or '无标题'}，总分 {scores[picked]['total']}），"
        f"领先第二名 {gap} 分；机械指标只做初筛，定稿前仍要过 review 闸门"
    )
    if len(ranked) > 1 and gap <= NEAR_TIE_GAP:
        head = "三版接近" if len(ranked) == 3 else f"{len(ranked)} 版接近"
        reasons.append(
            f"⚠ {head}（第一、二名分差 {gap} ≤ {NEAR_TIE_GAP}），"
            f"机械指标分不出胜负，建议人工盲评：遮掉文件名读一遍，按「哪版更想看完」定"
        )
    titles = {v["title"] for v in versions if v["title"]}
    if len(titles) > 1:
        reasons.append(
            f"⚠ 各版标题不一致（{len(versions)} 版里有 {len(titles)} 个不同标题），这不是同题盲评；"
            f"本结果只用于验证「能跑通、能打分」，不要当作同题择优结论"
        )
    empty = [key for key in ranked if scores[key]["sentence_count"] == 0]
    if empty:
        reasons.append(f"⚠ 这些版本没有读到台词（结构不符）：{', '.join(empty)}；分数按 0 处理")

    return {
        "picked": picked,
        "scores": scores,
        "reasons": reasons,
        "versions": versions,
    }


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------
def _emit_error(message: str) -> int:
    print(json.dumps({"error": message}, ensure_ascii=False))
    return 2


def _resolve_inputs(scripts: list[Path], directory: Path | None) -> tuple[list[Path], str]:
    """校验输入并返回 (路径列表, 错误信息)。"""
    if directory is not None:
        if not directory.exists():
            return [], f"目录不存在：{directory}"
        if not directory.is_dir():
            return [], f"不是目录：{directory}"
        found = sorted(p for p in directory.glob("script*.json") if p.is_file())
        if len(found) < 2:
            return [], f"目录里匹配 script*.json 的文件不足 2 个：{directory}（找到 {len(found)} 个）"
        return found, ""

    paths = list(scripts)
    missing = [str(p) for p in paths if not p.exists()]
    if missing:
        return [], "文件不存在：" + ", ".join(missing)
    if len(paths) < 2:
        return [], f"至少要 2 版才能择优，实际给了 {len(paths)} 版"
    return paths, ""


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="同题多版 script.json 离线打分并选出 1 版（不联网、不调 LLM）"
    )
    source = ap.add_mutually_exclusive_group()
    source.add_argument("--scripts", nargs="+", type=Path, default=None, help="2 版以上 script.json 路径")
    source.add_argument("--dir", type=Path, default=None, help="目录模式：匹配其中的 script*.json")
    ap.add_argument("--out", type=Path, default=None, help="把 select.json 写到该路径（父目录自动创建）")
    ap.add_argument("--json", action="store_true", help="打印结果；给了 --out 时默认安静，加此开关才打印")
    args = ap.parse_args(argv)

    if args.scripts is None and args.dir is None:
        return _emit_error("缺少 --scripts 或 --dir")

    paths, err = _resolve_inputs(args.scripts or [], args.dir)
    if err:
        return _emit_error(err)

    try:
        payload = select(paths)
    except ValueError as exc:
        return _emit_error(str(exc))

    if args.out is not None:
        try:
            args.out.parent.mkdir(parents=True, exist_ok=True)
            args.out.write_text(
                json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
        except OSError as exc:
            return _emit_error(f"写盘失败：{exc}")

    if args.json or args.out is None:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
