# -*- coding: utf-8 -*-
"""topic_card：一句话 → 选题卡（离线、纯 stdlib、可测；改进计划 P3-C2）。

卡片字段与 5 个中文概念一一对应（字段名不另造词）：
    who                ← 谁（公司 / 产品 / 人）
    what_happened      ← 发生了什么
    why_now            ← 为什么现在（时间窗 / 触发点）
    why_audience_cares ← 对观众有什么用（用户价值：信息差 / 不会用 / 情绪价值）
    opening_number     ← 开场数字（0–5 秒必须说出口的那个数）
其余三个是机器字段：
    pid_suggest（项目 id 建议）、brief（原句）、worth_doing + reason（能不能开工）

本工具**不联网、不调 LLM、不 import backend/app**，全部靠规则从 brief 抽
拉丁专名 / 书名号 / 引号内容 / 数字+单位 / 时间词；抽不到的字段留空，
并在 reason 的「待补」里点名，交给 video-topic 的 research 阶段补。

判定优先级（避免自相矛盾）：
    1) 命中禁区词（行情预测/个股/彩票/医疗诊断/明星八卦/灾难事故）→ worth_doing=false
    2) 既无数字也无实体 → worth_doing=false，reason="既无数字也无实体，做不出开场数字"
    3) 其余 → worth_doing=true，缺什么写进 reason 的「待补」

弃用词表分两层：BAN_RULES 逐字镜像 backend/app/services/hotspot.py 的 BLOCK_RULES
（那里是权威，tests/test_topic_card.py 用 ast 做防漂移比对），EXTRA_BAN_RULES 是本工具
对同义说法（诊断/股价/事故…）的显式加固；两边重复时以先命中者报词。

用法:
    python -X utf8 backend/tools/topic_card.py --brief "今天 OpenAI 发布 GPT-5.2，训练成本 5 亿美元"
    python -X utf8 backend/tools/topic_card.py --file briefs/idea.md --out card.json
    python -X utf8 backend/tools/topic_card.py --brief "..." --json
    # 文件模式取第一个非标题、非空行作为 brief；给 --out 时只落盘，要同时打印再加 --json
退出码：0 成功（不论 worth_doing 真假）｜2 输入错误（空 brief / 文件不存在 / 写盘失败）
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

CARD_KEYS = (
    "pid_suggest",
    "brief",
    "who",
    "what_happened",
    "why_now",
    "why_audience_cares",
    "opening_number",
    "worth_doing",
    "reason",
)

# --------------------------------------------------------------------------
# 弃用词表。BAN_RULES 必须与 backend/app/services/hotspot.py 的 BLOCK_RULES 逐字一致
# （tests/test_topic_card.py::test_ban_rules_mirror_hotspot 防漂移）；改一处必须同步另一处。
# --------------------------------------------------------------------------
BAN_RULES: list[tuple[str, str]] = [
    (
        r"涨停|跌停|涨幅|跌幅|暴涨|暴跌|大涨|大跌|高开|低开|收盘|开盘|抄底|加仓|减仓|目标价|个股|概念股|市值蒸发|市值重回",
        "行情预测/涨跌点评",
    ),
    (
        r"A股|港股|美股|纳指|道指|沪指|创业板|科创板|北交所|比特币|以太坊|币价",
        "股市/币圈行情",
    ),
    (
        r"彩票|赌球|竞猜|偏方|包治|确诊|治愈率|神医",
        "医疗/博彩等高风险内容",
    ),
    (r"空难|遇难|伤亡|塌方|爆炸事故", "灾难事故"),
    (r"塌房|绯闻|出轨|离婚大战|人设崩塌", "明星八卦"),
]

# hotspot 未覆盖的同义说法：明面上的「医疗诊断 / 明星八卦 / 灾难事故 / 个股」也要拦。
EXTRA_BAN_RULES: list[tuple[str, str]] = [
    (r"股价|市盈率|K线|做多|做空|爆仓", "个股/行情补充"),
    (r"中奖|开奖|双色球|大乐透|押注", "博彩补充"),
    (r"诊断|处方|疗效|治愈|癌症|吃药", "医疗诊断补充"),
    (r"明星|八卦|狗仔|恋情|吃瓜", "明星八卦补充"),
    (r"事故|车祸|地震|火灾|洪水|台风|坠机|矿难", "灾难事故补充"),
]

_BAN_COMPILED = [
    (re.compile(pattern, re.IGNORECASE), category)
    for pattern, category in [*BAN_RULES, *EXTRA_BAN_RULES]
]

# 数字 + 单位：开场数字的唯一来源（没有这一坨就写不出 0–5 秒的钩子）。
NUM_RE = re.compile(
    r"\d+(?:\.\d+)?\s*(?:亿美元|亿元|万美元|万元|美元|元|块|亿|万|千|倍|%|"
    r"纳米|公里|吨|分钟|小时|秒|星|人|家|天|年|个|台|条|次|层|项|款|页|折|GB|TB)"
)
BIG_UNITS = {"亿美元", "亿元", "万美元", "万元", "美元", "元", "块", "亿", "万", "%", "倍"}
MID_UNITS = {
    "千", "纳米", "公里", "吨", "分钟", "小时", "秒", "星", "人", "家", "天",
    "年", "个", "台", "条", "次", "层", "项", "款", "页", "折", "GB", "TB",
}

# 实体：拉丁专名（≥2 字符）、「」、《》、中英文引号内容。
LATIN_RE = re.compile(r"[A-Za-z][A-Za-z0-9\-_.]{1,}")
QUOTE_RES = (
    re.compile(r"「([^」]{1,40})」"),
    re.compile(r"《([^》]{1,40})》"),
    re.compile(r"[“\"]([^”\"]{1,40})[”\"]"),
)

# 时间词按长度降序匹配，避免「刚」吃掉「刚刚」、「本周」被切成「本」+「周」。
TIME_WORDS = (
    "今天起", "今天开始", "今天", "昨天", "前天", "本周", "这周", "上周", "本月", "下月",
    "今年", "去年", "明年", "刚刚", "刚才", "近日", "最近", "近来", "现在", "当前",
)
# 没有时间词时的触发点兜底：这些动词本身就说明「刚发生」。
TRIGGER_WORDS = (
    "发布", "上线", "开源", "官宣", "宣布", "裁员", "降价", "涨价", "收购", "融资",
    "起诉", "停服", "更新", "推出", "调价",
)

# 「对观众有什么用」的规则化映射；problem 只取 video-topic 的三个枚举值。
VALUE_RULES: list[tuple[str, str, str]] = [
    (r"省钱|省下|便宜|降价|降到|降至|免费|成本|价格|收费|亏损|涨价", "信息差", "钱包账：原来多少钱、现在多少钱"),
    (r"替代|失业|裁员|岗位|抢饭碗|转行|效率|提效|自动化", "不会用", "岗位账：哪些活被接走、人还剩什么活"),
    (r"门槛|上手|教程|步骤|小白|零基础|一键", "不会用", "第一步卡点：最浅的那一步能不能照着做"),
    (r"省时|几小时|分钟搞定|提效|速度", "信息差", "时间账：原来多久、现在多久"),
    (r"隐私|安全|风险|泄露|封号|罚款|合规", "情绪价值", "风险账：代价是什么、会不会落到我头上"),
]

# 数字/引号之外的常见技术缩写：它们是词，不是「谁」。
WHO_STOPWORDS = {
    "API", "SDK", "HTTP", "HTTPS", "URL", "HTML", "CSS", "JSON", "GPU", "CPU",
    "USB", "PDF", "CSV", "App", "Web", "OK", "MD",
}

CLAUSE_SPLIT = re.compile(r"[。！？!?；;，,\n]+")
MAX_WHAT = 72


def _clean_text(text: str) -> str:
    """压掉换行/多余空白，保留原文用词（brief 字段要能回读）。"""
    return re.sub(r"\s+", " ", text or "").strip()


def _ban_hit(text: str) -> tuple[str, str] | None:
    for regex, category in _BAN_COMPILED:
        m = regex.search(text)
        if m:
            return m.group(0), category
    return None


def _entities(text: str) -> list[tuple[str, str, int]]:
    """抽实体，按出现顺序返回 (kind, 词, 位置)，同词去重。

    kind ∈ latin（拉丁专名）/ quote（「」、引号）/ title（《》）。
    """
    found: list[tuple[str, str, int]] = []
    for m in LATIN_RE.finditer(text):
        found.append(("latin", m.group(0), m.start()))
    for regex in QUOTE_RES[:2]:
        for m in regex.finditer(text):
            kind = "quote" if regex is QUOTE_RES[0] else "title"
            found.append((kind, m.group(1).strip(), m.start()))
    for m in QUOTE_RES[2].finditer(text):
        found.append(("quote", m.group(1).strip(), m.start()))
    found.sort(key=lambda item: item[2])
    seen: set[str] = set()
    uniq: list[tuple[str, str, int]] = []
    for kind, word, pos in found:
        if not word or word in seen:
            continue
        seen.add(word)
        uniq.append((kind, word, pos))
    return uniq


def _numbers(text: str) -> list[tuple[str, str, int]]:
    """抽「数字+单位」，返回 (去掉内部空格的数字串, 单位, 位置)。"""
    out: list[tuple[str, str, int]] = []
    for m in NUM_RE.finditer(text):
        clean = re.sub(r"\s+", "", m.group(0))
        unit = re.sub(r"^\d+(?:\.\d+)?", "", clean)
        out.append((clean, unit, m.start()))
    return out


def _pick_number(numbers: list[tuple[str, str, int]]) -> str:
    """挑最适合当开场数字的那个：金额/百分比/倍 > 数量 > 其它，同档取最早出现。"""
    best = ""
    best_score = 0
    for clean, unit, _pos in numbers:
        if unit in BIG_UNITS:
            score = 3
        elif unit in MID_UNITS:
            score = 2
        else:
            score = 1
        if score > best_score:
            best, best_score = clean, score
    return best


def _pick_who(entities: list[tuple[str, str, int]]) -> str:
    """「谁」：优先混合大小写的拉丁专名（OpenAI/iPhone），其次全大写，最后引号词。"""
    latin = [e for e in entities if e[0] == "latin" and e[1] not in WHO_STOPWORDS]
    if latin:
        def rank(word: str) -> int:
            has_upper = bool(re.search(r"[A-Z]", word))
            has_lower = bool(re.search(r"[a-z]", word))
            if has_upper and has_lower:
                return 0
            if has_upper:
                return 1
            return 2

        return min(latin, key=lambda e: (rank(e[1]), e[2]))[1]
    # 引号里的短词才当人名/公司名（「AI 写代码」这种短语不算）
    for kind, word, _pos in entities:
        if kind in ("quote", "title") and len(word) <= 12 and " " not in word:
            return word
    return ""


def _strip_time_prefix(clause: str) -> str:
    for word in sorted(TIME_WORDS, key=len, reverse=True):
        if clause.startswith(word):
            return clause[len(word):].lstrip(" 　，,、:：")
    return clause


def _pick_what(text: str) -> str:
    """「发生了什么」：第一个带数字或实体的分句，去掉时间前缀，超长截断。"""
    clauses = [c.strip() for c in CLAUSE_SPLIT.split(text) if c.strip()]
    if not clauses:
        return ""
    chosen = clauses[0]
    for clause in clauses:
        # 有数字/实体，或带「发布/上线/裁员」这类触发动词，才算说清了「发生了什么」。
        if (
            NUM_RE.search(clause)
            or _entities(clause)
            or any(word in clause for word in TRIGGER_WORDS)
        ):
            chosen = clause
            break
    chosen = _strip_time_prefix(chosen)
    if len(chosen) > MAX_WHAT:
        chosen = chosen[:MAX_WHAT].rstrip() + "…"
    return chosen


def _pick_why_now(text: str) -> str:
    """「为什么现在」：时间词 → 时间锚点；没有时间词就看发布/上线/裁员这类触发动词。"""
    earliest: tuple[int, str] | None = None
    for word in sorted(TIME_WORDS, key=len, reverse=True):
        pos = text.find(word)
        if pos < 0:
            continue
        if earliest is None or pos < earliest[0] or (pos == earliest[0] and len(word) > len(earliest[1])):
            earliest = (pos, word)
    if earliest is not None:
        return (
            f"「{earliest[1]}」是时间锚点：事件刚发生/正在发生；"
            "具体日期与触发事件待 research 阶段核实"
        )
    for word in TRIGGER_WORDS:
        pos = text.find(word)
        if pos >= 0:
            return f"「{word}」是刚发生的触发点；具体日期待 research 阶段核实"
    return ""


def _pick_value(text: str) -> str:
    """「对观众有什么用」：命中钱包/岗位/门槛/时间/风险词就给一句话价值方向。"""
    best: tuple[int, str, str, str] | None = None
    for pattern, problem, how in VALUE_RULES:
        m = re.search(pattern, text)
        if not m:
            continue
        if best is None or m.start() < best[0]:
            best = (m.start(), m.group(0), problem, how)
    if best is None:
        return ""
    _pos, keyword, problem, how = best
    return (
        f"观众关心「{keyword}」——走「{problem}」路线；{how}"
        "（具体数字待 research 阶段补）"
    )


def _pid_suggest(text: str, entities: list[tuple[str, str, int]]) -> str:
    """项目 id 建议：拉丁专名 slug + brief 摘要哈希，稳定可复现。"""
    pieces: list[str] = []
    for kind, word, _pos in entities:
        if kind != "latin" or word in WHO_STOPWORDS:
            continue
        slug = re.sub(r"[^a-z0-9]+", "-", word.lower()).strip("-")
        if len(slug) < 2 or slug in pieces:
            continue
        pieces.append(slug)
        if len(pieces) == 2:
            break
    base = "-".join(pieces)[:28].strip("-")
    digest = hashlib.md5(text.encode("utf-8")).hexdigest()[:6]
    return f"{base}-{digest}" if base else f"topic-{digest}"


def build_card(brief: str) -> dict:
    """把一句话变成选题卡（纯函数，无 IO、无网络；空 brief 由 CLI 拦截）。"""
    text = _clean_text(brief)
    card = {key: "" for key in CARD_KEYS}
    card["worth_doing"] = False
    card["brief"] = text
    if not text:
        card["reason"] = "既无数字也无实体，做不出开场数字"
        return card

    # 1) 禁区优先：命中即淘汰，不再给研究字段（避免被当成可开工的卡）。
    hit = _ban_hit(text)
    if hit:
        word, category = hit
        card["pid_suggest"] = _pid_suggest(text, _entities(text))
        card["reason"] = f"命中禁区词「{word}」（{category}），按 video-topic 硬过滤淘汰"
        return card

    entities = _entities(text)
    numbers = _numbers(text)
    card["pid_suggest"] = _pid_suggest(text, entities)
    card["who"] = _pick_who(entities)
    card["what_happened"] = _pick_what(text)
    card["why_now"] = _pick_why_now(text)
    card["why_audience_cares"] = _pick_value(text)
    card["opening_number"] = _pick_number(numbers)

    # 2) 既无数字也无实体：做不出开场数字。
    if not numbers and not entities:
        card["reason"] = "既无数字也无实体，做不出开场数字"
        return card

    # 3) 可做：缺什么就点名，不假装填满。
    card["worth_doing"] = True
    missing = [
        label
        for key, label in (
            ("who", "谁"),
            ("why_now", "为什么现在"),
            ("why_audience_cares", "对观众有什么用"),
            ("opening_number", "开场数字"),
        )
        if not card[key]
    ]
    head = "可做"
    if card["opening_number"]:
        head = f"可做：开场数字「{card['opening_number']}」"
    if missing:
        tail = "；".join(f"缺「{label}」，需要 research 阶段补" for label in missing)
        card["reason"] = f"{head}；待补：{tail}"
    else:
        card["reason"] = (
            "可做：五要素齐（谁/发生了什么/为什么现在/对观众有什么用/开场数字），可直接进 research"
        )
    return card


def _read_brief_file(path: Path) -> str:
    """--file：取第一个非标题、非空行作为 brief（一行一个选题）。"""
    raw = path.read_text(encoding="utf-8-sig")
    for line in raw.splitlines():
        stripped = re.sub(r"^[-*+]\s+", "", line.strip())
        if not stripped or stripped.startswith("#"):
            continue
        return stripped
    return ""


def _emit_error(message: str) -> int:
    print(json.dumps({"error": message}, ensure_ascii=False))
    return 2


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="一句话 → 选题卡（离线规则版；不联网、不调 LLM）"
    )
    source = ap.add_mutually_exclusive_group()
    source.add_argument("--brief", help="一句话 brief，直接给")
    source.add_argument("--file", type=Path, help="brief 文件（取第一个非标题、非空行）")
    ap.add_argument("--out", type=Path, default=None, help="把卡片写到该 json 路径（父目录自动创建）")
    ap.add_argument("--json", action="store_true", help="打印卡片；给了 --out 时默认不打印，加此开关才打印")
    args = ap.parse_args(argv)

    if args.brief is not None:
        brief = args.brief
    elif args.file is not None:
        if not args.file.exists():
            return _emit_error(f"文件不存在：{args.file}")
        try:
            brief = _read_brief_file(args.file)
        except OSError as exc:
            return _emit_error(f"读取失败：{exc}")
        if not _clean_text(brief):
            return _emit_error(f"文件里没有可用的 brief 行：{args.file}")
    else:
        return _emit_error("缺少 --brief 或 --file")

    if not _clean_text(brief):
        return _emit_error("brief 为空：给一句具体的话（谁 + 发生了什么 + 数字）")

    card = build_card(brief)

    if args.out is not None:
        try:
            args.out.parent.mkdir(parents=True, exist_ok=True)
            args.out.write_text(
                json.dumps(card, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
        except OSError as exc:
            return _emit_error(f"写盘失败：{exc}")

    if args.json or args.out is None:
        print(json.dumps(card, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
