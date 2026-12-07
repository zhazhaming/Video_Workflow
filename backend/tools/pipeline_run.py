# -*- coding: utf-8 -*-
"""流水线薄骨架：按固定顺序跑已有 CLI，记录 run.json，输入没变就跳过。

这不是"AI 编排器"，只做三件事（改进计划 P0-C1）：
  1. 顺序调度：把 8 个阶段按依赖顺序串起来（阶段表见 STAGES）
  2. 可观测：每阶段写一条记录进 storage/projects/<pid>/run.json（耗时/命令/退出码/输入 hash）
  3. 可续跑：输入 hash 没变且产物在 → 跳过；崩了用 --from 从任意阶段继续

不做：不做决策、不调 agent、不改任何现有工具的逻辑。
agent 阶段（调研/写稿/分镜）只做"检查产物在不在"，缺了就停下并告诉你该找谁。

用法：
  python -X utf8 backend/tools/pipeline_run.py --project <pid> --list
  python -X utf8 backend/tools/pipeline_run.py --project <pid> --dry-run
  python -X utf8 backend/tools/pipeline_run.py --project <pid>                 # 全跑
  python -X utf8 backend/tools/pipeline_run.py --project <pid> --from props    # 从某阶段续跑
  python -X utf8 backend/tools/pipeline_run.py --project <pid> --only tts,props --force
退出码：0 全部完成｜1 某阶段失败｜2 输入错误
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import time
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Callable

try:
    from pipeline_manifest import (
        missing_required_artifacts,
        path_fingerprint,
        write_json_atomic,
    )
except ModuleNotFoundError:  # imported as backend.tools.pipeline_run in tests
    from tools.pipeline_manifest import (
        missing_required_artifacts,
        path_fingerprint,
        write_json_atomic,
    )

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend"
PROJECTS = BACKEND / "storage" / "projects"
RENDERS = BACKEND / "storage" / "renders"
PUBLIC = ROOT / "remotion-engine" / "public"


# ---------------------------------------------------------------- 阶段定义

@dataclass
class Stage:
    name: str
    kind: str  # agent | cli
    title: str
    # 输入文件（相对 ROOT），用于判断是否过期
    inputs: list[str] = field(default_factory=list)
    # 产物（相对 ROOT），用于判断是否已经做过
    outputs: list[str] = field(default_factory=list)
    # 生成命令（cli 阶段）；{pid} 会被替换
    cmd: list[str] | None = None
    # 运行期才决定的命令（例如"有 timeline sidecar 才加 --timeline"）
    cmd_fn: Callable[[], list[str]] | None = None
    # agent 阶段的完成判据
    needs: str = ""
    # 显式声明已有阶段关系；仅用于可观测性，不改变固定顺序调度
    deps: list[str] = field(default_factory=list)
    # 必须在阶段开始前存在的输入；inputs 中可以保留仅用于失效判断的可选输入
    required_inputs: list[str] = field(default_factory=list)
    # 失败策略（A2）：cli 阶段的瞬时失败重试次数；闸门失败是"改稿"，不是重试
    retry: int = 0
    on_fail: str = "abort"  # abort | repair


def build_stages(pid: str) -> list[Stage]:
    proj = f"backend/storage/projects/{pid}"
    rend = f"backend/storage/renders/{pid}"
    voice = f"remotion-engine/public/voice/projects/{pid}"
    stages = [
        Stage("research", "agent", "调研：research.json（8+ 节点，check_dossier）",
              outputs=[f"{proj}/research.json"], needs="video-topic skill"),
        Stage("script", "agent", "写稿：script.json（六道闸门）",
              inputs=[f"{proj}/research.json"], required_inputs=[f"{proj}/research.json"],
              outputs=[f"{proj}/script.json"], needs="video-script skill"),
        Stage("plan", "agent", "分镜：plan.json（look + 逐镜编排）",
              inputs=[f"{proj}/script.json"], required_inputs=[f"{proj}/script.json"],
              outputs=[f"{proj}/plan.json"], needs="video-style skill"),
        Stage("gate_plan", "cli", "闸门：切镜语义（切在句中 = 拦）", on_fail="repair",
              inputs=[f"{proj}/plan.json", f"{proj}/script.json"],
              required_inputs=[f"{proj}/plan.json", f"{proj}/script.json"], outputs=[],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/check_shot_boundary.py",
                   "--project", pid, "--strict"]),
        Stage("tts", "cli", "配音：逐句 wav + 实测时长",
              inputs=[f"{proj}/script.json"], required_inputs=[f"{proj}/script.json"],
              outputs=[f"{voice}"],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/tts_gen.py",
                   "--pid", pid, "--script", f"{proj}/script.json"]),
        Stage("gate_script", "cli", "闸门：单句时长（>6s 拦、>4.5s 提示）", on_fail="repair",
              inputs=[f"{proj}/script.json", f"{proj}/durations.json"],
              required_inputs=[f"{proj}/script.json"], outputs=[],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/check_sentence_length.py",
                   "--project", pid, "--strict"]),
        Stage("gate_copy", "cli", "闸门：开场承诺 / 术语 / 结尾可带走", on_fail="repair",
              inputs=[f"{proj}/script.json"], required_inputs=[f"{proj}/script.json"], outputs=[],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/check_copy_rules.py",
                   "--script", f"{proj}/script.json", "--strict"]),
        Stage("score_copy", "cli", "文案分数（0~100，记录趋势）",
              inputs=[f"{proj}/script.json"], required_inputs=[f"{proj}/script.json"], outputs=[],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/copy_score.py",
                   "--script", f"{proj}/script.json", "--save"]),
        Stage("timeline", "cli", "镜内编排：timeline.proposal.json（每镜 2~3 个元素）",
              inputs=[f"{proj}/script.json", f"{proj}/plan.json", f"{proj}/durations.json"],
              required_inputs=[f"{proj}/script.json", f"{proj}/plan.json"],
              outputs=[f"{proj}/timeline.proposal.json"],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/gen_timeline.py",
                   "--project", pid, "--durations", f"{proj}/durations.json"]),
        Stage("props", "cli", "施工单：props.json",
              inputs=[f"{proj}/script.json", f"{proj}/plan.json", f"{proj}/build_config.json",
                      f"{proj}/timeline.proposal.json"],
              required_inputs=[f"{proj}/script.json", f"{proj}/plan.json"],
              outputs=[f"{rend}/props.json"],
              # 显式给 --out：build_props 的 pid 优先取 build_config.json，显式输出路径避免串项目
              cmd_fn=lambda: [
                  sys.executable, "-X", "utf8", "backend/tools/build_props.py",
                  "--project", pid, "--out", f"{rend}/props.json",
                  *(["--timeline", f"{proj}/timeline.proposal.json"]
                    if (ROOT / f"{proj}/timeline.proposal.json").is_file() else []),
              ]),
        Stage("premix", "cli", "预混：整轨音轨写回 props",
              inputs=[f"{rend}/props.json"], required_inputs=[f"{rend}/props.json"],
              outputs=[f"{rend}/props.json"],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/premix_track.py",
                   "--pid", pid, "--props", f"{rend}/props.json"]),
        Stage("render", "cli", "渲染：final.mp4", retry=1,
              inputs=[f"{rend}/props.json"], required_inputs=[f"{rend}/props.json"],
              outputs=[f"{rend}/final.mp4"],
              cmd=[sys.executable, "-X", "utf8", "backend/tools/render_video.py",
                   "--props", f"{rend}/props.json", "--out", f"{rend}/final.mp4", "--comp", "auto"]),
    ]
    # `inputs` also includes optional/fallback inputs used for freshness checks.
    # Keep required_inputs explicit so this P0 layer cannot change old fallback behavior.
    deps = {
        "research": [],
        "script": ["research"],
        "plan": ["script"],
        "gate_plan": ["script", "plan"],
        "tts": ["script"],
        "gate_script": ["script", "tts"],
        "gate_copy": ["script"],
        "score_copy": ["script"],
        "timeline": ["script", "plan", "tts", "gate_plan", "gate_script", "gate_copy"],
        "props": ["script", "plan", "timeline"],
        "premix": ["props", "tts"],
        "render": ["premix", "props"],
    }
    for stage in stages:
        stage.deps = list(deps[stage.name])
    return stages


# ---------------------------------------------------------------- 工具函数

def sha1_of(path: Path) -> str:
    h = hashlib.sha1()
    if path.is_dir():
        for f in sorted(p for p in path.rglob("*") if p.is_file()):
            h.update(f.name.encode("utf-8", "ignore"))
            h.update(str(f.stat().st_mtime_ns).encode())
            h.update(str(f.stat().st_size).encode())
        return "dir:" + h.hexdigest()[:16]
    if path.is_file():
        h.update(path.read_bytes())
        return "sha1:" + h.hexdigest()[:16]
    return "missing"


def inputs_hash(paths: list[str]) -> dict[str, str]:
    return {p: sha1_of(ROOT / p) for p in paths}


def exists_all(paths: list[str]) -> bool:
    for relative in paths:
        path = ROOT / relative
        if path.is_file():
            if path.stat().st_size <= 0:
                return False
        elif path.is_dir():
            if not any(item.is_file() and item.stat().st_size > 0 for item in path.rglob("*")):
                return False
        else:
            return False
    return True


def required_missing(paths: list[str]) -> list[str]:
    return missing_required_artifacts(ROOT / p for p in paths)


def output_fingerprints(paths: list[str]) -> dict[str, str]:
    return {p: path_fingerprint(ROOT / p) for p in paths}


def record_matches_inputs(record: dict, input_hash: dict[str, str],
                          output_hash: dict[str, str]) -> bool:
    """Return whether a recorded stage result can be reused safely."""
    if record.get("status") != "done" or record.get("inputs") != input_hash:
        return False
    recorded_outputs = record.get("output_fingerprints")
    return not recorded_outputs or recorded_outputs == output_hash


def stage_is_fresh(stage: Stage, record: dict) -> bool:
    """Check a stage record against current required inputs and outputs."""
    if required_missing(stage.required_inputs):
        return False
    return record_matches_inputs(record, inputs_hash(stage.inputs), output_fingerprints(stage.outputs))


def selection_dependency_errors(stages: list[Stage], selected: list[str], run: dict) -> list[str]:
    """Return dependencies a partial run would otherwise bypass."""
    by_name = {stage.name: stage for stage in stages}
    selected_at = {name: i for i, name in enumerate(selected)}
    records = run.get("stages") or {}
    errors: list[str] = []

    def check(name: str, before_index: int, trail: frozenset[str] = frozenset()) -> None:
        if name in trail:
            errors.append(name)
            return
        trail = trail | {name}
        selected_index = selected_at.get(name)
        if selected_index is not None and selected_index < before_index:
            return
        stage = by_name[name]
        record = records.get(name) or {}
        if not stage_is_fresh(stage, record):
            errors.append(name)
            return
        for dependency in stage.deps:
            check(dependency, before_index, trail)

    for index, name in enumerate(selected):
        for dependency in by_name[name].deps:
            check(dependency, index)
    return sorted(set(errors), key=lambda item: next(i for i, stage in enumerate(stages) if stage.name == item))


def load_run(pid: str) -> dict:
    path = PROJECTS / pid / "run.json"
    if path.is_file():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"pid": pid, "created_at": datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S"), "stages": {}}


def save_run(pid: str, data: dict) -> None:
    path = PROJECTS / pid / "run.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    data["updated_at"] = datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S")
    write_json_atomic(path, data)


# 闸门失败时给 agent 的修复指令（写进 repair_request.json）
REPAIR_HINTS = {
    "gate_plan": "分镜切在句中了：把被切断的那句并回上一镜，或把切点挪到句末标点之后；"
                 "不许为了压时长把一句话拆成两半。改完重跑本命令。",
    "gate_copy": "开场/术语/结尾三条里有 P0：① 前 3 句补一句收益承诺（看完你就能 X / 这能帮你省下 Y）；"
                 "② 行话（星/token/DAU…）在同句给一句人话解释；③ 结尾给一个能立刻用的动作或二选一判断。"
                 "改完重跑本命令。",
    "gate_script": "有单句超过 6 秒/28 字：先按逗号或分号把长句改成两句（不要硬切），"
                   "改完重跑本命令；若切完变得更碎，回看 check_shot_boundary。",
}


def _fmt_secs(s: float) -> str:
    return f"{s / 60:.1f}min" if s >= 60 else f"{s:.1f}s"



def create_project_from_brief(brief: str) -> str | None:
    """一句话 → topic_card.py → 建项目目录。不值得做时返回 None。"""
    import subprocess as _sp

    brief = brief.strip()
    if not brief:
        print("[exit 2] --brief 是空的", file=sys.stderr)
        return None
    proc = _sp.run(
        [sys.executable, "-X", "utf8", "backend/tools/topic_card.py", "--brief", brief, "--json"],
        cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8",
    )
    if proc.returncode != 0:
        print(f"[exit 2] 选题卡生成失败：{proc.stderr.strip()[:200]}", file=sys.stderr)
        return None
    try:
        card = json.loads(proc.stdout)
    except Exception:
        print("[exit 2] 选题卡输出不是合法 JSON", file=sys.stderr)
        return None

    print("== 选题卡 ==")
    for k in ("who", "what_happened", "why_now", "why_audience_cares", "opening_number"):
        print(f"  {k:<20}{card.get(k) or '（待补）'}")
    print(f"  worth_doing         {card.get('worth_doing')} | {card.get('reason', '')}")
    if card.get("worth_doing") is False:
        print("")
        print("-> 这条不值得做，已停在选题卡。换个题再试。")
        return None

    base = (card.get("pid_suggest") or "proj").strip() or "proj"
    pid, n = base, 2
    while (PROJECTS / pid).exists():
        pid = f"{base}-{n}"
        n += 1
    pdir = PROJECTS / pid
    pdir.mkdir(parents=True, exist_ok=True)
    now = datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S")
    meta = {
        "id": pid, "title": (card.get("what_happened") or brief)[:40], "topic": brief,
        "column": None, "source": "brief", "created_at": now, "updated_at": now,
        "status": "draft", "opening_number": card.get("opening_number"),
        "why_now": card.get("why_now"), "value": card.get("why_audience_cares"),
    }
    (pdir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    (pdir / "topic_card.json").write_text(json.dumps(card, ensure_ascii=False, indent=2), encoding="utf-8")
    _nl = chr(10)
    (pdir / "brief.md").write_text("# " + meta["title"] + _nl + _nl + brief + _nl, encoding="utf-8")
    run = load_run(pid)
    run["brief"] = brief
    save_run(pid, run)
    print("")
    print(f"-> 项目已建：backend/storage/projects/{pid}/（meta.json / topic_card.json / brief.md）")
    return pid


# ---------------------------------------------------------------- 主流程

def main() -> int:
    ap = argparse.ArgumentParser(description="流水线薄骨架：顺序调度 + run.json + 断点续跑")
    ap.add_argument("--project", default=None, help="项目 id")
    ap.add_argument("--brief", default=None,
                    help="一句话目标：自动建项目 + 出选题卡，然后按阶段往下跑（与 --project 二选一）")
    ap.add_argument("--status", action="store_true", help="只看每个阶段的状态（done/stale/pending/need-agent）")
    ap.add_argument("--budget-min", type=float, default=None,
                    help="本次运行的总时长预算（分钟）。超了就停在当前阶段，不再往下跑（退出码 3）")
    ap.add_argument("--from", dest="from_stage", default=None, help="从哪个阶段开始（含）")
    ap.add_argument("--to", dest="to_stage", default=None, help="到哪个阶段结束（含）")
    ap.add_argument("--only", default=None, help="只跑这些阶段，逗号分隔，如 tts,props")
    ap.add_argument("--force", action="store_true", help="忽略 hash，强制重跑")
    ap.add_argument("--adopt-agent", default=None,
                    help="人工/agent 已复核后，登记该 agent 阶段现有产物（research/script/plan）")
    ap.add_argument("--dry-run", action="store_true", help="只打印计划，不执行")
    ap.add_argument("--list", action="store_true", help="列出阶段表")
    args = ap.parse_args()

    # 入口接入（A3）：一句话 → 选题卡 → 建项目
    if args.brief:
        pid = create_project_from_brief(args.brief)
        if pid is None:
            return 0
        args.project = pid
    pid = args.project
    if not pid:
        print("[exit 2] 需要 --project 或 --brief", file=sys.stderr)
        return 2
    if not (PROJECTS / pid).is_dir():
        print(f"[exit 2] 项目不存在：{PROJECTS / pid}", file=sys.stderr)
        return 2

    stages = build_stages(pid)

    if args.adopt_agent:
        stage = next((item for item in stages if item.name == args.adopt_agent), None)
        if stage is None or stage.kind != "agent":
            print("[exit 2] --adopt-agent 只接受 research/script/plan", file=sys.stderr)
            return 2
        missing = required_missing(stage.required_inputs)
        if missing or not exists_all(stage.outputs):
            print(f"[blocked] agent 产物或 required input 缺失：{', '.join(missing or stage.outputs)}", file=sys.stderr)
            return 1
        run = load_run(pid)
        run.setdefault("stages", {})[stage.name] = {
            "status": "done",
            "adopted": True,
            "started": datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S"),
            "inputs": inputs_hash(stage.inputs),
            "outputs": stage.outputs,
            "output_fingerprints": output_fingerprints(stage.outputs),
            "required_inputs": stage.required_inputs,
        }
        save_run(pid, run)
        print(f"[ ok ] 已登记 {stage.name} agent 产物；再次运行流水线继续。")
        return 0

    if args.status:
        run = load_run(pid)
        for st in stages:
            rec = run["stages"].get(st.name) or {}
            exist = exists_all(st.outputs) if st.outputs else rec.get("status") == "done"
            fresh = rec.get("inputs") == inputs_hash(st.inputs)
            missing = required_missing(st.required_inputs)
            if missing:
                state = "blocked(required-input)"
            elif st.kind == "agent":
                if not exist:
                    state = "need-agent"
                elif not rec:
                    # Legacy output without a run record remains usable, but is visible.
                    state = "untracked(agent)"
                elif stage_is_fresh(st, rec):
                    state = "done(agent)"
                else:
                    state = "stale(agent)"
            elif not rec:
                state = "untracked" if exist else "pending"
            elif rec.get("status") == "done" and fresh and exist:
                state = "done"
            elif exist and not fresh:
                state = "stale"
            else:
                state = rec.get("status") or "pending"
            secs = f"{rec.get('seconds', 0)}s" if rec else "-"
            print(f"{st.name:<12}{state:<14}{secs:>8}  {st.title}")
        print("")
        print(f"运行记录：backend/storage/projects/{pid}/run.json")
        return 0

    if args.list:
        print(f"{'#':<3}{'阶段':<10}{'类型':<7}{'标题':<44}{'产物'}")
        for i, s in enumerate(stages):
            print(f"{i:<3}{s.name:<10}{s.kind:<7}{s.title:<44}{s.outputs[0] if s.outputs else '-'}")
        return 0

    names = [s.name for s in stages]
    selected = names
    if args.only:
        want = [x.strip() for x in args.only.split(",") if x.strip()]
        bad = [x for x in want if x not in names]
        if bad:
            print(f"[exit 2] 未知阶段：{bad}（可选 {names}）", file=sys.stderr)
            return 2
        selected = want
    else:
        if args.from_stage:
            if args.from_stage not in names:
                print(f"[exit 2] 未知阶段 --from {args.from_stage}", file=sys.stderr)
                return 2
            selected = names[names.index(args.from_stage):]
        if args.to_stage:
            if args.to_stage not in names:
                print(f"[exit 2] 未知阶段 --to {args.to_stage}", file=sys.stderr)
                return 2
            cut = names.index(args.to_stage) + 1
            selected = [x for x in selected if names.index(x) < cut]

    run_started = time.time()
    run = load_run(pid)
    if args.brief:
        run["brief"] = args.brief
    run.setdefault("stages", {})
    dependency_errors = selection_dependency_errors(stages, selected, run)
    if dependency_errors:
        print(f"[blocked] 选定阶段依赖未就绪：{', '.join(dependency_errors)}", file=sys.stderr)
        print("       先运行依赖阶段，或取消 --only/--from 让流水线按顺序补齐。", file=sys.stderr)
        return 1
    save_run(pid, run)

    print(f"项目 {pid}｜阶段 {len(selected)} 个" + ("（dry-run）" if args.dry_run else ""))
    print("-" * 72)

    for name in selected:
        st = next(s for s in stages if s.name == name)
        rec = run["stages"].get(name) or {}
        cur_hash = inputs_hash(st.inputs)
        missing_required = required_missing(st.required_inputs)
        if missing_required:
            run["stages"][name] = {
                **rec,
                "status": "blocked",
                "required_inputs": st.required_inputs,
                "missing_required": missing_required,
                "inputs": cur_hash,
                "outputs": st.outputs,
                "output_fingerprints": output_fingerprints(st.outputs),
            }
            save_run(pid, run)
            print(f"[blocked] {name:<9} 缺少 required input：{', '.join(missing_required)}")
            return 1

        current_output_fingerprints = output_fingerprints(st.outputs)
        recorded_output_fingerprints = rec.get("output_fingerprints")
        outputs_unchanged = (
            recorded_output_fingerprints is None
            or recorded_output_fingerprints == current_output_fingerprints
        )
        up_to_date = (
            not args.force
            and exists_all(st.outputs)
            and outputs_unchanged
            and rec.get("inputs") == cur_hash
            and rec.get("status") == "done"
        )

        if st.kind == "agent":
            if not exists_all(st.outputs):
                print(f"[need] {name:<9} 需要 agent 完成（{st.needs}），产物：{st.outputs[0]}")
                print(f"       做好后重跑本命令即可从这里继续。")
                return 0
            agent_fresh = (
                not args.force
                and record_matches_inputs(rec, cur_hash, current_output_fingerprints)
            )
            if args.force or rec.get("status") in {"stale", "repair_required", "failed"}:
                print(f"[need] {name:<9} agent 产物需重新复核/生成（依赖或状态已失效）")
                return 0
            if agent_fresh:
                print(f"[skip] {name:<9} agent 产物与输入指纹匹配")
                continue
            if rec:
                print(f"[stale] {name:<9} agent 产物已存在但输入或输出指纹过期")
            else:
                print(f"[need] {name:<9} agent 产物已存在但未登记，请 agent 复核后重跑")
            return 0

        if up_to_date:
            print(f"[skip] {name:<9} 输入未变且产物在（{_fmt_secs(rec.get('seconds', 0))} 上次）")
            continue

        raw_cmd = st.cmd_fn() if st.cmd_fn else (st.cmd or [])
        cmd = [str(x) for x in raw_cmd]
        print(f"[run ] {name:<9} {st.title}")
        if args.dry_run:
            print(f"       $ {' '.join(cmd)}")
            continue

        # 预算检查（A2）：本次运行已花 + 历史已花，超了就不再往下跑
        if args.budget_min:
            spent = sum(float(v.get("seconds", 0)) for k, v in run["stages"].items() if k in selected)                 + (time.time() - run_started)
            if spent > args.budget_min * 60:
                print(f"[budget] 已用 {_fmt_secs(spent)} > 预算 {args.budget_min}min，停在「{name}」之前")
                print(f"         已完成的部分都在 run.json 里，加大预算后重跑 --from {name}")
                return 3

        attempts = 0
        while True:
            attempts += 1
            started = time.time()
            t0 = datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S")
            proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True,
                                  encoding="utf-8", errors="replace")
            if proc.stdout:
                print(proc.stdout.rstrip())
            if proc.stderr:
                print(proc.stderr.rstrip(), file=sys.stderr)
            secs = time.time() - started
            status = "done" if proc.returncode == 0 else "failed"

            run["stages"][name] = {
                "status": status,
                "started": t0,
                "seconds": round(secs, 1),
                "cmd": cmd,
                "exit": proc.returncode,
                "attempts": attempts,
                "inputs": cur_hash,
                "outputs": st.outputs,
                "output_fingerprints": output_fingerprints(st.outputs),
                "required_inputs": st.required_inputs,
            }
            save_run(pid, run)

            if status == "done":
                break
            if st.retry and attempts <= st.retry:
                print(f"[retry] {name} 第 {attempts} 次失败（退出码 {proc.returncode}），重试…")
                continue
            break

        if status != "done":
            _nl2 = chr(10)
            tail = ((proc.stdout or "") + _nl2 + (proc.stderr or "")).strip()[-2000:]
            if st.on_fail == "repair":
                req = {
                    "pid": pid,
                    "stage": name,
                    "exit": proc.returncode,
                    "attempts": attempts,
                    "at": datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S"),
                    "instruction": REPAIR_HINTS.get(name, "按上面的 finding 改稿/改分镜，然后重跑同一命令"),
                    "output_tail": tail,
                }
                req_path = PROJECTS / pid / "repair_request.json"
                req_path.write_text(json.dumps(req, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"[repair] {name} 没过（退出码 {proc.returncode}）")
                print(f"         已写 repair_request.json：把这份文件交给 agent，改完重跑 --from {name}")
                return 3
            print(f"[fail] {name:<9} 退出码 {proc.returncode}（{_fmt_secs(secs)}）")
            print(f"       修好后：--from {name}")
            return 1
        print(f"[ ok ] {name:<9} {_fmt_secs(secs)}")

    print("-" * 72)
    print(f"完成。运行记录：backend/storage/projects/{pid}/run.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
