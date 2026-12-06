# -*- coding: utf-8 -*-
"""一次性迁移：给旧 plan.json 的每个镜头补 1:1 的 `lines`（分镜点唯一入口改成显式声明）。

旧版 build_props 按 script 幕自动切镜（一幕一刀），plan 镜头项只有 `plan`；新口径要求
`plan.shots[i].lines` 明确列出本镜覆盖的台词 id。本工具把旧数据按原切点（1:1）补成显式
数据——**不是运行时兜底**，迁移完代码里就没有「缺 lines 就按幕切」的路径了。

用法：
    python -X utf8 backend/tools/migrate_plan_lines.py            # 预览
    python -X utf8 backend/tools/migrate_plan_lines.py --apply    # 写盘
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]


def line_ids(script: dict, si: int) -> list[str]:
    shot = (script.get("shots") or [])[si]
    return [f"s{si + 1:02d}_{li}" for li in range(len(shot.get("lines") or []))]


def migrate(project: Path, apply: bool = True) -> str:
    """返回 done / would / skip:<原因> / error:<原因>。"""
    plan_path, script_path = project / "plan.json", project / "script.json"
    if not plan_path.exists() or not script_path.exists():
        return "skip:缺 plan.json 或 script.json"
    try:
        plan = json.loads(plan_path.read_text(encoding="utf-8"))
        script = json.loads(script_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        return f"error:{e}"
    items = plan.get("shots") or []
    n_script = len(script.get("shots") or [])
    if not items:
        return "skip:plan.shots 为空"
    if len(items) != n_script:
        return f"skip:镜头数 {len(items)} ≠ script 幕数 {n_script}，需人工处理"

    changed = False
    for si, item in enumerate(items):
        if not isinstance(item, dict):
            return f"error:plan.shots[{si + 1}] 不是对象"
        if "lines" in item:
            continue
        item["lines"] = line_ids(script, si)
        changed = True
    if not changed:
        return "skip:已迁移"
    if not apply:
        return "would"
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return "done"


def main() -> int:
    ap = argparse.ArgumentParser(description="给旧 plan.json 补 1:1 lines")
    ap.add_argument("--apply", action="store_true", help="真正写盘（缺省只预览）")
    ap.add_argument("--projects", type=Path, default=BACKEND / "storage" / "projects")
    args = ap.parse_args()

    stats: dict[str, int] = {}
    for project in sorted(p for p in args.projects.iterdir() if p.is_dir()):
        if not (project / "plan.json").exists():
            continue
        result = migrate(project, apply=args.apply)
        key = result.split(":", 1)[0]
        stats[key] = stats.get(key, 0) + 1
        print(f"{project.name}: {result}")
    print(json.dumps(stats, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
