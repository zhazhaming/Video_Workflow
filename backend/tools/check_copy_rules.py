# -*- coding: utf-8 -*-
"""文案留存闸门：把「观众为什么愿意看完」拆成三条可测规则（离线、零 LLM）。

R1 开场承诺（P0）
    前 3 句里必须出现「你能得到什么」的收益承诺。
    承诺信号：这能帮你 / 你会知道 / 看完你就能 / 教你 / 让你 / 你只要…就 /
             省下 / 别再 / 少踩 / 三分钟看懂 / 一句话讲清。
    只有数字和反差（「9 个月 6 万星」「它到底是个啥」）→ P0，附修改建议。

R2 术语翻译（单个 P1；同一片 ≥3 处未解释 → P0）
    术语表：星 / DAU / token / PR / API / SDK / 闭环 / 赋能 / 中台 / 私域 / ROI /
            CTR / 转化率 / LTV / GMV / 履约 / 沉淀 / 对齐 / 落盘 / 水位 / 抽检。
    解释信号：就是指 / 意思是 / 简单说 / 也就是 / 相当于 / 换句话说 / 翻译成 /
             说白了 / 通俗讲。看该术语所在句 **前后 ±1 句** 内有没有解释。
    「星」只在星标语境算（数字 + 星，如「6 万星」「16.5k 星」「6 万多人点了星」）；
    「星星」「星座」这类普通词不算。

R3 结尾可带走（P0）
    最后 2 句必须给一个能立刻用的东西。
    有效：具体工具/产品名、操作动词（去用/试试/打开/搜/装/下载/照着做）、
         步骤（第一步/先…再…）、判断二选一（要 X 就…要 Y 就…）。
    无效：单纯「点赞关注收藏」、纯抒情、空提问、只预告下一条 → P0。

用法::

    cd backend && python -X utf8 tools/check_copy_rules.py \\
        --script storage/projects/<pid>/script.json [--strict] [--json <out>]

退出码：0 通过｜1 --strict 且 P0>0｜2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

OPENING_N = 3
ENDING_N = 2
TERM_DENSITY_P0 = 3

# R1 收益承诺信号（正则，允许句内少量字符）
PROMISE_PATTERNS = [
    r"这能帮你",
    r"你会知道",
    r"看完你就能",
    r"看完你就",
    r"教你",
    r"让你",
    r"你只要[^。！？!?；;]{0,20}就",
    r"省下",
    r"别再",
    r"少踩",
    r"三分钟看懂",
    r"一句话讲清",
]

# R2 术语（cn 子串匹配；latin 需词边界；星 单独判断）
LATIN_TERMS = ["DAU", "token", "PR", "API", "SDK", "ROI", "CTR", "LTV", "GMV"]
CN_TERMS = ["闭环", "赋能", "中台", "私域", "转化率", "履约", "沉淀", "对齐", "落盘", "水位", "抽检"]
EXPLAIN_PATTERNS = ["就是指", "意思是", "简单说", "也就是", "相当于", "换句话说", "翻译成", "说白了", "通俗讲"]
# 星：数字（可带 万/k/w）之后 0–12 字内出现星，且不是「星星」/「星座」
STAR_RE = re.compile(r"\d[\d,\.]*\s*[万千kKwW]?[^。！？!?；;，,]{0,12}?星")

# R5 屏上技术词（2026-12-03）：词表在 video-script/references/lexicon.json 的 screen 节。
# 「术语三现」过去只管台词，不管引语卡/场景文字——ai-skill-07ca92 v1 把官方文档原文
# 放上引语卡，40 个字 4 个技术词，零背景观众一句拿不走。这里补上确定性测量。
try:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from app.lexicon import section as _lexicon_section  # noqa: E402

    _SCREEN = _lexicon_section("screen")
except Exception:  # noqa: BLE001
    _SCREEN = {}
JARGON_TERMS = [str(t) for t in (_SCREEN.get("jargon_terms") or [])]
SCREEN_WHITELIST = [str(t) for t in (_SCREEN.get("whitelist") or [])]

# R3 可带走信号
TAKE_ACTION = re.compile(
    r"去用|用起来|试试|试一下|试着|打开|搜一下|搜一搜|装上|装一下|下载|照着做|照着来|点开|点击"
)
TAKE_STEP = re.compile(r"第一步|第二步|第三步|先[^。！？!?；;]{1,20}?再|照着做")
TAKE_CHOICE = re.compile(
    r"要[^。！？!?；;]{1,15}?就[^。！？!?；;]{1,20}?要[^。！？!?；;]{1,15}?就"
    r"|如果[^。！？!?；;]{1,15}?就[^。！？!?；;]{1,20}?否则"
    r"|想[^。！？!?；;]{1,12}?就[^。！？!?；;]{1,12}?不想[^。！？!?；;]{0,12}?就"
)
CTA_RE = re.compile(r"点赞|关注|收藏|转发|评论区|一键三连|投币|三连")
LATIN_PRODUCT = re.compile(r"(?<![A-Za-z])(?:[A-Z]{2,}|[A-Z][a-z]+)(?:[-\s]?\d+(?:\.\d+)?)*(?![A-Za-z])")
QUOTED = re.compile(r"[「『《【]([^」』》】]{1,20})[」』》】]")
DIGIT = re.compile(r"\d")


def sentences_of(script: dict) -> list[dict]:
    """摊平成句子列表：[{'id': 行 id, 'text': 句子, 'end': 句末标点}]。

    保留句末标点，R3 判「空提问」要用；行内多句用 id.2/id.3 区分。
    """
    out: list[dict] = []
    for si, shot in enumerate(script.get("shots") or [], 1):
        if not isinstance(shot, dict):
            continue
        for li, line in enumerate(shot.get("lines") or []):
            if isinstance(line, str):
                text = line
            elif isinstance(line, dict):
                text = str(line.get("text") or "")
            else:
                continue
            base = (line.get("id") if isinstance(line, dict) else None) or f"s{si:02d}_{li}"
            pieces = re.split(r"([。！？!?；;…]+)", text)
            k = 0
            for idx in range(0, len(pieces), 2):
                part = pieces[idx].strip()
                if not part:
                    continue
                end = pieces[idx + 1] if idx + 1 < len(pieces) else ""
                out.append({"id": base if k == 0 else f"{base}.{k + 1}", "text": part, "end": end})
                k += 1
    return out


def _has_promise(text: str) -> str | None:
    for pat in PROMISE_PATTERNS:
        if re.search(pat, text):
            return pat
    return None


def _join(sents: list[dict]) -> str:
    """按句号拼接，既是展示文本，也让承诺/步骤类正则不跨句误配。"""
    return "。".join(s["text"] for s in sents)


def check_r1(sents: list[dict]) -> list[dict]:
    head = sents[:OPENING_N]
    if not head:
        return []
    joined = _join(head)
    if _has_promise(joined):
        return []
    ids = [s["id"] for s in head]
    has_digit = bool(DIGIT.search(joined))
    hint = "数字/反差" if has_digit else "泛泛铺垫"
    return [
        {
            "rule": "R1",
            "level": "P0",
            "sentence_ids": ids,
            "text": joined,
            "suggest": (
                f"前 {len(head)} 句只有{hint}，没有收益承诺；"
                "把第 1 句改成「看完你就能 X」，或在第 3 句补「这能帮你省下 Y」。"
            ),
            "msg": f"开场 {ids[0]}–{ids[-1]} 没有收益承诺（只有{hint}）",
        }
    ]


def _term_hits(sent: dict) -> list[str]:
    text = sent["text"]
    hits: list[str] = []
    for t in LATIN_TERMS:
        if re.search(rf"(?<![A-Za-z]){re.escape(t)}(?![A-Za-z])", text, re.IGNORECASE):
            hits.append(t)
    for t in CN_TERMS:
        if t in text:
            hits.append(t)
    if STAR_RE.search(text) and "星星" not in text and "星座" not in text:
        hits.append("星")
    return hits


def scan_terms(sents: list[dict]) -> list[dict]:
    """扫术语并判定前后 ±1 句内有没有解释（含本句）。"""
    raw: list[dict] = []
    for i, s in enumerate(sents):
        for term in _term_hits(s):
            explained_by = None
            for w in sents[max(0, i - 1): i + 2]:
                if any(p in w["text"] for p in EXPLAIN_PATTERNS):
                    explained_by = w["id"]
                    break
            raw.append(
                {
                    "term": term,
                    "sentence_id": s["id"],
                    "text": s["text"],
                    "explained_by": explained_by,
                }
            )
    return raw


def check_r2(sents: list[dict], raw: list[dict] | None = None) -> list[dict]:
    raw = scan_terms(sents) if raw is None else raw
    unexplained = [h for h in raw if not h["explained_by"]]
    level = "P0" if len(unexplained) >= TERM_DENSITY_P0 else "P1"
    out = []
    for h in unexplained:
        out.append(
            {
                "rule": "R2",
                "level": level,
                "sentence_ids": [h["sentence_id"]],
                "term": h["term"],
                "text": h["text"],
                "suggest": f"「{h['term']}」前后 ±1 句内没有解释；补「也就是…」或「简单说…」。",
                "msg": (
                    f"术语「{h['term']}」未解释（{h['sentence_id']}）"
                    + (f"，全片共 {len(unexplained)} 处，密度过高" if level == "P0" else "")
                ),
            }
        )
    return out


def check_r3(sents: list[dict]) -> list[dict]:
    tail = sents[-ENDING_N:]
    if not tail:
        return []
    joined = _join(tail)
    signals = []
    if TAKE_ACTION.search(joined):
        signals.append("操作动词")
    if TAKE_STEP.search(joined):
        signals.append("步骤")
    if TAKE_CHOICE.search(joined):
        signals.append("二选一判断")
    if LATIN_PRODUCT.search(joined) or QUOTED.search(joined):
        signals.append("具体产品名")
    if signals:
        return []

    ids = [s["id"] for s in tail]
    last = tail[-1]
    if CTA_RE.search(joined):
        reason = "只有点赞/关注/收藏"
    elif str(last.get("end") or "").startswith(("？", "?")) or last["text"].endswith(("吗", "呢")):
        reason = "结尾是空提问"
    elif "下一条" in joined or "下期" in joined:
        reason = "只预告下一条"
    else:
        reason = "纯抒情/复述"
    return [
        {
            "rule": "R3",
            "level": "P0",
            "sentence_ids": ids,
            "text": joined,
            "suggest": (
                f"结尾{reason}，观众拿不走东西；补一个具体工具名 + 动作"
                "（打开 X 试一下），或「要 X 就…要 Y 就…」的判断二选一。"
            ),
            "msg": f"结尾 {ids[0]}–{ids[-1]} {reason}，没有可带走的东西",
        }
    ]


# ---------- R4：指代不明（"这 5 倍…""那 3 个…"前面没有交代是什么） ----------

DANGLING_START = re.compile(r"^(这|那|该|此)\s*([0-9一二三四五六七八九十两]+)\s*(倍|个|条|家|年|天|秒|块|份|种|类)")
NUM_TOKEN = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*(倍|个|条|家|年|天|秒|块|份|种|类)")
CLAUSE_SPLIT = re.compile(r"[，；：,;:]")


def rule_dangling(lines: list[dict]) -> list[dict]:
    """R4：分句以「这/那 + 数量+量词」开头，但前面（同句前半或上一句）没有交代它指什么 → P1。

    为什么要管到分句：这次真实踩的坑就是「看完你就能算清，这 5 倍省下多少」——
    毛病不在句首，在逗号后面那个"这 5 倍"。只看句首的第一版规则漏掉了它。
    """
    out = []
    for i, ln in enumerate(lines):
        text = (ln.get("text") or "").strip()
        if not text:
            continue
        clauses = [c for c in CLAUSE_SPLIT.split(text) if c]
        prev_text = (lines[i - 1].get("text") or "") if i > 0 else ""
        for k, clause in enumerate(clauses):
            m = DANGLING_START.match(clause.strip())
            if not m:
                continue
            unit = m.group(3)
            before = "".join(clauses[:k]) or prev_text
            if unit in before or NUM_TOKEN.search(before):
                continue  # 前面有同量词或数字，算有先行词
            out.append({
                "rule": "R4",
                "level": "P1",
                "line": ln.get("id", f"#{i}"),
                "quote": text[:30],
                "text": text[:60],
                "msg": f"「{m.group(0)}」指代不明：前面没说清是什么的{unit}",
                "issue": f"「{m.group(0)}」指代不明：前面没说清是什么的{unit}",
                "suggest": "补主语/宾语，例：「AI 快 5 倍，能省多少等待」而不是「这 5 倍省下多少」",
            })
            break
    return out


def rule_screen_jargon(sents: list[dict], quote_labels: list[str] | None = None) -> list[dict]:
    """R5：字幕与引语卡里出现未解释的技术原文词 → P1（只报告，不拦渲染）。

    判据来自 script-rules.md「屏上文字与引语卡」：引语卡只放人话引语；
    官方技术原文（frontmatter/生命周期/解析/布尔值…）不许上屏。
    """
    if not JARGON_TERMS:
        return []
    out: list[dict] = []
    blocks: list[tuple[str, str]] = [(s["id"], s["text"]) for s in sents]
    for i, lab in enumerate(quote_labels or [], 1):
        blocks.append((f"quote{i}", str(lab)))
    for sid, text in blocks:
        low = text.lower()
        for term in JARGON_TERMS:
            t = term.lower()
            if not t or t not in low:
                continue
            out.append({
                "rule": "R5",
                "level": "P1",
                "sentence_ids": [sid],
                "term": term,
                "text": text[:60],
                "suggest": (
                    f"「{term}」是技术原文词，屏上观众读不懂；改成「这东西是干什么的 + 能帮你什么」，"
                    "引语卡只放人话引语（见 script-rules.md「屏上文字与引语卡」）。"
                ),
                "msg": f"屏上技术词「{term}」（{sid}）：零背景观众拿不走，改成动作/好处",
            })
    return out


def analyze(script: dict, quote_labels: list[str] | None = None) -> dict:
    sents = sentences_of(script)
    raw_terms = scan_terms(sents)
    findings = check_r1(sents) + check_r2(sents, raw_terms) + check_r3(sents)
    # R4：句首指代不明（P1，只提示不拦；"这 5 倍…"没有主语就是它）
    findings += rule_dangling(sents)
    # R5：屏上技术词（P1，只提示不拦；引语卡尤其要查）
    findings += rule_screen_jargon(sents, quote_labels)
    for f in findings:
        f.setdefault("level", "P0")
        f.setdefault("priority", f["level"])
    p0 = [f for f in findings if f["level"] == "P0"]
    p1 = [f for f in findings if f["level"] == "P1"]

    return {
        "sentences": len(sents),
        "first_ids": [s["id"] for s in sents[:OPENING_N]],
        "last_ids": [s["id"] for s in sents[-ENDING_N:]],
        "terms": raw_terms,
        "findings": findings,
        "summary": {"P0": len(p0), "P1": len(p1)},
    }


def render(path: str, result: dict) -> str:
    terms = result["terms"]
    unexplained = [t for t in terms if not t["explained_by"]]
    lines = [
        f"== {path}",
        (
            f"== 句 {result['sentences']} ｜ 开场 {len(result['first_ids'])} 句 ｜ "
            f"术语 {len(terms)} 处（未解释 {len(unexplained)}） ｜ 结尾 {len(result['last_ids'])} 句"
        ),
    ]
    if not result["findings"]:
        lines.append("✅ 文案留存规则通过")
    for f in result["findings"]:
        lines.append(f"[{f['level']}] {f['rule']} {f['msg']}")
        lines.append(f"      原文：{f['text']}")
        lines.append(f"      建议：{f['suggest']}")
    s = result["summary"]
    if s["P0"]:
        verdict = "改开场/结尾"
    elif any(f.get("rule") == "R5" for f in result["findings"]):
        verdict = "屏上删技术词/改人话"
    elif s["P1"]:
        verdict = "补术语解释"
    else:
        verdict = "可渲染"
    lines.append(f"== 结论：P0 {s['P0']} 条，P1 {s['P1']} 条 → {verdict}")
    return "\n".join(lines)


def _quote_labels(script_path: Path) -> list[str]:
    """读同目录 plan.json 里引语卡的文字（没有 plan / 没有引语卡就返回空）。"""
    plan_path = script_path.parent / "plan.json"
    if not plan_path.exists():
        return []
    try:
        plan = json.loads(plan_path.read_text(encoding="utf-8-sig"))
    except Exception:  # noqa: BLE001
        return []
    labels: list[str] = []
    for shot in plan.get("shots") or []:
        v = ((shot or {}).get("plan") or {}).get("visual") or {}
        if isinstance(v, dict) and v.get("kind") == "quote" and str(v.get("label") or "").strip():
            labels.append(str(v["label"]))
    return labels


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="文案留存闸门：开场承诺 / 术语翻译 / 结尾可带走")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--strict", action="store_true", help="有 P0 时退出码 1")
    ap.add_argument("--json", dest="json_out", help="结构化结果写到该路径")
    a = ap.parse_args(argv)

    try:
        script = json.loads(Path(a.script).read_text(encoding="utf-8-sig"))
    except Exception as e:  # noqa: BLE001
        print(f"输入错误：读取 {a.script} 失败（{e}）")
        return 2
    if not isinstance(script, dict) or not isinstance(script.get("shots"), list) or not script["shots"]:
        print(f"输入错误：{a.script} 里没有 shots 数组")
        return 2

    result = analyze(script, _quote_labels(Path(a.script)))
    result["script"] = str(a.script)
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
