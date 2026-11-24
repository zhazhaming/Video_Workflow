# -*- coding: utf-8 -*-
"""渲染服务：Remotion CLI 包装 + 批量抽帧 worker。

两条路径：
- 成片/预览/单帧：仍走 `npx remotion render|still`（与历史输出逐帧一致）；
- 批量抽帧（gen 场景校验）：走 `scripts/render-batch.mjs`，bundle 一次、浏览器复用，
  连续渲多帧（旧实现每帧一次 CLI = 重新 bundle + 新 Chrome，单帧约 9s）。

两条路径渲染前都会把 `src/gen/registry.ts` 收窄成本片实际引用的场景
（scene_registry.ensure_for_props）：组件源码不变，只减少历史项目的编译量。
"""
import json
import os
import re
import shutil
import subprocess
import sys
import uuid
from pathlib import Path

from ..config import COMPOSITION_ID, REMOTION_DIR, RENDERS_DIR, RENDER_TIMEOUT_SECONDS
from . import scene_registry

_STILL_TIMEOUT_SECONDS = 300
_BATCH_SCRIPT = REMOTION_DIR / "scripts" / "render-batch.mjs"
_GEN_DIR = REMOTION_DIR / "src" / "gen"


def _hw_accel_flag() -> str:
    """有 N 卡走 NVENC；无 N 卡机器上 if-possible 的 GPU 编码尝试会在合成器
    首次编码冲刷时崩掉子进程（write EOF，2026-11-15 ocr-review-2026 实测，
    该 Remotion 版本的自动回退是坏的），直接禁用走软件编码。"""
    return "if-possible" if shutil.which("nvidia-smi") else "disable"


def _safe_composition(composition: str | None) -> str:
    """只保留 composition id 允许的字符，避免拼进 shell 命令时被注入。"""
    return re.sub(r"[^A-Za-z0-9_]", "", composition or COMPOSITION_ID) or COMPOSITION_ID


def _batch_available() -> bool:
    """批量 worker 可用性：显式 RENDER_ENGINE=cli 可强制回退旧路径。"""
    if os.getenv("RENDER_ENGINE", "batch").lower() == "cli":
        return False
    return bool(shutil.which("node")) and _BATCH_SCRIPT.exists()


def _ensure_registry(props_paths: list[Path]) -> None:
    if os.getenv("RENDER_SKIP_REGISTRY") == "1":
        return  # 质量对比工具需要手动控制 registry（最小集 vs 全量集）
    try:
        scene_registry.ensure_for_props_files(props_paths, _GEN_DIR)
    except Exception as e:  # noqa: BLE001 — 注册表收窄失败不阻断渲染（只是慢）
        print(f"[renderer] 最小注册表生成失败，沿用现有 registry：{e}", file=sys.stderr, flush=True)


def _run_batch(spec: dict, log_path: Path, timeout: int) -> int:
    """把任务清单交给 Node worker；日志落盘，返回进程退出码。"""
    spec_dir = RENDERS_DIR / ".batch"
    spec_dir.mkdir(parents=True, exist_ok=True)
    spec_path = spec_dir / f"batch-{uuid.uuid4().hex}.json"
    spec_path.write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
    cmd = [shutil.which("node") or "node", str(_BATCH_SCRIPT), str(spec_path)]
    log_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with open(log_path, "w", encoding="utf-8") as log:
            log.write("$ " + " ".join(cmd) + f"\n(cwd={REMOTION_DIR})\n\n")
            log.flush()
            proc = subprocess.run(
                cmd,
                cwd=str(REMOTION_DIR),
                stdout=log,
                stderr=subprocess.STDOUT,
                timeout=timeout,
            )
        return proc.returncode
    finally:
        spec_path.unlink(missing_ok=True)


def _batch_spec(jobs: list[dict], *, concurrency: int = 4,
                chromium_options: dict | None = None) -> dict:
    return {
        "entryPoint": str((REMOTION_DIR / "src" / "index.ts").resolve()),
        # 抽帧默认不传 gl：与 `npx remotion still` 的默认渲染器一致（逐像素对齐）。
        # 需要 angle 的调用方（如成片）显式传 {"gl": "angle"}。
        "chromiumOptions": chromium_options or {},
        "concurrency": concurrency,
        "jobs": jobs,
    }


