# -*- coding: utf-8 -*-
"""Agent 动效素材库查询工具（自然语言选型）。

给 agent 在视频任务执行时调用：不用读长文档，就能知道 12 个素材是什么、预览在哪、该选哪个。

用法：
  python -X utf8 backend/tools/motion_library.py --list
  python -X utf8 backend/tools/motion_library.py --brief
  python -X utf8 backend/tools/motion_library.py --suggest "高级品牌封面"
  python -X utf8 backend/tools/motion_library.py --suggest "数据 销量 大数字"
  python -X utf8 backend/tools/motion_library.py --preview glass-panel
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "remotion-engine/src/ed/catalog.json"
FALLBACK = ROOT / "motion-lab/advanced/assets.json"

# 自然语言 → 素材。中文关键词按“用户会怎么说”写，英文补充。
KEYWORDS: dict[str, list[str]] = {
    "split-columns": ["开场", "封面", "人像", "分栏", "切割", "竖条", "杂志封面", "cover", "opening"],
    "duotone-number": ["数据", "数字", "销量", "结论", "双色调", "大数字", "红黑", "number", "data"],
    "photo-fill": ["品牌", "关键词", "标题", "填字", "字母", "logo", "brand", "type"],
    "glass-panel": ["玻璃", "毛玻璃", "数据卡", "卖点", "卡片", "悬浮", "glass", "panel"],
    "card-flock": ["合集", "多图", "回顾", "卡片", "翻飞", "堆叠", "card", "stack"],
    "index-list": ["目录", "索引", "排行榜", "要点", "列表", "清单", "index", "list"],
    "halftone-collage": ["回顾", "观点", "印刷", "网点", "拼贴", "复古", "半调", "halftone", "collage"],
    "marquee-slit": ["口号", "品牌词", "转场", "跑马灯", "横缝", "marquee", "slogan"],
    "paparazzi-flash": ["爆点", "反转", "结论", "闪光", "狗仔", "抓拍", "flash", "paparazzi"],
    "iris-shutter": ["章节", "开场", "机械", "快门", "速度", "shutter", "iris"],
    "liquid-metal": ["品牌", "封面", "高级", "金属", "液态", "铬银", "质感", "liquid", "metal"],
    "contact-sheet": ["选片", "多图", "纪实", "印相", "胶片", "六格", "contact", "film"],
}

# 用户说“高级/杂志/不要纸感”时，先给这几个。
DEFAULT_PICKS = ["liquid-metal", "split-columns", "glass-panel"]


def load() -> list[dict]:
    for p in (CATALOG, FALLBACK):
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
            items = [d for d in data if isinstance(d, dict) and d.get("id")]
            if items:
                return items
        except (OSError, ValueError):
            continue
    return []


def score(item: dict, q: str) -> tuple[int, list[str]]:
    text = " ".join(
        str(item.get(k, "")) for k in ("id", "name", "cn", "summary", "bestFor", "theme")
    ).lower()
    tokens = [t for t in re.split(r"[\s,，/、]+", q) if t]
    hits: list[str] = []
    s = 0
    for kw in KEYWORDS.get(item["id"], []):
        k = kw.lower()
        if k in q:
            s += 4
            hits.append(kw)
        elif any(t and t in k for t in tokens):
            s += 2
            if kw not in hits:
                hits.append(kw)
    for token in tokens:
        if token in text:
            s += 1
    return s, hits


def brief(items: list[dict]) -> str:
    lines = [
        "| id | 名称 | 适合 | 预览 |",
        "|---|---|---|---|",
    ]
    for a in items:
        lines.append(f"| `{a['id']}` | {a.get('cn', '')} | {a.get('bestFor', '')} | `{a.get('preview', '')}` |")
    lines += [
        "",
        "自然语言选型：`--suggest \"高级品牌封面\"` / `--suggest \"数据 销量 大数字\"` / `--suggest \"合集 多图 回顾\"`",
        "看效果：打开 `motion-lab/advanced/previews/contact-sheet.jpg` 或对应 `previews/<id>.mp4`。",
    ]
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser(description="Agent 动效素材库查询（自然语言选型）")
    ap.add_argument("--list", action="store_true", help="输出完整 JSON 目录")
    ap.add_argument("--brief", action="store_true", help="输出 Markdown 速查表")
    ap.add_argument("--suggest", default=None, help="自然语言描述，返回推荐素材")
    ap.add_argument("--preview", default=None, help="输出某个素材的预览路径")
    ap.add_argument("--json", action="store_true", help="与 --suggest 搭配，输出 JSON")
    args = ap.parse_args()

    items = load()
    if not items:
        print(json.dumps({"error": "找不到 catalog.json（先确认 remotion-engine/src/ed/catalog.json）"}, ensure_ascii=False))
        return 2

    if args.list:
        print(json.dumps(items, ensure_ascii=False, indent=1))
        return 0

    if args.brief:
        print(brief(items))
        return 0

    if args.preview:
        for a in items:
            if a["id"] == args.preview:
                path = ROOT / a["preview"]
                print(json.dumps({"id": a["id"], "preview": str(path), "exists": path.exists()}, ensure_ascii=False, indent=1))
                return 0
        print(json.dumps({"error": f"未知素材 {args.preview!r}，可用：{', '.join(a['id'] for a in items)}"}, ensure_ascii=False))
        return 2

    if args.suggest is not None:
        q = args.suggest.lower().strip()
        ranked = []
        for a in items:
            s, hits = score(a, q)
            ranked.append((s, a, hits))
        ranked.sort(key=lambda x: (-x[0], items.index(x[1])))
        picked = [r for r in ranked if r[0] > 0][:5]
        if not picked:
            picked = [(0, next(a for a in items if a["id"] == i), []) for i in DEFAULT_PICKS]
        out = [
            {
                "id": a["id"],
                "name": a.get("name", ""),
                "cn": a.get("cn", ""),
                "why": f"命中：{' / '.join(hits)}" if hits else "相关字段命中（按摘要/适合度）",
                "bestFor": a.get("bestFor", ""),
                "preview": a.get("preview", ""),
                "props": a.get("props", ""),
            }
            for _, a, hits in picked
        ]
        if args.json:
            print(json.dumps(out, ensure_ascii=False, indent=1))
        else:
            print(f"query: {args.suggest}")
            for i, o in enumerate(out, 1):
                print(f"{i}. {o['id']} · {o['cn']} — {o['bestFor']}")
                print(f"   {o['why']}")
                print(f"   preview: {o['preview']}")
        return 0

    print(brief(items))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
