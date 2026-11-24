# -*- coding: utf-8 -*-
"""路线选择：判定 A（合成口播）/ B（真人口播），把结论写进 <project>/route.json。

这是「agent 自动切换路线/风格」的唯一入口。判定依据不靠模型自述，靠磁盘事实：
- 有 talkinghead.json 且视频/音频在 public/ 下 → B；
- 只有 script.json → A；
- 指定 --route b 但还没 ingest → 记录 pending，给出 ingest 命令。

用法:
    # 自动判定 + 写入 route.json
    python -X utf8 backend/tools/route_select.py --project my-pid
    # 指定路线与风格
    python -X utf8 backend/tools/route_select.py --project my-pid --route b --style podcast
    # 指定素材（还没 ingest 时记录 pending）
    python -X utf8 backend/tools/route_select.py --project my-pid --route b --video D:\\clips\\talk.mp4
    # 只看会怎么判，不写盘
    python -X utf8 backend/tools/route_select.py --project my-pid --dry-run
    # 列出两条路线与风格
    python -X utf8 backend/tools/route_select.py --list

退出码：0 成功 ｜ 2 输入/判定错误
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.services import routes  # noqa: E402


def _list() -> int:
    out = {
        "routes": [
            {
                "id": r.id,
                "label": r.label,
                "composition": r.composition,
                "build": r.build_tool,
                "styles": [{"id": s.id, "label": s.label, "fit": s.fit} for s in r.styles],
                "summary": r.summary,
            }
            for r in routes.ROUTES.values()
        ]
    }
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="选择 A/B 视频路线并写入 route.json")
    ap.add_argument("--project", help="项目 id（backend/storage/projects/<pid>）")
    ap.add_argument("--route", default="auto", choices=["auto", "a", "b"], help="路线；auto=按磁盘事实判定")
    ap.add_argument("--style", default=None, help="风格预设 id（见 --list）")
    ap.add_argument("--video", type=Path, default=None, help="口播素材路径（路线 b 用）")
    ap.add_argument("--dry-run", action="store_true", help="只判定不写盘")
    ap.add_argument("--list", action="store_true", help="列出路线与风格")
    args = ap.parse_args()

    if args.list:
        return _list()
    if not args.project:
        print(json.dumps({"error": "缺少 --project（或使用 --list）"}, ensure_ascii=False))
        return 2

    proj = routes.project_dir(args.project)
    if not proj.exists():
        print(json.dumps({"error": f"项目不存在：{proj}"}, ensure_ascii=False))
        return 2

    override = None if args.route == "auto" else args.route
    if args.video is not None and not args.video.exists():
        print(json.dumps({"error": f"素材不存在：{args.video}"}, ensure_ascii=False))
        return 2

    try:
        data = routes.resolve_route(
            proj,
            override=override,
            style=args.style,
            source=args.video,
            allow_pending=True,
        )
    except routes.RouteError as e:
        print(json.dumps({"error": str(e), "project": str(proj)}, ensure_ascii=False))
        return 2

    path = None
    if not args.dry_run:
        path = routes.write_route(proj, data)

    commands = (
        [data["next"]]
        if data.get("pending")
        else [
            f"python -X utf8 {data['build']} --project {args.project}",
            "python -X utf8 backend/tools/render_video.py --comp auto "
            f"--props backend/storage/renders/{args.project}/props.json "
            f"--out backend/storage/renders/{args.project}/final.mp4",
        ]
    )
    print(
        json.dumps(
            {
                "ok": True,
                "dryRun": bool(args.dry_run),
                "route": data["route"],
                "style": data["style"],
                "composition": data["composition"],
                "reason": data["reason"],
                "pending": data.get("pending"),
                "file": str(path) if path else None,
                "next": commands,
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
