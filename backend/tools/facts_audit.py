# -*- coding: utf-8 -*-
"""事实审计：script.json 数字断言 ↔ research.json 来源匹配（确定性、零 LLM）。

daily 流水线的硬闸门（app/services/daily.py::verify_facts）会 import 本模块按当前
script/research **重算**——facts_audit.json 只是落库快照，以服务端重算为准，手改它无效。

数字断言的提取范围：阿拉伯数字 + 常用计量/比较单位（%、倍、万、亿、年、美元、人…）
+ 网络计数后缀（16.5k / 3w，2026-11-22 v2 修复：此前 k/w 后缀被当成型号字母整条跳过）。
中文数字（二十万、三点五亿）同样纳入。制作参数类数字（等 3 秒、每句字数、1080px）
不是事实断言，自动跳过；型号/规格（K70、5G、A18：字母紧贴数字）跳过。

匹配规则（逐条放宽，命中即 verified 并回填来源 URL）：
1. 「数值+单位」原文在研究节点正文/来源标题里出现（归一化后子串匹配）
2. 裸数值（≥2 位）在研究正文里出现
3. 数值等值：万/亿换算后与正文任一数字相等（如「1.2万」↔「12000」）

句子级溯源（2026-11-22 v2）：台词可带 evidence 字段指向 research 节点 id——
- 数字断言只在被引用节点里找；找不到 → evidence_mismatch（比 unverifiable 更严重：
  说明引用错了证据节点，strict 退出码 1）
- 无数字的叙述句：句中任一 ≥2 字词块在被引用节点正文里出现 → verified
- evidence 指向不存在的节点 → 按 evidence_broken 记入 summary（strict 也拦）

用法:
    cd backend && python -X utf8 tools/facts_audit.py \\
        --script storage/projects/<pid>/script.json \\
        --research storage/projects/<pid>/research.json \\
        [--out storage/projects/<pid>/facts_audit.json] [--strict]
--strict 时存在 unverifiable/evidence_mismatch 数字退出码 1（agent 自检循环用）。
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path

# 数值 + 可选单位（含制作参数单位，提取后统一过滤）
_NUM_RE = re.compile(
    r"(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)"
    r"\s*(%|％|倍|万亿|万|亿|年|美元|美分|元|角|分|人|口|台|辆|次|名|款|家|只|座|度|岁|"
    r"枚|间|场|票|单|件|条|篇|部|集|期|位|公里|千米|米|吨|公斤|千克|克|升|毫升|瓦|时|天|月|"
    r"秒|字|帧|[pP][xX]|[pP]|[kKwW])?"
)
# 制作参数单位（非事实断言）：提取后跳过
_SKIP_UNITS = {"秒", "字", "帧", "px", "PX", "Px", "pX", "P", "p"}
# 无单位的纯小整数多为序数/枚举噪音（第一个、两类…），跳过
_TRIVIAL_BARE = {"0", "1", "2"}

# 中文数字（结尾必须是 万/亿 才当作数量断言；「千万/万万/亿万」是习语不是数字）
_CN_NUM_RE = re.compile(r"[零〇一二两三四五六七八九点十百千万亿]{2,}")
_CN_BLOCK = {"千万", "万万", "亿万"}
_CN_DIG = {"零": 0, "〇": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4,
           "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
_CN_SMALL = {"十": 10, "百": 100, "千": 1000}

# 全角 → 半角（归一化匹配用；两表必须等长）
_FW = "，。！？：；（）【】《》％"
_HD = ",.!?:;()[]<>%"


def _is_ascii_letter(ch: str) -> bool:
    return ("a" <= ch <= "z") or ("A" <= ch <= "Z")


def _norm(s: str) -> str:
    s = (s or "").translate(str.maketrans(_FW, _HD))
    return re.sub(r"[\s,]+", "", s).lower()


def _cn_to_value(cn: str) -> float | None:
    """中文数字 → 数值。支持 三点五亿 / 二十万 / 一百二十亿 / 八千万 / 两万 等口播写法。"""
    s = cn
    mult = 1.0
    if s.endswith("万亿"):
        mult, s = 1e12, s[:-2]
    elif s.endswith("亿"):
        mult, s = 1e8, s[:-1]
    elif s.endswith("万"):
        mult, s = 1e4, s[:-1]
    if not s or mult == 1.0:
        return None
    if "点" in s:
        int_part, frac_part = s.split("点", 1)
        frac = 0.0
        for ch in frac_part:
            if ch not in _CN_DIG:
                return None
            frac = (frac + _CN_DIG[ch]) / 10  # 逐位右移：三五 → 0.35
        try:
            head = _cn_int_value(int_part)
        except ValueError:
            return None
        return (head + frac) * mult
    try:
        return _cn_int_value(s) * mult
    except ValueError:
        return None


def _cn_int_value(s: str) -> float:
    """中文整数段 → 数值（三 / 十二 / 二百五十 / 零八）。空段 = 0。"""
    if not s:
        return 0.0
    if s in _CN_DIG:
        return float(_CN_DIG[s])
    total, cur = 0.0, 0.0
    for ch in s:
        if ch in _CN_DIG:
            cur = float(_CN_DIG[ch])
        elif ch in _CN_SMALL:
            unit = _CN_SMALL[ch]
            total += (cur or 1) * unit
            cur = 0.0
        else:
            raise ValueError(f"非法中文数字字符：{ch}")
    return total + cur


def extract_numbers(text: str) -> list[str]:
    """从口播文本提取「数值+单位」事实断言 token（如 1.08%、4500亿美元、2026年、16.5k）。"""
    out: list[str] = []
    s = text or ""
    for m in _NUM_RE.finditer(s):
        value, unit = m.group(1), m.group(2) or ""
        # 数字前紧贴英文字母（K70、A18、T3 等型号）跳过
        prev = s[m.start() - 1] if m.start() > 0 else ""
        if _is_ascii_letter(prev):
            continue
        # 无单位的裸数字后跟字母（5G、A18）是型号；带计数单位的（16.5k stars）不是
        nxt = s[m.end()] if m.end() < len(s) else ""
        if _is_ascii_letter(nxt) and not unit:
            continue
        if unit in _SKIP_UNITS:
            continue
        if not unit and value in _TRIVIAL_BARE:
            continue
        out.append(value + unit)
    for m in _CN_NUM_RE.finditer(s):
        tok = m.group(0)
        if not tok.endswith(("万", "亿")) or tok in _CN_BLOCK:
            continue
        if _cn_to_value(tok) is None:
            continue
        out.append(tok)
    return out


def numeric_value(token: str) -> float | None:
    """token → 数值（万/亿/万亿/k/w 换算、中文数字；% 取原值；解析失败返回 None）。"""
    if not re.match(r"^[\d.,]", token):
        return _cn_to_value(token)
    m = re.match(r"^([\d.,]+)(.*)$", token)
    if not m:
        return None
    try:
        num = float(m.group(1).replace(",", ""))
    except ValueError:
        return None
    unit = m.group(2)
    if unit == "万" or unit == "w":  # 小写 w=网络计数「万」；大写 W=瓦特，不换算
        num *= 10_000
    elif unit == "亿":
        num *= 100_000_000
    elif unit == "万亿":
        num *= 1_000_000_000_000
    elif unit in ("k", "K"):
        num *= 1_000
    return num


def _close(a: float, b: float) -> bool:
    return abs(a - b) <= max(abs(a), abs(b)) * 1e-9 + 1e-9


def _node_text(node: dict) -> str:
    # v2 节点（research.json v2）用 text 字段；v1 用 year/title/what/why。
    # 不读 text 会让 v2 项目里每个数字都被判 evidence_mismatch（2026-12-02 修）。
    parts = [str(node.get(k) or "") for k in ("year", "title", "what", "why", "text")]
    srcs = [s for s in (node.get("sources") or []) if isinstance(s, dict)]
    parts += [str(s.get("title") or "") for s in srcs]
    return _norm(" ".join(parts))


def _corpus(research: dict) -> tuple[list[str], list[str]]:
    """每个知识节点归一化成一段文本；同时返回每节点第一个来源 URL。"""
    texts: list[str] = []
    urls: list[str] = []
    for node in research.get("nodes") or []:
        if not isinstance(node, dict):
            continue
        srcs = [s for s in (node.get("sources") or []) if isinstance(s, dict)]
        texts.append(_node_text(node))
        urls.append(str(srcs[0].get("url") or "") if srcs else "")
    return texts, urls


def _match_in(tok: str, texts: list[str], urls: list[str],
              corpus_nums: list[float]) -> tuple[str, str]:
    """token ↔ 限定语料匹配；返回 (status, source_url)。"""
    ntok = _norm(tok)
    for i, t in enumerate(texts):
        if ntok and ntok in t:
            return "verified", urls[i] if i < len(urls) else ""
    m = re.match(r"^[\d.,]+", tok)
    bare = _norm(m.group(0)) if m else ""
    if len(bare) >= 2:  # 裸数值子串（限 ≥2 位，避免个位数误命中）
        for i, t in enumerate(texts):
            if bare in t:
                return "verified", urls[i] if i < len(urls) else ""
    v = numeric_value(tok)
    if v is not None and any(_close(v, w) for w in corpus_nums):
        for i, t in enumerate(texts):
            vals = [numeric_value(x) for x in extract_numbers(t)]
            if any(x is not None and _close(v, x) for x in vals):
                return "verified", urls[i] if i < len(urls) else ""
    return "unverifiable", ""


def _content_in(text: str, node_text_norm: str) -> bool:
    """叙述句 ↔ 节点正文：句中任一 n-gram（先 3 后 2）出现在节点里即算对得上。

    用 n-gram 而不是整词块：台词必然是改写（「开个真浏览器」↔ 节点「已装的 Chrome
    渲染」），整词块匹配会全部漏报；2-gram 是 topical 相关的底线信号。
    """
    s = _norm(text)
    grams = [s[i:i + 3] for i in range(len(s) - 2)] + [s[i:i + 2] for i in range(len(s) - 1)]
    return any(g and g in node_text_norm for g in grams)


def audit(script_path: str | Path, research_path: str | Path) -> dict:
    """执行审计并返回结果 dict（daily 硬闸门直接 import 复用）。"""
    script_path = Path(script_path)
    research_path = Path(research_path)
    raw = script_path.read_bytes()
    script = json.loads(raw.decode("utf-8"))
    research = json.loads(research_path.read_text(encoding="utf-8"))

    nodes = [n for n in (research.get("nodes") or []) if isinstance(n, dict)]
    node_map = {
        str(n.get("id") or "").strip(): (_node_text(n),
                                         str(((n.get("sources") or [{}])[0] or {}).get("url") or ""))
        for n in nodes if str(n.get("id") or "").strip()
    }
    all_texts, all_urls = _corpus(research)
    all_nums = [v for t in all_texts for tok in extract_numbers(t) if (v := numeric_value(tok)) is not None]

    items: list[dict] = []
    broken_refs: set[str] = set()
    for si, shot in enumerate(script.get("shots") or [], 1):
        for li, line in enumerate(shot.get("lines") or []):
            text = line.get("text") if isinstance(line, dict) else str(line or "")
            if not text:
                continue
            ev = str(line.get("evidence") or "").strip() if isinstance(line, dict) else ""
            scoped: tuple[list[str], list[str], list[float]] | None = None
            if ev:
                if ev in node_map:
                    t, u = node_map[ev]
                    tnums = [v for tok in extract_numbers(t) if (v := numeric_value(tok)) is not None]
                    scoped = ([t], [u], tnums)
                else:
                    broken_refs.add(ev)
            texts = scoped[0] if scoped else all_texts
            urls = scoped[1] if scoped else all_urls
            nums = scoped[2] if scoped else all_nums
            toks = extract_numbers(text)
            if toks:
                for tok in toks:
                    status, url = _match_in(tok, texts, urls, nums)
                    if ev and scoped and status == "unverifiable":
                        status = "evidence_mismatch"
                    item = {
                        "line_id": f"s{si:02d}_{li}",
                        "text": text[:40],
                        "value": tok,
                        "status": status,
                        "source_url": url,
                    }
                    if ev:
                        item["evidence"] = ev
                    items.append(item)
            elif ev and scoped:
                ok = _content_in(text, scoped[0][0])
                items.append({
                    "line_id": f"s{si:02d}_{li}",
                    "text": text[:40],
                    "value": "",
                    "status": "verified" if ok else "unverifiable",
                    "source_url": scoped[1][0],
                    "evidence": ev,
                })

    mism = [it for it in items if it["status"] == "evidence_mismatch"]
    unver = [it for it in items if it["status"] == "unverifiable"]
    return {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "script_hash": hashlib.sha1(raw).hexdigest(),
        "research_topic": str(research.get("topic") or ""),
        "items": items,
        "summary": {
            "total": len(items),
            "verified": len(items) - len(unver) - len(mism),
            "unverifiable": len(unver),
            "evidence_mismatch": len(mism),
            "evidence_broken": sorted(broken_refs),
        },
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="事实审计：script 数字 ↔ research 来源")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--research", required=True, help="research.json 路径")
    ap.add_argument("--out", default=None, help="输出路径（缺省与 script.json 同目录 facts_audit.json）")
    ap.add_argument("--strict", action="store_true", help="存在 unverifiable/evidence_mismatch 时退出码 1")
    args = ap.parse_args()
    try:
        result = audit(args.script, args.research)
    except FileNotFoundError as e:
        print(json.dumps({"error": f"输入文件缺失：{e.filename}"}, ensure_ascii=False))
        return 2
    except (ValueError, KeyError) as e:
        print(json.dumps({"error": f"JSON 解析失败：{e}"}, ensure_ascii=False))
        return 2
    out_path = Path(args.out) if args.out else Path(args.script).parent / "facts_audit.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    print(json.dumps({
        **result["summary"],
        "out": str(out_path),
        "unverified_values": [f"{it['value']}@{it['line_id']}" for it in result["items"]
                              if it["status"] in ("unverifiable", "evidence_mismatch")][:20],
    }, ensure_ascii=False))
    broken = bool(result["summary"].get("evidence_broken"))
    if args.strict and (result["summary"]["unverifiable"] or result["summary"]["evidence_mismatch"] or broken):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
