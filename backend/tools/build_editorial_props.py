# -*- coding: utf-8 -*-
"""杂志编辑风（EditorialVideo）props 构建工具。

输入：项目目录下的 editorial.json（或 --input 指定任意同结构 JSON）
输出：backend/storage/renders/<pid>/props.json（composition=EditorialVideo）

editorial.json 结构：
{
  "title": "NOIR EDITORIAL",
  "accent": "#E23A2E",
  "voice": {"src": "voice/projects/<pid>/track.wav", "volume": 1.0},   // 可选
  "bgm":   {"src": "bgm/xxx.mp3", "volume": 0.3},                      // 可选
  "shots": [
    {
      "id": "s1",
      "asset": "glass-panel",              // 必填，见 --list
      "image": "pic/projects/<pid>/a.jpg", // 相对 public/，可选
      "image2": "...",                     // 可选（contact-sheet 用）
      "kicker": "STORY / 04",
      "title": "垂直\\n整合",
      "title2": "...",
      "number": "541",
      "unit": "亿",
      "caption": "04 / 09",
      "meta": ["研发投入", "2026"],
      "theme": "dark",                     // dark|light|red
      "durationSec": 4
    }
  ]
}

用法：
  python -X utf8 backend/tools/build_editorial_props.py --list
  python -X utf8 backend/tools/build_editorial_props.py --project my-pid
  python -X utf8 backend/tools/build_editorial_props.py --input x.json --out y.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
PUBLIC = ROOT / "remotion-engine/public"
CATALOG = ROOT / "remotion-engine/src/ed/catalog.json"
CATALOG_FALLBACK = ROOT / "motion-lab/advanced/assets.json"

FALLBACK_IDS = [
    "split-columns", "duotone-number", "photo-fill", "glass-panel", "card-flock",
    "index-list", "halftone-collage", "marquee-slit", "paparazzi-flash",
    "iris-shutter", "liquid-metal", "contact-sheet",
]
THEMES = {"dark", "light", "red"}
STRUCT_LABELS = {
    "结果", "承诺", "代价", "第一步", "第二步", "第三步",
    "对比", "类比", "行动", "下一条", "钩子", "转折",
}


def load_catalog() -> list[dict]:
    for path in (CATALOG, CATALOG_FALLBACK):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            items = [d for d in data if isinstance(d, dict) and d.get("id")]
            if items:
                return items
        except (OSError, ValueError):
            continue
    return [{"id": i, "cn": i, "bestFor": ""} for i in FALLBACK_IDS]


def check_public(rel: str | None, field: str, errors: list[str]) -> None:
    if not rel:
        return
    if rel.startswith(("http://", "https://")):
        return
    if not (PUBLIC / rel).exists():
        errors.append(f"{field} 不存在：public/{rel}")


def build(data: dict, catalog_ids: set[str]) -> tuple[dict, list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    shots_in = data.get("shots")
    if not isinstance(shots_in, list) or not shots_in:
        return {}, ["editorial.json 缺少 shots 数组"], warnings

    shots = []
    total = 0.0
    for i, s in enumerate(shots_in, 1):
        if not isinstance(s, dict):
            errors.append(f"shots[{i}] 不是对象")
            continue
        asset = str(s.get("asset") or "")
        if asset not in catalog_ids:
            errors.append(f"shots[{i}] asset={asset!r} 不在素材库，可用：{', '.join(sorted(catalog_ids))}")
        theme = s.get("theme") or "dark"
        if theme not in THEMES:
            errors.append(f"shots[{i}] theme={theme!r} 非法（dark/light/red）")
        try:
            dur = float(s.get("durationSec") or 4)
        except (TypeError, ValueError):
            dur = 0
        if dur < 1.5 or dur > 12:
            errors.append(f"shots[{i}] durationSec={dur} 越界（1.5–12s）")
        if not str(s.get("title") or "").strip():
            warnings.append(f"shots[{i}] 没有 title，画面会缺少主标题")
        check_public(s.get("image"), f"shots[{i}].image", errors)
        check_public(s.get("image2"), f"shots[{i}].image2", errors)

        shot = {
            "id": str(s.get("id") or f"s{i}"),
            "asset": asset,
            "title": str(s.get("title") or ""),
            "durationSec": round(dur, 3),
            "theme": theme,
        }
        for key in ("image", "image2", "kicker", "title2", "number", "unit", "caption"):
            if s.get(key):
                shot[key] = s[key]
        if s.get("meta"):
            shot["meta"] = [str(m) for m in s["meta"]]
        if s.get("compare"):
            shot["compare"] = True
        shots.append(shot)
        total += dur

    # ---- 内容诊断：专抓“像 PPT 的杂志片” ----
    if len(shots) >= 6:
        images = {s.get("image") for s in shots if s.get("image")}
        if len(images) <= 1:
            warnings.append(
                "全片只有 1 张图：科普/教程会缺证据。每 15s 至少安排 1 个真实画面"
                "（录屏 / 实物 / 截图 / 图表），不要整片同一张底图。"
            )
    if len(shots) >= 18 and total / len(shots) < 5.5:
        warnings.append(
            f"{len(shots)} 镜 / {total:.1f}s，平均 {total / len(shots):.1f}s/镜，"
            "纯排版镜过密；科普讲解建议合并到 8–12 个概念镜（6–10s/镜）。"
        )
    bad_kickers: list[str] = []
    missing_units: list[str] = []
    for i, s in enumerate(shots, 1):
        kicker = str(s.get("kicker") or "")
        if kicker in STRUCT_LABELS and kicker not in bad_kickers:
            bad_kickers.append(kicker)
        if s.get("asset") in ("duotone-number", "glass-panel") and s.get("number") and not s.get("unit"):
            missing_units.append(f"shots[{i}]={s.get('number')}")
    if bad_kickers:
        warnings.append(
            f"{len(bad_kickers)} 种 kicker 是脚本结构标签（{' / '.join(bad_kickers)}），观众看不懂；"
            "kicker 应写内容标签（如“成本结构”“实测数据”），结构词留在 plan 里。"
        )
    if missing_units:
        warnings.append(
            f"{len(missing_units)} 镜有 number 但没有 unit（{', '.join(missing_units[:6])}"
            f"{' …' if len(missing_units) > 6 else ''}）：大数字应配真实单位做数据镜，页码放 caption。"
        )
    nums = [str(s.get("number")) for s in shots if s.get("number")]
    if len(nums) >= 5 and all(n == f"{i:02d}" for i, n in enumerate(nums, 1)):
        warnings.append(
            "number 从 01 连续递增，看起来是页码：大数字应该承载真实指标（5/12/2.3），页码放 caption。"
        )

    for field in ("voice", "bgm"):
        item = data.get(field)
        if isinstance(item, dict):
            check_public(item.get("src"), field + ".src", errors)

    if errors:
        return {}, errors, warnings

    props = {
        "title": data.get("title") or "NOIR EDITORIAL",
        "accent": data.get("accent") or "#E23A2E",
        "composition": "EditorialVideo",
        "grain": float(data.get("grain") or 0.06),
        "shots": shots,
        "bgm": data.get("bgm"),
        "voice": data.get("voice"),
    }
    return props, errors, warnings


def main() -> int:
    ap = argparse.ArgumentParser(description="构建 EditorialVideo props（杂志编辑风素材库）")
    ap.add_argument("--project", help="项目 id（读 backend/storage/projects/<pid>/editorial.json）")
    ap.add_argument("--input", type=Path, help="直接指定 editorial.json")
    ap.add_argument("--out", type=Path, help="输出 props 路径（缺省 storage/renders/<pid>/props.json）")
    ap.add_argument("--list", action="store_true", help="列出 12 个素材")
    args = ap.parse_args()

    catalog = load_catalog()
    if args.list:
        print(json.dumps(catalog, ensure_ascii=False, indent=1))
        return 0

    if args.input:
        src = args.input
        pid = src.parent.name
    elif args.project:
        pid = args.project
        src = ROOT / "backend/storage/projects" / pid / "editorial.json"
    else:
        print(json.dumps({"error": "需要 --project 或 --input（或 --list）"}, ensure_ascii=False))
        return 2

    if not src.exists():
        print(json.dumps({"error": f"editorial.json 不存在：{src}"}, ensure_ascii=False))
        return 2

    try:
        data = json.loads(src.read_text(encoding="utf-8-sig"))
    except ValueError as e:
        print(json.dumps({"error": f"JSON 解析失败：{e}"}, ensure_ascii=False))
        return 2

    props, errors, warnings = build(data, {d["id"] for d in catalog})
    if errors:
        print(json.dumps({"error": "props 校验失败", "details": errors, "warnings": warnings}, ensure_ascii=False, indent=1))
        return 2

    out = args.out or (ROOT / "backend/storage/renders" / pid / "props.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")
    total = sum(float(s["durationSec"]) for s in props["shots"])
    print(
        json.dumps(
            {
                "ok": True,
                "out": str(out),
                "shots": len(props["shots"]),
                "seconds": round(total, 2),
                "warnings": warnings,
                "next": f"python -X utf8 backend/tools/render_video.py --props \"{out}\" --out \"{out.parent / 'final.mp4'}\"",
            },
            ensure_ascii=False,
            indent=1,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
