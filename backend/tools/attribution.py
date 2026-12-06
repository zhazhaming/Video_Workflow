# -*- coding: utf-8 -*-
"""数据归因（P5-D2 / D3）：把发布台账的表现数据与文案特征对上，写一份**可复核的草稿**。

做的事很窄，只回答一个问题：
    「表现最好 1/3 与最差 1/3，在 具体度 / 句长std / 人称比 / 元素数 / 语法数 上有没有差别？」

口径（写进文档，不藏）：
    完播代理 = 增量点赞率‰ = (最新 likes − 最早 likes) / (最新 plays − 最早 plays) × 1000
    没有两次检查点（24h/72h）的条目退化为「累计点赞率‰」；连 plays 都没有的退化为
    「点赞增量」（跨片不可比，会在文档里标注）。
    样本 < 3 条带 stats 的条目 → 直接写「样本不足，无法归因」，不编结论。

输入：
    backend/storage/publish_log.json（{"entries":[{pid, title, stats:[{at, plays, likes, ...}]}]}）
    --features <json>：{pid: {具体度, 句长std, 人称比, 元素数, 语法数}}；
    也兼容 baseline_audit.py --out 的 {"rows":[{pid, specific_per_100, len_std, ...}]}。

输出：
    docs/attribution-YYYY-MM.md 草稿（默认）+ --json 打印同一份结论。

用法:
    python -X utf8 backend/tools/attribution.py --json
    python -X utf8 backend/tools/attribution.py --features backend/storage/baseline_scores.json --json
    python -X utf8 backend/tools/attribution.py --log tmp/publish_log.json --doc tmp/a.md --json  # 回放/测试

退出码：0 成功（样本不足也是成功，结论照写）｜2 输入错误（文件不存在 / JSON 损坏 / 结构不对）
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
from datetime import datetime
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
REPO = BACKEND.parent
LOG = BACKEND / "storage" / "publish_log.json"
DOCS = REPO / "docs"

MIN_SAMPLE = 3
INSUFFICIENT = "样本不足，无法归因"

# 特征字段别名：中文卡口语名 ↔ baseline_audit 的英文键。
FEATURE_ALIASES = {
    "具体度": "specific_per_100",
    "句长std": "len_std",
    "句长标准差": "len_std",
    "标准差": "len_std",
    "人称比": "pronoun_per_sentence",
    "我们/你": "pronoun_per_sentence",
    "元素数": "elements_per_shot_mean",
    "元素/镜": "elements_per_shot_mean",
    "语法数": "visual_grammar_kinds",
    "语法": "visual_grammar_kinds",
    "句数": "sentences",
    "句均长": "len_mean",
    "数字句比": "digit_sentence_ratio",
    "单层镜比": "single_layer_shot_ratio",
}
FEATURE_LABELS = {
    "specific_per_100": "具体度",
    "len_std": "句长std",
    "pronoun_per_sentence": "人称比",
    "elements_per_shot_mean": "元素数",
    "visual_grammar_kinds": "语法数",
    "sentences": "句数",
    "len_mean": "句均长",
    "digit_sentence_ratio": "数字句比",
    "single_layer_shot_ratio": "单层镜比",
}

KIND_DELTA = "增量点赞率‰（完播代理）"
KIND_CUMULATIVE = "累计点赞率‰（单点退化为代理）"
KIND_LIKES = "点赞增量（跨片不可比）"


def _num(value) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def load_entries(log_path: Path) -> list[dict]:
    """读台账；文件不存在视为 0 条（样本不足，不是错误）。JSON 坏了才算输入错误。"""
    if not log_path.exists():
        return []
    raw = log_path.read_text(encoding="utf-8-sig")
    try:
        data = json.loads(raw)
    except ValueError as exc:
        raise ValueError(f"publish_log.json 不是合法 JSON：{exc}") from None
    if isinstance(data, dict):
        entries = data.get("entries", [])
    elif isinstance(data, list):
        entries = data
    else:
        raise ValueError("publish_log.json 顶层应为 {\"entries\": [...]}")
    if not isinstance(entries, list):
        raise ValueError("publish_log.json 的 entries 应为数组")
    return [e for e in entries if isinstance(e, dict)]


def load_features(path: Path) -> dict[str, dict[str, float]]:
    """读特征表：支持 {pid: {...}} 与 baseline_audit 的 {"rows":[{pid, ...}]} 两种形状。"""
    raw = path.read_text(encoding="utf-8-sig")
    try:
        data = json.loads(raw)
    except ValueError as exc:
        raise ValueError(f"特征表不是合法 JSON：{exc}") from None

    if isinstance(data, dict) and isinstance(data.get("rows"), list):
        mapping = {
            str(row["pid"]): row
            for row in data["rows"]
            if isinstance(row, dict) and row.get("pid")
        }
    elif isinstance(data, dict):
        mapping = {str(pid): feats for pid, feats in data.items() if isinstance(feats, dict)}
    else:
        raise ValueError("特征表顶层应为 {pid: {...}} 或 {\"rows\": [...]}")

    clean: dict[str, dict[str, float]] = {}
    for pid, feats in mapping.items():
        row: dict[str, float] = {}
        for key, value in feats.items():
            number = _num(value)
            if number is None:
                continue
            row[FEATURE_ALIASES.get(key, key)] = number
        if row:
            clean[pid] = row
    return clean


def _ordered_stats(entry: dict) -> list[dict]:
    stats = [s for s in (entry.get("stats") or []) if isinstance(s, dict)]
    if not stats:
        return []
    return [s for _, s in sorted(enumerate(stats), key=lambda item: (str(item[1].get("at") or ""), item[0]))]


def pid_metric(pid: str, entries: list[dict]) -> dict | None:
    """把一个 pid 下所有条目的表现聚合成一个完播代理值。"""
    usable = [e for e in entries if _ordered_stats(e)]
    if not usable:
        return None

    delta_plays = delta_likes = 0.0
    has_delta = True
    latest_plays = latest_likes = 0.0
    has_latest = True
    likes_only = 0.0
    has_likes_only = False

    for entry in usable:
        stats = _ordered_stats(entry)
        if len(stats) >= 2:
            first, last = stats[0], stats[-1]
            plays = [_num(first.get("plays")), _num(last.get("plays"))]
            likes = [_num(first.get("likes")), _num(last.get("likes"))]
            if None in plays or None in likes:
                has_delta = False
            else:
                d_plays = plays[1] - plays[0]
                d_likes = likes[1] - likes[0]
                if d_plays > 0:
                    delta_plays += d_plays
                    delta_likes += d_likes
                else:
                    has_delta = False
        else:
            has_delta = False

        last = stats[-1]
        lp, ll = _num(last.get("plays")), _num(last.get("likes"))
        if lp is None or ll is None or lp <= 0:
            has_latest = False
        else:
            latest_plays += lp
            latest_likes += ll

        last_likes = _num(last.get("likes"))
        first_likes = _num(stats[0].get("likes"))
        if last_likes is not None and first_likes is not None and len(stats) >= 2:
            likes_only += last_likes - first_likes
            has_likes_only = True
        elif last_likes is not None:
            likes_only += last_likes
            has_likes_only = True

    if has_delta and delta_plays > 0:
        value, kind = delta_likes / delta_plays * 1000.0, KIND_DELTA
    elif has_latest and latest_plays > 0:
        value, kind = latest_likes / latest_plays * 1000.0, KIND_CUMULATIVE
    elif has_likes_only:
        value, kind = likes_only, KIND_LIKES
    else:
        return None

    return {
        "pid": pid,
        "entries": len(usable),
        "delta_plays": round(delta_plays, 1) if has_delta else None,
        "delta_likes": round(delta_likes, 1) if has_delta else None,
        "value": round(value, 2),
        "kind": kind,
    }


def build_rows(entries: list[dict]) -> tuple[int, list[dict]]:
    """按 pid 聚合 → 行；返回 (带 stats 的条目数, 按代理值降序的行)。"""
    with_stats = [e for e in entries if _ordered_stats(e)]
    by_pid: dict[str, list[dict]] = {}
    for entry in entries:
        pid = str(entry.get("pid") or "").strip()
        if not pid:
            continue
        by_pid.setdefault(pid, []).append(entry)
    rows = [row for pid, items in by_pid.items() if (row := pid_metric(pid, items)) is not None]
    rows.sort(key=lambda r: (-r["value"], r["pid"]))
    return len(with_stats), rows


def _mean(values: list[float]) -> float | None:
    return sum(values) / len(values) if values else None


def compare_features(
    rows: list[dict],
    features: dict[str, dict[str, float]],
    best: list[dict],
    worst: list[dict],
) -> tuple[list[dict], int]:
    """两组共同特征的均值对比；返回 (table, 可对比特征数)。"""
    best_pids = [r["pid"] for r in best]
    worst_pids = [r["pid"] for r in worst]
    keys: list[str] = []
    for pid in best_pids + worst_pids:
        for key in (features.get(pid) or {}):
            if key not in keys:
                keys.append(key)

    table: list[dict] = []
    for key in keys:
        bvals = [features[pid][key] for pid in best_pids if key in (features.get(pid) or {})]
        wvals = [features[pid][key] for pid in worst_pids if key in (features.get(pid) or {})]
        if not bvals or not wvals:
            continue
        bmean, wmean = _mean(bvals), _mean(wvals)
        delta = bmean - wmean
        allvals = [
            features[pid][key]
            for r in rows
            for pid in [r["pid"]]
            if key in (features.get(pid) or {})
        ]
        std = statistics.pstdev(allvals) if len(allvals) >= 2 else 0.0
        table.append(
            {
                "feature": key,
                "label": FEATURE_LABELS.get(key, key),
                "best_mean": round(bmean, 3),
                "worst_mean": round(wmean, 3),
                "delta": round(delta, 3),
                "direction": "好组更高" if delta > 0 else ("好组更低" if delta < 0 else "持平"),
                "z": round(delta / std, 2) if std > 0 else None,
                "best_n": len(bvals),
                "worst_n": len(wvals),
            }
        )
    table.sort(key=lambda item: (-abs(item["delta"]), item["feature"]))
    return table, len(table)


def _fmt(value, digits: int = 2) -> str:
    if value is None:
        return "—"
    if isinstance(value, (int, float)):
        return f"{value:.{digits}f}"
    return str(value)


def build_markdown(payload: dict, generated_at: str) -> str:
    sample = payload["sample"]
    lines = [
        f"# 数据归因草稿 · {payload['as_of'][:7]}",
        "",
        f"> 由 `backend/tools/attribution.py` 于 {generated_at} 生成；这是**草稿**，不是结论。",
        "> 样本 n<9 时只能当假设，不能当因果；任何特征都要回到具体片子复核。",
        "",
        "## 结论",
        "",
        payload["conclusion"],
        "",
    ]
    if payload.get("reason"):
        lines += [f"原因：{payload['reason']}", ""]

    lines += [
        "## 口径",
        "",
        f"- 完播代理：{payload['metric']['definition']}",
        f"- 本次口径：{'、'.join(payload['metric']['kinds']) or '—'}",
        f"- 带 stats 的条目：{sample['entries_with_stats']} 条；可排名 pid：{sample['pids']} 个。",
        "",
        "## 排名（按完播代理降序）",
        "",
        "| pid | 条目数 | Δ播放 | Δ点赞 | 完播代理 | 口径 |",
        "|---|---:|---:|---:|---:|---|",
    ]
    for row in payload["rows"]:
        lines.append(
            f"| {row['pid']} | {row['entries']} | {_fmt(row['delta_plays'], 1)} | "
            f"{_fmt(row['delta_likes'], 1)} | {_fmt(row['value'])} | {row['kind']} |"
        )
    if not payload["rows"]:
        lines.append("| — | — | — | — | — | — |")

    groups = payload.get("groups")
    if groups:
        best = "、".join(groups["best"]["pids"]) or "—"
        worst = "、".join(groups["worst"]["pids"]) or "—"
        lines += [
            "",
            "## 分档",
            "",
            f"- 表现最好 1/3（{len(groups['best']['pids'])} 个）：{best}",
            f"- 表现最差 1/3（{len(groups['worst']['pids'])} 个）：{worst}",
        ]

    feat = payload.get("features")
    if feat:
        lines += [
            "",
            "## 特征均值对比（好组 − 差组）",
            "",
            "| 特征 | 好组均值 | 差组均值 | 差 | 方向 | z |",
            "|---|---:|---:|---:|---|---:|",
        ]
        for item in feat["table"]:
            lines.append(
                f"| {item['label']} | {_fmt(item['best_mean'])} | {_fmt(item['worst_mean'])} | "
                f"{item['delta']:+.2f} | {item['direction']} | {_fmt(item['z'], 2)} |"
            )
        if not feat["table"]:
            lines.append("| — | — | — | — | — | — |")
        lines += ["", f"可对比特征：{feat['comparable']} / {len(feat['all_keys'])} 个。"]
        if feat.get("skipped"):
            lines += [f"因两组缺值被跳过：{'、'.join(feat['skipped'])}。"]
    elif payload.get("features_provided") is False:
        lines += ["", "## 特征均值对比", "", "未提供 `--features`，本次只做表现排名，无法归因到文案特征。"]

    lines += ["", "## 下一步", ""]
    if payload["conclusion"] == INSUFFICIENT:
        lines += [
            "- 先补数据：发布后 24h / 72h 各回填一次 `publish_log.py stats`（至少 plays/likes 两项），",
            "  带 stats 的条目 ≥3 且覆盖 ≥3 个 pid 再跑本工具。",
            "- 在此之前不要根据本文件改选题/文案；样本不足时任何“规律”都是噪声。",
        ]
    else:
        lines += [
            "- 逐条回到片子复核：好组/差组的特征差是否对应真实观感差异（打开 preview 帧看）。",
            "- 结论只能当假设，下一批至少 6 条做对照，再决定是否改模板。",
        ]
    lines.append("")
    return "\n".join(lines)


def analyze(
    entries: list[dict],
    features: dict[str, dict[str, float]] | None,
    log_path: Path,
    features_path: Path | None,
    doc_path: Path,
) -> dict:
    now = datetime.now().astimezone()
    entries_with_stats, rows = build_rows(entries)

    payload: dict = {
        "as_of": now.strftime("%Y-%m-%d"),
        "generated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "log": str(log_path),
        "features_file": str(features_path) if features_path else None,
        "features_provided": features is not None,
        "doc": str(doc_path),
        "sample": {
            "entries": len(entries),
            "entries_with_stats": entries_with_stats,
            "pids": len(rows),
        },
        "metric": {
            "name": "完播代理",
            "definition": "增量点赞率‰ = (最新 likes − 最早 likes) / (最新 plays − 最早 plays) × 1000",
            "kinds": sorted({row["kind"] for row in rows}),
        },
        "conclusion": "",
        "reason": "",
        "rows": rows,
        "groups": None,
        "features": None,
    }

    # 1) 样本不足：少于 3 条带 stats 的条目，或覆盖不到 3 个 pid（切不出三档）。
    if entries_with_stats < MIN_SAMPLE:
        payload["conclusion"] = INSUFFICIENT
        payload["reason"] = (
            f"带 stats 的条目只有 {entries_with_stats} 条（< {MIN_SAMPLE}），"
            "任何特征对比都会是噪声；先按 24h/72h 回填 plays/likes 再跑。"
        )
        return payload

    if len(rows) < MIN_SAMPLE:
        payload["conclusion"] = INSUFFICIENT
        payload["reason"] = (
            f"带 stats 的条目 {entries_with_stats} 条，但只覆盖 {len(rows)} 个 pid"
            f"（< {MIN_SAMPLE}），切不出表现最好/最差 1/3 两档。"
        )
        return payload

    # 2) 分档：前 1/3 与后 1/3（floor，至少各 1 个）。
    third = max(1, len(rows) // 3)
    best, worst = rows[:third], rows[-third:]
    payload["groups"] = {
        "third": third,
        "best": {"label": "表现最好 1/3", "pids": [r["pid"] for r in best]},
        "worst": {"label": "表现最差 1/3", "pids": [r["pid"] for r in worst]},
    }
    kinds = payload["metric"]["kinds"]
    caveats: list[str] = []
    if len(kinds) > 1:
        caveats.append(f"本次混用 {len(kinds)} 种口径（{'、'.join(kinds)}），跨口径比较只能看方向")
    if len(rows) < 9:
        caveats.append(f"样本 n={len(rows)} 偏小（<9），分档只作方向性提示")

    # 3) 特征对比（需要 --features；缺两组共同字段时同样明说无法归因）。
    if features is None:
        payload["conclusion"] = "已算出完播代理与分档，但未提供特征表，无法归因"
        payload["reason"] = "加 --features <json>（baseline_audit.py --out 的产物）再跑一次。"
        return payload

    table, comparable = compare_features(rows, features, best, worst)
    all_keys = sorted({key for pid in features for key in features[pid]})
    skipped = sorted(set(all_keys) - {item["feature"] for item in table})
    payload["features"] = {
        "all_keys": all_keys,
        "comparable": comparable,
        "skipped": skipped,
        "table": table,
    }
    if comparable == 0:
        payload["conclusion"] = INSUFFICIENT
        payload["reason"] = (
            "表现分档已算出，但两组在特征表里没有共同字段"
            f"（覆盖 pid：{len(set(features) & {r['pid'] for r in rows})} 个），无法做特征归因。"
        )
        return payload

    top_items = [item for item in table if item["z"] is None or abs(item["z"]) >= 0.5][:2] or table[:1]
    pieces = [
        f"{item['label']} 好组 {item['best_mean']:.2f} / 差组 {item['worst_mean']:.2f}"
        f"（{item['direction']}，差 {item['delta']:+.2f}）"
        for item in top_items
    ]
    payload["conclusion"] = (
        f"方向性结论：样本 n={len(rows)}，"
        f"{'、'.join(payload['groups']['best']['pids'])}（好）vs "
        f"{'、'.join(payload['groups']['worst']['pids'])}（差）；"
        + "；".join(pieces)
        + ("。注意：" + "；".join(caveats) + "。" if caveats else "。")
        + " 只当假设，别当因果。"
    )
    payload["reason"] = "样本可排名；特征差是相关，不是因果，需下一批对照验证。"
    return payload


def _write_doc(payload: dict, doc_path: Path) -> None:
    doc_path.parent.mkdir(parents=True, exist_ok=True)
    doc_path.write_text(build_markdown(payload, payload["generated_at"]), encoding="utf-8")


def _emit_error(message: str) -> int:
    print(json.dumps({"error": message}, ensure_ascii=False))
    return 2


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="数据归因草稿：完播代理 + 好坏 1/3 特征对比")
    ap.add_argument("--log", type=Path, default=LOG, help="发布台账路径（默认 backend/storage/publish_log.json）")
    ap.add_argument("--features", type=Path, default=None, help="特征表 json（pid → {具体度,...} 或 baseline_audit 产物）")
    ap.add_argument("--doc", type=Path, default=None, help="草稿输出路径（默认 docs/attribution-YYYY-MM.md）")
    ap.add_argument("--json", action="store_true", help="打印完整 JSON（默认只打印一行结论）")
    args = ap.parse_args(argv)

    try:
        entries = load_entries(args.log)
    except (OSError, ValueError) as exc:
        return _emit_error(f"台账读取失败：{exc}")

    features = None
    if args.features is not None:
        if not args.features.exists():
            return _emit_error(f"特征表不存在：{args.features}")
        try:
            features = load_features(args.features)
        except (OSError, ValueError) as exc:
            return _emit_error(f"特征表读取失败：{exc}")
        if not features:
            return _emit_error(f"特征表里没有可用数值：{args.features}")

    doc_path = args.doc or (DOCS / f"attribution-{datetime.now().astimezone().strftime('%Y-%m')}.md")
    if doc_path.suffix.lower() != ".md":
        return _emit_error(f"--doc 需为 .md 文件：{doc_path}")

    payload = analyze(entries, features, args.log, args.features, doc_path)
    try:
        _write_doc(payload, doc_path)
    except OSError as exc:
        return _emit_error(f"草稿写盘失败：{exc}")

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(f"已写 {doc_path}")
        print(payload["conclusion"])
        if payload.get("reason"):
            print(f"原因：{payload['reason']}")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
