# -*- coding: utf-8 -*-
"""分镜点唯一入口：由 plan 显式声明每个镜头覆盖哪些台词。

`plan.shots[i].lines = ["s01_0", "s01_1", ...]`，必须按播放顺序**连续、无重叠、
无遗漏**地覆盖 script 的全部台词。切镜点 = plan 镜头的起点，代码不再按 script 的幕
自动切镜（旧的「一幕一刀」入口已删除，也没有 cut 开关）。

- 一镜可跨多幕：`lines` 连着写，镜头属性（camera/scene/visual/label/colors）取该镜
  第一句所属的幕（锚点幕）。
- 配音 id 仍是 `s{幕号}_{句号}`，compaction（并镜）不触发重新配音。
- 无导演方案（plan 为空）时，`script_spans` 提供 1:1 兜底，只用于「没有分镜」的渲染，
  不是切镜策略。

口径见 video-producer/references/pipeline-contracts.md §6「分镜点」。
"""
from __future__ import annotations


def plan_items(plan: dict | None) -> list[dict]:
    """原始 plan 镜头项（保留 item 级 lines/hash）。"""
    return [it for it in (plan or {}).get("shots", []) if isinstance(it, dict)]


def style_of(item: dict) -> dict:
    """item 里的编排字段（兼容未包一层 plan 的旧文件）。"""
    p = item.get("plan")
    return p if isinstance(p, dict) else item


def flatten_lines(script: dict) -> list[dict]:
    """按播放顺序摊平台词：id / text / 原幕下标(0 基) / 句下标。"""
    out: list[dict] = []
    for si, shot in enumerate(script.get("shots") or []):
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            out.append({"id": f"s{si + 1:02d}_{li}", "text": text, "shot": si, "line": li})
    return out


def script_spans(script: dict) -> list[dict]:
    """无 plan 时的 1:1 兜底：每幕一镜（只给没有分镜方案的渲染用）。"""
    spans: list[dict] = []
    for si, shot in enumerate(script.get("shots") or []):
        lines: list[dict] = []
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            lines.append({"id": f"s{si + 1:02d}_{li}", "text": text, "shot": si, "line": li})
        spans.append({"item": None, "plan": {}, "anchor": si, "lines": lines})
    return spans


def plan_spans(script: dict, plan: dict | None) -> list[dict]:
    """校验并返回 plan 定义的镜头分组；不合法直接抛 ValueError（带可操作的提示）。"""
    all_lines = flatten_lines(script)
    by_id = {ln["id"]: idx for idx, ln in enumerate(all_lines)}
    items = plan_items(plan)
    if not items:
        raise ValueError("plan.shots 为空：每个镜头必须用 lines 声明覆盖的台词 id")

    spans: list[dict] = []
    cursor = 0
    for pi, item in enumerate(items, start=1):
        raw = item.get("lines")
        if not isinstance(raw, list) or not raw:
            raise ValueError(
                f"plan.shots[{pi}] 缺 lines：写成本镜覆盖的台词 id 数组，"
                f'如 "lines": ["s01_0", "s01_1"]（旧按幕自动切镜入口已删除）'
            )
        idxs: list[int] = []
        for lid in raw:
            lid = str(lid)
            if lid not in by_id:
                raise ValueError(f"plan.shots[{pi}].lines 含未知台词 id {lid!r}")
            idxs.append(by_id[lid])
        if idxs[0] != cursor:
            need = all_lines[cursor]["id"] if cursor < len(all_lines) else "（已结束）"
            raise ValueError(
                f"plan.shots[{pi}].lines 起点应为 {need!r}（必须从上一镜结束处继续，"
                "按播放顺序连续、无重叠、无遗漏）"
            )
        if idxs != list(range(idxs[0], idxs[0] + len(idxs))):
            raise ValueError(f"plan.shots[{pi}].lines 必须是连续台词，不能跳句或乱序")
        spans.append(
            {
                "item": item,
                "plan": style_of(item),
                "anchor": all_lines[idxs[0]]["shot"],
                "lines": [all_lines[i] for i in idxs],
            }
        )
        cursor = idxs[-1] + 1

    if cursor != len(all_lines):
        missing = ", ".join(ln["id"] for ln in all_lines[cursor:])
        raise ValueError(f"plan 未覆盖全部台词，剩余：{missing}（所有台词都必须分到某一镜）")
    return spans


def span_plan_dicts(spans: list[dict]) -> list[dict]:
    """按渲染镜顺序取编排字段。"""
    return [s.get("plan") or {} for s in spans]
