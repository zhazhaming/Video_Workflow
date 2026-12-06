# -*- coding: utf-8 -*-
"""小组件动效素材库查询：自然语言选动作（micro-motions.json）。

用法（在 backend/ 下）:
  python -X utf8 tools/micro_motion_library.py --brief
  python -X utf8 tools/micro_motion_library.py --suggest "账单 数字 增长"
  python -X utf8 tools/micro_motion_library.py --show count-up
  python -X utf8 tools/micro_motion_library.py --category chart

只读数据，不生成动画；动画组件在 remotion-engine/src/gen/kits/ 里实现。
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / ".agents" / "skills" / "video-style" / "references" / "micro-motions.json"


def load() -> dict:
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def score(item: dict, q: str) -> int:
    text = " ".join(
        str(item.get(k, "")) for k in ("id", "name", "category", "use", "props", "avoid")
    ).lower()
    tokens = [t for t in re.split(r"[\s,，/、]+", q.lower()) if t]
    s = 0
    for t in tokens:
        if t in text:
            s += 3
        for part in str(item.get("name", "")) + str(item.get("use", "")):
            if t in part.lower():
                s += 1
    return s


def brief(data: dict) -> str:
    lines = [f"micro-motions v{data.get('version')}（{len(data.get('motions', []))} 个动作）"]
    for cat, desc in (data.get("categories") or {}).items():
        ids = [m["id"] for m in data["motions"] if m.get("category") == cat]
        lines.append(f"- {cat}（{desc}）：{', '.join(ids)}")
    return "\n".join(lines)


def show(item: dict) -> str:
    lines = [f"{item['id']}｜{item.get('name')}（{item.get('category')}）"]
    for k in ("use", "duration", "easing", "intensity", "implementation", "props", "avoid"):
        if item.get(k):
            v = item[k]
            if isinstance(v, list):
                v = ", ".join(map(str, v))
            lines.append(f"- {k}: {v}")
    return "\n".join(lines)


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="小组件动效素材库查询")
    group = ap.add_mutually_exclusive_group(required=True)
    group.add_argument("--brief", action="store_true", help="按类别列出全部动作")
    group.add_argument("--suggest", help="自然语言查询，如「账单 数字 增长」")
    group.add_argument("--show", help="查看单个动作")
    group.add_argument("--category", help="按类别列出")
    args = ap.parse_args()

    data = load()
    motions = data.get("motions") or []
    if args.brief:
        print(brief(data))
        return 0
    if args.show:
        hit = next((m for m in motions if m.get("id") == args.show), None)
        if not hit:
            print(f"没有这个动作：{args.show}")
            return 1
        print(show(hit))
        return 0
    if args.category:
        hits = [m for m in motions if m.get("category") == args.category]
        print("\n".join(f"{m['id']}｜{m.get('name')}｜{m.get('use')}" for m in hits) or "没有这个类别")
        return 0
    ranked = sorted(((score(m, args.suggest), m) for m in motions), key=lambda x: -x[0])
    hits = [(s, m) for s, m in ranked if s > 0][:8]
    if not hits:
        print("没有匹配；先 --brief 看全部类别。")
        return 0
    for s, m in hits:
        print(f"[{s}] {m['id']}｜{m.get('name')}｜{m.get('use')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
