# -*- coding: utf-8 -*-
"""AI 能力实测探针：数数 / 长文记忆（AI 科普系列《AI 到底会不会》）。

只做实验与记录，不做判断；结果落 JSON + Markdown，供写稿和录屏使用。

用法（在 backend/ 下）:
  python -X utf8 tools/ai_capability_probe.py --list
  python -X utf8 tools/ai_capability_probe.py --test count --models deepseek-flash,mimo-v2.6-flash,opencode-go
  python -X utf8 tools/ai_capability_probe.py --test count --dry-run
  python -X utf8 tools/ai_capability_probe.py --test memory --text D:/public/book.txt --chars 100000
  python -X utf8 tools/ai_capability_probe.py --test memory --text ... --dry-run

说明:
- 数数：给每个模型一段 100 个汉字的文本，问"共有多少个汉字"，记录回答与是否正确。
- 记忆：把 3 条"暗号"分别插到长文的 10% / 50% / 90% 位置，逐条提问，记录命中。
- 不打印 api_key；模型配置读 app.services.llm.load_models()。
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from datetime import datetime
from pathlib import Path

import httpx

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

CJK = re.compile(r"[\u4e00-\u9fff]")
DIGITS = re.compile(r"\d+")

# 100 个汉字，已用 len(CJK.findall(...)) == 100 校验
COUNT_TEXT = (
    "人工智能正在改变我们工作和学习的方式它能够阅读文本识别图片生成语音"
    "能在几秒钟内写完一段代码但它在一些看似简单的事情上仍然会犯错误"
    "比如数数这件事看起来简单其实并不简单因为模型看到的不是字而是被切开的片段"
)

# 记忆实验的三条暗号：(键, 插入句, 问题, 判定正则)
NEEDLES = [
    ("begin", "记录：蓝鲸项目的验收日期是三月十七日。", "蓝鲸项目的验收日期是哪一天？", r"三月十七|3\s*月\s*17|3\.17|17\s*日"),
    ("middle", "记录：蓝鲸项目的预算是四十七万元。", "蓝鲸项目的预算是多少？", r"四十七万|47\s*万|470000|470,000"),
    ("end", "记录：蓝鲸项目的负责人是林舟。", "蓝鲸项目的负责人是谁？", r"林舟"),
]


def _entry(entry):
    return entry


def chat(entry, prompt: str, max_tokens: int = 256, timeout: float = 300.0) -> dict:
    """单次调用；返回 {text, latency_ms, error}，不抛异常。"""
    started = time.time()
    try:
        resp = httpx.post(
            f"{entry.base_url}/chat/completions",
            headers={"Authorization": f"Bearer {entry.api_key}", **entry.extra_headers},
            json={
                "model": entry.model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0,
                "max_tokens": max_tokens,
            },
            timeout=timeout,
        )
        resp.raise_for_status()
        data = resp.json()
        text = data["choices"][0]["message"]["content"]
        return {"text": text, "latency_ms": int((time.time() - started) * 1000), "error": None}
    except Exception as e:  # noqa: BLE001 — 实验工具，失败要记录下来而不是中断
        return {"text": "", "latency_ms": int((time.time() - started) * 1000), "error": f"{type(e).__name__}: {e}"}


def pick_models(models, ids: str | None, limit: int = 3):
    avail = [m for m in models if m.available]
    if ids:
        wanted = [x.strip() for x in ids.split(",") if x.strip()]
        by_id = {m.id: m for m in avail}
        missing = [x for x in wanted if x not in by_id]
        if missing:
            raise SystemExit(f"模型不可用或不存在：{', '.join(missing)}")
        return [by_id[x] for x in wanted]
    return avail[:limit]


def run_count(models, out_dir: Path, dry_run: bool) -> dict:
    prompt = f"下面这段话一共有多少个汉字？只回答一个数字，不要解释。\n\n{COUNT_TEXT}"
    truth = len(CJK.findall(COUNT_TEXT))
    rows = []
    for m in models:
        if dry_run:
            rows.append({"model": m.id, "name": m.name, "answer": None, "correct": None, "dry_run": True})
            continue
        r = chat(m, prompt, max_tokens=32)
        nums = DIGITS.findall(r["text"] or "")
        answer = int(nums[0]) if nums else None
        rows.append({
            "model": m.id, "name": m.name,
            "answer": answer, "raw": r["text"], "correct": answer == truth,
            "latency_ms": r["latency_ms"], "error": r["error"],
        })
    result = {"test": "count", "truth": truth, "text": COUNT_TEXT, "rows": rows,
              "at": datetime.now().isoformat(timespec="seconds")}
    result["summary"] = {"n": len(rows), "correct": sum(1 for r in rows if r.get("correct")), "truth": truth}
    return result


def build_memory_text(raw: str, chars: int) -> tuple[str, list[dict]]:
    text = raw[:chars]
    n = len(text)
    marks = []
    pieces = []
    last = 0
    for i, (key, needle, question, pattern) in enumerate(NEEDLES):
        pos = int(n * (0.1 + 0.4 * i))
        pieces.append(text[last:pos])
        pieces.append(needle)
        marks.append({"key": key, "needle": needle, "question": question,
                      "pos": pos, "ratio": round(pos / max(1, n), 3), "pattern": pattern})
        last = pos
    pieces.append(text[last:])
    return "".join(pieces), marks


def run_memory(models, text_path: Path, chars: int, out_dir: Path, dry_run: bool) -> dict:
    raw = text_path.read_text(encoding="utf-8", errors="replace")
    if len(raw) < chars:
        raise SystemExit(f"文本只有 {len(raw)} 字，不足 --chars={chars}")
    long_text, marks = build_memory_text(raw, chars)
    rows = []
    for m in models:
        per = []
        for mark in marks:
            prompt = (
                "下面是一篇长文。只根据原文回答，不要猜测；原文没有就回答「原文未提及」。\n"
                f"问题：{mark['question']}\n\n原文：\n{long_text}"
            )
            if dry_run:
                per.append({"key": mark["key"], "hit": None, "answer": None, "dry_run": True})
                continue
            r = chat(m, prompt, max_tokens=128, timeout=600.0)
            hit = bool(re.search(mark["pattern"], r["text"] or ""))
            per.append({"key": mark["key"], "hit": hit, "answer": r["text"],
                        "latency_ms": r["latency_ms"], "error": r["error"]})
        rows.append({"model": m.id, "name": m.name, "positions": per})
    result = {"test": "memory", "chars": len(long_text), "positions": marks,
              "rows": rows, "at": datetime.now().isoformat(timespec="seconds")}
    result["summary"] = {
        "n": len(rows),
        "begin": sum(1 for r in rows if next((p["hit"] for p in r["positions"] if p["key"] == "begin"), False)),
        "middle": sum(1 for r in rows if next((p["hit"] for p in r["positions"] if p["key"] == "middle"), False)),
        "end": sum(1 for r in rows if next((p["hit"] for p in r["positions"] if p["key"] == "end"), False)),
    }
    return result


def write_outputs(result: dict, out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    json_path = out_dir / f"{result['test']}-{stamp}.json"
    md_path = out_dir / f"{result['test']}-{stamp}.md"
    json_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = [f"# {result['test']} 实验结果", "", f"时间：{result['at']}", ""]
    if result["test"] == "count":
        lines += [f"真实汉字数：**{result['truth']}**", "", "| 模型 | 回答 | 正确 | 延迟 |", "|---|---:|---|---:|"]
        for r in result["rows"]:
            lines.append(f"| {r['name']} | {r.get('answer')} | {r.get('correct')} | {r.get('latency_ms')}ms |")
        lines += ["", f"汇总：{result['summary']['correct']}/{result['summary']['n']} 正确"]
    else:
        lines += [f"长文长度：**{result['chars']} 字**", "",
                  "| 模型 | 开头 10% | 中间 50% | 结尾 90% |", "|---|---:|---:|---:|"]
        for r in result["rows"]:
            hits = {p["key"]: p["hit"] for p in r["positions"]}
            lines.append(f"| {r['name']} | {hits.get('begin')} | {hits.get('middle')} | {hits.get('end')} |")
        lines += ["", f"汇总：开头 {result['summary']['begin']}/{result['summary']['n']}、"
                       f"中间 {result['summary']['middle']}/{result['summary']['n']}、"
                       f"结尾 {result['summary']['end']}/{result['summary']['n']} 命中"]
    md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return json_path, md_path


def main() -> int:
    ap = argparse.ArgumentParser(description="AI 能力实测探针（数数 / 长文记忆）")
    ap.add_argument("--list", action="store_true", help="列出可用模型")
    ap.add_argument("--test", choices=["count", "memory"], help="实验类型")
    ap.add_argument("--models", help="逗号分隔的模型 id；默认取前 3 个可用模型")
    ap.add_argument("--text", help="memory 用的长文路径（UTF-8）")
    ap.add_argument("--chars", type=int, default=100000, help="memory 截取字数，默认 100000")
    ap.add_argument("--out", default="storage/experiments", help="输出目录（相对 backend/）")
    ap.add_argument("--dry-run", action="store_true", help="只打印，不调用 API")
    args = ap.parse_args()

    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from app.services.llm import load_models

    models = load_models()
    if args.list:
        for m in models:
            print(f"{m.id:24s} {m.name:32s} {'可用' if m.available else '不可用'}")
        return 0

    if not args.test:
        ap.error("需要 --test count|memory 或 --list")
    picked = pick_models(models, args.models)
    if not picked:
        raise SystemExit("没有可用模型；先在 backend/models.json 配置 base_url/api_key/model")

    print(f"模型：{', '.join(m.id for m in picked)}")
    if args.test == "count":
        print(f"数数文本：{len(CJK.findall(COUNT_TEXT))} 个汉字")
        result = run_count(picked, Path(args.out), args.dry_run)
    else:
        if not args.text:
            ap.error("--test memory 需要 --text <长文路径>")
        text_path = Path(args.text)
        if not text_path.exists():
            raise SystemExit(f"找不到文本：{text_path}")
        result = run_memory(picked, text_path, args.chars, Path(args.out), args.dry_run)

    if args.dry_run:
        print(json.dumps(result, ensure_ascii=False, indent=2))
        print("\n[dry-run] 未调用 API，未写文件。")
        return 0

    json_path, md_path = write_outputs(result, Path(args.out))
    print(f"结果：{json_path}")
    print(f"摘要：{md_path}")
    print(json.dumps(result.get("summary"), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
