# -*- coding: utf-8 -*-
"""接线自检：确认"新会话打开这个仓库时，今天改的东西真的会生效"。

为什么需要它（用户 2026-12-02 提的问题）：
"之前遇到很多次改动后，启动其他会话进行视频制作，结果没有生效。"
根因通常不是代码没写，而是——新会话只读 AGENTS.md 和 skill，
如果这两处没写、或者脚本没接线，agent 就会按老流程干活，新闸门根本不会跑。

本工具就是给"新会话"和"人"用的体检：一次性列出哪些接线是通的、哪些断了。

用法：
  python -X utf8 backend/tools/check_setup.py
  python -X utf8 backend/tools/check_setup.py --json
退出码：0 全部通过｜1 有 FAIL
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / "backend" / "tools"
SKILLS = ROOT / ".agents" / "skills"

# 2026-12 新增的确定性工具：任何一个缺失，说明工作区不完整
REQUIRED_TOOLS = [
    "pipeline_run.py",          # 流水线骨架（编排 + run.json + 断点）
    "topic_card.py",            # 一句话 → 选题卡
    "plan_from_script.py",      # 文案 → 分镜底稿
    "gen_timeline.py",          # 镜内编排提议
    "gen_scenes_auto.py",       # 场景模板化生成
    "recut_plan.py",            # 语义优先重排分镜
    "copy_score.py",            # 文案分数尺
    "score_stats.py",           # 及格线统计
    "pick_best_script.py",      # 三版择优
    "check_copy_rules.py",      # 开场承诺/术语/结尾
    "check_sentence_length.py", # 单句时长
    "check_shot_boundary.py",   # 切镜语义
    "check_specificity.py",     # 具体度
    "check_motion_quality.py",  # 动效品质
    "preview_frames.py",        # 参考帧
    "attribution.py",           # 数据归因
]

# 必须在 AGENTS.md / skill 里出现的关键词（没写 = 新会话不会跑）
REQUIRED_MENTIONS = {
    "AGENTS.md": ["pipeline_run", "check_shot_boundary", "check_sentence_length"],
    ".agents/skills/video-producer/SKILL.md": ["pipeline_run", "copy_score"],
    ".agents/skills/video-production/references/acceptance.md": ["copy_score", "check_shot_boundary"],
    ".agents/skills/video-production/references/engine-contract.md": ["progress", "steps", "versus", "kpi", "stack", "ring"],
}

# 流水线里必须存在的闸门阶段
REQUIRED_STAGES = ["gate_plan", "gate_script", "gate_copy", "score_copy", "timeline"]


def check() -> list[dict]:
    rows: list[dict] = []

    def add(name: str, ok: bool, detail: str) -> None:
        rows.append({"check": name, "ok": ok, "detail": detail})

    # 1) 工具存在
    missing = [t for t in REQUIRED_TOOLS if not (TOOLS / t).is_file()]
    add("工具齐全", not missing, "全部存在" if not missing else f"缺失：{', '.join(missing)}")

    # 2) 流水线阶段接线
    pr = TOOLS / "pipeline_run.py"
    if pr.is_file():
        src = pr.read_text(encoding="utf-8")
        miss_stage = [s for s in REQUIRED_STAGES if f'Stage("{s}"' not in src]
        add("流水线含闸门阶段", not miss_stage,
            "4 道闸门 + timeline 已接入" if not miss_stage else f"缺阶段：{', '.join(miss_stage)}")
    else:
        add("流水线含闸门阶段", False, "pipeline_run.py 不存在")

    # 3) 文档提到新工具（新会话靠这两处发现能力）
    for rel, kws in REQUIRED_MENTIONS.items():
        p = ROOT / rel
        if not p.is_file():
            add(f"文档接线：{rel}", False, "文件不存在")
            continue
        text = p.read_text(encoding="utf-8")
        miss = [k for k in kws if k not in text]
        add(f"文档接线：{Path(rel).name}", not miss,
            "已提及 " + "、".join(kws) if not miss else f"未提及：{', '.join(miss)}")

    # 4) 引擎场景注册表（渲染前会收窄，全量要能对上）
    reg = ROOT / "remotion-engine" / "src" / "gen" / "registry.ts"
    if reg.is_file():
        n = len(re.findall(r'"gen:', reg.read_text(encoding="utf-8")))
        gen_tool = (TOOLS / "gen_registry.py").is_file()
        ok = n >= 100 or gen_tool  # 收窄是正常行为，只要能一键还原
        add("场景注册表", ok, f"{n} 个已注册" + ("（收窄态，Studio 看全量跑 gen_registry.py --all）" if n < 100 else "（全量）"))
    else:
        add("场景注册表", False, "registry.ts 不存在")

    # 5) 生成场景命名契约（Auto NN 不会被注册，只有 SceneNN 会）
    bad = []
    for d in (ROOT / "remotion-engine" / "src" / "gen").iterdir():
        if not d.is_dir():
            continue
        for f in d.glob("*.tsx"):
            if f.stem.startswith("Auto"):
                bad.append(str(f.relative_to(ROOT)))
    add("场景命名契约", not bad,
        "没有 Auto*.tsx 这种不会被注册的文件" if not bad else f"有 {len(bad)} 个不会被注册：{bad[:3]}")

    # 6) 关键常量没漂移（时间轴双端一致由测试兜底，这里只看文件在不在）
    for f in ("backend/app/timeline_spec.py", "remotion-engine/src/dv/timeline.ts"):
        add(f"时间轴事实源：{Path(f).name}", (ROOT / f).is_file(), "存在" if (ROOT / f).is_file() else "缺失")

    return rows


def main() -> int:
    rows = check()
    fails = [r for r in rows if not r["ok"]]
    print("== 接线自检（新会话开工前跑一次）==")
    for r in rows:
        print(f"[{'OK' if r['ok'] else 'FAIL'}] {r['check']:<26}{r['detail']}")
    print(f"== {len(rows)} 项，通过 {len(rows) - len(fails)}，失败 {len(fails)}")
    if fails:
        print("→ 有 FAIL 时不要开始做片：新会话会按老流程干活，今天改的东西不会生效。")
    if "--json" in sys.argv:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    return 0 if not fails else 1


if __name__ == "__main__":
    raise SystemExit(main())
