# -*- coding: utf-8 -*-
"""组件动效闸门：读 plan.shots[].motion，查单调/缺省/未知动作。

为什么存在：旧闸门只查运镜/转场/覆盖，场景是自由 TSX，读不到组件里用了什么动画，
于是「全片淡入」也能全绿。现在要求每镜在 plan 里声明 motion（id 来自
`.agents/skills/video-style/references/micro-motions.json`），本工具做确定性下限检查。

用法（在 backend/ 下）:
  python -X utf8 tools/check_motion_variety.py --plan storage/projects/<pid>/plan.json
  python -X utf8 tools/check_motion_variety.py --plan ... --strict --out storage/projects/<pid>/motion_check.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / ".agents" / "skills" / "video-style" / "references" / "micro-motions.json"
NUMERIC_KINDS = {"stat", "chart", "compare"}


def load_catalog() -> dict[str, str]:
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    return {m["id"]: m.get("category", "") for m in data.get("motions", [])}


def check(plan: dict, catalog: dict[str, str]) -> dict:
    issues: list[dict] = []
    shots = plan.get("shots") or []
    all_ids: list[str] = []
    cats: list[str] = []
    for gi, shot in enumerate(shots, start=1):
        ms = [str(x) for x in (shot.get("motion") or [])]
        uniq = list(dict.fromkeys(ms))
        all_ids.extend(uniq)
        cats.append(catalog.get(uniq[0], "") if uniq else "")
        unknown = [m for m in uniq if m not in catalog]
        if unknown:
            issues.append({"severity": "P0", "shot": gi, "code": "unknown_motion",
                           "msg": f"未知动作 {unknown}；先查 micro_motion_library.py --brief"})
        if len(uniq) < 2:
            issues.append({"severity": "P0", "shot": gi, "code": "too_few_motions",
                           "msg": f"本镜只声明 {len(uniq)} 个动作；每镜至少 2 个"})
        kind = (shot.get("plan") or {}).get("visual", {}).get("kind") if isinstance(shot.get("plan"), dict) else None
        if kind in NUMERIC_KINDS:
            c = {catalog.get(m, "") for m in uniq}
            if not ({"number", "chart"} & c):
                issues.append({"severity": "P1", "shot": gi, "code": "numeric_missing_motion",
                               "msg": "数字型画面建议至少一个 number/chart 动作（count-up/bar-grow/line-draw）"})
    distinct = len(set(all_ids))
    if distinct < 6:
        issues.append({"severity": "P0", "shot": 0, "code": "too_few_distinct",
                       "msg": f"全片只有 {distinct} 种动作；至少 6 种，避免全片同一套淡入"})
    streak = 1
    for i in range(1, len(cats)):
        if cats[i] and cats[i] == cats[i - 1]:
            streak += 1
            if streak >= 3:
                issues.append({"severity": "P1", "shot": i + 1, "code": "same_category_streak",
                               "msg": f"连续 {streak} 镜主类型都是 {cats[i]}；换一类动作"})
        else:
            streak = 1
    return {
        "shots": len(shots),
        "distinct_motions": distinct,
        "issues": issues,
        "p0": sum(1 for x in issues if x["severity"] == "P0"),
        "p1": sum(1 for x in issues if x["severity"] == "P1"),
    }


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="组件动效闸门")
    ap.add_argument("--plan", required=True, type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    plan = json.loads(args.plan.read_text(encoding="utf-8"))
    result = check(plan, load_catalog())
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    for it in result["issues"]:
        print(f"[{it['severity']}] 镜{it['shot']} {it['code']}：{it['msg']}")
    print(f"== 结论：{result['shots']} 镜 / {result['distinct_motions']} 种动作 / P0 {result['p0']} / P1 {result['p1']} → "
          + ("先修 P0" if result["p0"] else ("建议修 P1" if result["p1"] else "通过")))
    if args.strict and result["p0"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
