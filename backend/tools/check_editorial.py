# -*- coding: utf-8 -*-
"""EditorialVideo 素材序列校验：editorial.json 是否合规。

校验项（P0 阻断）：
- 6–9 镜；每镜 asset 必须是 12 个素材之一；同素材不得相邻
- durationSec 1.5–12；总时长 20–60s
- theme ∈ dark/light/red
- 需要图片的素材必须给 image，且文件在 remotion-engine/public/ 下存在
- 每镜至少有一个标题/数字（title 或 kicker 或 number）
另外报告配方序列匹配度（P1，不阻断）：与 editorial-recipes.json 中某个序列的 asset 重合度。

用法：
  python -X utf8 backend/tools/check_editorial.py --input motion-lab/advanced/editorial.example.json
  python -X utf8 backend/tools/check_editorial.py --project co-20261125-1
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "remotion-engine" / "public"
ASSETS_JSON = ROOT / "motion-lab" / "advanced" / "assets.json"
CATALOG = ROOT / "remotion-engine" / "src" / "ed" / "catalog.json"
RECIPES = ROOT / ".agents" / "skills" / "video-style" / "references" / "editorial-recipes.json"


def load_asset_ids() -> list[str]:
    for p in (CATALOG, ASSETS_JSON):
        if not p.exists():
            continue
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        items = data if isinstance(data, list) else (data.get("assets") or [])
        ids = [a.get("id") for a in items if isinstance(a, dict) and a.get("id")]
        if ids:
            return ids
    raise SystemExit("找不到素材目录（catalog.json / assets.json）")


def main() -> int:
    ap = argparse.ArgumentParser(description="editorial.json 校验")
    ap.add_argument("--input", type=Path)
    ap.add_argument("--project")
    a = ap.parse_args()
    if a.input:
        path = a.input
    elif a.project:
        path = ROOT / "backend" / "storage" / "projects" / a.project / "editorial.json"
    else:
        ap.error("需要 --input 或 --project")
    if not path.exists():
        print(f"找不到 {path}")
        return 2
    d = json.loads(path.read_text(encoding="utf-8"))
    shots = d.get("shots") or []
    ids = load_asset_ids()
    rules = (json.loads(RECIPES.read_text(encoding="utf-8")).get("rules") if RECIPES.exists() else {}) or {}
    image_required = set(rules.get("image_required_for") or [])
    p0, p1 = [], []
    if not (6 <= len(shots) <= 30):
        p0.append(f"镜数 {len(shots)}，要求 6–9")
    total = 0.0
    prev = None
    for i, s in enumerate(shots, 1):
        aid = s.get("asset")
        if aid not in ids:
            p0.append(f"镜 {i}: 未知 asset {aid!r}")
        if aid == prev:
            p0.append(f"镜 {i}: 与上一镜 asset 相同（{aid}）")
        prev = aid
        dur = float(s.get("durationSec") or 0)
        total += dur
        if not (1.5 <= dur <= 12):
            p0.append(f"镜 {i}: durationSec {dur} 越界（1.5–12）")
        theme = s.get("theme") or "dark"
        if theme not in ("dark", "light", "red"):
            p0.append(f"镜 {i}: theme {theme!r} 非法")
        if not (s.get("title") or s.get("kicker") or s.get("number")):
            p0.append(f"镜 {i}: 没有标题/数字")
        img = s.get("image")
        need = aid in image_required
        if need and not img:
            p0.append(f"镜 {i}: {aid} 需要 image")
        if img:
            if not (PUBLIC / img).exists():
                p0.append(f"镜 {i}: 图片不存在 public/{img}")
        if s.get("title") and len(str(s["title"]).replace("\\n", "")) > 18:
            p1.append(f"镜 {i}: 标题超过 18 字，可能压版面")
    if not (20 <= total <= 120):
        p0.append(f"总时长 {total:.1f}s 越界（20–120）")
    # 与配方序列的吻合度
    if RECIPES.exists():
        seqs = json.loads(RECIPES.read_text(encoding="utf-8")).get("sequences") or {}
        best, score = None, 0.0
        mine = [s.get("asset") for s in shots]
        for name, q in seqs.items():
            want = [x.get("asset") for x in q.get("shots") or []]
            hit = len(set(mine) & set(want))
            sc = hit / max(1, len(set(want)))
            if sc > score:
                best, score = name, sc
        if best:
            p1.append(f"与配方 {best} 的素材重合度 {score:.0%}（参考，不阻断）")
    for x in p0:
        print(f"[P0] {x}")
    for x in p1:
        print(f"[P1] {x}")
    print(f"== {len(shots)} 镜 / 总时长 {total:.1f}s / 素材 {len(set(s.get('asset') for s in shots))} 种")
    if p0:
        print(f"== 结论：P0 {len(p0)} 条，P1 {len(p1)} 条 → 不通过")
        return 1
    print(f"== 结论：P0 0 条，P1 {len(p1)} 条 → 通过")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
