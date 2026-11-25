# -*- coding: utf-8 -*-
"""管理 remotion-engine/src/gen/registry.ts（渲染最小集 / Studio 全量集）。

背景：registry.ts 原先把所有历史项目的场景都静态 import（2026-11 已 290 个），
每次 render/still/tsc 都要全量编译。渲染入口会自动收窄到本片场景；本工具用于：
- Studio 本地调试：`--all` 还原全量注册表；
- 手工排查：`--pid/--props` 指定最小集；`--show` 看当前注册了多少。

用法:
    cd backend
    python tools/gen_registry.py --props storage/renders/<pid>/props.json
    python tools/gen_registry.py --pid <pid>
    python tools/gen_registry.py --all
    python tools/gen_registry.py --show
"""
import argparse
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

from app.config import REMOTION_DIR  # noqa: E402
from app.services import scene_registry  # noqa: E402

GEN_DIR = REMOTION_DIR / "src" / "gen"


def main() -> int:
    ap = argparse.ArgumentParser(description="生成 remotion gen 场景注册表")
    group = ap.add_mutually_exclusive_group(required=True)
    group.add_argument("--props", type=Path, help="按 props 引用的 gen:<pid>:<NN> 注册")
    group.add_argument("--pid", help="注册该项目的全部场景")
    group.add_argument("--all", action="store_true", help="全量注册（Studio 调试用）")
    group.add_argument("--show", action="store_true", help="只打印当前注册表统计")
    args = ap.parse_args()

    if args.show:
        pids = scene_registry.active_pids(GEN_DIR)
        slugs = [s for p in pids for s in scene_registry.slugs_for_pids({p}, GEN_DIR)]
        cards = [s for p in pids for s in scene_registry.card_slugs_for_pids({p}, GEN_DIR)]
        disk = scene_registry.scenes_on_disk(GEN_DIR)
        disk_cards = scene_registry.cards_on_disk(GEN_DIR)
        print(json.dumps({
            "registry_pids": sorted(pids),
            "registry_scenes": len(slugs),
            "registry_cards": len(cards),
            "disk_scenes": sum(len(v) for v in disk.values()),
            "disk_cards": sum(len(v) for v in disk_cards.values()),
        }, ensure_ascii=False, indent=1))
        return 0

    if args.all:
        pids = set(scene_registry.scenes_on_disk(GEN_DIR)) | set(scene_registry.cards_on_disk(GEN_DIR))
    elif args.pid:
        pids = {args.pid}
    else:
        try:
            props = json.loads(args.props.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            print(json.dumps({"error": f"props 读取失败：{e}"}, ensure_ascii=False))
            return 1
        pids = scene_registry.pids_from_props(props)

    slugs = scene_registry.slugs_for_pids(pids, GEN_DIR)
    cards = scene_registry.card_slugs_for_pids(pids, GEN_DIR)
    changed = scene_registry.write_registry_ts(GEN_DIR, slugs, cards, force=True)
    print(json.dumps({
        "pids": sorted(pids),
        "scenes": len(slugs),
        "cards": len(cards),
        "registry": str(GEN_DIR / "registry.ts"),
        "changed": changed,
    }, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
