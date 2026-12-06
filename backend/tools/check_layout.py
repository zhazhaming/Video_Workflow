# -*- coding: utf-8 -*-
"""版面闸门：卡片文字换行/竖排、卡片压字幕、卡片出安全区、截图裁切。

为什么存在：`check_visual_density` 只查"有没有画面/覆盖全不全"，不查"卡内文字会不会
竖排、卡片会不会压到字幕"。2026-12-01 token 片实测：chart 标签在窄卡里被拆成竖排，
旧闸门全绿但人眼一看就废。本工具做确定性下限检查，渲染前跑。

用法（在 backend/ 下）:
  python -X utf8 tools/check_layout.py --props storage/renders/<pid>/props.json
  python -X utf8 tools/check_layout.py --props ... --strict --out storage/renders/<pid>/layout_check.json

口径：
- 安全区 x 185~895 / y 300~1460；字幕带从 y 1400 开始；
- 卡片默认宽：lower 560 / upper|free 660；可用 visual.style.width 覆盖；
- 文本宽度估算：CJK 按字号全宽，ASCII 按 0.58 字号；> 卡宽-40 判竖排（P0），> 卡宽-80 判换行（P1）。
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

_REPO_ROOT = Path(__file__).resolve().parents[2]
SAFE_X = (185, 895)
SUBTITLE_TOP = 1400
CARD_HEIGHT = {"chart": 520, "compare": 420, "keyword": 420, "cutaway": 300, "stat": 260}


def text_width(text: str, font: float = 28.0) -> float:
    cjk = sum(1 for c in text if "一" <= c <= "鿿")
    other = len(text) - cjk
    return cjk * font + other * font * 0.58


def _card_width(visual: dict) -> tuple[float, str]:
    style = visual.get("style") or {}
    side = str(visual.get("side") or style.get("placement") or "lower")
    width = float(style.get("width") or (560 if side == "lower" else 660))
    return width, side


def _labels(visual: dict) -> list[str]:
    out = [str(visual.get("title") or ""), str(visual.get("label") or "")]
    for item in visual.get("items") or []:
        out.append(str(item).split("|", 1)[0])
    return [x.strip() for x in out if x.strip()]


def check(props: dict, public_dir: Path | None = None) -> dict:
    issues: list[dict] = []
    for gi, shot in enumerate(props.get("shots") or [], start=1):
        visual = shot.get("visual")
        if not isinstance(visual, dict):
            continue
        kind = str(visual.get("kind") or "")
        style = visual.get("style") or {}
        width, side = _card_width(visual)
        x = style.get("x")
        y = style.get("y")

        if x is not None:
            x = float(x)
            if x < SAFE_X[0] or x + width > SAFE_X[1]:
                issues.append({
                    "severity": "P0", "shot": gi, "code": "card_out_safe",
                    "msg": f"卡片 x={x:.0f} width={width:.0f} 超出安全区 {SAFE_X[0]}~{SAFE_X[1]}",
                })

        if y is not None:
            y = float(y)
            h = CARD_HEIGHT.get(kind, 320)
            if y + h > SUBTITLE_TOP:
                issues.append({
                    "severity": "P0", "shot": gi, "code": "card_hits_subtitle",
                    "msg": f"卡片 y={y:.0f} + 高 {h} 压到字幕带（y>{SUBTITLE_TOP}）",
                })

        for label in _labels(visual):
            w = text_width(label)
            if w > width - 40:
                issues.append({
                    "severity": "P0", "shot": gi, "code": "card_text_vertical",
                    "msg": f"「{label}」估算宽 {w:.0f}px > 卡宽-40（{width - 40:.0f}px），会竖排/断字",
                })
            elif w > width - 80:
                issues.append({
                    "severity": "P1", "shot": gi, "code": "card_text_wrap",
                    "msg": f"「{label}」估算宽 {w:.0f}px 接近卡宽，可能换行",
                })

        if kind == "cutaway" and visual.get("image") and public_dir:
            img = public_dir / str(visual["image"])
            if not img.exists():
                issues.append({
                    "severity": "P1", "shot": gi, "code": "cutaway_missing_image",
                    "msg": f"cutaway 图片不存在：{img}",
                })

    return {
        "issues": issues,
        "p0": sum(1 for x in issues if x["severity"] == "P0"),
        "p1": sum(1 for x in issues if x["severity"] == "P1"),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="版面闸门（卡片文字/位置/裁切）")
    ap.add_argument("--props", required=True, type=Path)
    ap.add_argument("--public", default=str(_REPO_ROOT / "remotion-engine" / "public"), type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    props = json.loads(args.props.read_text(encoding="utf-8"))
    result = check(props, args.public)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    for it in result["issues"]:
        print(f"[{it['severity']}] 镜{it['shot']} {it['code']}：{it['msg']}")
    print(f"== 结论：P0 {result['p0']} 条，P1 {result['p1']} 条 → " + ("先修 P0 再渲染" if result["p0"] else ("建议修 P1" if result["p1"] else "可渲染")))
    if args.strict and result["p0"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
