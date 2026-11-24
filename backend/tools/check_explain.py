# -*- coding: utf-8 -*-
"""讲解/科普闸门：校验一支片子有没有「讲清一个机制」。

为什么存在：2026-11-17 复盘 huawei-mate60-2026（60s）发现——17 句里只有 3 句带因果，
全片塞了 4 个主题，核心机制只用 2 句比喻带过。check_opening / check_tone 都放行了，
但观众听完说不出「为什么难」。规则写在 video-script skill 里会被模型自我感觉良好地跳过，
所以这里用退出码兜底：科普/讲解类文案必须过（与 check_opening / check_tone / facts_audit 同级）。

目标时长口径（2026-11-17 起）：默认 60s，常规 45~75s，硬上限 90s；<45 或 >90 视为输入错误
（退出码 2）。时长由机制决定——机制讲完就停，不许为卡时长砍解释；超过 90s 请拆集。

确定性检查（零依赖，任何环境都跑）：
  1. 机制卡 mechanism.json 存在且字段完整（phenomenon / counterintuitive / steps≥3 / why_hard / cost / analogy）
  2. 台阶-幕数匹配：台阶数 = clamp(round(target/15), 3, 5)（45s→3、60s→4、75s→5），
     幕数落在台阶数+1 ~ 台阶数×2+1
  3. 因果推进率：含因果连接词的句子占比 ≥30%
  4. 数字不裸奔：含数字的句子（年份/日期豁免），后 2 句内必须出现解释/换算/锚定词
     （相当于/平均每天/只有…；2026-11-22 收紧，不再接受「窗口里随便有个数字」）
  5. 禁清单式罗列：连续 ≥3 句无因果/转折/疑问 → 警告
  6. 机制覆盖：机制卡每一步的 keywords 必须至少命中一个；why_hard / cost / analogy 同理
  7. 结尾不得是问句（要判断句）→ 硬错误
  8. 字数密度：总字数 / target_seconds 落在 3.0~7.5 字/秒
  9. 机制首现时间：第一个机制关键词必须在 12 秒内出现（前 10 秒交付价值）
 10. 慢开场：前 3 句完全没有反差词/代价词/问句 → 硬错误（5 秒内没给「看完的回报」）

LLM 复述测试（默认开启；2026-11-22 起失败**不再降级为警告**——调用失败即不通过，
重试一次后仍失败就拦；--offline 仅调试用）：
  让模型**只读台词**（不给 research / 机制卡）复述「机制 / 步骤顺序 / 为什么难 / 代价」，
  再和机制卡做关键词覆盖比对；复述不出或步骤顺序乱 = 没讲清。

用法：
    python -X utf8 backend/tools/check_explain.py --script backend/storage/projects/<pid>/script.json
    python -X utf8 backend/tools/check_explain.py --script ... --target-seconds 60
    python -X utf8 backend/tools/check_explain.py --script ... --offline --json
    python -X utf8 backend/tools/check_explain.py --script ... --out backend/storage/projects/<pid>/explain_check.json

退出码：0 通过 ｜ 1 不通过 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.lexicon import section  # noqa: E402

# ---------- 词表（统一来自 video-script skill 的 lexicon.json） ----------

_SHARED = section("shared")
_EXPLAIN = section("explain")
CAUSAL_WORDS = _EXPLAIN["causal_words"]
EXPLAIN_WORDS = _EXPLAIN["explain_words"]
CONTRAST_WORDS = _SHARED["contrast_words"]
# 代价词：前 5 秒必须给「看完的回报」，反差之外也接受代价/损失
COST_WORDS = _SHARED["cost_words"]
# 锚定词（2026-11-22 起）：数字的参照物/换算/对比——「数字不裸奔」的判定词库。
# 刻意不放「第一/才」这类高频字：它们出现在「第一反应/才能」里会造成误豁免。
ANCHOR_WORDS = _EXPLAIN["anchor_words"]
YEAR_RE = re.compile(r"(?:19|20)\d{2}\s*年|\d{1,2}\s*月\d{1,2}\s*[日号]?")
# 型号数字（T3 / A18 / H100 / 5G）：字母胶着的数字不是事实断言；k/K/w/W 计数后缀除外
_MODEL_RE = re.compile(r"[A-Za-z]\d+(?:\.\d+)?")
_TRAILING_UNIT_RE = re.compile(r"(\d+(?:\.\d+)?)([A-Za-z]+)")


def _strip_model_nums(text: str) -> str:
    def _tail(m: re.Match) -> str:
        return m.group(0) if any(ch in "kKwW" for ch in m.group(2)) else ""
    return _TRAILING_UNIT_RE.sub(_tail, _MODEL_RE.sub("", text))


TARGET_MIN = float(_EXPLAIN["target_min"])
TARGET_MAX = float(_EXPLAIN["target_max"])
STEPS_PER = float(_EXPLAIN["steps_per"])
STEPS_MIN = int(_EXPLAIN["steps_min"])
STEPS_MAX = int(_EXPLAIN["steps_max"])
CAUSAL_RATE_MIN = float(_EXPLAIN["causal_rate_min"])
DENSITY_MIN = float(_EXPLAIN["density_min"])
DENSITY_MAX = float(_EXPLAIN["density_max"])
MECHANISM_FIRST_MAX = float(_EXPLAIN["mechanism_first_max_sec"])
EST_CHARS_PER_SEC = float(_EXPLAIN["estimate_chars_per_sec"])
EST_PAUSE = float(_EXPLAIN["estimate_pause"])
PUNCT_RE = re.compile(r"[，。！？；：、,.!?:;…—\s]")
DIGIT_RE = re.compile(r"\d")


def target_range_error(target: float) -> str | None:
    """目标时长必须在 45~90s（常规 45~75s）；越界由 CLI 报输入错误（退出码 2）。"""
    if TARGET_MIN <= target <= TARGET_MAX:
        return None
    return (
        f"目标时长 {target:g}s 超出 {TARGET_MIN:.0f}~{TARGET_MAX:.0f}s"
        "（常规 45~75s，硬上限 90s）"
    )


def _core(text: str) -> str:
    return PUNCT_RE.sub("", text)


def _has_any(text: str, words: list[str]) -> bool:
    return any(w in text for w in words)


# ---------- 读写 ----------

def load_shots(script_path: Path) -> tuple[list[dict], str]:
    raw = json.loads(script_path.read_text(encoding="utf-8-sig"))
    title = str(raw.get("title") or "")
    shots = raw.get("shots") or []
    if not shots:
        raise ValueError("script.json 里没有 shots")
    lines: list[dict] = []
    for si, shot in enumerate(shots, start=1):
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            if not text:
                continue
            item = {"id": f"s{si:02d}_{li}", "shot": si, "text": text}
            if isinstance(line, dict):
                ev = str(line.get("evidence") or "").strip()
                if ev:
                    item["evidence"] = ev
            lines.append(item)
    return lines, title


def load_mechanism(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8-sig"))


# ---------- 时间估算（与 TTS 平均语速对齐） ----------

def estimate_times(
    lines: list[dict],
    chars_per_sec: float = EST_CHARS_PER_SEC,
    pause: float = EST_PAUSE,
) -> list[dict]:
    """按「字数/语速 + 每句停顿」粗估每句起止时间（秒）。"""
    t = 0.0
    out: list[dict] = []
    for item in lines:
        dur = max(1.0, len(_core(item["text"])) / chars_per_sec) + pause
        out.append({**item, "start": round(t, 2), "end": round(t + dur, 2)})
        t += dur
    return out


# ---------- 确定性检查 ----------

def check_mechanism_card(mech: dict) -> list[dict]:
    issues: list[dict] = []
    required = {
        "phenomenon": "现象（一句话：观众看到的事实）",
        "counterintuitive": "反直觉点（为什么值得看下去）",
        "why_hard": "为什么难",
        "cost": "代价（观众能复述的代价）",
        "analogy": "一个生活化类比",
    }
    for key, desc in required.items():
        if not str(mech.get(key) or "").strip():
            issues.append({
                "code": "mechanism_field_missing",
                "msg": f"机制卡缺字段「{key}」：{desc}",
                "hint": "按 references/mechanism-card.md 补齐 mechanism.json",
            })
    steps = mech.get("steps") or []
    if len(steps) < 3:
        issues.append({
            "code": "mechanism_steps_few",
            "msg": f"机制卡只有 {len(steps)} 个因果步骤（至少 3 步）",
            "hint": "把机制拆成「输入 → 转换 → 输出」三个可见状态，每步配 keywords",
        })
    for i, step in enumerate(steps, start=1):
        if not (step.get("keywords") or []):
            issues.append({
                "code": "mechanism_step_no_keyword",
                "msg": f"机制卡第 {i} 步没有 keywords",
                "hint": "给每一步 2~4 个关键词，check_explain 用它验证台词是否讲到",
            })
    return issues


def check(lines: list[dict], mech: dict, target: float, strict: bool) -> dict:
    issues: list[dict] = []
    warnings: list[dict] = []
    n = len(lines)
    joined = "".join(it["text"] for it in lines)
    timed = estimate_times(lines)

    # 1) 台阶与幕数
    steps_n = int(round(target / STEPS_PER))
    steps_n = max(STEPS_MIN, min(STEPS_MAX, steps_n))
    shot_n = len({it["shot"] for it in lines})
    lo, hi = steps_n + 1, steps_n * 2 + 1
    if not (lo <= shot_n <= hi):
        issues.append({
            "code": "shot_count",
            "msg": f"{target:.0f}s 片有 {shot_n} 幕（{steps_n} 台阶 → 应 {lo}~{hi} 幕）",
            "hint": "科普按 15s 一个台阶排：每台阶 1~2 镜，别按 4 秒一镜切碎解释空间",
        })

    # 2) 因果推进率
    causal_idx = [i for i, it in enumerate(timed) if _has_any(it["text"], CAUSAL_WORDS)]
    rate = len(causal_idx) / n if n else 0.0
    if rate < CAUSAL_RATE_MIN:
        issues.append({
            "code": "causal_rate",
            "msg": f"因果推进率 {len(causal_idx)}/{n} = {rate:.0%}（硬线 {CAUSAL_RATE_MIN:.0%}）",
            "hint": "每 3 句至少 1 句解释「为什么/所以/结果」，别只报事实",
        })

    # 2b) 5 秒内必须给「看完的回报」：前 3 句至少一句反差/代价/问句
    head = timed[:3]
    head_has_hook = any(
        _has_any(it["text"], CONTRAST_WORDS + COST_WORDS) or "？" in it["text"] or "?" in it["text"]
        for it in head
    )
    if head and not head_has_hook:
        issues.append({
            "code": "slow_hook",
            "msg": "前 3 句没有反差、代价或问句——5 秒内没给「看完的回报」",
            "hint": "第 2~3 句必须给反差/代价/悬念缺口（但/偏偏/代价/损失/亏/风险），别只报事实",
        })

    # 连续 3 句无因果/转折推进（开场 3 句豁免）
    run = 0
    for i, it in enumerate(timed):
        if i < 3:
            continue
        if _has_any(it["text"], CAUSAL_WORDS + CONTRAST_WORDS):
            run = 0
        else:
            run += 1
            if run >= 3:
                warnings.append({
                    "line_id": it["id"], "code": "causal_gap",
                    "msg": f"从 {timed[i - 2]['id']} 起连续 3 句没有因果推进",
                    "hint": "这一段在罗列事实，补一句「因为/所以/结果」把它接上",
                })
                run = 0

    # 3) 数字不裸奔（2026-11-22 收紧：±2 句内必须有解释/换算/锚定词；不再是
    # 「窗口里随便有个数字就行」——两个裸数字叠在一起不构成换算。年份/日期豁免。）
    for i, it in enumerate(timed):
        bare = _strip_model_nums(YEAR_RE.sub("", it["text"]))
        if not DIGIT_RE.search(bare):
            continue
        if _has_any(it["text"], EXPLAIN_WORDS + ANCHOR_WORDS):
            continue
        window = "".join(x["text"] for x in timed[i + 1 : i + 3])
        if not window:
            continue
        if not _has_any(window, EXPLAIN_WORDS + ANCHOR_WORDS):
            issues.append({
                "line_id": it["id"], "code": "fact_no_explain",
                "msg": f"数字裸奔：「{it['text']}」后 2 句没有解释/换算/参照物",
                "hint": "紧跟一句「相当于/平均每天/只有」把数字翻译成可感知的东西",
            })

    # 4) 清单式罗列（连续 ≥3 句纯陈述、无因果/转折/疑问）
    streak: list[dict] = []
    for it in timed:
        t = it["text"]
        plain = (
            not _has_any(t, CAUSAL_WORDS)
            and not _has_any(t, CONTRAST_WORDS)
            and not t.rstrip().endswith("？")
        )
        if plain:
            streak.append(it)
            if len(streak) == 3:
                warnings.append({
                    "line_id": streak[0]["id"], "code": "list_stack",
                    "msg": f"{'、'.join(x['id'] for x in streak)} 连续 3 句是并列陈述（清单体）",
                    "hint": "把其中两句合成一个因果链：先说现象，再说它为什么发生",
                })
        else:
            streak = []

    # 5) 机制覆盖
    for i, step in enumerate(mech.get("steps") or [], start=1):
        kws = step.get("keywords") or []
        if kws and not _has_any(joined, kws):
            issues.append({
                "code": "mechanism_step_uncovered",
                "msg": f"机制第 {i} 步「{step.get('name') or step.get('what', '')[:16]}」台词里没讲到",
                "hint": f"至少用上其中一词：{'、'.join(kws[:4])}",
            })
    for key, label in (("why_hard", "为什么难"), ("cost", "代价"), ("analogy", "类比")):
        kws = mech.get(f"{key}_keywords") or []
        if kws and not _has_any(joined, kws):
            warnings.append({
                "code": f"mechanism_{key}_missing",
                "msg": f"机制卡的「{label}」没有对应的关键词落在台词里",
                "hint": f"补一句讲到：{'、'.join(kws[:4])}",
            })

    # 6) 结尾问句（硬错误：问句结尾留不住结论）
    last = lines[-1]["text"].rstrip() if lines else ""
    if last.endswith(("？", "?")):
        issues.append({
            "line_id": lines[-1]["id"], "code": "ending_question",
            "msg": "结尾是问句（硬错误）",
            "hint": "改二选一判断句（可复述、可争论），问句结尾留不住结论",
        })

    # 7) 字数密度
    chars = sum(len(_core(it["text"])) for it in lines)
    density = chars / target if target else 0
    if density < DENSITY_MIN:
        warnings.append({
            "code": "density_low",
            "msg": f"{chars} 字 / {target:.0f}s = {density:.1f} 字每秒（偏少）",
            "hint": "解释空间没用满：补因果步骤，不是加事实点",
        })
    elif density > DENSITY_MAX:
        warnings.append({
            "code": "density_high",
            "msg": f"{chars} 字 / {target:.0f}s = {density:.1f} 字每秒（偏挤）",
            "hint": "删并列事实，把时间让给机制解释",
        })

    # 8) 机制首现时间
    step_kws = [kw for step in (mech.get("steps") or []) for kw in (step.get("keywords") or [])]
    first_hit = next(
        (it for it in timed if _has_any(it["text"], step_kws)),
        None,
    )
    if first_hit and first_hit["start"] > MECHANISM_FIRST_MAX:
        warnings.append({
            "line_id": first_hit["id"], "code": "mechanism_late",
            "msg": f"机制关键词到 {first_hit['start']:.0f}s 才出现（应 ≤{MECHANISM_FIRST_MAX:.0f}s）",
            "hint": "前 10 秒必须交付第一个完整价值：先给机制问题，再展开",
        })

    blocked = bool(issues) or (strict and bool(warnings))
    return {
        "pass": not blocked,
        "issues": issues,
        "warnings": warnings,
        "stats": {
            "steps": steps_n, "shots": shot_n, "lines": n, "chars": chars,
            "density": round(density, 2), "causal_rate": round(rate, 2),
            "causal_lines": len(causal_idx),
        },
    }


# ---------- LLM 复述测试 ----------

JUDGE_PROMPT = """你是一个只看字幕的观众。下面是某条竖屏科普视频的全部台词，你没有别的资料，
也不能猜。请只用台词里出现的信息回答，输出严格 JSON（不要 markdown 代码块）：
{"机制": "这条视频讲的是什么机制/原理（1~2 句）",
 "步骤": ["你听到的机制步骤，按它们在片子里出现的顺序列出，每步不超过12字，最多4步；没听出步骤就给空数组"],
 "为什么难": "它难在哪里（1 句）",
 "代价": "这么做的代价是什么（1 句）",
 "置信度": 1到5的整数（你有多确信自己听懂了：1=完全没懂 5=能讲给别人听）}

