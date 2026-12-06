# -*- coding: utf-8 -*-
"""审稿人：写稿后的批判-重写循环（M4，2026-11-22 起）。

词表闸门（check_tone）防下限，同义改写就能绕过正则；拉上限靠独立审稿人：
另一双眼睛按 rubric 对全稿打分、逐句挑问题、给重写指令。依据：t3code-2026 复盘——
只跑闸门的稿子「文案依旧一塌糊涂」，人工按用户中心规则重写后才达标；
本工具把那一步人工审稿自动化进流水线。

流程（video-script skill 强制）：
  写稿 → 落盘 → 跑本工具 → 按 line_issues / directives 改稿 → 重跑 → 再过全部闸门。
本工具**只批判不改稿**——改稿是写稿 agent 的活，不许自动重写后不经人眼直接交付。

rubric（1~5 分；4=好，3=合格线，2=明显缺陷，5=罕见高分）：
  specificity 具体度：数字/专有名词/真实案例密度，空话套话重扣
  logic       逻辑连贯：句间承接、台阶顺序
  spoken      口语度：像不像给朋友讲事；拗口/书面语/名词化扣分
  value       价值交付：三个一（数字/类比/判断）齐不齐，听完能复述什么
  opening     开场 5 秒：数字→反差→代价是否成立，第 2~3 句给没给「看完的回报」

退出码：0 通过（total ≥ --min-total 且无 ≤2 维度）｜ 1 需要改稿 ｜ 2 输入错误/调用失败。

用法：
    python -X utf8 backend/tools/critic_script.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/critic_script.py --script ... --min-total 19 --out .../critique.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:  # pytest / cwd=backend 下走包导入；直接执行脚本时走同目录导入
    from tools.check_explain import load_shots
    from tools.judge_client import JudgeError, chat_json
except Exception:  # noqa: BLE001
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from check_explain import load_shots
    from judge_client import JudgeError, chat_json

DIMS = ("specificity", "logic", "spoken", "value", "opening")
DIM_LABEL = {
    "specificity": "具体度", "logic": "逻辑连贯", "spoken": "口语度",
    "value": "价值交付", "opening": "开场5秒",
}
DEFAULT_MIN_TOTAL = 18  # 25 分制

CRITIC_PROMPT = """你是本账号最挑剔的短视频审稿人：只认观众听感，不认写稿人的自我感觉。
下面是一支竖屏口播稿（一屏一句，行首是句子 id）和它的定位信息。
请按 5 个维度打分（1~5 整数），逐句挑真问题，给出最值的重写指令。

评分维度：
- specificity 具体度：数字、专有名词、真实案例的密度；空话/套话（赋能、颠覆、极致）重扣
- logic 逻辑连贯：句间承接、台阶顺序；观众会不会在哪一句愣住
- spoken 口语度：像不像给朋友讲事；拗口、书面语、名词化堆砌扣分
- value 价值交付：三个一（一个数字/一个类比/一句可争论的判断）齐不齐；听完能复述什么
- opening 开场 5 秒：数字→反差→代价是否成立，第 2~3 句有没有给「看完的回报」

打分纪律：4=好，3=合格线，2=明显缺陷，5=罕见的高分，不要当老好人。
只挑真问题：每条 line_issue 都要让观众能感觉到；没有问题的句子不要硬挑。

{meta_block}{mech_block}
输出严格 JSON（不要 markdown 代码块）：
{{"scores": {{"specificity": n, "logic": n, "spoken": n, "value": n, "opening": n}},
 "total": 五维之和,
 "line_issues": [{{"line_id": "s01_0", "problem": "不超过40字", "fix": "不超过40字"}}],
 "directives": ["最重要的一条改法", "……最多 5 条"],
 "verdict": "一句话总评，不超过40字"}}

