# -*- coding: utf-8 -*-
"""基线审计：把"文案具体度 / 动效密度 / 可视化语法"变成可重复计算的分数。

用途：改进计划 P0-D1。没有基线，后面的改动无法证明"变好了"。
本工具只做统计学测量，不判断好坏；"观感分"与"盲评"仍需人眼。

口径（全部可复现）：
  句长         = 去标点后的字符数
  数字句占比   = 含"数字+单位/量词"的句数 / 总句数
  具体度       = 每百字里"具体名词"数量；具体名词 = 带单位数字 + 拉丁专名 + 「」/《》/引号词
  对话体       = "我们/你/我"出现次数 / 句数（>0.8 视为对谈体）
  元素密度     = props 里每镜的视觉层数（scene/visual/overlay/image 各算 1）
  可视化语法   = 全片 visual.kind + scene.kind 去重后的种类数
  静止段       = 一镜只有 1 个视觉层且无 timeline 时，视为"整镜静止"（估算值）

用法：
  python -X utf8 backend/tools/baseline_audit.py --project wk49-ai-training --project t3code-2026
  python -X utf8 backend/tools/baseline_audit.py --preset        # 默认 6 条基线片
  python -X utf8 backend/tools/baseline_audit.py --preset --out backend/storage/renders/_baseline/scores.json
退出码：0 成功｜2 输入错误（找不到任何项目）
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

BACKEND = Path(__file__).resolve().parents[1]
PROJECTS = BACKEND / "storage" / "projects"
DEFAULT_OUT = BACKEND / "storage" / "renders" / "_baseline" / "scores.json"

# 默认基线 6 条：覆盖 A 路线 / 新管线 / 编辑风样片
PRESET = [
    "wk49-ai-training",
    "t3code-2026",
    "firecrawl-2026",
    "openmausbot-vibe",
    "tencent-company-2026",
    "wk48-editorial-sample",
]

PUNCT = "，。！？、；：,.!?;:「」“”‘’（）()《》—…· "
UNIT_RE = re.compile(
    r"\d+(?:\.\d+)?\s*(?:亿|万|千|百|个|次|天|年|月|小时|分钟|秒|%|％|倍|美元|元|块|星|人|家|台|款|条|页|GB|MB|k|K|w|W)"
)
LATIN_RE = re.compile(r"[A-Za-z][A-Za-z0-9\-_.+]{1,}")
QUOTE_RE = re.compile(r"「([^」]{1,20})」|《([^》]{1,20})》|“([^”]{1,20})”")
PRONOUN_RE = re.compile(r"我们|咱们|你|我")


def _read_json(path: Path) -> dict | None:
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def _lines_of(script: dict | None) -> list[str]:
    """兼容两种 script 结构：{shots:[{lines:[{text}]}]} 与 {lines:[{text}]}。"""
    if not script:
        return []
    out: list[str] = []
    for shot in script.get("shots") or []:
        for ln in shot.get("lines") or []:
            t = ln.get("text") if isinstance(ln, dict) else None
            if t:
                out.append(str(t))
    if not out:
        for ln in script.get("lines") or []:
            t = ln.get("text") if isinstance(ln, dict) else None
            if t:
                out.append(str(t))
    return out


def _clean(text: str) -> str:
    return "".join(ch for ch in text if ch not in PUNCT)


def text_metrics(lines: list[str]) -> dict:
    if not lines:
        return {}
    clean = [_clean(x) for x in lines]
    lens = [len(x) for x in clean if x]
    n = len(lens) or 1
    mean = sum(lens) / n
    var = sum((x - mean) ** 2 for x in lens) / n
    total_chars = sum(lens) or 1

    digit_lines = sum(1 for x in lines if UNIT_RE.search(x))
    concrete = 0
    for x in lines:
        concrete += len(UNIT_RE.findall(x))
        concrete += len(LATIN_RE.findall(x))
        concrete += sum(1 for m in QUOTE_RE.finditer(x) if any(m.groups()))
    pronouns = len(PRONOUN_RE.findall(" ".join(lines)))

    end_punct = {"。": 0, "？": 0, "！": 0, "其他": 0}
    for x in lines:
        s = x.strip()
        if s.endswith("？"):
            end_punct["？"] += 1
        elif s.endswith("！"):
            end_punct["！"] += 1
        elif s.endswith("。"):
            end_punct["。"] += 1
        else:
            end_punct["其他"] += 1

    first_has_number = bool(UNIT_RE.search(lines[0])) if lines else False
    return {
        "sentences": len(lines),
        "chars": total_chars,
        "len_mean": round(mean, 2),
        "len_std": round(var ** 0.5, 2),
        "digit_sentence_ratio": round(digit_lines / len(lines), 3),
        "specific_per_100": round(concrete / total_chars * 100, 2),
        "pronoun_per_sentence": round(pronouns / len(lines), 2),
        "end_punct": end_punct,
        "first_sentence_has_number": first_has_number,
    }


def visual_metrics(plan: dict | None, props: dict | None) -> dict:
    src = (props or {}).get("shots") or (plan or {}).get("shots") or []
    if not src:
        return {}
    per_shot: list[int] = []
    kinds: set[str] = set()
    blank_shots = 0
    for s in src:
        # plan.json 的镜头是 {"plan": {...}} 包一层；props.json 是平的。两种都吃。
        body = s.get("plan") if isinstance(s.get("plan"), dict) else s
        layers = 0
        scene = body.get("scene") or {}
        visual = body.get("visual") or {}
        if scene.get("kind"):
            layers += 1
            kinds.add("scene:" + str(scene.get("kind")))
        if visual.get("kind") and visual.get("kind") != "none":
            layers += 1
            kinds.add("visual:" + str(visual.get("kind")))
        if body.get("overlay"):
            layers += 1
            kinds.add("overlay:" + str((body.get("overlay") or {}).get("kind")))
        if body.get("image"):
            layers += 1
            kinds.add("image")
        if body.get("timeline"):
            layers += len(body.get("timeline") or [])
            kinds.add("timeline")
        if layers == 0:
            blank_shots += 1
        per_shot.append(max(layers, 1))
    n = len(per_shot) or 1
    static_ratio = sum(1 for x in per_shot if x <= 1) / n
    return {
        "shots": len(per_shot),
        "elements_per_shot_mean": round(sum(per_shot) / n, 2),
        "elements_per_shot_min": min(per_shot),
        "single_layer_shot_ratio": round(static_ratio, 3),
        "blank_shots": blank_shots,
        "visual_grammar_kinds": len(kinds),
        "grammar_list": sorted(kinds),
    }


def audit_one(pid: str) -> dict:
    d = PROJECTS / pid
    if not d.is_dir():
        return {"pid": pid, "missing": True}
    script = _read_json(d / "script.json")
    plan = _read_json(d / "plan.json")
    props = _read_json(BACKEND / "storage" / "renders" / pid / "props.json")
    lines = _lines_of(script)
    rec: dict = {"pid": pid, "has_script": bool(script), "has_plan": bool(plan), "has_props": bool(props)}
    rec.update(text_metrics(lines))
    rec.update(visual_metrics(plan, props))
    if plan:
        rec["template_mode"] = (plan.get("template") or {}).get("mode")
        rec["look_mode"] = (plan.get("look") or {}).get("mode")
    return rec


def main() -> int:
    ap = argparse.ArgumentParser(description="基线审计：文案具体度 / 动效密度 / 可视化语法")
    ap.add_argument("--project", action="append", default=[], help="项目 id，可重复")
    ap.add_argument("--preset", action="store_true", help="使用默认 6 条基线片")
    ap.add_argument("--out", default=str(DEFAULT_OUT), help="分数 JSON 输出路径")
    args = ap.parse_args()

    pids = list(args.project)
    if args.preset or not pids:
        pids = PRESET + [p for p in pids if p not in PRESET]

    rows = [audit_one(p) for p in pids]
    found = [r for r in rows if not r.get("missing")]
    if not found:
        print("[exit 2] 一个项目都没找到，检查 --project id 或 backend/storage/projects/", file=sys.stderr)
        return 2

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generated_at": __import__("datetime").datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S"),
        "note": "机械指标；观感分与盲评需人眼，不在本文件内",
        "rows": rows,
    }
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    hdr = f"{'pid':<24}{'句数':>5}{'均长':>6}{'标准差':>7}{'数字句':>7}{'具体度':>7}{'我们/你':>8}{'元素/镜':>8}{'单层镜':>7}{'语法':>5}"
    print(hdr)
    print("-" * len(hdr))
    for r in found:
        print(
            f"{r['pid']:<24}{r.get('sentences', 0):>5}{r.get('len_mean', 0):>6}"
            f"{r.get('len_std', 0):>7}{r.get('digit_sentence_ratio', 0):>7}"
            f"{r.get('specific_per_100', 0):>7}{r.get('pronoun_per_sentence', 0):>8}"
            f"{r.get('elements_per_shot_mean', 0):>8}{r.get('single_layer_shot_ratio', 0):>7}"
            f"{r.get('visual_grammar_kinds', 0):>5}"
        )
    for r in rows:
        if r.get("missing"):
            print(f"{r['pid']:<24}  [跳过] 项目目录不存在")
    print(f"\n已写入 {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
