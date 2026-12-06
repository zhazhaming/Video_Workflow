# -*- coding: utf-8 -*-
"""画面密度 + 句级覆盖闸门：A 路线每句话都必须有画面接住。

两类校验（2026-11 起）：

**镜级质量**——画面不能停在空镜：
- 连续 3 镜同一 visual kind 警告；
- 前 3 镜没有数字型画面（stat/compare/chart）警告；
- 视觉事件密度 < 9 次/分钟警告（按镜内事件折算，不要求切镜）。

**分镜点（2026-11 定稿）**：代码不按秒数/句数强制切镜（旧 V102/V103 已删除）。
切点唯一入口是 `plan.shots[].lines`：每一镜显式列出覆盖的台词 id（连续、无重叠、
全覆盖），一镜可跨多幕；本工具与 build_props 同口径按 plan 分镜评估，只查
「每镜有没有画面载体、镜头切点两侧是否断链」，不再把时长当切点判据。

**句级覆盖（参照 MotionGit 的 narration visual coverage）**：
- 每条字幕必须有句级画面目标（`visual` / `scene` / `overlay` 之一），否则 V101；
- 同一目标连续出现 3 镜 → V202（画面在复读，不是推进）；
- 主体晚入场 → V203：compare/keyword/steps/stat 的 `visual.at` 晚于首句开口
  `max(0.75s, 首句时长×20%)`，观众先看到空镜+字幕；
- `purpose` 语义校验 → V204：画面用途必须是合法枚举，且与控件匹配
  （real-comparison 只能用 compare；ordered-process 不能用 quote/keyword）；
- 缺 `purpose` → V205 警告（建议补，不阻断旧项目）。

`visual.kind` 约定（与 remotion-engine/src/dv/types.ts 的 VisualSpec 一致）：
    stat | compare | chart | keyword | quote | cutaway | none
    tasks | pipeline | waveform | timeline | beforeafter | outputs（解释型证据卡）
    progress | steps | versus | kpi | stack | ring（C3 扩容：dv/cards2.tsx）
`purpose` 约定（与 MotionGit narrationMap 对齐，写进 plan.shots[].purpose）：
    neutral-emphasis | neutral-list | ordered-process | real-comparison |
    provided-evidence | decision-rejection | confirmed-completion |
    outreach-support | summary | user-requested-action | software-project-workflow

用法:
    python -X utf8 backend/tools/check_visual_density.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/check_visual_density.py --script ... --strict
    python -X utf8 backend/tools/check_visual_density.py --script ... --out .../visual_check.json

退出码：0 通过 ｜ 1 不通过 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.timeline_spec import pause_after as _pause  # noqa: E402
from app.services.shot_groups import plan_spans  # noqa: E402

MIN_EVENTS_PER_MIN = 9.0
TARGET_EVENTS_PER_MIN = 12.0
NUMERIC_KINDS = {"stat", "compare", "chart", "kpi", "ring", "progress"}
VALID_KINDS = {"stat", "compare", "chart", "keyword", "quote", "cutaway", "none",
               "tasks", "pipeline", "waveform", "timeline", "beforeafter", "outputs", "screen",
               # C3 扩容（dv/cards2.tsx）：进度/步骤/对比/指标宫格/层级/环形
               "progress", "steps", "versus", "kpi", "stack", "ring"}
# 旧字段 → visual.kind 的等价映射，保证历史 plan 不被一刀切判失败
OVERLAY_KINDS = {"counter": "stat", "stat": "stat", "typewriter": "keyword", "chat": "quote",
                 "toast": "keyword", "terminal": "chart"}

PURPOSES = {
    "neutral-emphasis": {"stat", "keyword", "quote", "cutaway", "waveform", "scene", "progress", "kpi", "ring"},
    "neutral-list": {"keyword", "compare", "chart", "cutaway", "tasks", "outputs", "scene", "kpi", "stack", "steps", "versus"},
    "ordered-process": {"chart", "cutaway", "pipeline", "tasks", "timeline", "screen", "scene", "steps", "progress"},
    "real-comparison": {"compare", "beforeafter", "versus"},
    "provided-evidence": {"stat", "chart", "cutaway", "tasks", "pipeline", "waveform", "timeline", "beforeafter", "outputs", "screen", "scene",
                          "progress", "steps", "versus", "kpi", "stack", "ring"},
    "decision-rejection": {"compare", "beforeafter", "quote", "keyword", "scene", "versus"},
    "confirmed-completion": {"cutaway", "outputs", "screen", "scene", "ring", "progress"},
    "outreach-support": {"quote", "keyword", "scene", "steps"},
    "summary": {"quote", "keyword", "screen", "scene", "kpi", "ring"},
    "user-requested-action": {"quote", "keyword", "cutaway", "screen", "scene", "steps", "progress"},
    "software-project-workflow": {"chart", "cutaway", "pipeline", "tasks", "timeline", "screen", "scene", "steps", "stack", "progress"},
}
# 这些控件的「主体」必须在开口后尽快出现，否则开头是空镜+字幕
LATE_ENTRY_KINDS = {"compare", "keyword", "stat", "chart", "quote", "tasks", "pipeline", "waveform", "screen",
                    "progress", "steps", "versus", "kpi", "stack", "ring"}


def _core(text: str) -> int:
    return len([c for c in text or "" if c not in "，。！？；：、,.!?:;…— \t\n"])


def _snorm(text: str) -> str:
    """屏上文字归一化：去标点空白、转小写，用于判「元素是否复述字幕」。"""
    s = str(text or "").lower()
    for ch in "，。！？；：、,.!?:;…—－-·「」『』“”\"'（）() \t\n":
        s = s.replace(ch, "")
    return s


def load_script(path: Path) -> tuple[list[dict], str]:
    raw = json.loads(path.read_text(encoding="utf-8-sig"))
    shots = raw.get("shots") or []
    if not shots:
        raise ValueError("script.json 里没有 shots")
    return shots, str(raw.get("title") or "")


def shot_visual(plan_shot: dict | None) -> tuple[str, dict | None]:
    """优先 visual.kind，其次旧 overlay.kind，再次 scene（gen 场景）。"""
    p = plan_shot or {}
    visual = p.get("visual")
    if isinstance(visual, dict):
        kind = str(visual.get("kind") or "none")
        return (kind if kind in VALID_KINDS else "none"), visual
    if isinstance(visual, str) and visual in VALID_KINDS:
        return visual, None
    overlay = p.get("overlay")
    if isinstance(overlay, dict) and overlay.get("kind") in OVERLAY_KINDS:
        return OVERLAY_KINDS[str(overlay["kind"])], None
    if p.get("scene"):
        return "scene", None
    return "none", None


def target_of(kind: str, spec: dict | None, plan_shot: dict | None) -> str | None:
    """句级画面目标的稳定标识：视觉卡取 kind+title，场景取 scene.kind。"""
    if kind == "none":
        return None
    if isinstance(spec, dict):
        title = spec.get("title") or spec.get("label") or ""
        if spec.get("value") is not None:
            title = f"{title}:{spec.get('value')}"
        return f"visual:{kind}:{title}".rstrip(":")
    p = plan_shot or {}
    scene = p.get("scene")
    if isinstance(scene, dict) and scene.get("kind"):
        return f"scene:{scene['kind']}"
    overlay = p.get("overlay")
    if isinstance(overlay, dict) and overlay.get("kind"):
        return f"overlay:{overlay['kind']}"
    return f"kind:{kind}"


def estimate_lines_sec(lines: list[tuple[str, str]], durations: dict) -> float:
    """一个渲染镜（plan 声明的台词组）的估算时长；id 是原幕号，取实测时长。"""
    total = 0.45  # TRACK_LEAD
    for idx, (lid, text) in enumerate(lines):
        dur = durations.get(lid)
        if not dur:
            dur = max(0.8, _core(text) / 4.5)
        total += float(dur)
        if idx != len(lines) - 1:
            total += _pause(text) + 0.12
    return total + 0.4  # TRACK_TAIL


def evaluate(
    script: dict,
    plan: dict | None,
    durations: dict | None = None,
    target_seconds: float | None = None,
    max_seconds: float = 90.0,
    strict: bool = False,
) -> dict:
    durations = durations or {}
    errors: list[dict] = []
    warnings: list[dict] = []
    sentences: list[dict] = []
    # 分镜点唯一入口：plan.shots[i].lines 声明本镜台词范围；与 build_props 同口径。
    spans = plan_spans(script, plan)

    rows: list[dict] = []
    total = 0.0
    prev_kind, run = None, 0
    prev_target, target_run = None, 0
    for gi, span in enumerate(spans, start=1):
        plan_shot = span["plan"]
        meta: list[tuple[str, str]] = [(ln["id"], ln["text"]) for ln in span["lines"]]
        if not meta:
            errors.append({"code": "V001", "shot": gi, "msg": "该镜没有台词"})
            continue
        texts = [m[1] for m in meta]
        dur = estimate_lines_sec(meta, durations)
        shot_start = total
        total += dur
        kind, spec = shot_visual(plan_shot)
        target = target_of(kind, spec, plan_shot)
        purpose = str(plan_shot.get("purpose") or "").strip() or None
        rows.append(
            {
                "shot": gi,
                "anchor": span["anchor"] + 1,
                "dur": round(dur, 2),
                "start": round(shot_start, 2),
                "kind": kind,
                "target": target,
                "purpose": purpose,
                "lines": len(meta),
            }
        )

        # ---- 逐句时间 + 句级目标（估算口径与成片时间轴一致：镜内 0.45s 起） ----
        t = 0.45
        for idx, (lid, text) in enumerate(meta):
            line_dur = float(durations.get(lid) or max(0.8, _core(text) / 4.5))
            sentences.append(
                {
                    "shot": gi,
                    "id": lid,
                    "text": text,
                    "start": round(shot_start + t, 2),
                    "end": round(shot_start + t + line_dur, 2),
                    "target": target,
                    "purpose": purpose,
                }
            )
            is_last = idx == len(meta) - 1
            t += line_dur + (0.0 if is_last else _pause(text) + 0.12)

        if kind == "none":
            (errors if strict else warnings).append(
                {
                    "code": "V101",
                    "shot": gi,
                    "msg": "缺少 visual/scene/overlay：这一镜没有句级画面目标（纯底图+字幕）",
                }
            )
        if kind == "none" and len(meta) >= 3:
            errors.append(
                {"code": "V106", "shot": gi, "msg": f"{len(meta)} 句台词却没有任何画面载体，必然幻灯片"}
            )

        # ---- V112 长镜只靠一张卡（2026-12-03）----
        # 事故：ai-skill-07ca92 v2 的 shot3 10.7s，只有一张对比卡 + 一条被裁掉的文字条，
        # 观众看到的是“静”。长镜要么有 gen 场景的 p 驱动动画，要么有镜内非文字原语。
        if dur >= 8.0 and not plan_shot.get("scene") and not plan_shot.get("timeline"):
            warnings.append(
                {
                    "code": "V112",
                    "shot": gi,
                    "msg": (
                        f"{dur:.1f}s 的长镜既没有 gen 场景、也没有镜内动画，只靠一张卡撑着："
                        "加 scene 或非文字原语（count/path/depth/parallax），别让画面停住"
                    ),
                }
            )

        # ---- V111 镜内文字元素复述字幕（2026-12-03）----
        # 事故：ai-skill-07ca92 v2 的 shot3 用 timeline mask 把「装一次，以后都按你的标准」
        # 又写了一遍，压在中场和卡片重叠，还被裁成半句。屏上文字只留字幕一个出处；
        # 镜内元素只许承载数字/标签/图示，不许复述台词。
        tl = plan_shot.get("timeline")
        if isinstance(tl, list) and tl:
            sub = _snorm("".join(texts))
            for item in tl:
                if not isinstance(item, dict):
                    continue
                el = str(item.get("el") or "").lower()
                if el not in ("mask", "maskreveal", "title", "lines", "cascade",
                              "wordcascade", "words", "keyword"):
                    continue
                pr = item.get("props") or {}
                chunk = (
                    "".join(str(x) for x in (pr.get("lines") or []))
                    or str(pr.get("text") or "")
                    or "".join(str(x) for x in (pr.get("words") or []))
                )
                nc = _snorm(chunk)
                if len(nc) >= 4 and (nc in sub or sub in nc):
                    (errors if strict else warnings).append(
                        {
                            "code": "V111",
                            "shot": gi,
                            "msg": (
                                f"镜内文字元素「{chunk[:24]}」复述了字幕内容：会和字幕抢字/重叠，"
                                "删掉这个元素（屏上文字只留字幕一个出处）"
                            ),
                        }
                    )
        # 分镜点由 agent 按语意定：不再按单镜时长判切镜（旧 V102/V103 已删除）。

        # ---- 主体晚入场：开口后太久才出现主体 ----
        if kind in LATE_ENTRY_KINDS:
            at = float(spec.get("at") if isinstance(spec, dict) and spec.get("at") is not None else 0.12)
            first_lid = meta[0][0]
            first_line_dur = float(durations.get(first_lid) or max(0.8, _core(texts[0]) / 4.5))
            gap = clamp01(at) * dur - 0.45
            limit = max(0.75, first_line_dur * 0.2)
            if gap > limit:
                (errors if strict else warnings).append(
                    {
                        "code": "V203",
                        "shot": gi,
                        "msg": (
                            f"主体晚入场：visual 在开口后 {gap:.1f}s 才出现（阈值 {limit:.1f}s），"
                            "开头会只剩空镜+字幕；把 at 调到 0.1 附近"
                        ),
                    }
                )

        # ---- 语义用途校验 ----
        if purpose:
            if purpose not in PURPOSES:
                errors.append(
                    {
                        "code": "V204",
                        "shot": gi,
                        "msg": f"未知 purpose {purpose!r}；合法值：{', '.join(sorted(PURPOSES))}",
                    }
                )
            elif kind not in PURPOSES[purpose]:
                allowed = "/".join(sorted(PURPOSES[purpose]))
                errors.append(
                    {
                        "code": "V204",
                        "shot": gi,
                        "msg": f"purpose={purpose} 与画面 {kind} 不匹配（该用途只能用 {allowed}）",
                    }
                )
        else:
            warnings.append(
                {"code": "V205", "shot": gi, "msg": "缺 purpose：建议标注画面用途（如 provided-evidence / summary）"}
            )

        # ---- 真实素材卡校验（批次二 M9，2026-11-22 起）----
        # quote=逐字引用卡（要引语正文 + 说话人/出处）；cutaway=照片/截图卡（要图 + 出处）。
        # 「成片写出处」是素材管线的兑现端：不带出处的素材卡不允许上屏（strict 拦）。
        if kind == "quote":
            if not (isinstance(spec, dict) and str(spec.get("label") or "").strip()):
                (errors if strict else warnings).append(
                    {"code": "V301", "shot": gi, "msg": "quote 卡缺引语正文（visual.label）：空引用卡没信息量"}
                )
            if not (isinstance(spec, dict) and (str(spec.get("author") or "").strip() or str(spec.get("source") or "").strip())):
                (errors if strict else warnings).append(
                    {"code": "V302", "shot": gi, "msg": "quote 卡缺说话人/出处（author/source）：无出处的引用等于编造"}
                )
        if kind == "cutaway":
            if not (isinstance(spec, dict) and str(spec.get("image") or "").strip()):
                (errors if strict else warnings).append(
                    {"code": "V301", "shot": gi, "msg": "cutaway 卡缺图（visual.image）：空 cutaway 只是占位"}
                )
            if not (isinstance(spec, dict) and str(spec.get("source") or "").strip()):
                (errors if strict else warnings).append(
                    {"code": "V302", "shot": gi, "msg": "cutaway 卡缺出处（visual.source）：真实素材必须能回答「哪来的」"}
                )

        # ---- 镜级/目标级重复 ----
        run = run + 1 if kind == prev_kind and kind != "none" else 1
        prev_kind = kind
        if run == 3:
            # 风格建议：同类型连排是模板感问题，不阻断交付（语义/时长错误才阻断）
            warnings.append(
                {"code": "V104", "shot": gi, "msg": f"连续 3 镜都是 {kind}：模板感，换一种画面类型"}
            )

        target_run = target_run + 1 if target and target == prev_target else (1 if target else 0)
        prev_target = target
        if target_run == 3:
            warnings.append(
                {
                    "code": "V202",
                    "shot": gi,
                    "msg": f"同一画面目标连续 3 镜（{target}）：画面在复读，不是在推进",
                }
            )

    if not rows:
        raise ValueError("没有可评估的镜头")

    if not any(r["kind"] in NUMERIC_KINDS for r in rows[:3]):
        (errors if strict else warnings).append(
            {"code": "V105", "shot": 0, "msg": "前 3 镜没有数字型画面（stat/compare/chart）：开场缺证据"}
        )

    distinct = len({r["kind"] for r in rows if r["kind"] != "none"})
    if distinct < 4:
        (errors if strict else warnings).append(
            {"code": "V107", "shot": 0, "msg": f"全片只有 {distinct} 种画面类型（目标 ≥4）"}
        )

    # ---- 真实素材密度（批次二 M9）：每 30s 至少 1 个「真实材料镜」----
    # 真实材料 = 带说话人/出处的 quote、带图的 cutaway、全幅真实图片镜（plan shot.image）。
    # 科普口播的可信度一半来自「眼见为实」：纯动效+文字卡撑不满 60s。
    material_starts: list[float] = []
    for r in rows:
        plan_shot = spans[r["shot"] - 1]["plan"] if r["shot"] - 1 < len(spans) else {}
        spec_ = shot_visual(plan_shot)[1] if isinstance(plan_shot, dict) else None
        is_material = bool(plan_shot.get("image")) if isinstance(plan_shot, dict) else False
        if isinstance(spec_, dict):
            if str(spec_.get("kind")) == "quote" and (spec_.get("author") or spec_.get("source")):
                is_material = True
            if str(spec_.get("kind")) == "cutaway" and (spec_.get("image") and spec_.get("source")):
                is_material = True
        if is_material:
            material_starts.append(float(r["start"]))
    if total >= 30.0:
        marks = [0.0] + sorted(material_starts) + [total]
        gaps = [b - a for a, b in zip(marks, marks[1:]) if b - a > 30.0]
        if gaps:
            (errors if strict else warnings).append(
                {
                    "code": "V303",
                    "shot": 0,
                    "msg": f"真实素材断档 {max(gaps):.0f}s（要求 ≤30s 一个）：纯动效撑不起可信度",
                    "material_shots": len(material_starts),
                }
            )

    target = float(target_seconds or total or 1)
    if total > max_seconds:
        errors.append({"code": "V108", "shot": 0, "msg": f"估算时长 {total:.1f}s > {max_seconds:.0f}s 上限"})
    if target_seconds is not None and (target < 25 or target > 120):
        warnings.append({"code": "V109", "shot": 0, "msg": f"目标时长 {target:g}s 不在 25~120s，密度口径可能失真"})

    # 每个镜头按「5 秒一次变化」折算视觉事件数，避免 20s 长镜只算 1 次
    events = sum(max(1, int(r["dur"] // 5) + (1 if r["dur"] % 5 else 0)) for r in rows)
    per_min = events / (total / 60.0) if total > 0 else 0.0
    if per_min < MIN_EVENTS_PER_MIN:
        (errors if strict else warnings).append(
            {
                "code": "V110",
                "shot": 0,
                "msg": f"视觉事件密度 {per_min:.1f}/分钟 < {MIN_EVENTS_PER_MIN:g}（目标 {TARGET_EVENTS_PER_MIN:g}）",
            }
        )

    mapped = sum(1 for s in sentences if s["target"])
    coverage = {
        "captionCount": len(sentences),
        "mappedSentences": mapped,
        "allSentencesMapped": bool(sentences) and mapped == len(sentences),
        "uniqueTargets": len({s["target"] for s in sentences if s["target"]}),
        "purposes": sorted({s["purpose"] for s in sentences if s["purpose"]}),
        "findings": [
            {"shot": s["shot"], "id": s["id"], "reason": "sentence-visual-unmapped", "text": s["text"]}
            for s in sentences
            if not s["target"]
        ],
    }

    return {
        "ok": not errors,
        "strict": strict,
        "total_sec": round(total, 2),
        "target_sec": round(target, 2),
        "shots": rows,
        "sentences": sentences,
        "coverage": coverage,
        "distinct_kinds": distinct,
        "events": events,
        "events_per_min": round(per_min, 1),
        "material_shots": len(material_starts),
        "errors": errors,
        "warnings": warnings,
    }


def clamp01(v: float) -> float:
    return max(0.0, min(1.0, float(v)))


def main() -> int:
    ap = argparse.ArgumentParser(description="A 路线画面密度 + 句级覆盖闸门（不按秒数强制切镜）")
    ap.add_argument("--script", required=True, type=Path)
    ap.add_argument("--plan", type=Path, default=None, help="缺省读 script 同目录 plan.json")
    ap.add_argument("--durations", type=Path, default=None, help="缺省读 script 同目录 durations.json")
    ap.add_argument("--target-seconds", type=float, default=None)
    ap.add_argument("--max-seconds", type=float, default=90.0, help="时长上限；Format v1 可传 110")
    ap.add_argument("--strict", action="store_true", help="警告升级为错误")
    ap.add_argument("--json", action="store_true", help="只输出 JSON")
    ap.add_argument("--out", type=Path, default=None, help="把报告写入指定 JSON")
    args = ap.parse_args()

    if not args.script.exists():
        print(json.dumps({"error": f"script 不存在：{args.script}"}, ensure_ascii=False))
        return 2
    proj = args.script.parent
    plan_path = args.plan or (proj / "plan.json")
    dur_path = args.durations or (proj / "durations.json")

    try:
        shots, title = load_script(args.script)
        plan = json.loads(plan_path.read_text(encoding="utf-8-sig")) if plan_path.exists() else None
        durations = (
            json.loads(dur_path.read_text(encoding="utf-8-sig")) if dur_path.exists() else {}
        )
        report = evaluate(
            {"title": title, "shots": shots},
            plan,
            durations=durations,
            target_seconds=args.target_seconds,
            max_seconds=args.max_seconds,
            strict=args.strict,
        )
    except (OSError, ValueError, json.JSONDecodeError) as e:
        print(json.dumps({"error": str(e)}, ensure_ascii=False))
        return 2

    report["title"] = title
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=1))
    else:
        cov = report["coverage"]
        mark = "PASS" if report["ok"] else "FAIL"
        print(
            f"[{mark}] 画面密度 {report['events_per_min']}/min · "
            f"时长 {report['total_sec']}s · {report['distinct_kinds']} 种画面类型 · "
            f"句级覆盖 {cov['mappedSentences']}/{cov['captionCount']} · {cov['uniqueTargets']} 个画面目标"
        )
        for e in report["errors"]:
            print(f"  ✗ {e['code']} 镜{e['shot']}: {e['msg']}")
        for w in report["warnings"]:
            print(f"  ! {w['code']} 镜{w['shot']}: {w['msg']}")
        if args.out:
            print(f"  报告：{args.out}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