台词：
{lines}
"""


def _meta_block(meta: dict | None) -> str:
    if not meta:
        return ""
    keys = ("problem", "value", "opening_device")
    parts = [f"- {k}：{meta.get(k)}" for k in keys if meta.get(k)]
    return "选题定位（写稿时承诺过的，验收时对账）：\n" + "\n".join(parts) + "\n\n" if parts else ""


def _mech_block(mech: dict | None) -> str:
    if not mech:
        return ""
    names = [str(s.get("name") or "") for s in (mech.get("steps") or []) if isinstance(s, dict)]
    return f"机制卡：{' → '.join(names) or '（无步骤）'}；代价：{str(mech.get('cost') or '')[:30]}\n\n"


def critic(lines: list[dict], meta: dict | None = None, mech: dict | None = None) -> dict:
    """跑一次审稿；失败抛 JudgeError。"""
    joined = "\n".join(f"{it['id']}: {it['text']}" for it in lines)
    prompt = (CRITIC_PROMPT
              .replace("{meta_block}", _meta_block(meta))
              .replace("{mech_block}", _mech_block(mech))
              .replace("{lines}", joined))
    return chat_json(prompt, temperature=0.3, max_tokens=6000)  # 推理模型 reasoning 开销大，给足


def normalize(result: dict) -> dict:
    """清洗模型输出：分数取整、缺维度按 0 分处理（0 分必不通过）。"""
    scores = result.get("scores") or {}
    clean: dict[str, int] = {}
    for d in DIMS:
        try:
            clean[d] = max(0, min(5, int(scores.get(d) or 0)))
        except (TypeError, ValueError):
            clean[d] = 0
    total = clean.get("total") if isinstance(result.get("total"), int) else None
    return {
        "scores": clean,
        "total": total if total is not None else sum(clean.values()),
        "line_issues": [x for x in (result.get("line_issues") or []) if isinstance(x, dict)],
        "directives": [str(x) for x in (result.get("directives") or []) if str(x).strip()][:5],
        "verdict": str(result.get("verdict") or ""),
    }


def verdict_pass(norm: dict, min_total: int) -> tuple[bool, list[str]]:
    reasons: list[str] = []
    if norm["total"] < min_total:
        weak = "、".join(f"{DIM_LABEL[d]}{norm['scores'][d]}" for d in DIMS if norm["scores"][d] <= 2)
        reasons.append(f"总分 {norm['total']}/{25} < {min_total}" + (f"（短板：{weak}）" if weak else ""))
    for d in DIMS:
        if norm["scores"][d] <= 2:
            if f"{DIM_LABEL[d]}{norm['scores'][d]}" not in "".join(reasons):
                reasons.append(f"{DIM_LABEL[d]} {norm['scores'][d]}/5 明显缺陷")
    return (not reasons), reasons


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="审稿人：全稿批判打分（只批判不改稿）")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--meta", default=None, help="meta.json 路径（缺省取同目录）")
    ap.add_argument("--mechanism", default=None, help="mechanism.json 路径（缺省取同目录，可选）")
    ap.add_argument("--min-total", type=int, default=DEFAULT_MIN_TOTAL, help=f"总分下限（默认 {DEFAULT_MIN_TOTAL}/25）")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--out", default=None, help="把审稿结果写入指定 json 文件")
    args = ap.parse_args()

    script_path = Path(args.script)
    if not script_path.exists():
        print(f"[critic] 找不到脚本：{script_path}")
        return 2
    try:
        lines, _ = load_shots(script_path)
    except Exception as e:  # noqa: BLE001
        print(f"[critic] 读取失败：{e}")
        return 2

    meta_path = Path(args.meta) if args.meta else script_path.parent / "meta.json"
    meta = None
    if meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8-sig"))
        except Exception:  # noqa: BLE001
            meta = None
    mech_path = Path(args.mechanism) if args.mechanism else script_path.parent / "mechanism.json"
    mech = None
    if mech_path.exists():
        try:
            mech = json.loads(mech_path.read_text(encoding="utf-8-sig"))
        except Exception:  # noqa: BLE001
            mech = None

    try:
        raw = critic(lines, meta, mech)
    except JudgeError as e:
        try:
            raw = critic(lines, meta, mech)
        except JudgeError as e2:
            print(f"[critic] 审稿人调用失败（重试后仍失败）：{e2}")
            print("  → 检查 backend/models.json 默认模型后重跑；审稿循环不许跳过")
            return 2
    norm = normalize(raw)
    ok, reasons = verdict_pass(norm, args.min_total)
    result = {**norm, "pass": ok, "reasons": reasons,
              "min_total": args.min_total, "script": str(script_path)}
    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        s = norm["scores"]
        print(f"[critic] 总分 {norm['total']}/25（下限 {args.min_total}）："
              f"具体度 {s['specificity']} 逻辑 {s['logic']} 口语 {s['spoken']} "
              f"价值 {s['value']} 开场 {s['opening']}")
        if norm["verdict"]:
            print(f"  总评：{norm['verdict']}")
        for x in norm["line_issues"]:
            print(f"  [{x.get('line_id')}] {x.get('problem')} → 改：{x.get('fix')}")
        for i, d in enumerate(norm["directives"], 1):
            print(f"  指令{i}：{d}")
        for r in reasons:
            print(f"  ✗ {r}")
        print("  结果：" + ("通过（可以进入闸门）" if ok else "不通过——按指令改稿后重跑本工具"))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
