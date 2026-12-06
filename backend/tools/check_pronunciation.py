# -*- coding: utf-8 -*-
"""TTS 多音字闸门：扫描 script.json，按 pronunciation.json 给出改写建议。

为什么存在：edge-tts/CosyVoice 对多音字经常读错（塞 sè / 重 zhòng / 得 dé），
而 SSML 注音在两条链路上都不稳定；最稳的是把台词改成没有歧义的表达。

用法（在 backend/ 下）:
  python -X utf8 tools/check_pronunciation.py --script storage/projects/<pid>/script.json
  python -X utf8 tools/check_pronunciation.py --script ... --strict
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULES = ROOT / ".agents" / "skills" / "video-voiceover" / "references" / "pronunciation.json"


def load_rules() -> list[dict]:
    try:
        data = json.loads(RULES.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [r for r in data.get("rules", []) if r.get("word") and r.get("contexts")]


def check(script: dict, rules: list[dict]) -> list[dict]:
    issues: list[dict] = []
    for si, shot in enumerate(script.get("shots") or [], start=1):
        for li, line in enumerate(shot.get("lines") or []):
            text = line.get("text", "") if isinstance(line, dict) else str(line)
            for rule in rules:
                for ctx in rule.get("contexts") or []:
                    if ctx in text:
                        issues.append({
                            "line_id": f"s{si:02d}_{li}",
                            "text": text,
                            "word": rule["word"],
                            "context": ctx,
                            "preferred": rule.get("preferred") or [],
                            "note": rule.get("note", ""),
                        })
                        break
    return issues


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="TTS 多音字闸门")
    ap.add_argument("--script", required=True, type=Path)
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    script = json.loads(args.script.read_text(encoding="utf-8"))
    rules = load_rules()
    issues = check(script, rules)
    for it in issues:
        pref = " / ".join(it["preferred"])
        print(f"[WARN] {it['line_id']} 含「{it['context']}」（{it['word']}）→ 建议改成：{pref}")
        if it.get("note"):
            print(f"       {it['note']}")
    print(f"== 结论：{len(issues)} 处多音字风险 → " + ("改文案后再配音" if issues else "可配音"))
    if args.strict and issues:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
