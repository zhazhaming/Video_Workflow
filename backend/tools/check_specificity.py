# -*- coding: utf-8 -*-
"""具体性闸门：文案里到底有没有「具体的东西」，还是全程抽象口号。

三条规则（P0/P1 分级，逐条 finding 带句 id）：

(a) 每 15 秒至少 ``--min-per-15s``（默认 1）个具体名词 → P0
    具体名词启发式（四条，命中即算）：
      - 带单位数字：100 个 / 15.6 万亿 / 812 加元 / 2024 年 / 3% / 2 倍
      - 拉丁专名：Llama 3 / GPT-3 / AI / OpenAI（首字母大写或全大写）
      - 「」『』《》【】引用词：书名、片名、被强调的术语
      - 常见机构后缀词：…公司 / …大学 / …法院 / …研究院 / …实验室 / …银行
(b) 连续 3 句没有动作动词 → P0
    动作动词表（单字子串匹配，启发式，故意宽松）：
      做 砍 换 买 卖 跑 修 关 开 发 裁 涨 跌 赚 亏 拿 扔 装 拆 停 搬
(c) 全片「我 / 你 / 我们」次数 < 幕数 → P1
    没有人称就没有观众视角，问题比 (a)(b) 轻，只提示不拦截。

时长口径（重要）：script.json 不带 TTS 实测时长，本工具按
「中文 5.5 字/秒 + 拉丁词 0.35 秒/词、每句最少 1 秒」估算；
台词若自带 ``durationSec``（props 口径）则优先用实测值，其余句按比例摊分。
估算只用于切 15 秒窗口，不用于其他判断。

用法::

    cd backend && python -X utf8 tools/check_specificity.py \\
        --script storage/projects/<pid>/script.json [--strict] [--json <out>] [--min-per-15s 1]

退出码：0 通过｜1 --strict 且 P0>0｜2 输入错误
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

WINDOW_SEC = 15.0
CJK_PER_SEC = 4.0  # 中文口播约 240 字/分钟（wk49 实测 350 汉字 / 89.5s ≈ 3.9）
LATIN_WORD_SEC = 0.35
MIN_SENTENCE_SEC = 1.0
ACTION_RUN_LIMIT = 3

# 动作动词表（单字，子串匹配；见模块 docstring 的口径说明）
ACTION_VERBS = "做砍换买卖跑修关开发裁涨跌赚亏拿扔装拆停搬"

CJK = re.compile(r"[\u4e00-\u9fff]")
LATIN_WORD = re.compile(r"[A-Za-z][A-Za-z0-9\.\-]*")

# (a) 具体名词的四条启发式
UNIT_NOUN = re.compile(
    r"\d[\d,\.]*\s*(?:万亿|亿|万|千|百|%|％|个|次|倍|条|天|年|月|日|秒|分钟|"
    r"小时|元|美元|加元|欧元|块|字|人|台|款|页|GB|TB|MB|kg|km|公里|度)"
)
LATIN_PROPER = re.compile(
    r"(?<![A-Za-z])(?:[A-Z]{2,}|[A-Z][a-z]+)(?:[-\s]?\d+(?:\.\d+)?)*(?![A-Za-z])"
)
QUOTED = re.compile(r"[「『《【]([^」』》】]{1,20})[」』》】]")
ORG_SUFFIX = re.compile(
    r"[\u4e00-\u9fff]{2,10}(?:公司|大学|学院|研究院|研究所|实验室|银行|法院|"
    r"政府|集团|协会|委员会|基金会|医院|机场|出版社|电视台|报社)"
)
PRONOUN = re.compile(r"我们|你|我")  # 交替顺序保证「我们」只算一次

SPLIT = re.compile(r"[。！？!?；;…]+")


def est_seconds(text: str) -> float:
    """按字数估算一句话的 TTS 时长（秒）。"""
    cjk = len(CJK.findall(text))
    words = len(LATIN_WORD.findall(text))
    return max(MIN_SENTENCE_SEC, cjk / CJK_PER_SEC + words * LATIN_WORD_SEC)


def split_sentences(text: str) -> list[str]:
    """按中文标点切句，丢弃空句。"""
    out = []
    for chunk in SPLIT.split(str(text or "")):
        s = chunk.strip()
        if s:
            out.append(s)
    return out


def concrete_nouns(text: str) -> list[dict]:
    """抽具体名词，返回 [{'kind': ..., 'token': ...}]（按出现顺序，去重 token）。"""
    found: list[dict] = []
    seen: set[str] = set()

    def add(kind: str, token: str) -> None:
        token = token.strip()
        if token and token not in seen:
            seen.add(token)
            found.append({"kind": kind, "token": token})

    for m in UNIT_NOUN.finditer(text):
        add("unit-number", m.group(0).strip())
    for m in LATIN_PROPER.finditer(text):
        add("latin-name", m.group(0).strip())
    for m in QUOTED.finditer(text):
        add("quoted", m.group(0))
    for m in ORG_SUFFIX.finditer(text):
        add("org", m.group(0))
    return found


def has_action_verb(text: str) -> bool:
    return any(v in text for v in ACTION_VERBS)


def count_pronouns(text: str) -> int:
    return len(PRONOUN.findall(text))


def sentences_of(script: dict) -> list[dict]:
    """把 script.json 摊平成带时间轴的句子列表。

    每句带：id / text / start / sec / nouns / has_action。
    """
    sents: list[dict] = []
    shots = script.get("shots") or []
    for si, shot in enumerate(shots, 1):
        if not isinstance(shot, dict):
            continue
        lines = shot.get("lines") or []
        for li, line in enumerate(lines):
            if not isinstance(line, dict):
                continue
            text = str(line.get("text") or "")
            sid = line.get("id") or f"s{si:02d}_{li}"
            parts = split_sentences(text)
            if not parts:
                continue
            ests = [est_seconds(p) for p in parts]
            # 有实测时长就按估算比例摊分，让 15 秒窗口贴近真实片长
            real = line.get("durationSec") or line.get("duration_sec")
            if isinstance(real, (int, float)) and real > 0:
                total_est = sum(ests)
                scale = float(real) / total_est if total_est > 0 else 1.0
                secs = [e * scale for e in ests]
                pause = line.get("pauseAfter") or line.get("pause_after") or 0
                if isinstance(pause, (int, float)) and pause > 0:
                    secs[-1] += float(pause)
            else:
                secs = ests
            for k, (sent, sec) in enumerate(zip(parts, secs)):
                sents.append(
                    {
                        "id": sid if k == 0 else f"{sid}.{k + 1}",
                        "text": sent,
                        "sec": round(sec, 3),
                        "nouns": concrete_nouns(sent),
                        "has_action": has_action_verb(sent),
                    }
                )

    cursor = 0.0
    for s in sents:
        s["start"] = round(cursor, 3)
        cursor += s["sec"]
        s["end"] = round(cursor, 3)
    return sents


def analyze(script: dict, min_per_15s: int = 1) -> dict:
    """跑三条规则，返回结构化结果（findings 里逐条带句 id）。"""
    sents = sentences_of(script)
    total = round(sents[-1]["end"], 3) if sents else 0.0
    acts = len([s for s in (script.get("shots") or []) if isinstance(s, dict)])

    findings: list[dict] = []
    windows: list[dict] = []

    # (a) 15 秒窗口的具体名词下限
    if sents:
        n_win = max(1, int(math.ceil(total / WINDOW_SEC)))
        for w in range(n_win):
            lo = round(w * WINDOW_SEC, 3)
            hi = round(min(total, (w + 1) * WINDOW_SEC), 3)
            if lo >= total:
                break
            inside = [s for s in sents if s["start"] < hi and s["end"] > lo]
            nouns = [n for s in inside for n in s["nouns"]]
            ids = [s["id"] for s in inside]
            windows.append(
                {
                    "start": lo,
                    "end": hi,
                    "sentence_ids": ids,
                    "nouns": [n["token"] for n in nouns],
                    "count": len(nouns),
                    "ok": len(nouns) >= min_per_15s,
                }
            )
            if len(nouns) < min_per_15s:
                span = f"{ids[0]}–{ids[-1]}" if len(ids) > 1 else (ids[0] if ids else "空")
                findings.append(
                    {
                        "rule": "a",
                        "level": "P0",
                        "sentence_ids": ids,
                        "window": [lo, hi],
                        "msg": (
                            f"第 {lo:.0f}–{hi:.0f}s 窗口（{span}）具体名词 "
                            f"{len(nouns)} 个，下限 {min_per_15s}"
                        ),
                    }
                )

    # (b) 连续 3 句没有动作动词
    run: list[dict] = []
    for s in sents:
        if s["has_action"]:
            run = []
            continue
        run.append(s)
        if len(run) >= ACTION_RUN_LIMIT:
            ids = [x["id"] for x in run]
            findings.append(
                {
                    "rule": "b",
                    "level": "P0",
                    "sentence_ids": ids,
                    "msg": f"连续 {len(ids)} 句没有动作动词（{ids[0]}–{ids[-1]}）",
                }
            )
            run = []

    # (c) 人称词次数 ≥ 幕数
    pronouns = sum(count_pronouns(s["text"]) for s in sents)
    if pronouns < acts:
        findings.append(
            {
                "rule": "c",
                "level": "P1",
                "sentence_ids": [],
                "msg": f"人称词（我/你/我们）{pronouns} 次 < 幕数 {acts}，补观众视角",
            }
        )

    noun_total = sum(len(s["nouns"]) for s in sents)
    p0 = [f for f in findings if f["level"] == "P0"]
    p1 = [f for f in findings if f["level"] == "P1"]
    return {
        "sentences": sents,
        "acts": acts,
        "estimated_sec": total,
        "counts": {
            "sentences": len(sents),
            "concrete_nouns": noun_total,
            "pronouns": pronouns,
            "action_sentences": len([s for s in sents if s["has_action"]]),
        },
        "windows": windows,
        "findings": findings,
        "summary": {"P0": len(p0), "P1": len(p1)},
    }


def render(path: str, result: dict) -> str:
    c = result["counts"]
    lines = [
        f"== {path}",
        (
            f"== 句 {c['sentences']} ｜ 估算 {result['estimated_sec']:.1f}s ｜ "
            f"具体名词 {c['concrete_nouns']} 个 ｜ 人称 {c['pronouns']} 次 ｜ 幕 {result['acts']}"
        ),
    ]
    if not result["findings"]:
        lines.append("✅ 具体性通过")
    for f in result["findings"]:
        lines.append(f"[{f['level']}] ({f['rule']}) {f['msg']}")
    s = result["summary"]
    verdict = "补具体名词/动作" if s["P0"] else ("建议调整" if s["P1"] else "可渲染")
    lines.append(f"== 结论：P0 {s['P0']} 条，P1 {s['P1']} 条 → {verdict}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="具体性闸门：每 15s 具体名词 / 连续 3 句无动作 / 人称次数")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--strict", action="store_true", help="有 P0 时退出码 1")
    ap.add_argument("--json", dest="json_out", help="结构化结果写到该路径")
    ap.add_argument("--min-per-15s", type=int, default=1, help="每 15 秒最少具体名词数（默认 1）")
    a = ap.parse_args(argv)

    if a.min_per_15s < 1:
        print(f"输入错误：--min-per-15s 必须 ≥1（收到 {a.min_per_15s}）")
        return 2

    try:
        script = json.loads(Path(a.script).read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        print(f"输入错误：读取 {a.script} 失败（{e}）")
        return 2
    if not isinstance(script, dict) or not isinstance(script.get("shots"), list) or not script["shots"]:
        print(f"输入错误：{a.script} 里没有 shots 数组")
        return 2

    result = analyze(script, a.min_per_15s)
    result["script"] = str(a.script)
    result["min_per_15s"] = a.min_per_15s
    print(render(a.script, result))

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
