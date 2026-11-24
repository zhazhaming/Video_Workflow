# -*- coding: utf-8 -*-
"""A/B 对照：旧闸门 vs 新审稿人（P1 验收工具）。

对每个历史项目：
  A（旧）：check_opening + check_tone --strict + check_explain + check_flow + check_visual_density
  B（新）：review_script（rubric 打分 + findings + 复述测试），测量层同时输出
输出：每个项目的通过/不通过、分差、旧漏判/旧误杀分类，以及可读的 markdown 表。

用法：
    python -X utf8 backend/tools/ab_review.py --projects huawei-mate60-2026,t3code-2026
    python -X utf8 backend/tools/ab_review.py --all --limit 6 --out backend/storage/ab-review
    python -X utf8 backend/tools/ab_review.py --projects ... --old-offline  # 旧闸门只跑确定性部分
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
REPO = BACKEND.parent
TOOLS = BACKEND / "tools"
PROJECTS = BACKEND / "storage" / "projects"


def run_json(args: list[str], timeout: int = 360) -> dict:
    """跑一个 CLI，解析 stdout JSON；失败返回 {_error, _stdout_tail}。"""
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", *args],
        cwd=str(BACKEND),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )
    out = (proc.stdout or "").strip()
    try:
        data = json.loads(out)
        data["_exit"] = proc.returncode
        return data
    except json.JSONDecodeError:
        return {
            "_exit": proc.returncode,
            "_error": "输出不是 JSON",
            "_stdout_tail": out[-800:],
            "_stderr_tail": (proc.stderr or "")[-800:],
        }


def old_gate(pid: str, old_offline: bool) -> dict:
    base = PROJECTS / pid
    script = base / "script.json"
    mech = base / "mechanism.json"
    gates: dict[str, dict] = {}
    gates["opening"] = run_json([str(TOOLS / "check_opening.py"), "--script", str(script), "--json"])
    gates["tone"] = run_json([str(TOOLS / "check_tone.py"), "--script", str(script), "--strict", "--json"])
    if mech.exists():
        ex_args = [str(TOOLS / "check_explain.py"), "--script", str(script),
                   "--mechanism", str(mech), "--json"]
        if old_offline:
            ex_args.append("--offline")
        gates["explain"] = run_json(ex_args)
        fl_args = [str(TOOLS / "check_flow.py"), "--script", str(script),
                   "--mechanism", str(mech), "--json"]
        if old_offline:
            fl_args.append("--offline")
        gates["flow"] = run_json(fl_args)
    plan = base / "plan.json"
    if plan.exists():
        gates["visual"] = run_json([str(TOOLS / "check_visual_density.py"), "--script", str(script),
                                    "--plan", str(plan), "--json"])
    failed = [name for name, g in gates.items() if g.get("_exit") != 0]
    return {
        "pass": not failed,
        "failed": failed,
        "gates": {
            name: {
                "exit": g.get("_exit"),
                "pass": g.get("pass"),
                "issue_codes": [i.get("code") for i in (g.get("issues") or [])][:8],
                "error": g.get("_error"),
            }
            for name, g in gates.items()
        },
        "raw": gates,
    }


def new_gate(pid: str) -> dict:
    base = PROJECTS / pid
    out = base / "review_ab.json"
    data = run_json([str(TOOLS / "review_script.py"), "--script", str(base / "script.json"),
                     "--out", str(out), "--json"])
    return data


def classify(old: dict, new: dict) -> str:
    if old.get("_error") or new.get("_error"):
        return "error"
    op, np_ = bool(old.get("pass")), bool(new.get("pass"))
    if op and np_:
        return "both_pass"
    if op and not np_:
        return "old_missed"       # 旧放行、新拦下：潜在收益（需人工确认 finding 真实）
    if not op and np_:
        return "old_false_kill"   # 旧拦下、新放行：减少误杀
    return "both_fail"


def summarize(pid: str, old: dict, new: dict) -> dict:
    review = new.get("review") or {}
    scores = review.get("scores") or {}
    m = new.get("measurements") or {}
    return {
        "pid": pid,
        "class": classify(old, new),
        "old": {"pass": old.get("pass"), "failed": old.get("failed"),
                "gates": old.get("gates")},
        "new": {
            "pass": new.get("pass"),
            "total": review.get("total"),
            "scores": scores,
            "findings": review.get("findings"),
            "reasons": new.get("reasons"),
            "retell": None if not new.get("retell") else {
                "pass": new["retell"].get("judge_pass"),
                "coverage": new["retell"].get("step_coverage"),
                "confidence": new["retell"].get("confidence"),
            },
            "measurements": {
                "shots": m.get("shots"), "lines": m.get("lines"), "chars": m.get("chars"),
                "causal_rate": m.get("causal_rate"), "over_20": len(m.get("over_20_chars") or []),
                "ending_question": m.get("ending_question"),
            },
        },
    }


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="A/B：旧闸门 vs 新审稿人")
    ap.add_argument("--projects", default="", help="逗号分隔的 pid；空则扫描")
    ap.add_argument("--all", action="store_true", help="扫描所有有 script.json 的项目")
    ap.add_argument("--limit", type=int, default=6, help="最多跑几个项目")
    ap.add_argument("--old-offline", action="store_true", help="旧闸门跳过 LLM（只跑确定性）")
    ap.add_argument("--out", default=str(BACKEND / "storage" / "ab-review"), help="输出目录")
    args = ap.parse_args()

    if args.projects:
        pids = [p.strip() for p in args.projects.split(",") if p.strip()]
    else:
        pids = sorted(p.name for p in PROJECTS.iterdir()
                      if p.is_dir() and (p / "script.json").exists())
    pids = pids[: max(1, args.limit)]
    if not pids:
        print("[ab] 没有可对比的项目（缺 script.json）")
        return 2

    rows = []
    for pid in pids:
        print(f"[ab] {pid} …")
        try:
            old = old_gate(pid, args.old_offline)
        except Exception as e:  # noqa: BLE001
            old = {"_error": f"{type(e).__name__}: {e}"}
        try:
            new = new_gate(pid)
        except Exception as e:  # noqa: BLE001
            new = {"_error": f"{type(e).__name__}: {e}"}
        row = summarize(pid, old, new)
        rows.append(row)
        print(f"     old={row['old']['pass']} new={row['new']['pass']} class={row['class']} "
              f"total={row['new']['total']}")

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    payload = {"projects": rows, "old_offline": args.old_offline}
    (out_dir / "ab_review.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    counts: dict[str, int] = {}
    for r in rows:
        counts[r["class"]] = counts.get(r["class"], 0) + 1
    lines = [
        "# A/B：旧闸门 vs 新审稿人",
        "",
        f"- 项目数：{len(rows)}；旧闸门模式：{'仅确定性' if args.old_offline else '完整（含 LLM）'}",
        f"- 分类：{json.dumps(counts, ensure_ascii=False)}",
        "",
        "| 项目 | 旧闸门 | 新审稿 | 总分 | 分类 | 旧失败项 | 新 reasons |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in rows:
        lines.append(
            f"| {r['pid']} | {'✅' if r['old']['pass'] else '❌'} | {'✅' if r['new']['pass'] else '❌'} "
            f"| {r['new']['total'] or '—'}/25 | {r['class']} "
            f"| {', '.join(r['old']['failed'] or []) or '—'} "
            f"| {'；'.join(r['new']['reasons'] or []) or '—'} |"
        )
    (out_dir / "ab_review.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    print(f"\n[ab] 结果已写入 {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
