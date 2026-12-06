# -*- coding: utf-8 -*-
"""双路线注册表：A 合成口播（无真人）/ B 真人素材口播（自动包装）。

C 杂志编辑风（EditorialVideo）不走本表：它由 editorial.json + build_editorial_props.py 驱动，
素材库见 remotion-engine/src/ed/ 与 video-style/references/editorial-motion-library.md。

为什么要有路线：
- A 路线（faceless）用 TTS + Remotion 场景出片，稳定、可全自动，适合 AI 分享/科普；
- B 路线（talking-head）必须吃真人素材，时间轴由真实音频驱动，字幕/叠层/包装仍然自动，
  但成片合成、素材归一化、静音收紧是另一套工具链。

两条路线的区别不该散落在每个工具的参数里，否则 agent 会「拿 A 的 props 去渲 B」。
所以用 `<project>/route.json` 作为**唯一开关**：route_select.py 写，build 工具与
render_video.py 读；props 里再盖一次 `composition` 戳，渲染端以 props 为准（防止中途改路线）。

约定：
- route.json 只描述「用哪条路线 + 哪种风格 + 为什么」，不存时间轴；
- 风格（style）是路线的子预设，只改 look / 构图 / 字幕样式的默认值，不改流程；
- 判定结论必须落盘（与 plan.json 的 template 字段同理，不许静默切换）。
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

ROUTE_FILE = "route.json"
DEFAULT_ROUTE = "a"
ROUTE_IDS = ("a", "b")

# 素材扩展名：项目根下的 source/ 或直接 --source 传路径
VIDEO_EXTS = (".mp4", ".mov", ".mkv", ".m4v", ".avi", ".webm")


class RouteError(ValueError):
    """路线无法判定/无法落地：CLI 统一转成退出码 2 并给出下一步命令。"""


@dataclass(frozen=True)
class StylePreset:
    id: str
    label: str
    look: dict  # 合并进 plan.look 的轻量覆盖（缺省值，不覆盖用户已写的字段）
    fit: str | None = None  # B 路线构图：cover=满屏裁切 / blur=上下模糊补边


@dataclass(frozen=True)
class RouteDef:
    id: str
    label: str
    composition: str
    build_tool: str
    requires: tuple[str, ...]
    styles: tuple[StylePreset, ...]
    summary: str
    next_step: str


ROUTES: dict[str, RouteDef] = {
    "a": RouteDef(
        id="a",
        label="A · 合成口播（无真人）",
        composition="DataVideo",
        build_tool="backend/tools/build_props.py",
        requires=("script.json",),
        styles=(
            StylePreset(
                id="paper-clean",
                label="纸感知识流（默认）",
                look={"mode": "light", "bg": "paper", "subtitleStyle": "bold", "vignette": 0.18},
            ),
            StylePreset(
                id="dark-data",
                label="深色数据流",
                look={"mode": "dark", "bg": "dark", "subtitleStyle": "bold", "vignette": 0.6},
            ),
            StylePreset(
                id="editorial",
                label="杂志拼贴（纸感 A，非 EditorialVideo）",
                look={"mode": "light", "bg": "paper", "subtitleStyle": "pill", "vignette": 0.3},
            ),
        ),
        summary="TTS 配音 + gen 场景/数据图 + 逐句字幕，全流程无人；画面事件靠 visual 字段驱动。",
        next_step="先过 check_opening/check_tone/check_explain/check_visual_density，再 build_props → render",
    ),
    "b": RouteDef(
        id="b",
        label="B · 真人口播（自动包装）",
        composition="TalkVideo",
        build_tool="backend/tools/build_talk_props.py",
        requires=("script.json", "talkinghead.json"),
        styles=(
            StylePreset(
                id="studio",
                label="棚拍口播（默认）",
                look={"mode": "dark", "bg": "dark", "subtitleStyle": "bold", "vignette": 0.45},
                fit="cover",
            ),
            StylePreset(
                id="podcast",
                label="播客感（模糊补边）",
                look={"mode": "dark", "bg": "dark", "subtitleStyle": "pill", "vignette": 0.55},
                fit="blur",
            ),
            StylePreset(
                id="paper-talk",
                label="纸感讲解（浅色叠层）",
                look={"mode": "light", "bg": "paper", "subtitleStyle": "bold", "vignette": 0.2},
                fit="blur",
            ),
        ),
        summary="真人素材 → 归一化/静音收紧 → 音频驱动字幕 → 自动叠数据卡/关键词卡。",
        next_step="先跑 ingest_talkinghead.py 产出 talkinghead.json，再 build_talk_props → render --comp auto",
    ),
}


def repo_root() -> Path:
    """D:\\Work\\video-workflow（backend/app/services/routes.py 上溯 4 层）。"""
    return Path(__file__).resolve().parents[3]


def public_dir() -> Path:
    return repo_root() / "remotion-engine" / "public"


def project_dir(pid: str) -> Path:
    return repo_root() / "backend" / "storage" / "projects" / pid


def _read_json(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        return None


def _now() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _rel_to_public(path: Path) -> str | None:
    """把绝对路径转成 props 需要的「相对 public/」路径；不在 public 下返回 None。"""
    try:
        return path.resolve().relative_to(public_dir().resolve()).as_posix()
    except (ValueError, OSError):
        return None


def get_route(route_id: str) -> RouteDef:
    if route_id not in ROUTES:
        raise RouteError(f"未知路线 {route_id!r}，可选：{' / '.join(ROUTE_IDS)}")
    return ROUTES[route_id]


def get_style(route_id: str, style_id: str | None) -> StylePreset:
    route = get_route(route_id)
    if not style_id:
        return route.styles[0]
    for style in route.styles:
        if style.id == style_id:
            return style
    names = " / ".join(s.id for s in route.styles)
    raise RouteError(f"路线 {route_id} 没有风格 {style_id!r}，可选：{names}")


def find_source_video(proj: Path) -> Path | None:
    """项目内 source/ 下的口播素材（按修改时间取最新）。"""
    src_dir = proj / "source"
    if not src_dir.exists():
        return None
    files = [p for p in src_dir.iterdir() if p.is_file() and p.suffix.lower() in VIDEO_EXTS]
    return max(files, key=lambda p: p.stat().st_mtime) if files else None


def talkinghead_info(proj: Path) -> dict | None:
    """读 talkinghead.json，并确认它引用的视频/音频确实存在（缺文件视为没就绪）。"""
    data = _read_json(proj / "talkinghead.json")
    if not data:
        return None
    video = data.get("video")
    audio = data.get("audio")
    if not video or not audio:
        return None
    if not (public_dir() / video).exists() or not (public_dir() / audio).exists():
        return None
    return data


def read_route(proj: Path) -> dict | None:
    return _read_json(proj / ROUTE_FILE)


def resolve_route(
    proj: Path,
    override: str | None = None,
    style: str | None = None,
    source: Path | None = None,
    allow_pending: bool = False,
) -> dict:
    """判定路线并返回 route.json 的内容（不写盘）。

    override: "a" / "b" / None（None = 自动判定）
    自动判定优先级：talkinghead.json 就绪 → b；有 source 素材但未 ingest → b（提示先 ingest）；
    只有 script.json → a。
    allow_pending: 允许「已选 b 但还没 ingest」的中间态（route_select 用），
    此时 route.json 记录意图，build_talk_props 仍会因缺 talkinghead.json 明确报错。
    """
    proj = Path(proj)
    script = _read_json(proj / "script.json")
    th = talkinghead_info(proj)

    if not script:
        raise RouteError(f"{proj} 没有可读取的 script.json，先写文案再选路线")

    if override and override not in ROUTE_IDS:
        raise RouteError(f"未知路线 {override!r}，可选 a / b")

    pending_ingest = False
    if override == "b":
        if not th:
            if allow_pending and source and Path(source).exists():
                pending_ingest = True
                reason = "指定 route=b，等待 ingest_talkinghead.py 处理素材"
            else:
                raise RouteError(
                    "路线 b 需要 talkinghead.json 且视频/音频已落到 public/；"
                    "先运行：python -X utf8 backend/tools/ingest_talkinghead.py "
                    f"--project {proj.name} --video <口播素材>"
                )
        else:
            route_id, reason = "b", "指定 route=b，且 talkinghead.json 已就绪"
        if not th and pending_ingest:
            route_id = "b"
    elif override == "a":
        route_id, reason = "a", "指定 route=a（合成口播）"
    elif th:
        route_id, reason = "b", "检测到 talkinghead.json 且素材文件齐备，自动选择真人口播"
    elif find_source_video(proj) or (source and Path(source).exists()):
        route_id = "b"
        if allow_pending:
            pending_ingest = True
        reason = "检测到口播源素材但尚未 ingest，自动选择真人口播（下一步先 ingest）"
    else:
        route_id, reason = "a", "未检测到真人素材，使用合成口播（A 路线）"

    route = get_route(route_id)
    style_def = get_style(route_id, style)

    # 风格缺省与素材构图联动：横屏素材默认模糊补边，竖屏默认满屏
    source_path = Path(source) if source else find_source_video(proj)
    info = th or {}
    if not info and source_path:
        info = {"source": str(source_path)}

    for req in route.requires:
        if pending_ingest and req == "talkinghead.json":
            continue
        if not (proj / req).exists():
            if req == "talkinghead.json":
                raise RouteError(
                    "路线 b 缺少 talkinghead.json：先运行 ingest_talkinghead.py"
                )
            raise RouteError(f"路线 {route_id} 缺少必需产物 {req}")

    fit = style_def.fit
    if route_id == "b" and fit is None:
        fit = "cover"
    source_rel = None
    if route_id == "b":
        video = info.get("video")
        if video:
            source_rel = video
        elif source_path:
            source_rel = str(source_path)

    return {
        "pid": proj.name,
        "route": route_id,
        "label": route.label,
        "style": style_def.id,
        "styleLabel": style_def.label,
        "composition": route.composition,
        "build": route.build_tool,
        "fit": fit,
        "source": source_rel,
        "reason": reason,
        "lookOverrides": style_def.look,
        "next": (
            f"python -X utf8 backend/tools/ingest_talkinghead.py --project {proj.name} "
            f"--video \"{source_path}\""
            if pending_ingest and source_path
            else route.next_step
        ),
        "pending": "ingest" if pending_ingest else None,
        "updatedAt": _now(),
    }


def write_route(proj: Path, data: dict) -> Path:
    proj = Path(proj)
    proj.mkdir(parents=True, exist_ok=True)
    path = proj / ROUTE_FILE
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    tmp.replace(path)
    return path


def select_route(
    proj: Path,
    override: str | None = None,
    style: str | None = None,
    source: Path | None = None,
    allow_pending: bool = False,
) -> tuple[dict, Path]:
    data = resolve_route(
        proj, override=override, style=style, source=source, allow_pending=allow_pending
    )
    path = write_route(proj, data)
    return data, path


def route_of_props(props: dict, proj: Path | None = None) -> tuple[str, str]:
    """返回 (route, composition)：props 里的戳优先，其次 route.json，最后回落 a/DataVideo。"""
    comp = props.get("composition") if isinstance(props, dict) else None
    if isinstance(comp, str) and comp:
        route = "b" if comp == "TalkVideo" else "a"
        return route, comp
    if proj is not None:
        data = read_route(Path(proj)) or {}
        if data.get("route") in ROUTE_IDS and data.get("composition"):
            return str(data["route"]), str(data["composition"])
    return "a", "DataVideo"