def render_video(
    props_path: Path,
    out_path: Path,
    log_path: Path,
    frames: tuple[int, int] | None = None,
    composition: str | None = None,
    draft: bool = False,
    concurrency: int | None = None,
) -> int:
    """同步渲染。返回进程退出码（0 成功）。日志写入 log_path。

    frames: (起始帧, 结束帧) 闭区间；传 (0, 299) 即渲染前 10 秒预览，None 渲整片。
    composition: 成片模板（DataVideo / MotionShow），缺省用全局默认。
    draft: 半分辨率草稿（仅用于改稿预览；交付必须 draft=False，参数与历史成片一致）。
    """
    out_path.parent.mkdir(parents=True, exist_ok=True)
    log_path.parent.mkdir(parents=True, exist_ok=True)
    _ensure_registry([props_path])
    comp = _safe_composition(composition)
    frames_part = f" --frames={frames[0]}-{frames[1]}" if frames else ""
    draft_part = " --scale=0.5 --crf=26 --jpeg-quality=60" if draft else ""
    # 编码：有 N 卡走 NVENC，无卡机器禁用硬件加速（见 _hw_accel_flag）
    conc_part = f" --concurrency={concurrency}" if concurrency else ""
    cmd = (
        f'npx remotion render {comp} "{out_path}" '
        f'--props="{props_path}"{frames_part}{draft_part}{conc_part} --codec=h264 '
        f'--hardware-acceleration={_hw_accel_flag()} '
        f'--gl=angle --log=info --overwrite'
    )
    with open(log_path, "w", encoding="utf-8") as log:
        log.write(f"$ {cmd}\n(cwd={REMOTION_DIR})\n\n")
        log.flush()
        proc = subprocess.run(
            cmd,
            cwd=str(REMOTION_DIR),
            shell=True,
            stdout=log,
            stderr=subprocess.STDOUT,
            timeout=RENDER_TIMEOUT_SECONDS,
        )
    return proc.returncode


def render_still(props_path: Path, frame: int, out_path: Path, log_path: Path | None = None, composition: str | None = None) -> int:
    """渲染单帧 PNG（六步流程第 4 步的样式样图）。返回进程退出码。"""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    _ensure_registry([props_path])
    cmd = (
        f'npx remotion still {_safe_composition(composition) or COMPOSITION_ID} "{out_path}" '
        f'--props="{props_path}" --frame={frame} --overwrite'
    )
    if log_path is None:
        proc = subprocess.run(
            cmd,
            cwd=str(REMOTION_DIR),
            shell=True,
            capture_output=True,
            timeout=_STILL_TIMEOUT_SECONDS,
        )
        return proc.returncode
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with open(log_path, "w", encoding="utf-8") as log:
        log.write(f"$ {cmd}\n(cwd={REMOTION_DIR})\n\n")
        log.flush()
        proc = subprocess.run(
            cmd,
            cwd=str(REMOTION_DIR),
            shell=True,
            stdout=log,
            stderr=subprocess.STDOUT,
            timeout=_STILL_TIMEOUT_SECONDS,
        )
    return proc.returncode


def render_stills_batch(items: list[dict], log_path: Path) -> int:
    """批量抽帧：items 每项 {"props": Path, "frames": [(frame, out), ...], "composition": str|None}。

    一次 Node 进程内 bundle 一次、复用同一个 headless 浏览器；失败时自动回退
    逐帧 CLI（保证可用性，但会慢回旧速度）。
    """
    if not items:
        return 0
    props_paths = [Path(it["props"]) for it in items]
    _ensure_registry(props_paths)

    if not _batch_available():
        rc = 0
        for it in items:
            for frame, out in it["frames"]:
                one = render_still(Path(it["props"]), frame, Path(out), log_path, it.get("composition"))
                rc = rc or one
        return rc

    jobs: list[dict] = []
    for it in items:
        comp = _safe_composition(it.get("composition"))
        jobs.append(
            {
                "type": "still",
                "composition": comp,
                "props": str(Path(it["props"]).resolve()),
                "outputs": [
                    {"frame": int(frame), "out": str(Path(out).resolve())}
                    for frame, out in it["frames"]
                ],
            }
        )
    total_frames = sum(len(j["outputs"]) for j in jobs)
    timeout = max(_STILL_TIMEOUT_SECONDS, 60 * total_frames)
    spec = _batch_spec(jobs, concurrency=4)
    try:
        rc = _run_batch(spec, log_path, timeout)
    except (OSError, subprocess.SubprocessError) as e:
        print(f"[renderer] 批量抽帧 worker 启动失败，回退逐帧 CLI：{e}", file=sys.stderr, flush=True)
        rc = 1
    if rc == 0:
        return 0

    tail = tail_log(log_path, 40)
    if "[batch] fatal" not in tail:
        # worker 已正常进入渲染阶段（bundle/浏览器 OK）：失败是场景或参数问题，
        # 逐帧 CLI 重试只会把同样的错再跑一遍
        return rc
    print("[renderer] 批量 worker 基础设施失败，回退逐帧 CLI", file=sys.stderr, flush=True)
    fallback = 0
    for it in items:
        for frame, out in it["frames"]:
            one = render_still(Path(it["props"]), frame, Path(out), log_path, it.get("composition"))
            fallback = fallback or one
    return fallback


def tail_log(log_path: Path, max_lines: int = 25) -> str:
    if not log_path.exists():
        return ""
    try:
        lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
        return "\n".join(lines[-max_lines:])
    except OSError:
        return ""
