# -*- coding: utf-8 -*-
"""调研证据闸门：校验 research.json（证据底座）齐不齐、可不可溯源。

为什么存在：文案「太干 / 数据没摸透」的第一根因是写作阶段没有真材料——
research.json 以前是可选输入，机制卡「事实必须来自 research.json」在
没有 research.json 时形同虚设。2026-11-22 起调研是硬阶段：每条项目必须
产出 research.json（v2），本闸门退出码 0 才许进 video-script 写稿。

v2 节点结构（向后兼容 v1 的 year/title/what/why/sources，但 v2 字段为硬要求）：

{
  "topic": "...",
  "as_of": "2026-11-22",                     // 调研日期（数据有时效）
  "nodes": [
    {
      "id": "n1",                             // 句子级 evidence 引用它
      "kind": "number|case|quote|anchor",     // 证据类型（硬要求）
      "year": "...", "title": "...", "what": "...", "why": "...",
      "sources": [{"title": "...", "url": "..."}],   // ≥1 条带 url
      "quote": "原话逐字引用（kind=quote 必填）",
      "who": "说话人/出处主体（kind=quote 必填）",
      "assets": ["screenshot:官网定价页", "photo:..."]  // 可选：素材线索（视频制作阶段消费）
    }
  ]
}

kind 口径（数量为硬线）：
  number  核心数字/数据（开场数字、换算锚点）        ≥3 条
  case    真实案例（谁/做了什么/结果数字）            ≥1 条
  quote   真实引语（原话 + 说话人 + 出处）            ≥1 条
  anchor  反差/对比锚点（开场钩子的材料）             ≥1 条

另：--mechanism 给出时，机制卡里出现的每个数字必须能在 research 正文里
找到（复用 facts_audit 的提取与匹配）——「机制卡里不写资料外的事实与数字」
从约定变成机器校验。

用法：
    cd backend && python -X utf8 tools/check_dossier.py \\
        --research storage/projects/<pid>/research.json \\
        [--mechanism storage/projects/<pid>/mechanism.json] [--json]
退出码：0 通过 ｜ 1 不通过 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path

try:  # pytest / cwd=backend 下走包导入；直接执行脚本时走同目录导入
    from tools.facts_audit import _norm, extract_numbers, numeric_value, _close
except Exception:  # noqa: BLE001
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from facts_audit import _norm, extract_numbers, numeric_value, _close

KINDS = ("number", "case", "quote", "anchor")
KIND_LABEL = {"number": "核心数字", "case": "真实案例", "quote": "真实引语", "anchor": "反差锚点"}
KIND_MIN = {"number": 3, "case": 1, "quote": 1, "anchor": 1}
MIN_NODES = 8
STALE_DAYS = 30


def _mech_text(mech: dict) -> str:
    """机制卡全部叙述字段拼成一段文本（供数字溯源）。"""
    keys = ("topic", "audience", "phenomenon", "counterintuitive", "why_hard",
            "cost", "analogy", "misconception")
    parts = [str(mech.get(k) or "") for k in keys]
    for step in mech.get("steps") or []:
        if isinstance(step, dict):
            parts += [str(step.get(k) or "") for k in ("name", "what")]
    return " ".join(parts)


def check_research(research: dict) -> tuple[list[dict], list[dict]]:
    """校验 research.json v2 结构，返回 (issues, warnings)。"""
    issues: list[dict] = []
    warnings: list[dict] = []

    if not str(research.get("topic") or "").strip():
        issues.append({"code": "topic_missing", "msg": "research.json 缺 topic"})
    as_of = str(research.get("as_of") or "").strip()
    if not as_of:
        issues.append({
            "code": "as_of_missing",
            "msg": "缺 as_of（调研日期）——数据有时效，没有日期的证据底座不可信",
            "hint": "写调研当天的日期，格式 YYYY-MM-DD",
        })
    else:
        try:
            day = datetime.strptime(as_of[:10], "%Y-%m-%d")
            if datetime.now() - day > timedelta(days=STALE_DAYS):
                warnings.append({
                    "code": "as_of_stale",
                    "msg": f"调研日期 {as_of[:10]} 距今超过 {STALE_DAYS} 天，核心数字建议复核",
                })
        except ValueError:
            warnings.append({"code": "as_of_bad", "msg": f"as_of 无法按日期解析：{as_of}"})

    nodes = [n for n in (research.get("nodes") or []) if isinstance(n, dict)]
    if len(nodes) < MIN_NODES:
        issues.append({
            "code": "nodes_few",
            "msg": f"证据节点只有 {len(nodes)} 条（至少 {MIN_NODES} 条）",
            "hint": "调研要摸透：数字、案例、引语、反差锚点各就各位，8 条起步",
        })

    ids: list[str] = []
    for i, node in enumerate(nodes, start=1):
        where = f"节点{i}"
        nid = str(node.get("id") or "").strip()
        if not nid:
            issues.append({
                "code": "node_id_missing", "node": where,
                "msg": f"{where} 缺 id——台词的 evidence 字段要引用它（句子级溯源）",
            })
        else:
            ids.append(nid)
        kind = str(node.get("kind") or "").strip()
        if kind not in KINDS:
            issues.append({
                "code": "node_kind_missing", "node": where,
                "msg": f"{where}（{nid or '无 id'}）缺 kind 或 kind 不合法：{kind or '空'}",
                "hint": f"kind 四选一：{' / '.join(f'{k}={KIND_LABEL[k]}' for k in KINDS)}",
            })
        if not (str(node.get("title") or "").strip() and str(node.get("what") or "").strip()):
            issues.append({
                "code": "node_body_missing", "node": where,
                "msg": f"{where}（{nid or '无 id'}）缺 title 或 what——证据要说清是什么",
            })
        srcs = [s for s in (node.get("sources") or []) if isinstance(s, dict)]
        if not srcs:
            issues.append({
                "code": "node_source_missing", "node": where,
                "msg": f"{where}（{nid or '无 id'}）没有任何 sources——没有出处的证据不上屏",
            })
        elif not any(str(s.get("url") or "").strip() for s in srcs):
            issues.append({
                "code": "node_source_no_url", "node": where,
                "msg": f"{where}（{nid or '无 id'}）的 sources 没有带 url",
            })
        if kind == "quote":
            if not str(node.get("quote") or "").strip() or not str(node.get("who") or "").strip():
                issues.append({
                    "code": "quote_incomplete", "node": where,
                    "msg": f"{where}（{nid or '无 id'}）是引语节点但缺 quote（原话）或 who（说话人）",
                    "hint": "真实引语必须逐字引用原话 + 说话人，台词转述、画面上引用卡",
                })
        if kind == "number":
            joined = str(node.get("title") or "") + str(node.get("what") or "")
            if not re.search(r"\d", joined):
                warnings.append({
                    "code": "number_node_no_digit", "node": where,
                    "msg": f"{where}（{nid}）标了 number 但 title/what 里没有数字",
                })

    dup = {x for x in ids if ids.count(x) > 1}
    if dup:
        issues.append({"code": "node_id_dup", "msg": f"节点 id 重复：{'、'.join(sorted(dup))}"})

    by_kind: dict[str, int] = {k: 0 for k in KINDS}
    for node in nodes:
        k = str(node.get("kind") or "")
        if k in by_kind:
            by_kind[k] += 1
    for k, need in KIND_MIN.items():
        if by_kind[k] < need:
            issues.append({
                "code": f"kind_{k}_few",
                "msg": f"{KIND_LABEL[k]}（{k}）只有 {by_kind[k]} 条（至少 {need} 条）",
                "hint": {
                    "number": "开场数字、中段换算锚点都要有真数",
                    "case": "至少一个真实案例：谁/做了什么/结果数字",
                    "quote": "至少一条逐字引语（quote+who+sources），画面做引用卡",
                    "anchor": "开场反差要靠对比锚点撑（前后/彼此/预期 vs 现实）",
                }[k],
            })
    return issues, warnings


def check_mechanism_sources(mech: dict, research: dict) -> list[dict]:
    """机制卡里的每个数字必须能在 research 正文找到（不写资料外的事实）。"""
    issues: list[dict] = []
    corpus = _norm(_mech_text(mech))
    tokens = extract_numbers(corpus)
    # 中文数字（二十万、三点五亿）也纳入
    for tok in re.findall(r"[零〇一二两三四五六七八九点十百千万亿]{2,}", corpus):
        if tok.endswith(("万", "亿")) and tok not in ("千万", "万万") and numeric_value(tok) is not None:
            tokens.append(tok)
    if not tokens:
        return issues

    nodes = [n for n in (research.get("nodes") or []) if isinstance(n, dict)]
    texts = [
        _norm(" ".join(
            [str(n.get(k) or "") for k in ("year", "title", "what", "why")]
            + [str(s.get("title") or "") for s in (n.get("sources") or []) if isinstance(s, dict)]
        ))
        for n in nodes
    ]
    corpus_nums = [v for t in texts for tok in extract_numbers(t) if (v := numeric_value(tok)) is not None]
    for tok in tokens:
        ntok = _norm(tok)
        ok = bool(ntok) and any(ntok in t for t in texts)
        if not ok:
            m = re.match(r"^[\d.,]+", tok)
            bare = _norm(m.group(0)) if m else ""
            ok = len(bare) >= 2 and any(bare in t for t in texts)
        if not ok:
            v = numeric_value(tok)
            ok = v is not None and any(_close(v, w) for w in corpus_nums)
        if not ok:
            issues.append({
                "code": "mechanism_fact_unverified",
                "msg": f"机制卡里的数字「{tok}」在 research.json 里找不到出处",
                "hint": "机制卡不写资料外的事实与数字：换成本次调研带出处的数字，或回炉补调研",
            })
    return issues


def audit(research_path: str | Path, mechanism_path: str | Path | None = None) -> dict:
    """执行校验，返回结果 dict（可被 daily/agent 自检复用）。"""
    research = json.loads(Path(research_path).read_text(encoding="utf-8-sig"))
    issues, warnings = check_research(research)
    mech_note = None
    if mechanism_path is not None:
        mech_path = Path(mechanism_path)
        if mech_path.exists():
            mech = json.loads(mech_path.read_text(encoding="utf-8-sig"))
            mech_issues = check_mechanism_sources(mech, research)
            issues += mech_issues
            mech_note = f"机制卡数字溯源：{len(mech_issues)} 条找不到出处"
        else:
            warnings.append({
                "code": "mechanism_absent",
                "msg": f"未找到机制卡 {mech_path.name}（科普/讲解类必须有）",
            })
    nodes = [n for n in (research.get("nodes") or []) if isinstance(n, dict)]
    by_kind = {k: 0 for k in KINDS}
    for n in nodes:
        k = str(n.get("kind") or "")
        if k in by_kind:
            by_kind[k] += 1
    return {
        "pass": not issues,
        "issues": issues,
        "warnings": warnings,
        "stats": {
            "nodes": len(nodes),
            "by_kind": by_kind,
            "as_of": str(research.get("as_of") or ""),
            "topic": str(research.get("topic") or ""),
            "mechanism": mech_note,
        },
    }


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="调研证据闸门：research.json v2 校验")
    ap.add_argument("--research", required=True, help="research.json 路径")
    ap.add_argument("--mechanism", default=None, help="mechanism.json 路径（给出则校验机制卡数字溯源）")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--out", default=None, help="把结果写入指定 json 文件")
    args = ap.parse_args()
    # --out 是显式路径（调用方自担）；不新增 --project 参数，故无 pid 校验面
    if args.out and ".." in str(Path(args.out)):
        print("[check_dossier] --out 不允许包含路径穿越片段")
        return 2

    rpath = Path(args.research)
    if not rpath.exists():
        print(f"[check_dossier] 找不到调研文件：{rpath}")
        print("  → 调研是硬阶段：每条项目必须先产出 research.json（8+ 带出处节点）再写稿")
        return 2
    try:
        result = audit(rpath, args.mechanism)
    except (ValueError, KeyError) as e:
        print(f"[check_dossier] JSON 解析失败：{e}")
        return 2

    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        st = result["stats"]
        kinds = "、".join(f"{KIND_LABEL[k]} {v}" for k, v in st["by_kind"].items())
        print(f"[check_dossier] {st['topic'][:40]}（{st['nodes']} 节点，as_of={st['as_of'] or '缺失'}；{kinds}）")
        for it in result["issues"]:
            print(f"  ✗ {it['msg']}  → {it.get('hint', '')}")
        for it in result["warnings"]:
            print(f"  ! {it['msg']}")
        if st.get("mechanism"):
            print(f"  {st['mechanism']}")
        print("  结果：" + ("通过" if result["pass"] else "不通过"))
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
