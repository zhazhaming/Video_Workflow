# -*- coding: utf-8 -*-
"""渲染用场景/卡片注册表：只注册“本片真正用到的” gen 场景与自定义卡。

背景：`remotion-engine/src/gen/registry.ts` 原先把磁盘上所有项目的场景全部静态 import
（2026-11 已到 292 条 / 290 个文件 / 4.1 万行）。因此每次 render、每次 still、每次 tsc
都要全量编译这些历史项目，固定开销随项目数线性增长——和本条视频毫无关系。

本模块在渲染前按 props 里实际引用的 `gen:<pid>:<NN>` 重写 registry.ts（保留这些 pid 的
全部场景，便于同一项目的连续抽帧复用 webpack 缓存），并生成同范围的 `tsconfig.active.json`。
组件源码、渲染参数、时间轴一行不改，因此输出应与全量注册表逐帧一致
（验证：`backend/tools/verify_render_parity.py`）。

兼容性：`gen_scenes.write_registry` 仍保留“合并磁盘上其他项目”的旧语义（Studio/本地调试用）；
渲染入口只调用本模块的 `ensure_for_props`，渲染结束后注册表就是本片的最小集合。
"""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

SCENE_RE = re.compile(r"^gen:([^:]+):(\d+)$")
CARD_RE = re.compile(r"^gen:([^:]+):card(\d+)$")
_IMPORT_RE = re.compile(r'from "\./([^/"]+)/Scene\d+"')
_CARD_IMPORT_RE = re.compile(r'from "\./([^/"]+)/Card\d+"')

_HEADER = (
    "// AI 现场编写场景/卡片注册表（由后端自动重写，勿手改）\n"
    'import type { GenCardComponent, GenSceneComponent } from "./types";\n'
)


def parse_slug(slug: str) -> tuple[str, int] | None:
    m = SCENE_RE.match(slug or "")
    if not m:
        return None
    return m.group(1), int(m.group(2))


def parse_card_slug(slug: str) -> tuple[str, int] | None:
    m = CARD_RE.match(slug or "")
    if not m:
        return None
    return m.group(1), int(m.group(2))


def comp_name(pid: str, nn: int) -> str:
    """TS 标识符不允许连字符：pid 里的非字母数字统一转下划线。"""
    return "Scene_" + re.sub(r"[^A-Za-z0-9_]", "_", pid) + f"_{nn:02d}"


def card_comp_name(pid: str, nn: int) -> str:
    return "Card_" + re.sub(r"[^A-Za-z0-9_]", "_", pid) + f"_{nn:02d}"


def registry_ts(slugs: list[str], card_slugs: list[str] | None = None) -> str:
    """生成 registry.ts 全文（场景 + 自定义卡；排序去重）。"""
    imports: list[str] = []
    body: list[str] = []
    for slug in sorted({s for s in slugs if parse_slug(s)}):
        pid, nn = parse_slug(slug)  # type: ignore[misc]
        comp = comp_name(pid, nn)
        imports.append(f'import {comp} from "./{pid}/Scene{nn:02d}";')
        body.append(f'  "{slug}": {comp},')
    card_imports: list[str] = []
    card_body: list[str] = []
    for slug in sorted({s for s in (card_slugs or []) if parse_card_slug(s)}):
        pid, nn = parse_card_slug(slug)  # type: ignore[misc]
        comp = card_comp_name(pid, nn)
        card_imports.append(f'import {comp} from "./{pid}/Card{nn:02d}";')
        card_body.append(f'  "{slug}": {comp},')
    return (
        _HEADER
        + ("\n".join(imports + card_imports) + "\n" if imports or card_imports else "")
        + "export const GEN_SCENES: Record<string, GenSceneComponent> = {\n"
        + ("\n".join(body) + "\n" if body else "")
        + "};\n\n"
        + "export const GEN_CARDS: Record<string, GenCardComponent> = {\n"
        + ("\n".join(card_body) + "\n" if card_body else "")
        + "};\n"
    )


def scenes_on_disk(gen_dir: Path) -> dict[str, list[int]]:
    """扫描 gen 目录：{pid: [场景号, ...]}。"""
    out: dict[str, list[int]] = {}
    if not gen_dir.exists():
        return out
    for d in sorted(p for p in gen_dir.iterdir() if p.is_dir()):
        nums = sorted(
            int(m.group(1))
            for f in d.glob("Scene*.tsx")
            if (m := re.fullmatch(r"Scene(\d+)\.tsx", f.name))
        )
        if nums:
            out[d.name] = nums
    return out


def cards_on_disk(gen_dir: Path) -> dict[str, list[int]]:
    """扫描 gen 目录：{pid: [卡片号, ...]}（CardNN.tsx）。"""
    out: dict[str, list[int]] = {}
    if not gen_dir.exists():
        return out
    for d in sorted(p for p in gen_dir.iterdir() if p.is_dir()):
        nums = sorted(
            int(m.group(1))
            for f in d.glob("Card*.tsx")
            if (m := re.fullmatch(r"Card(\d+)\.tsx", f.name))
        )
        if nums:
            out[d.name] = nums
    return out


def slugs_for_pids(pids: set[str] | list[str], gen_dir: Path) -> list[str]:
    """某几个项目的全部场景 slug（按磁盘实际文件，绝不引用不存在的文件）。"""
    disk = scenes_on_disk(gen_dir)
    return [f"gen:{p}:{n:02d}" for p in sorted(set(pids)) if p in disk for n in disk[p]]


