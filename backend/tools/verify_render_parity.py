# -*- coding: utf-8 -*-
"""质量一致性验证：最小注册表 vs 全量注册表，同一帧必须逐像素一致。

背景：提速改动里唯一可能影响画面的，是渲染前把 registry.ts 从“所有历史项目”
收窄成“本片实际用到的场景”。组件源码与渲染参数都没动，因此同一 props、同一帧
的 PNG 应当逐字节相同；本工具用两次真实渲染来证明这一点。

用法:
    cd backend
    python tools/verify_render_parity.py \
        --props storage/renders/<pid>/props.json --frame 180 [--comp DataVideo]

流程：保存当前 registry → 最小集渲染 A.png → 全量集渲染 B.png → 对比 → 恢复最小集。
退出码 0 = 完全一致；1 = 有差异（会打印差异像素数与最大通道差）。
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

from app.config import REMOTION_DIR  # noqa: E402
from app.services import renderer, scene_registry  # noqa: E402

GEN_DIR = REMOTION_DIR / "src" / "gen"
REGISTRY = GEN_DIR / "registry.ts"


def _md5(path: Path) -> str:
    return hashlib.md5(path.read_bytes()).hexdigest()


def _pixel_diff(a: Path, b: Path) -> dict:
    try:
        from PIL import Image, ImageChops  # noqa: PLC0415
    except Exception as e:  # noqa: BLE001 — 没装 PIL 就只报 md5
        return {"error": f"PIL 不可用：{e}"}
    ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    if ia.size != ib.size:
        return {"size_a": ia.size, "size_b": ib.size}
    diff = ImageChops.difference(ia, ib)
    bbox = diff.getbbox()
    if bbox is None:
        return {"diff_pixels": 0, "max_channel_diff": 0}
    import numpy as np  # noqa: PLC0415

    arr = np.asarray(diff, dtype=np.uint8)
    return {
        "diff_pixels": int((arr.max(axis=2) > 0).sum()),
        "max_channel_diff": int(arr.max()),
        "bbox": list(bbox),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="最小/全量注册表渲染一致性验证")
    ap.add_argument("--props", required=True, type=Path)
    ap.add_argument("--frame", type=int, default=180)
    ap.add_argument("--comp", default="DataVideo")
    args = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass

    if not args.props.exists():
        print(json.dumps({"error": f"props 不存在：{args.props}"}, ensure_ascii=False))
        return 1

    props = args.props.resolve()
    pid = props.parent.name
    out_dir = props.parent / "parity"
    out_dir.mkdir(parents=True, exist_ok=True)
    a, b = out_dir / "active.png", out_dir / "full.png"
    backup = REGISTRY.read_bytes() if REGISTRY.exists() else None
    log = out_dir / "parity.log"
    # 渲染器默认会在每次渲染前把注册表收窄；这里要手动对比两种注册表，必须跳过
    import os  # noqa: PLC0415

    old_skip = os.environ.get("RENDER_SKIP_REGISTRY")
    os.environ["RENDER_SKIP_REGISTRY"] = "1"

    try:
        active_slugs = scene_registry.ensure_for_props(props, GEN_DIR)
        scene_registry.write_registry_ts(GEN_DIR, active_slugs, force=True)
        rc_a = renderer.render_still(props, args.frame, a, log, composition=args.comp)

        all_pids = set(scene_registry.scenes_on_disk(GEN_DIR))
        full_slugs = scene_registry.slugs_for_pids(all_pids, GEN_DIR)
        scene_registry.write_registry_ts(GEN_DIR, full_slugs, force=True)
        rc_b = renderer.render_still(props, args.frame, b, log, composition=args.comp)
    except Exception as e:  # noqa: BLE001 — 渲染失败也要恢复注册表并给出可读结果
        print(json.dumps({"ok": False, "error": f"渲染失败：{e}"}, ensure_ascii=False))
        return 1
    finally:
        if old_skip is None:
            os.environ.pop("RENDER_SKIP_REGISTRY", None)
        else:
            os.environ["RENDER_SKIP_REGISTRY"] = old_skip
        if backup is not None:
            REGISTRY.write_bytes(backup)

    result = {
        "props": str(props),
        "frame": args.frame,
        "active_scenes": len(active_slugs),
        "full_scenes": len(full_slugs),
        "rc_active": rc_a,
        "rc_full": rc_b,
        "md5_active": _md5(a) if a.exists() else None,
        "md5_full": _md5(b) if b.exists() else None,
    }
    if not a.exists() or not b.exists():
        result["ok"] = False
        result["error"] = "至少一次渲染没有产出 PNG（看 parity.log）"
    else:
        result.update(_pixel_diff(a, b))
        result["ok"] = result.get("md5_active") == result.get("md5_full") or (
            result.get("diff_pixels") == 0 and "diff_pixels" in result
        )
    print(json.dumps(result, ensure_ascii=False, indent=1))
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
