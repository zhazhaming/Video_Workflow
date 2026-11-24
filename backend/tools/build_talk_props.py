# -*- coding: utf-8 -*-
"""B 路线 props 构建：talkinghead.json + script/plan → TalkVideo 的 props.json。

与 A 路线的 build_props.py 输出同一个文件（storage/renders/<pid>/props.json），
但 props 形状与 composition 不同：`composition: "TalkVideo"` + 绝对时间轴的 lines/cards/chapters。
render_video.py --comp auto 会按 props 里的 composition 自动选合成。

画面事件从哪来（口播最容易翻车的地方）：
- 每章一个角标（chapters），换章 = 一次画面事件；
- plan.shots[].visual → 定时数据卡/对比卡/关键词卡（cards）；
- TalkVideo 内部还有 5 秒一次的轻微推近（不依赖卡片），保证长口播不僵。

用法:
    python -X utf8 backend/tools/build_talk_props.py --project <pid>
    python -X utf8 backend/tools/build_talk_props.py --project <pid> --bgm bgm/hove.mp3 --volume 0.5
    python -X utf8 backend/tools/build_talk_props.py --project <pid> --title-card   # 默认不盖片头

退出码：0 成功 ｜ 2 输入/路线错误
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.services import routes  # noqa: E402

VALID_CARD_KINDS = {"stat", "compare", "chart", "keyword", "quote", "cutaway"}
OVERLAY_KINDS = {"counter": "stat", "stat": "stat", "typewriter": "keyword",
                 "chat": "quote", "toast": "keyword", "terminal": "chart"}


def _read(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else {}


def _visual_card(visual, chapter: dict, accent_fallback: str = "#FFD166") -> dict | None:
    """把 plan 的 visual 规格转成 TalkVideo 的 card；无效/空值返回 None。"""
    if isinstance(visual, str):
        visual = {"kind": visual}
    if not isinstance(visual, dict):
        return None
    kind = str(visual.get("kind") or "")
    if kind in OVERLAY_KINDS:
        kind = OVERLAY_KINDS[kind]
    if kind not in VALID_CARD_KINDS:
        return None
    span = max(0.5, chapter["end"] - chapter["start"])
    at = float(visual.get("at") if visual.get("at") is not None else 0.12)
    at = min(max(0.0, at), 0.85)
    dur = float(visual.get("dur") if visual.get("dur") is not None else min(4.2, span * 0.6))
    start = round(chapter["start"] + at * span, 3)
    end = round(min(chapter["end"], start + max(1.0, dur)), 3)
    if end - start < 0.8:
        return None
    items = visual.get("items")
    # quote/cutaway 的 quote 文本：label 优先（与 A 路线渲染器一致）
    return {
        "kind": kind,
        "start": start,
        "end": end,
        "title": visual.get("title") or chapter.get("label") or "",
        "label": visual.get("label") or None,
        "value": visual.get("value"),
        "unit": visual.get("unit") or "",
        "from": visual.get("from"),
        "to": visual.get("to"),
        "items": [str(x) for x in items][:4] if isinstance(items, list) else None,
        # 批次二 M7/M8：真实素材卡字段透传
        "image": visual.get("image") or None,
        "source": visual.get("source") or None,
        "author": visual.get("author") or None,
    }


def _bgm_spec(pid: str, project: Path, cfg: dict, explicit: str | None, volume: float) -> dict | None:
    """BGM：显式 --bgm 优先；否则读 build_config 的 bgm_out（文件必须存在）。"""
    public = routes.public_dir()
    rel = explicit
    if not rel:
        name = cfg.get("bgm_out")
        if name:
            for ext in (".mp3", ".wav", ".m4a"):
                cand = f"bgm/{name}{ext}"
                if (public / cand).exists():
                    rel = cand
                    break
    if not rel:
        return None
    path = public / rel
    if not path.exists():
        raise ValueError(f"BGM 不存在：{public / rel}")
    bpm = float(cfg.get("bpm", 110.0))
    duration = float(cfg.get("_duration", 60.0))
    step = 60.0 / bpm
    beats = [round(k * step, 4) for k in range(int(duration / step) + 16)]
    return {"src": rel.replace("\\", "/"), "volume": volume, "bpm": bpm, "beats": beats}


def build(
    project: Path,
    *,
    fps: int = 30,
    title_card: bool = False,
    bgm: str | None = None,
    bgm_volume: float = 0.42,
) -> dict:
    project = Path(project)
    pid = project.name
    route_data = routes.read_route(project) or {}
    if route_data and route_data.get("route") != "b":
        raise ValueError("route.json 里路线不是 b（真人口播）；要么改路线，要么用 build_props.py")

    script = _read(project / "script.json")
    if not script.get("shots"):
        raise ValueError(f"{project / 'script.json'} 没有 shots")
    plan = _read(project / "plan.json")
    th = _read(project / "talkinghead.json")
    if not th.get("video") or not th.get("audio"):
        raise ValueError(
            "缺 talkinghead.json 或字段不全：先跑 ingest_talkinghead.py --project " + pid
        )
    public = routes.public_dir()
    if not (public / th["video"]).exists():
        raise ValueError(f"talkinghead.json 指向的视频不存在：{public / th['video']}")
    if not (public / th["audio"]).exists():
        raise ValueError(f"talkinghead.json 指向的音频不存在：{public / th['audio']}")

    cfg = _read(project / "build_config.json")
    style_over = route_data.get("lookOverrides") or {}
    plan_look = plan.get("look") or {}
    look = {**style_over, **plan_look}  # plan 显式值优先于风格预设
    accent = look.get("accent") or "#FFD166"
    safe = cfg.get("safe_scale", plan.get("safeScale", 0.8))
    duration = float(th.get("duration") or 0.0)
    if duration <= 1.0:
        raise ValueError("talkinghead.json 的 duration 无效")

    # ---- lines：绝对时间轴 + 字幕不重叠 ----
    raw_lines = [l for l in (th.get("lines") or []) if str(l.get("text") or "").strip()]
    if not raw_lines:
        raise ValueError("talkinghead.json 没有 lines：素材音轨没对齐到台词")
    # 每句的强调词：沿用 plan.shots[].emphasis（只保留出现在本句里的词）
    emphasis_by_shot: dict[int, list[str]] = {}
    for si, shot in enumerate(plan.get("shots") or [], start=1):
        p = shot.get("plan") or shot
        emphasis_by_shot[si] = [str(w) for w in (p.get("emphasis") or []) if w]

    lines: list[dict] = []
    for i, item in enumerate(sorted(raw_lines, key=lambda x: float(x.get("start") or 0))):
        start = max(0.0, float(item.get("start") or 0))
        dur = max(0.5, float(item.get("dur") or 1.0))
        nxt = raw_lines[i + 1] if i + 1 < len(raw_lines) else None
        if nxt:
            limit = float(nxt.get("start") or 0) - start - 0.06
            if limit > 0.4:
                dur = min(dur, limit)
        dur = min(dur, max(0.5, duration - start))
        shot_no = int(item.get("shot") or 0)
        text = str(item["text"])
        emp = [w for w in emphasis_by_shot.get(shot_no, []) if w in text][:4]
        lines.append(
            {
                "id": str(item.get("id") or f"l{i:03d}"),
                "text": text,
                "start": round(start, 3),
                "durationSec": round(dur, 3),
                "emphasis": emp or None,
            }
        )

    # ---- chapters：按 script 幕分组（换章 = 画面事件） ----
    shot_by_id = {str(r.get("id")): int(r.get("shot") or 0) for r in raw_lines}
    shot_order = sorted({shot_by_id.get(l["id"], 0) for l in lines})
    chapters: list[dict] = []
    for si in shot_order:
        seg = [l for l in lines if shot_by_id.get(l["id"], 0) == si]
        if not seg:
            continue
        shot_meta = (script.get("shots") or [])[si - 1] if 1 <= si <= len(script.get("shots") or []) else {}
        start = max(0.0, seg[0]["start"] - 0.28)
        chapters.append(
            {
                "shot": si,
                "label": str(shot_meta.get("label") or ""),
                "year": str(shot_meta.get("year") or ""),
                "start": round(start, 3),
                "end": round(duration, 3),
            }
        )
    for i in range(len(chapters) - 1):
        chapters[i]["end"] = round(chapters[i + 1]["start"], 3)
    if chapters:
        chapters[0]["start"] = 0.0

    # ---- cards：plan.visual / 旧 overlay → 定时卡片 ----
    cards: list[dict] = []
    for ch in chapters:
        si = int(ch["shot"])
        plan_shot = (plan.get("shots") or [])[si - 1] if si - 1 < len(plan.get("shots") or []) else {}
        p = plan_shot.get("plan") or plan_shot
        visual = p.get("visual")
        if not visual and isinstance(p.get("overlay"), dict):
            visual = p["overlay"]
        card = _visual_card(visual, ch, accent)
        if card:
            cards.append(card)
    cards.sort(key=lambda c: c["start"])
    # 同一时刻只留一张（后一张顺延），避免叠卡
    for i in range(1, len(cards)):
        if cards[i]["start"] < cards[i - 1]["end"]:
            cards[i]["start"] = round(cards[i - 1]["end"] + 0.05, 3)
        if cards[i]["end"] - cards[i]["start"] < 0.8:
            cards[i]["end"] = round(cards[i]["start"] + 1.2, 3)

    bgm_spec = _bgm_spec(pid, project, {**cfg, "_duration": duration}, bgm, bgm_volume)

    props = {
        "kind": "talk",
        "route": "b",
        "composition": "TalkVideo",
        "title": script.get("title", ""),
        "kicker": plan.get("kicker"),
        # B 路线默认不盖片头：真人一开口就是画面，1.4s 标题卡会挡住开场钩子。
        # 需要栏目感时显式 --title-card（或 build_config.json 写 "title_card": true）。
        "titleCard": bool(title_card and cfg.get("title_card", False)),
        "durationSec": round(duration, 3),
        "video": {
            "src": th["video"],
            "fit": th.get("fit") or route_data.get("fit") or "cover",
            "startSec": 0.0,
            "muted": True,
        },
        "narrationAudio": {"src": th["audio"], "volume": 1.0},
        "lines": lines,
        "chapters": chapters,
        "cards": cards,
        "look": look,
        "safeScale": safe,
        "grainOpacity": plan.get("grain", 0.045),
        "bgm": bgm_spec,
        "sfx": bool(cfg.get("sfx", True)),
    }
    return props


def main() -> int:
    ap = argparse.ArgumentParser(description="B 路线 props 构建（TalkVideo）")
    ap.add_argument("--project", required=True)
    ap.add_argument("--title-card", dest="title_card", action="store_true", default=False,
                    help="盖 1.4s 片头标题（默认关闭：真人开口即画面）")
    ap.add_argument("--no-title-card", dest="title_card", action="store_false")
    ap.add_argument("--bgm", default=None, help="相对 remotion-engine/public 的曲目路径")
    ap.add_argument("--volume", type=float, default=0.42)
    args = ap.parse_args()

    project = routes.project_dir(args.project)
    if not project.exists():
        print(json.dumps({"error": f"项目不存在：{project}"}, ensure_ascii=False))
        return 2
    try:
        props = build(
            project,
            title_card=args.title_card,
            bgm=args.bgm,
            bgm_volume=args.volume,
        )
    except (ValueError, OSError, json.JSONDecodeError) as e:
        print(json.dumps({"error": str(e)}, ensure_ascii=False))
        return 2

    out = routes.repo_root() / "backend" / "storage" / "renders" / args.project / "props.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(props, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(
        json.dumps(
            {
                "ok": True,
                "props": str(out),
                "composition": props["composition"],
                "duration": props["durationSec"],
                "lines": len(props["lines"]),
                "chapters": len(props["chapters"]),
                "cards": len(props["cards"]),
                "bgm": (props["bgm"] or {}).get("src"),
                "render": (
                    "python -X utf8 backend/tools/render_video.py --comp auto "
                    f"--props {out} --out backend/storage/renders/{args.project}/final.mp4"
                ),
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