def card_slugs_for_pids(pids: set[str] | list[str], gen_dir: Path) -> list[str]:
    """某几个项目的全部自定义卡 slug。"""
    disk = cards_on_disk(gen_dir)
    return [f"gen:{p}:card{n:02d}" for p in sorted(set(pids)) if p in disk for n in disk[p]]


def pids_from_props(props: dict) -> set[str]:
    """props 里所有 gen 场景/自定义卡的 pid。"""
    pids: set[str] = set()
    for shot in props.get("shots") or []:
        if not isinstance(shot, dict):
            continue
        scene = shot.get("scene")
        if isinstance(scene, dict):
            kind = scene.get("kind")
        elif isinstance(scene, str):
            kind = scene
        else:
            kind = None
        parsed = parse_slug(str(kind or ""))
        if parsed:
            pids.add(parsed[0])
        visual = shot.get("visual")
        render = visual.get("render") if isinstance(visual, dict) else None
        card = parse_card_slug(str(render or ""))
        if card:
            pids.add(card[0])
    return pids


def pids_from_props_files(props_paths: list[Path]) -> set[str]:
    pids, _ = _load_props_files(props_paths)
    return pids


def _load_props_files(props_paths: list[Path]) -> tuple[set[str], int]:
    """返回 (pids, 成功读到的 props 数)。一个都读不到时调用方不得改注册表。"""
    pids: set[str] = set()
    loaded = 0
    for path in props_paths:
        try:
            pids |= pids_from_props(json.loads(Path(path).read_text(encoding="utf-8")))
            loaded += 1
        except Exception:  # noqa: BLE001 — 坏 props 交给渲染器报错，不在这里拦
            continue
    return pids, loaded


def write_registry_ts(
    gen_dir: Path,
    slugs: list[str],
    card_slugs: list[str] | None = None,
    *,
    force: bool = False,
) -> bool:
    """重写 registry.ts；内容未变则跳过（保护 webpack 缓存）。返回是否写入。"""
    path = gen_dir / "registry.ts"
    content = registry_ts(slugs, card_slugs)
    if not force:
        try:
            if path.read_text(encoding="utf-8") == content:
                return False
        except OSError:
            pass
    gen_dir.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return True


def active_pids(gen_dir: Path) -> set[str]:
    """当前 registry.ts 实际引用了哪些项目（给 tsc 作用域用）。"""
    path = gen_dir / "registry.ts"
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        return set()
    return set(_IMPORT_RE.findall(text)) | set(_CARD_IMPORT_RE.findall(text))


def write_active_tsconfig(pids: set[str], remotion_dir: Path) -> Path:
    """生成只包含本片场景的 tsconfig.active.json（全量 tsconfig.json 保持不动）。"""
    includes = [
        "src/index.ts",
        "src/Root.tsx",
        "src/dv/**/*",
        "src/gen/types.ts",
        "src/gen/registry.ts",
        "src/gen/_lib/**/*",
    ]
    includes += [f"src/gen/{p}/**/*" for p in sorted(pids)]
    config = {
        "extends": "./tsconfig.json",
        "include": includes,
    }
    path = remotion_dir / "tsconfig.active.json"
    content = json.dumps(config, ensure_ascii=False, indent=2) + "\n"
    try:
        if path.read_text(encoding="utf-8") == content:
            return path
    except OSError:
        pass
    path.write_text(content, encoding="utf-8")
    return path


def ensure_for_props(props_path: Path, gen_dir: Path) -> list[str]:
    """渲染前把 registry.ts 改成 props 引用到的最小场景集合。返回写入的 slug。"""
    try:
        props = json.loads(Path(props_path).read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001 — 读不到 props 时保持现状，渲染器稍后会报明确错误
        return []
    slugs = slugs_for_pids(pids_from_props(props), gen_dir)
    card_slugs = card_slugs_for_pids(pids_from_props(props), gen_dir)
    write_registry_ts(gen_dir, slugs, card_slugs)
    return slugs


def ensure_for_props_files(props_paths: list[Path], gen_dir: Path) -> list[str]:
    """一批 props（多场景抽帧）用同一个最小注册表：取并集，避免逐帧重写。

    一个 props 都读不到时（如路径写错/还没生成）保持注册表原样：
    宁可多编译历史场景，也不能在错误输入下把注册表清空导致画面回退渐变底。
    """
    pids, loaded = _load_props_files(props_paths)
    if loaded == 0:
        return []
    slugs = slugs_for_pids(pids, gen_dir)
    card_slugs = card_slugs_for_pids(pids, gen_dir)
    write_registry_ts(gen_dir, slugs, card_slugs)
    return slugs


def tsc_command(remotion_dir: Path) -> list[str]:
    """优先用项目自带 TypeScript（node 直接跑 tsc.js，避开 .cmd 与 shell 引号）。"""
    node = shutil.which("node") or "node"
    local = remotion_dir / "node_modules" / "typescript" / "bin" / "tsc"
    if local.exists():
        return [node, str(local)]
    raise FileNotFoundError(
        f"找不到项目自带 TypeScript：{local}（请先在 remotion-engine 下 npm install）"
    )
