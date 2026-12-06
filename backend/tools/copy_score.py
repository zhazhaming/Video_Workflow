# -*- coding: utf-8 -*-
"""文案分数尺：给任意 script.json 打 0~100 分（纯 stdlib、离线、可复现）。

为什么存在：2026-12-02 用户换了文案规则之后问「到底有没有变好」——闸门只判「能不能过」，
不告诉你「好在哪、差在哪」。本工具把「像不像人话」拆成 7 个可测量的维度，给一个能横向
对比、能存档、能看 delta 的分数。它是**尺子不是闸门**：分数高低不影响退出码，
改不改由人判断；要拦门的仍走 review_script.py 与 check_*.py。

7 个维度（权重合计 100）：

====================  ====  ==========================================================
维度                    权重  怎么量（口径见各函数 docstring）
====================  ====  ==========================================================
opening_promise        20   前 3 句有没有「你能得到什么」信号词（>=2 个满分，1 个 15 分）
specificity            20   每百字具体名词数（数字+单位 / 拉丁专名 / 引用词 / 机构名），目标 >=6
closable               15   最后 2 句有没有工具名 / 操作动词 / 步骤 / 二选一判断（4 类命中计分）
jargon                 10   行话是否在 ±1 句内给了人话解释（无行话按满分）
rhythm                 10   句长标准差（目标 5~9 字）；任一句 >28 字（硬上限）该维直接 0 分
dialogue               10   我们/你/我 次数 ÷ 句数，目标 >=0.8
numbers                15   带「数字+单位」的句子占比，目标 >=35%
====================  ====  ==========================================================

单位口径：**一句 = script.json 的一行台词**（TTS 与字幕的最小单元，也是 script-rules 里
「20 字软目标 / 28 字硬上限」的计量单位）。一句里写了两个短句时不再二次切分，
这样同一份稿子的分永远一样。

分层：分维分 + 总分不替代创作判断。审稿人（review_script.py）判「好不好」，
本工具判「像不像人话、有没有具体东西、观众能不能带走」，两者互补。

用法::

    # 单条
    python -X utf8 backend/tools/copy_score.py --script backend/storage/projects/<pid>/script.json
    # 批量（目录下一堆 <pid>/script.json，或直接平铺的 *.json）
    python -X utf8 backend/tools/copy_score.py --dir backend/storage/projects
    # 机器可读
    python -X utf8 backend/tools/copy_score.py --script .../script.json --json
    # 存档（每行一条，带日期与 pid）
    python -X utf8 backend/tools/copy_score.py --script .../script.json --save
    # 两版对比（输出 delta，正数=新版更好）
    python -X utf8 backend/tools/copy_score.py --compare old/script.json new/script.json

退出码：0 成功（分数高低不影响）｜2 输入错误（文件不存在 / JSON 读不了 / 没给参数）
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SAVE = ROOT / "docs" / "copy-scores.jsonl"

# ---------------------------------------------------------------------------
# 权重（合计必须 = 100；tests/test_copy_score.py 会校验）
# ---------------------------------------------------------------------------
WEIGHTS: dict[str, int] = {
    "opening_promise": 20,
    "specificity": 20,
    "closable": 15,
    "jargon": 10,
    "rhythm": 10,
    "dialogue": 10,
    "numbers": 15,
}

DIM_LABELS: dict[str, str] = {
    "opening_promise": "开场承诺",
    "specificity": "具体度",
    "closable": "结尾可带走",
    "jargon": "术语可懂",
    "rhythm": "句长节奏",
    "dialogue": "人称对谈",
    "numbers": "数字证据",
}

# ---------------------------------------------------------------------------
# 词表与启发式（口径写在这里，改阈值只改这一处）
# ---------------------------------------------------------------------------
# 开场承诺：前 3 句里出现任意一个，就算「向观众承诺了一个回报」
PROMISE_WORDS = [
    "这能帮你", "你会知道", "看完你就能", "教你", "让你",
    "省下", "别再", "少踩", "三分钟看懂",
]

# 具体名词（四条启发式，命中即算一个）
UNIT_NOUN = re.compile(
    r"\d[\d,\.]*\s*(?:万亿|亿|万|千|百|%|％|个|次|倍|条|天|年|月|日|秒|分钟|"
    r"小时|元|美元|加元|欧元|块|字|人|台|款|页|步|星|颗|版|岁|GB|TB|MB|kg|km|公里|度)"
)
LATIN_PROPER = re.compile(r"(?<![A-Za-z])(?:[A-Z]{2,}|[A-Z][a-z]+)(?:[-\s]?\d+(?:\.\d+)?)*(?![A-Za-z])")
QUOTED = re.compile(r"[「『《【“]([^」』》】”]{1,30})[」』》】”]")
ORG_SUFFIX = re.compile(
    r"[\u4e00-\u9fff]{2,10}(?:公司|大学|学院|研究院|研究所|实验室|银行|法院|"
    r"政府|集团|协会|委员会|基金会|医院|机场|出版社|电视台|报社)"
)

# 结尾可带走：四类信号
ACTION_VERBS = "做砍换买卖跑修关开发裁涨跌赚亏拿扔装拆停搬点搜装调改省"
STEP_RE = re.compile(r"第[一二三四五六七八九十]步|步骤|照着|先[^。！？；]{0,14}再|再[^。！？；]{0,10}(?:就|才)")
BINARY_RE = re.compile(
    r"要么|或者|还是|二选一|任选|"
    r"(?:要|想|如果|要是)[^。！？；]{0,12}[，,]?[^。！？；]{0,6}(?:就|才|再)[^。！？；]{0,14}"
    r"(?:要|想|用|选|自己)"
)

# 行话表（出现即算「需要解释」；解释只在 ±1 句窗口里找）
TERM_PATTERNS: dict[str, re.Pattern] = {
    "token": re.compile(r"token", re.I),
    "DAU": re.compile(r"\bDAU\b"),
    "MAU": re.compile(r"\bMAU\b"),
    "ROI": re.compile(r"\bROI\b"),
    "API": re.compile(r"\bAPI\b"),
    "PR": re.compile(r"\bPR\b"),
    "SaaS": re.compile(r"\bSaaS\b", re.I),
    "LLM": re.compile(r"\bLLM\b"),
    "RAG": re.compile(r"\bRAG\b"),
    "GMV": re.compile(r"\bGMV\b"),
    "SKU": re.compile(r"\bSKU\b"),
    "转化率": re.compile(r"转化率"),
    "留存率": re.compile(r"留存率"),
    "客单价": re.compile(r"客单价"),
    "复购": re.compile(r"复购"),
    "私域": re.compile(r"私域"),
    "闭环": re.compile(r"闭环"),
    "赋能": re.compile(r"赋能"),
    "获客": re.compile(r"获客"),
    "履约": re.compile(r"履约"),
    "星数": re.compile(r"颗星|万星|\d\s*星数|星数"),
}
# 人话解释信号（±1 句窗口里出现任一个，就算这个行话被解释过）
EXPLAIN_WORDS = [
    "就是", "也就是", "相当于", "等于", "意思是", "说白了", "换句话说",
    "指的是", "比如", "比方", "打个比方",
]

# 句长：28 字是渲染硬上限（script-rules 句子级第 1 条）
HARD_MAX_CHARS = 28
RHYTHM_TARGET = (5.0, 9.0)

GRADE_BANDS = [(85.0, "A"), (70.0, "B"), (55.0, "C")]

_PUNCT_RE = re.compile(r"[，。！？；：、,.!?:;…—\s（）()]")
_NUM_UNIT_FOR_SENTENCE = UNIT_NOUN  # 「数字+单位」同一套口径


def _core(text: str) -> str:
    """去掉标点与空白的句子主干（长度口径，与 check_tone/script-rules 一致）。"""
    return _PUNCT_RE.sub("", text)


def load_lines(script: dict) -> list[dict]:
    """取出全部台词行：[{id, shot, text}]；空稿返回 []（不抛异常）。"""
    out: list[dict] = []
    shots = script.get("shots") or []
    if not isinstance(shots, list):
        return out
    for si, shot in enumerate(shots, start=1):
        lines = (shot or {}).get("lines") or []
        for li, line in enumerate(lines):
            if isinstance(line, dict):
                text = str(line.get("text") or "").strip()
                lid = str(line.get("id") or f"s{si:02d}_{li}")
            else:
                text = str(line or "").strip()
                lid = f"s{si:02d}_{li}"
            if text:
                out.append({"id": lid, "shot": si, "text": text})
    return out


def count_concrete(text: str) -> list[str]:
    """具体名词（四条启发式，去重后返回 token 列表）。"""
    found: list[str] = []
    seen: set[str] = set()

    def add(token: str, kind: str = "") -> None:
        token = token.strip()
        # 机构名启发式会误吃「这次要介绍的公司」这类泛指，含「的/这次」的直接丢
        if kind == "org" and ("的" in token or "这次" in token):
            return
        if token and token not in seen:
            seen.add(token)
            found.append(token)

    for m in UNIT_NOUN.finditer(text):
        add(m.group(0), "unit")
    for m in LATIN_PROPER.finditer(text):
        add(m.group(0), "latin")
    for m in QUOTED.finditer(text):
        add(m.group(0), "quoted")
    for m in ORG_SUFFIX.finditer(text):
        add(m.group(0), "org")
    return found


def count_pronouns(text: str) -> int:
    """我们/你/我（交替匹配保证「我们」只算一次）。"""
    return len(re.findall(r"我们|你|我", text))


# ---------------------------------------------------------------------------
# 七个维度：每个函数返回 (score, value, note)
# ---------------------------------------------------------------------------
def score_opening(lines: list[dict]) -> tuple[float, float, str]:
    head = " ".join(it["text"] for it in lines[:3])
    hits = sorted({w for w in PROMISE_WORDS if w in head})
    if len(hits) >= 2:
        return 20.0, float(len(hits)), f"前 3 句命中 {len(hits)} 个回报信号：{'、'.join(hits)}"
    if len(hits) == 1:
        return 15.0, 1.0, f"前 3 句只命中 1 个回报信号「{hits[0]}」，再加一句更稳"
    return 0.0, 0.0, "前 3 句没有任何「你能得到什么」的信号词（这能帮你/你会知道/看完你就能/教你/让你/省下/别再/少踩/三分钟看懂）"


def score_specificity(lines: list[dict]) -> tuple[float, float, str]:
    chars = sum(len(_core(it["text"])) for it in lines)
    if chars <= 0:
        return 0.0, 0.0, "空稿"
    tokens = [t for it in lines for t in count_concrete(it["text"])]
    density = len(tokens) * 100.0 / chars
    score = 20.0 if density >= 6 else max(0.0, 20.0 * density / 6.0)
    uniq = list(dict.fromkeys(tokens))[:5]
    sample = "、".join(uniq) if uniq else "一个都没有"
    return round(score, 1), round(density, 2), f"每百字 {density:.2f} 个具体名词（目标 ≥6），例：{sample}"


def score_closable(lines: list[dict]) -> tuple[float, float, str]:
    tail = " ".join(it["text"] for it in lines[-2:])
    cats: list[str] = []
    if LATIN_PROPER.search(tail) or QUOTED.search(tail):
        cats.append("工具名")
    if any(v in tail for v in ACTION_VERBS):
        cats.append("操作动词")
    if STEP_RE.search(tail):
        cats.append("步骤")
    if BINARY_RE.search(tail):
        cats.append("二选一判断")
    score = {0: 0.0, 1: 8.0, 2: 13.0}.get(len(cats), 15.0)
    return score, float(len(cats)), ("最后 2 句命中：" + "、".join(cats)) if cats else \
        "最后 2 句没有工具名/操作动词/步骤/二选一判断，观众拿不走东西"


def score_jargon(lines: list[dict]) -> tuple[float, float, str]:
    if not lines:
        return 0.0, 0.0, "空稿"
    hits: list[str] = []
    explained = 0
    for term, rx in TERM_PATTERNS.items():
        idx = next((i for i, it in enumerate(lines) if rx.search(it["text"])), None)
        if idx is None:
            continue
        hits.append(term)
        window = " ".join(it["text"] for it in lines[max(0, idx - 1): idx + 2])
        if any(w in window for w in EXPLAIN_WORDS):
            explained += 1
    if not hits:
        return 10.0, 1.0, "全片没有行话，无需解释"
    ratio = explained / len(hits)
    score = round(10.0 * ratio, 1)
    return score, round(ratio, 2), f"{len(hits)} 个行话里 {explained} 个在 ±1 句内给了人话解释：{'、'.join(hits)}"


def score_rhythm(lines: list[dict]) -> tuple[float, float, str]:
    lens = [len(_core(it["text"])) for it in lines]
    if not lens:
        return 0.0, 0.0, "空稿"
    over = [(it["id"], L) for it, L in zip(lines, lens) if L > HARD_MAX_CHARS]
    sd = round(statistics.pstdev(lens), 2) if len(lens) >= 2 else 0.0
    if over:
        first = over[0]
        return 0.0, sd, \
            f"{len(over)} 句超过 {HARD_MAX_CHARS} 字硬上限（首例 {first[0]} 共 {first[1]} 字），本维直接 0 分"
    if len(lens) < 3:
        return 5.0, sd, "句数不足 3 句，标准差无意义，按中性分"
    lo, hi = RHYTHM_TARGET
    if lo <= sd <= hi:
        score = 10.0
        note = f"句长标准差 {sd:.2f}，落在目标 {lo:g}~{hi:g}：长短交错"
    else:
        dist = (lo - sd) if sd < lo else (sd - hi)
        score = round(10.0 * max(0.0, 1.0 - dist / 5.0), 1)
        why = "太齐（电报/播报感）" if sd < lo else "忽长忽短（剪辑会碎）"
        note = f"句长标准差 {sd:.2f}，偏离目标 {lo:g}~{hi:g}：{why}"
    return score, round(sd, 2), note


def score_dialogue(lines: list[dict]) -> tuple[float, float, str]:
    n = len(lines)
    if not n:
        return 0.0, 0.0, "空稿"
    cnt = sum(count_pronouns(it["text"]) for it in lines)
    ratio = cnt / n
    score = 10.0 if ratio >= 0.8 else round(10.0 * ratio / 0.8, 1)
    return score, round(ratio, 2), f"人称 {cnt} 次 / {n} 句 = {ratio:.2f}（目标 ≥0.8）"


def score_numbers(lines: list[dict]) -> tuple[float, float, str]:
    n = len(lines)
    if not n:
        return 0.0, 0.0, "空稿"
    hit = sum(1 for it in lines if _NUM_UNIT_FOR_SENTENCE.search(it["text"]))
    ratio = hit / n
    score = 15.0 if ratio >= 0.35 else round(15.0 * ratio / 0.35, 1)
    return score, round(ratio, 2), f"带数字+单位的句子 {hit}/{n} = {ratio:.0%}（目标 ≥35%）"


SCORERS = {
    "opening_promise": score_opening,
    "specificity": score_specificity,
    "closable": score_closable,
    "jargon": score_jargon,
    "rhythm": score_rhythm,
    "dialogue": score_dialogue,
    "numbers": score_numbers,
}

# 每个维度不及格时「怎么改」（top3_fixes 用；带 {value} 占位）
FIX_TEMPLATES = {
    "opening_promise": "开场承诺不足：前 3 句补一句回报（这能帮你/看完你就能/教你/省下…），别只报事实",
    "specificity": "具体度太低：把抽象词换成数字+单位、专名、机构名，每百字至少 6 个具体名词",
    "closable": "结尾拿不走东西：最后 2 句给工具名/操作动词/第一步/二选一判断，别用口号收尾",
    "jargon": "行话没解释：第一次出现的词当场给一句人话（就是/相当于/比方），±1 句内完成",
    "rhythm": "句长节奏不对：长短交错——背景句 16~28 字，结论句 6~10 字，且单句不超 28 字",
    "dialogue": "缺人称对谈：补「你/我/我们」，让观众觉得在跟你说话（目标每句 ≥0.8 次）",
    "numbers": "数字证据不足：让 ≥35% 的句子带数字+单位，数字后面跟一句换算",
}


def grade_of(total: float) -> str:
    for floor, g in GRADE_BANDS:
        if total >= floor:
            return g
    return "D"


def score_script(script: dict) -> dict:
    """给一份 script.json（已解析的 dict）打分。空稿返回 0 分而不是抛异常。"""
    lines = load_lines(script)
    dims: dict[str, dict] = {}
    if not lines:
        for name, weight in WEIGHTS.items():
            dims[name] = {"score": 0.0, "value": 0.0, "note": "空稿（没有可打分的台词）"}
        return {"total": 0.0, "grade": "D", "dimensions": dims,
                "top3_fixes": [
                    "空稿：先写出 shots[].lines[].text 再来打分",
                    "空稿：确认 script.json 顶层有 shots 数组、每镜有 lines",
                    "空稿：至少写完开场 3 句再跑分数尺，空稿没有可诊断的东西",
                ],
                "stats": {"shots": 0, "lines": 0, "chars": 0}}

    for name, weight in WEIGHTS.items():
        score, value, note = SCORERS[name](lines)
        score = max(0.0, min(float(weight), float(score)))
        dims[name] = {"score": round(score, 1), "value": value, "note": note}

    total = round(sum(d["score"] for d in dims.values()), 1)
    ranked = sorted(dims.items(), key=lambda kv: (kv[1]["score"] / WEIGHTS[kv[0]], kv[1]["score"]))
    fixes = []
    for name, d in ranked[:3]:
        text = FIX_TEMPLATES[name]
        if name == "rhythm" and d["score"] > 0:
            text = f"句长节奏 {d['score']:.1f}/10：{d['note']}；交代背景可用 16~28 字，结论句压到 6~10 字"
        fixes.append(text)
    return {
        "total": total,
        "grade": grade_of(total),
        "dimensions": dims,
        "top3_fixes": fixes,
        "stats": {
            "shots": len({it["shot"] for it in lines}),
            "lines": len(lines),
            "chars": sum(len(_core(it["text"])) for it in lines),
        },
    }


# ---------------------------------------------------------------------------
# 读写
# ---------------------------------------------------------------------------
def load_script(path: Path) -> dict:
    raw = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(raw, dict):
        raise ValueError("script.json 顶层必须是对象")
    return raw


def pid_of(path: Path) -> str:
    """pid = 父目录名（<pid>/script.json），否则文件名。"""
    return path.parent.name if path.name in ("script.json", "script.v2.json") else path.stem


def collect_targets(script_paths: list[str], dir_path: str | None) -> list[Path]:
    targets: list[Path] = [Path(p) for p in script_paths]
    if dir_path:
        d = Path(dir_path)
        if not d.is_dir():
            raise ValueError(f"目录不存在：{d}")
        if (d / "script.json").exists():
            cand = [d / "script.json"]
        else:
            cand = sorted(d.glob("*.json"))
            if not cand:
                cand = sorted(p for p in d.glob("*/script.json"))
        targets.extend(cand)
    # 去重保序
    seen: set[str] = set()
    out: list[Path] = []
    for p in targets:
        key = str(p.resolve())
        if key not in seen:
            seen.add(key)
            out.append(p)
    return out


def save_rows(rows: list[dict], save_path: Path) -> int:
    """追加写 jsonl（每行一条，带日期与 pid）。返回写入条数。"""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    today = date.today().isoformat()
    n = 0
    with save_path.open("a", encoding="utf-8", newline="\n") as fh:
        for row in rows:
            rec = {
                "date": today,
                "pid": row["pid"],
                "script": row["script"],
                "total": row["total"],
                "grade": row["grade"],
                "dimensions": {k: v["score"] for k, v in row["dimensions"].items()},
            }
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
            n += 1
    return n


def _fmt_row(row: dict) -> str:
    lines = [
        f"[copy_score] {row['pid']}  ({row['stats']['lines']} 句 / {row['stats']['chars']} 字)"
    ]
    for name, weight in WEIGHTS.items():
        d = row["dimensions"][name]
        lines.append(f"  {DIM_LABELS[name]:<6} {d['score']:>5.1f} / {weight:<3} {d['note']}")
    lines.append(f"  总分 {row['total']:.1f}  {row['grade']}")
    lines.append("  top3 该改：")
    for i, f in enumerate(row["top3_fixes"], 1):
        lines.append(f"   {i}. {f}")
    return "\n".join(lines)


def _compare_rows(a: dict, b: dict) -> dict:
    delta_total = round(b["total"] - a["total"], 1)
    dims = {}
    for name, weight in WEIGHTS.items():
        sa, sb = a["dimensions"][name]["score"], b["dimensions"][name]["score"]
        dims[name] = {"a": sa, "b": sb, "delta": round(sb - sa, 1), "weight": weight}
    worse = sorted(dims.items(), key=lambda kv: kv[1]["delta"])[:3]
    return {
        "a": {"pid": a["pid"], "total": a["total"], "grade": a["grade"]},
        "b": {"pid": b["pid"], "total": b["total"], "grade": b["grade"]},
        "delta": {"total": delta_total, "dimensions": dims},
        "note": "正数 = b 比 a 好" + (
            "；退步最大的维度：" + "、".join(f"{DIM_LABELS[k]}{v['delta']:+.1f}" for k, v in worse)
            if delta_total < 0 else ""),
    }


def main(argv: list[str] | None = None) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001 — 老终端不支持时忽略
        pass

    ap = argparse.ArgumentParser(description="文案分数尺：给 script.json 打 0~100 分（尺子，不拦门）")
    ap.add_argument("--script", action="append", default=[], help="script.json 路径（可重复）")
    ap.add_argument("--dir", help="批量：含 <pid>/script.json 的项目目录，或平铺 *.json 的目录")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--save", action="store_true", help=f"追加到 {DEFAULT_SAVE}（每行一条，带日期与 pid）")
    ap.add_argument("--save-path", default=str(DEFAULT_SAVE), help="存档路径覆盖（测试用）")
    ap.add_argument("--compare", nargs=2, metavar=("OLD", "NEW"), help="两版对比，输出 delta（正数=新版更好）")
    args = ap.parse_args(argv)

    try:
        if args.compare:
            pa, pb = Path(args.compare[0]), Path(args.compare[1])
            for p in (pa, pb):
                if not p.is_file():
                    raise ValueError(f"文件不存在：{p}")
            ra, rb = score_script(load_script(pa)), score_script(load_script(pb))
            ra["pid"], rb["pid"] = pid_of(pa), pid_of(pb)
            ra["script"], rb["script"] = str(pa), str(pb)
            cmp_obj = _compare_rows(ra, rb)
            if args.json:
                print(json.dumps(cmp_obj, ensure_ascii=False, indent=2))
            else:
                print(f"[copy_score] 对比 {cmp_obj['a']['pid']} → {cmp_obj['b']['pid']}")
                print(f"  总分 {cmp_obj['a']['total']:.1f}({cmp_obj['a']['grade']}) → "
                      f"{cmp_obj['b']['total']:.1f}({cmp_obj['b']['grade']})  "
                      f"delta {cmp_obj['delta']['total']:+.1f}")
                for name, d in cmp_obj["delta"]["dimensions"].items():
                    print(f"  {DIM_LABELS[name]:<6} {d['a']:>5.1f} → {d['b']:>5.1f}  {d['delta']:+.1f}")
                print(f"  {cmp_obj['note']}")
            return 0

        if not args.script and not args.dir:
            ap.error("至少给 --script 或 --dir（或用 --compare OLD NEW）")
            return 2

        targets = collect_targets(args.script, args.dir)
        if not targets:
            raise ValueError("没有找到任何 script.json")
        rows: list[dict] = []
        for p in targets:
            if not p.is_file():
                raise ValueError(f"文件不存在：{p}")
            row = score_script(load_script(p))
            row["pid"], row["script"] = pid_of(p), str(p)
            rows.append(row)
    except ValueError as e:
        print(f"[copy_score] 输入错误：{e}")
        return 2
    except json.JSONDecodeError as e:
        print(f"[copy_score] 输入错误：JSON 解析失败：{e}")
        return 2

    if args.save:
        wrote = save_rows(rows, Path(args.save_path))
        if not args.json:
            print(f"[copy_score] 已追加 {wrote} 条到 {args.save_path}")

    if args.json:
        print(json.dumps(rows[0] if len(rows) == 1 else rows, ensure_ascii=False, indent=2))
    else:
        for i, row in enumerate(rows):
            if i:
                print()
            print(_fmt_row(row))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
