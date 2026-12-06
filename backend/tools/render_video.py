# -*- coding: utf-8 -*-
"""渲染视频/单帧（包装 services/renderer.py，供 skill 流程直调，不依赖 FastAPI）。

用法:
    # 整片渲染
    python tools/render_video.py --props <props.json> --out <final.mp4> [--comp DataVideo|MotionShow|CinemaVideo]
    # 前 10 秒预览（先预览后整片的规则）
    python tools/render_video.py --props <props.json> --out <preview.mp4> --frames 0-299
    # 单镜头预览（只渲第 5 镜，改一个镜头不用等整片）
    python tools/render_video.py --props <props.json> --out <shot5.mp4> --shot 5
    # 草稿全片（半分辨率，仅改稿预览；交付必须重渲正式版）
    python tools/render_video.py --props <props.json> --out <draft.mp4> --draft
    # 单帧抽验 / 一次抽多帧（bundle 一次、浏览器复用）
    python tools/render_video.py --props <props.json> --out <still.png> --still 180
    python tools/render_video.py --props <props.json> --out-dir <dir> --stills 72,180

渲染在 remotion-engine/ 目录内执行；日志写在输出同目录。
stdout 打印 {"code", "out"/"files", "log", "tail"}；code=0 为成功。
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

from app.services import renderer  # noqa: E402

_FPS = 30
COMPOSITIONS = ["DataVideo", "MotionShow", "CinemaVideo", "FourThreeVideo", "TalkVideo", "EditorialVideo", "ExplainVideo", "WorkflowScreen"]
AUTO = "auto"


def _resolve_comp(props_path: Path, comp: str) -> str:
    """--comp auto：props 里的 composition 戳优先，其次 route.json，最后回落 DataVideo。

    这样 agent 只需要记住一条渲染命令；路线在 route_select/build_props 阶段已经落盘，
    渲染端不再猜（也避免「B 的 props 用 DataVideo 渲」这种静默错配）。
    """
    if comp != AUTO:
        return comp
    try:
        props = json.loads(props_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        props = {}
    stamped = props.get("composition")
    if isinstance(stamped, str) and stamped in COMPOSITIONS:
        return stamped
    route_file = BACKEND_DIR / "storage" / "projects" / props_path.parent.name / "route.json"
    try:
        route = json.loads(route_file.read_text(encoding="utf-8"))
        routed = route.get("composition")
        if isinstance(routed, str) and routed in COMPOSITIONS:
            return routed
    except (OSError, ValueError):
        pass
    return "DataVideo"


def _shot_frames(props_path: Path, shot_no: int) -> tuple[int, int]:
    """第 N 镜的帧区间（复用 shot_timeline 的时间轴数学，与成片对齐）。"""
    from shot_timeline import build  # noqa: PLC0415

    props = json.loads(props_path.read_text(encoding="utf-8"))
    timeline, _, _ = build(props)
    if shot_no < 1 or shot_no > len(timeline):
        raise ValueError(f"--shot 超出范围：1~{len(timeline)}")
    s = timeline[shot_no - 1]
    start = max(0, math.floor((s["start"] - 0.2) * _FPS))
    end = max(start, math.ceil((s["end"] + 0.2) * _FPS))
    return start, end


def _parse_frames(text: str) -> tuple[int, int]:
    m = re.fullmatch(r"(\d+)-(\d+)", text.strip())
    if not m or int(m.group(1)) > int(m.group(2)):
        raise ValueError(f"--frames 需为 A-B 且 A<=B: {text}")
    return int(m.group(1)), int(m.group(2))


def main() -> int:
    ap = argparse.ArgumentParser(description="npx remotion render/still 包装")
    ap.add_argument("--props", required=True, type=Path, help="camelCase props.json")
    ap.add_argument("--out", type=Path, default=None, help="输出 mp4/png 路径（--stills 时可省略）")
    ap.add_argument("--out-dir", type=Path, default=None, help="--stills 的输出目录")
    ap.add_argument("--comp", default=AUTO, choices=COMPOSITIONS + [AUTO],
                    help="合成 id；auto=按 props/route.json 自动选（推荐）")
    ap.add_argument("--frames", default=None, help="闭区间帧范围，如 0-299（预览前 10 秒）")
    ap.add_argument("--shot", type=int, default=None, help="只渲第 N 镜（帧区间由 props 时间轴算出）")
    ap.add_argument("--draft", action="store_true", help="半分辨率草稿（仅改稿预览，交付不要用）")
    ap.add_argument("--concurrency", type=int, default=None, help="渲染并发（默认 Remotion 自动；Chrome OOM 时降到 2~3）")
    ap.add_argument("--still", type=int, default=None, help="渲染单帧（PNG），帧号")
    ap.add_argument("--stills", default=None, help="一次渲多帧，逗号分隔，如 72,180")
    args = ap.parse_args()

    if not args.props.exists():
        print(json.dumps({"error": f"props.json 不存在: {args.props}"}, ensure_ascii=False))
        return 1

    # renderer 的子进程 cwd 是 remotion-engine/，路径必须解析为绝对路径
    args.props = args.props.resolve()
    comp = _resolve_comp(args.props, args.comp)

    if args.stills:
        if not args.out_dir:
            print(json.dumps({"error": "--stills 需要 --out-dir"}, ensure_ascii=False))
            return 1
        try:
            frames = [int(x) for x in args.stills.split(",") if x.strip()]
        except ValueError:
            print(json.dumps({"error": f"--stills 需为逗号分隔帧号: {args.stills}"}, ensure_ascii=False))
            return 1
        if not frames:
            print(json.dumps({"error": "--stills 帧号为空"}, ensure_ascii=False))
            return 1
        out_dir = args.out_dir.resolve()
        out_dir.mkdir(parents=True, exist_ok=True)
        pairs = [(f, out_dir / f"f{f:04d}.png") for f in frames]
        log_path = out_dir / "stills.log"
        code = renderer.render_stills_batch(
            [{"props": args.props, "frames": pairs, "composition": comp}], log_path
        )
        tail = renderer.tail_log(log_path, 20) if code != 0 else ""
        print(
            json.dumps(
                {
                    "code": code,
                    "files": [str(p) for _, p in pairs],
                    "log": str(log_path),
                    "comp": comp,
                    "tail": tail,
                },
                ensure_ascii=False,
            )
        )
        return 0 if code == 0 else 1

    if not args.out:
        print(json.dumps({"error": "缺少 --out"}, ensure_ascii=False))
        return 1
    args.out = args.out.resolve()

    frames = None
    if args.frames:
        try:
            frames = _parse_frames(args.frames)
        except ValueError as e:
            print(json.dumps({"error": str(e)}, ensure_ascii=False))
            return 1
    if args.shot is not None:
        if frames is not None:
            print(json.dumps({"error": "--shot 与 --frames 不能同时使用"}, ensure_ascii=False))
            return 1
        try:
            frames = _shot_frames(args.props, args.shot)
        except Exception as e:  # noqa: BLE001 — 帧区间算不出来就明确报错
            print(json.dumps({"error": f"--shot 计算失败：{e}"}, ensure_ascii=False))
            return 1

    log_path = args.out.with_suffix(".log")
    if args.still is not None:
        code = renderer.render_still(args.props, args.still, args.out, log_path, composition=comp)
    else:
        code = renderer.render_video(
            args.props, args.out, log_path, frames, comp, draft=args.draft,
            concurrency=args.concurrency,
        )

    tail = renderer.tail_log(log_path, 15) if code != 0 else ""
    print(
        json.dumps(
            {
                "code": code,
                "out": str(args.out),
                "log": str(log_path),
                "comp": comp,
                "frames": list(frames) if frames else None,
                "draft": bool(args.draft),
                "tail": tail,
            },
            ensure_ascii=False,
        )
    )
    return 0 if code == 0 else 1


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
