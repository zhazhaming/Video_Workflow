# -*- coding: utf-8 -*-
"""单句时长闸门：一条台词念出来超过 4.5 秒就该改，超过 6 秒不许过。

为什么存在：镜头切短之后，剩下的"长且静"全部来自**单句太长**。
一句 20 字的中文念出来约 4.4 秒；同一镜里再塞两个画面节拍就很挤。
更关键的是：长句是"AI 味"的典型特征（信息堆在一句里，没有停顿、没有递进）。

口径：
  · 时长优先取实测 `durations.json`（TTS 真实秒数），没有就按 4.5 字/秒估
  · P0：单句 > --hard（默认 6.0s）或字数 > 28（渲染硬上限）
  · P1：单句 > --soft（默认 4.5s）
  · 同时给出"在哪切"的建议：优先在逗号/分号处切成两句，并提示切完要重跑语义闸门

用法：
  python -X utf8 backend/tools/check_sentence_length.py --project <pid> [--strict] [--json out.json]
  python -X utf8 backend/tools/check_sentence_length.py --script script.json --durations durations.json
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
except Exception:
    pass

BACKEND = Path(__file__).resolve().parents[1]
PROJECTS = BACKEND / "storage" / "projects"

CJK = re.compile(r"[\u4e00-\u9fff]")
CLAUSE_PUNCT = "，；：,;:"
CHARS_PER_SEC = 4.5


def _text_of(ln) -> str:
    if isinstance(ln, dict):
        return str(ln.get("text") or "")
    return str(ln or "")


def _split_hint(text: str) -> str:
    """给一句超长的话找切点：优先逗号/分号，其次"而/但/所以"这类转折词。"""
    for i, ch in enumerate(text):
        if ch in CLAUSE_PUNCT:
            left, right = text[: i + 1], text[i + 1:]
            if len(CJK.findall(left)) >= 6 and len(CJK.findall(right)) >= 4:
                return f"在「{text[max(0, i - 4):i + 1]}」后断开 → 「{left}」/「{right}」"
    m = re.search(r"(而且|但是|所以|因为|不过|于是|结果)", text)
    if m and m.start() >= 6:
        return f"在「{m.group(1)}」前断开"
    return "没有明显切点：要么删掉修饰语，要么拆成两句（别硬切）"


def analyze(script: dict, durations: dict | None, soft: float, hard: float) -> dict:
    durations = durations or {}
    rows, p0, p1 = [], [], []
    for si, shot in enumerate(script.get("shots") or [], start=1):
        for li, ln in enumerate(shot.get("lines") or []):
            text = _text_of(ln).strip()
            if not text:
                continue
            lid = str((ln.get("id") if isinstance(ln, dict) else None) or f"s{si:02d}_{li}")
            chars = len(CJK.findall(text))
            measured = durations.get(lid)
            secs = float(measured) if measured else round(chars / CHARS_PER_SEC, 2)
            row = {"id": lid, "shot": si, "chars": chars, "secs": round(secs, 2),
                   "measured": bool(measured), "text": text}
            rows.append(row)
            if secs > hard or chars > 28:
                p0.append({**row, "msg": f"{lid} 单句 {secs}s / {chars} 字（硬上限 {hard}s / 28 字）：{text[:24]}",
                           "hint": _split_hint(text)})
            elif secs > soft:
                p1.append({**row, "msg": f"{lid} 单句 {secs}s（软目标 {soft}s）：{text[:24]}",
                           "hint": _split_hint(text)})

    total = sum(r["secs"] for r in rows) or 1
    return {
        "lines": len(rows),
        "total_sec": round(total, 2),
        "avg_sec": round(total / max(1, len(rows)), 2),
        "max_sec": max((r["secs"] for r in rows), default=0),
        "over_soft": len(p1),
        "over_hard": len(p0),
        "p0": p0,
        "p1": p1,
        "rows": rows,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="单句时长闸门：>软目标提示，>硬上限拦截")
    ap.add_argument("--project", default=None)
    ap.add_argument("--script", default=None)
    ap.add_argument("--durations", default=None)
    ap.add_argument("--soft", type=float, default=4.5)
    ap.add_argument("--hard", type=float, default=6.0)
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--json", default=None)
    args = ap.parse_args()

    if args.script:
        script_path = Path(args.script)
    elif args.project:
        script_path = PROJECTS / args.project / "script.json"
    else:
        print("[exit 2] 需要 --project 或 --script", file=sys.stderr)
        return 2
    if not script_path.is_file():
        print(f"[exit 2] 找不到 script：{script_path}", file=sys.stderr)
        return 2

    dur_path = Path(args.durations) if args.durations else (
        PROJECTS / args.project / "durations.json" if args.project else None
    )
    durations = {}
    if dur_path and dur_path.is_file():
        try:
            durations = json.loads(dur_path.read_text(encoding="utf-8"))
        except Exception:
            durations = {}

    res = analyze(json.loads(script_path.read_text(encoding="utf-8")), durations, args.soft, args.hard)
    print(f"== {script_path} ｜ {res['lines']} 句 ｜ 合计 {res['total_sec']}s ｜ "
          f"平均 {res['avg_sec']}s ｜ 最长 {res['max_sec']}s")
    print(f"== 超软目标 {res['over_soft']} 句，超硬上限 {res['over_hard']} 句")
    for f in res["p0"]:
        print(f"[P0] {f['msg']}")
        print(f"     切点建议：{f['hint']}")
    for f in res["p1"]:
        print(f"[P1] {f['msg']}")
    verdict = "打回：先改长句" if res["p0"] else ("建议改写" if res["p1"] else "通过")
    print(f"== 结论：P0 {len(res['p0'])} 条，P1 {len(res['p1'])} 条 → {verdict}")

    if args.json:
        out = Path(args.json)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"== 已写入 {out}")

    if args.strict and res["p0"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