台词：
{lines}
"""


def _pick_model() -> dict | None:
    """从 backend/models.json 取默认模型（跳过未配置项）。"""
    path = Path(__file__).resolve().parents[2] / "backend" / "models.json"
    if not path.exists():
        path = Path.cwd() / "backend" / "models.json"
    if not path.exists():
        return None
    try:
        models = json.loads(path.read_text(encoding="utf-8-sig")).get("models") or []
    except Exception:  # noqa: BLE001
        return None
    ready = [m for m in models if m.get("base_url") and m.get("api_key") and m.get("model")]
    default = [m for m in ready if m.get("default")]
    return default[0] if default else (ready[0] if ready else None)


def judge(lines: list[dict], mech: dict) -> dict:
    """让 LLM 只读台词复述机制，再与机制卡做关键词覆盖比对（含步骤顺序）。

    API 失败重试一次；仍失败返回 judge_pass=None——由 main() 决定拦截（不再静默降级）。
    """
    model = _pick_model()
    if not model:
        return {"judge_pass": None, "note": "未找到 models.json 可用模型，跳过复述测试"}
    joined = "\n".join(f"{it['id']}: {it['text']}" for it in lines)
    parsed = None
    last_err: Exception | None = None
    for _attempt in range(2):  # 失败重试一次
        try:
            import httpx

            resp = httpx.post(
                model["base_url"].rstrip("/") + "/chat/completions",
                headers={
                    "Authorization": f"Bearer {model['api_key']}",
                    **(model.get("extra_headers") or {}),
                },
                json={
                    "model": model["model"],
                    "messages": [{"role": "user", "content": JUDGE_PROMPT.replace("{lines}", joined)}],
                    "temperature": 0.2,
                    "max_tokens": 3000,  # 推理模型先输出 reasoning，太小的上限会让 content 为空
                },
                timeout=90,
            )
            resp.raise_for_status()
            body = resp.json()
            content = (body.get("choices") or [{}])[0].get("message", {}).get("content") or ""
            content = re.sub(r"^```(?:json)?|```$", "", content.strip(), flags=re.M).strip()
            parsed = json.loads(content)
            break
        except Exception as e:  # noqa: BLE001
            last_err = e
    if parsed is None:
        return {"judge_pass": None, "note": f"复述测试调用失败：{type(last_err).__name__}: {last_err}"}

    recap = "".join(str(parsed.get(k) or "") for k in ("机制", "为什么难", "代价"))
    steps = mech.get("steps") or []
    hit_indices: list[int] = []
    for i, step in enumerate(steps):
        recap_all = recap + "".join(str(x) for x in (parsed.get("步骤") or []))
        if _has_any(recap_all, step.get("keywords") or []):
            hit_indices.append(i)
    hit_steps = len(hit_indices)
    step_ratio = hit_steps / max(1, len(steps))
    # 步骤顺序：观众复述出的步骤序号必须按机制卡顺序递增（允许漏中间步）
    order_ok = all(a < b for a, b in zip(hit_indices, hit_indices[1:]))
    why_hit = _has_any(recap, mech.get("why_hard_keywords") or []) if mech.get("why_hard_keywords") else True
    cost_hit = _has_any(recap, mech.get("cost_keywords") or []) if mech.get("cost_keywords") else True
    try:
        confidence = int(parsed.get("置信度") or 0)
    except Exception:  # noqa: BLE001
        confidence = 0

    missing: list[str] = []
    if step_ratio < 2 / 3:
        missing.append("机制步骤")
    if not order_ok and hit_steps >= 2:
        missing.append("步骤顺序")
    if not why_hit:
        missing.append("为什么难")
    if not cost_hit:
        missing.append("代价")
    if confidence < 3:
        missing.append("置信度")
    judge_pass = not missing
    return {
        "judge_pass": judge_pass,
        "missing": missing,
        "recap": parsed,
        "step_coverage": f"{hit_steps}/{len(steps)}",
        "step_order_ok": order_ok,
        "why_hard_covered": why_hit,
        "cost_covered": cost_hit,
        "confidence": confidence,
        "note": "只看台词复述：机制 ≥2/3 步（顺序不能乱）+ 为什么难 + 代价 都要讲到，置信度 ≥3",
    }


# ---------- 主流程 ----------

def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass

    ap = argparse.ArgumentParser(description="校验科普/讲解文案是否讲清一个机制")
    ap.add_argument("--script", required=True, help="script.json 路径")
    ap.add_argument("--mechanism", help="mechanism.json 路径（缺省取同目录 mechanism.json）")
    ap.add_argument(
        "--target-seconds", type=float, default=60.0,
        help="目标时长（默认 60；常规 45~75s，硬上限 90s；<45 或 >90 报输入错误）",
    )
    ap.add_argument("--strict", action="store_true", help="警告也拦截")
    ap.add_argument("--offline", action="store_true", help="跳过 LLM 复述测试")
    ap.add_argument("--advisory", action="store_true", help="只报告不拦截（退出码恒 0，供审稿人参考）")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--out", help="把结果写入指定 json 文件")
    args = ap.parse_args()

    range_error = target_range_error(args.target_seconds)
    if range_error:
        print(f"[check_explain] 输入错误：{range_error}")
        print("  → 时长由机制决定：机制讲完就停，不许为卡时长砍解释；超过 90s 拆集")
        return 2

    script_path = Path(args.script)
    if not script_path.exists():
        print(f"[check_explain] 找不到脚本：{script_path}")
        return 2
    mech_path = Path(args.mechanism) if args.mechanism else script_path.parent / "mechanism.json"
    if not mech_path.exists():
        print(f"[check_explain] 找不到机制卡：{mech_path}")
        print("  → 科普/讲解类必须先写 mechanism.json（模板见 video-script/references/mechanism-card.md）")
        return 1
    try:
        lines, title = load_shots(script_path)
        mech = load_mechanism(mech_path)
    except Exception as e:  # noqa: BLE001
        print(f"[check_explain] 读取失败：{e}")
        return 2

    result = check(lines, mech, args.target_seconds, args.strict)
    card_issues = check_mechanism_card(mech)
    result["issues"] = card_issues + result["issues"]
    result["pass"] = not result["issues"] and not (args.strict and result["warnings"])
    result["script"] = str(script_path)
    result["mechanism"] = str(mech_path)
    result["target_seconds"] = args.target_seconds
    result["advisory"] = args.advisory

    if not args.offline:
        jr = judge(lines, mech)
        result["judge"] = jr
        if jr.get("judge_pass") is False:
            result["pass"] = False
            result["issues"].append({
                "code": "recap_failed",
                "msg": f"复述测试不通过：观众只看台词，复述不出「{'、'.join(jr.get('missing') or [])}」"
                       f"（机制 {jr.get('step_coverage')}，置信度 {jr.get('confidence')}/5）",
                "hint": "台词没讲清：补因果步骤 / 把比喻落回具体动作 / 结尾别把代价说成别的",
            })
        elif jr.get("judge_pass") is None:
            # 2026-11-22 起不再静默降级：复述测试是「讲不清」的主要发现手段，
            # API/配置失败必须修好重跑；确要跳过只能显式 --offline（调试用，不许交付）。
            result["pass"] = False
            result["issues"].append({
                "code": "recap_unavailable",
                "msg": f"复述测试没能执行：{jr.get('note')}",
                "hint": "检查 backend/models.json 默认模型与网络后重跑；重试已做过一次。"
                        "调试期可用 --offline 跳过（仅本地调试，不许用于交付）",
            })

    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        st = result["stats"]
        print(f"[check_explain] {script_path.name}（{st['shots']} 镜 {st['lines']} 句 {st['chars']} 字，"
              f"因果推进率 {st['causal_rate']:.0%}，{st['density']} 字/秒）")
        for item in result["issues"]:
            where = f"  ✗ [{item['line_id']}] " if item.get("line_id") else "  ✗ "
            print(f"{where}{item['msg']}  → {item['hint']}")
        for item in result["warnings"]:
            where = f"  ! [{item['line_id']}] " if item.get("line_id") else "  ! "
            print(f"{where}{item['msg']}  → {item['hint']}")
        jr = result.get("judge") or {}
        if jr.get("recap"):
            r = jr["recap"]
            print(f"  复述测试：{jr.get('step_coverage')} 步骤 / 置信度 {jr.get('confidence')}/5")
            print(f"    观众复述：{str(r.get('机制') or '')[:60]}")
            print(f"    为什么难：{str(r.get('为什么难') or '')[:60]}")
            print(f"    代价：{str(r.get('代价') or '')[:60]}")
        elif jr.get("note"):
            print(f"  复述测试：{jr['note']}")
        print("  结果：" + ("通过" if result["pass"] else "不通过"))

    if args.advisory:
        return 0
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
