# -*- coding: utf-8 -*-
"""参考帧先行（P4-A4）：整片渲染之前，先按镜抽 2~3 张代表帧，人眼确认画面对不对。

为什么不是"渲完再看"：一镜跑偏（构图压字、素材裁切、动效越界）等到整片渲完才发现，
返工成本是抽帧的几十倍。本工具只渲帧、不渲片，产出 `renders/<pid>/preview/index.json`
供人挑：每镜的帧号 + 文件名一目了然。

帧号怎么算（纯函数，可测）：
    每镜窗口 [startFrame, endFrame] 由 props 决定：
      - 首选 props["sceneStarts"]（build_props 落盘的全局秒起点，与 timeline.ts 同源）；
      - 缺失时按「句长 + 停顿 + tail」估算（不 import backend/app，避免 CLI 依赖服务层）。
    代表帧 = 每镜起始 + 镜长 × 25% / 55% / 85%（--per-shot 3），
    --per-shot 2 时取 25% / 85%；帧号夹在镜内，不跨镜。

用法:
    # 先看命令，不渲（推荐第一步）
    python -X utf8 backend/tools/preview_frames.py --project wk49-ai-training --dry-run
    # 渲全部镜的 3 张代表帧
    python -X utf8 backend/tools/preview_frames.py --project wk49-ai-training
    # 只补第 1/3/5 镜，每镜 2 张
    python -X utf8 backend/tools/preview_frames.py --project wk49-ai-training --shots 1,3,5 --per-shot 2

退出码：0 成功（含 --dry-run）｜1 渲染失败｜2 输入错误（项目/props 不存在、帧参数非法）
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
RENDERS = BACKEND / "storage" / "renders"
RENDER_TOOL = Path(__file__).resolve().parent / "render_video.py"

# 与 backend/app/timeline_spec.py 的 FPS 一致。本文件不 import app（CLI 要能脱离服务层跑），
# 所以这里写死；FPS 变更时改这一处 + timeline_spec.py/timeline.ts（AGENTS.md 同步义务）。
FPS = 30

# 每镜取哪几个相对位置；2 张时留头留尾，3 张时补中间。
RATIOS = {2: (0.25, 0.85), 3: (0.25, 0.55, 0.85)}

DEFAULT_TAIL = 0.4
DEFAULT_LINE_SEC = 1.5
DEFAULT_PAUSE = 0.3
PAUSE_BONUS = 0.12


def _num(value, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def shot_span(shot: dict) -> float:
    """单镜时长估算：句长 + 句间停顿（末句不加）+ tail。"""
    lines = shot.get("lines") or []
    total = 0.0
    for i, line in enumerate(lines):
        total += max(0.3, _num(line.get("durationSec"), DEFAULT_LINE_SEC))
        if i != len(lines) - 1:
            pause = line.get("pauseAfter")
            total += (_num(pause, DEFAULT_PAUSE) if pause is not None else DEFAULT_PAUSE) + PAUSE_BONUS
    return total + _num(shot.get("tail"), DEFAULT_TAIL)


def shot_windows(props: dict) -> tuple[list[tuple[float, float]], str]:
    """每镜全局秒区间 [(start, end)]，以及时间来源（sceneStarts / estimate）。"""
    shots = props.get("shots") or []
    if not shots:
        return [], "none"

    starts = props.get("sceneStarts")
    if isinstance(starts, list) and len(starts) == len(shots):
        starts = [_num(x) for x in starts]
        source = "sceneStarts"
    else:
        # 兜底估算：titleCard 默认占 ~2s 片头，其余按镜长累加（不含转场/BGM 吸附）。
        offset = 0.0 if props.get("titleCard") is False else 2.0
        starts, cursor = [], offset
        for shot in shots:
            starts.append(cursor)
            cursor += shot_span(shot)
        source = "estimate"

    windows: list[tuple[float, float]] = []
    for i, start in enumerate(starts):
        end = starts[i + 1] if i + 1 < len(starts) else start + shot_span(shots[i])
        if end <= start:
            end = start + 0.3
        windows.append((start, end))
    return windows, source


def shot_frame_plan(props: dict, shots: list[int] | None = None, per_shot: int = 3) -> list[dict]:
    """每镜的代表帧计划：[{shot, startFrame, endFrame, frames}]（纯函数，不写盘）。"""
    windows, _source = shot_windows(props)
    if not windows:
        return []
    ratios = RATIOS.get(per_shot, RATIOS[3])
    numbers = shots if shots is not None else list(range(1, len(windows) + 1))
    plan: list[dict] = []
    for no in numbers:
        start, end = windows[no - 1]
        start_frame = int(round(start * FPS))
        end_frame = max(start_frame, int(round(end * FPS)) - 1)
        span = end_frame - start_frame
        frames: list[int] = []
        for ratio in ratios:
            frame = start_frame + int(round(ratio * span))
            frame = min(end_frame, max(start_frame, frame))
            if frame not in frames:
                frames.append(frame)
        plan.append(
            {"shot": no, "startFrame": start_frame, "endFrame": end_frame, "frames": frames}
        )
    return plan


def _parse_shots(text: str | None, total: int) -> list[int]:
    """--shots "1,3,5" → [1,3,5]；缺省全部镜；非法/越界抛 ValueError。"""
    if not text:
        return list(range(1, total + 1))
    parts = [p.strip() for p in text.split(",") if p.strip()]
    if not parts:
        raise ValueError(f"--shots 为空：{text}")
    try:
        numbers = [int(p) for p in parts]
    except ValueError:
        raise ValueError(f"--shots 需为逗号分隔镜号: {text}") from None
    bad = sorted({n for n in numbers if n < 1 or n > total})
    if bad:
        raise ValueError(f"--shots 超出范围 1~{total}: {bad}")
    seen: set[int] = set()
    uniq: list[int] = []
    for n in numbers:
        if n not in seen:
            seen.add(n)
            uniq.append(n)
    return uniq


def _png_name(frame: int) -> str:
    return f"f{frame:04d}.png"


def build_index(plan: list[dict]) -> list[dict]:
    """index.json 结构：[{shot, frames, files}]（files 为 preview/ 下的文件名）。"""
    return [
        {
            "shot": item["shot"],
            "frames": list(item["frames"]),
            "files": [_png_name(f) for f in item["frames"]],
        }
        for item in plan
    ]


def build_command(props_path: Path, out_dir: Path, frames: list[int], renderer: Path) -> list[str]:
    """render_video.py --stills 命令（一次 bundle 渲完所有帧，浏览器复用）。"""
    return [
        sys.executable,
        "-X",
        "utf8",
        str(renderer),
        "--props",
        str(props_path),
        "--out-dir",
        str(out_dir),
        "--stills",
        ",".join(str(f) for f in frames),
    ]


def _parse_renderer_json(text: str) -> dict | None:
    """render_video.py 的 stdout 末尾是 JSON；容忍前面有别的行。"""
    for line in reversed((text or "").strip().splitlines()):
        line = line.strip()
        if line.startswith("{"):
            try:
                data = json.loads(line)
            except ValueError:
                continue
            if isinstance(data, dict):
                return data
    return None


def _emit(payload: dict) -> None:
    print(json.dumps(payload, ensure_ascii=False, indent=2))


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="参考帧先行：按镜抽 2~3 张代表帧（PNG）")
    ap.add_argument("--project", required=True, help="项目 id（backend/storage/renders/<pid>/props.json）")
    ap.add_argument("--shots", default=None, help="只渲这几镜，逗号分隔（默认全部）")
    ap.add_argument("--per-shot", type=int, default=3, choices=(2, 3), help="每镜帧数（默认 3）")
    ap.add_argument("--dry-run", action="store_true", help="只打印命令与帧计划，不写盘、不渲染")
    ap.add_argument(
        "--renderer",
        type=Path,
        default=RENDER_TOOL,
        help="渲染器路径（默认 backend/tools/render_video.py；测试可替换为 fake）",
    )
    args = ap.parse_args(argv)

    project_dir = RENDERS / args.project
    props_path = project_dir / "props.json"
    if not props_path.exists():
        _emit({"error": f"props.json 不存在：{props_path}", "project": args.project})
        return 2
    try:
        props = json.loads(props_path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        _emit({"error": f"props.json 读取失败：{exc}", "project": args.project})
        return 2

    windows, source = shot_windows(props)
    if not windows:
        _emit({"error": "props.json 里没有 shots（先跑 build_props.py）", "project": args.project})
        return 2

    try:
        shot_numbers = _parse_shots(args.shots, len(windows))
    except ValueError as exc:
        _emit({"error": str(exc), "project": args.project, "totalShots": len(windows)})
        return 2

    plan = shot_frame_plan(props, shot_numbers, args.per_shot)
    index = build_index(plan)
    all_frames = sorted({frame for item in plan for frame in item["frames"]})

    out_dir = project_dir / "preview"
    index_path = out_dir / "index.json"
    renderer = args.renderer
    if not renderer.exists():
        _emit({"error": f"渲染器不存在：{renderer}", "project": args.project})
        return 2
    command = build_command(props_path.resolve(), out_dir.resolve(), all_frames, renderer.resolve())
    printable = subprocess.list2cmdline(command)

    if args.dry_run:
        _emit(
            {
                "dryRun": True,
                "project": args.project,
                "props": str(props_path),
                "outDir": str(out_dir),
                "timeSource": source,
                "shots": len(plan),
                "frames": all_frames,
                "commands": [printable],
                "index": index,
            }
        )
        return 0

    out_dir.mkdir(parents=True, exist_ok=True)
    try:
        proc = subprocess.run(
            command,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            cwd=str(BACKEND),
        )
    except OSError as exc:
        _emit({"error": f"渲染器启动失败：{exc}", "project": args.project})
        return 1

    renderer_json = _parse_renderer_json(proc.stdout)
    if proc.returncode != 0 or (renderer_json or {}).get("code") not in (0, None):
        tail = (proc.stderr or proc.stdout or "").strip()[-1200:]
        _emit(
            {
                "error": "参考帧渲染失败",
                "project": args.project,
                "returncode": proc.returncode,
                "tail": tail,
                "renderer": renderer_json,
            }
        )
        return 1

    missing = [
        name
        for item in index
        for name in item["files"]
        if not (out_dir / name).exists()
    ]
    if missing:
        _emit(
            {
                "error": "渲染器返回成功但 PNG 缺失",
                "project": args.project,
                "missing": missing[:20],
                "renderer": renderer_json,
            }
        )
        return 1

    try:
        index_path.write_text(
            json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    except OSError as exc:
        _emit({"error": f"index.json 写盘失败：{exc}", "project": args.project})
        return 1
    _emit(
        {
            "ok": True,
            "project": args.project,
            "outDir": str(out_dir),
            "index": str(index_path),
            "timeSource": source,
            "shots": len(plan),
            "frames": len(all_frames),
            "command": printable,
        }
    )
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
