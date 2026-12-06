# -*- coding: utf-8 -*-
"""Token 统计：把一句话真实切成 token，输出可视化/写稿要用的 JSON。

用途：《AI 到底会不会》/《AI 科普》里"什么是 token"一集的真实数据源。
- 真实 tokenizer（tiktoken），不是估算；
- 同时给中文/英文对照、每字 token 数、按单价折算的成本；
- 输出 tokens 数组，可直接喂给 Remotion 的 TokenGrid 组件。

用法（在 backend/ 下）:
  python -X utf8 tools/token_stats.py --text "人工智能正在改变我们的工作方式"
  python -X utf8 tools/token_stats.py --sample --price 1.0
  python -X utf8 tools/token_stats.py --sample --json out.json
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

CJK = re.compile(r"[一-鿿]")
DEFAULT_CN = "人工智能正在改变我们的工作方式"
DEFAULT_EN = "AI is changing the way we work"


def _encoding(name: str):
    import tiktoken

    return tiktoken.get_encoding(name)


def tokenize(text: str, encoding_name: str = "o200k_base") -> dict:
    enc = _encoding(encoding_name)
    ids = enc.encode(text)
    tokens = []
    for tid in ids:
        raw = enc.decode_single_token_bytes(tid)
        tokens.append(raw.decode("utf-8", errors="replace"))
    cjk = len(CJK.findall(text))
    return {
        "text": text,
        "encoding": encoding_name,
        "chars": len(text),
        "cjk_chars": cjk,
        "tokens": tokens,
        "token_count": len(tokens),
        "tokens_per_cjk_char": round(len(tokens) / cjk, 3) if cjk else None,
        "tokens_per_char": round(len(tokens) / len(text), 3) if text else None,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Token 统计（真实 tokenizer）")
    ap.add_argument("--text", help="要统计的文本；不填用 --sample")
    ap.add_argument("--sample", action="store_true", help="用内置中英对照样例")
    ap.add_argument("--encoding", default="o200k_base", help="tiktoken 编码（o200k_base/cl100k_base）")
    ap.add_argument("--price", type=float, default=None, help="每百万 token 单价（元）；填了才算成本")
    ap.add_argument("--json", help="把结果写到指定 JSON 路径")
    args = ap.parse_args()

    if args.sample or not args.text:
        cn = tokenize(DEFAULT_CN, args.encoding)
        en = tokenize(DEFAULT_EN, args.encoding)
        result = {"cn": cn, "en": en}
        print(f"中文：{cn['text']}")
        print(f"  字符 {cn['chars']} / 汉字 {cn['cjk_chars']} / token {cn['token_count']}")
        print("  " + " | ".join(cn["tokens"]))
        print(f"英文：{en['text']}")
        print(f"  字符 {en['chars']} / token {en['token_count']}")
        print("  " + " | ".join(en["tokens"]))
    else:
        result = tokenize(args.text, args.encoding)
        print(f"字符 {result['chars']} / 汉字 {result['cjk_chars']} / token {result['token_count']}")
        print(" | ".join(result["tokens"]))

    if args.price is not None:
        def cost(block: dict) -> dict:
            per_1k = block["token_count"] / 1000 * args.price
            per_1m = block["token_count"] / 1_000_000 * args.price
            return {"price_per_million": args.price, "cost_per_1k_tokens": round(per_1k, 6),
                    "cost": round(per_1m, 6)}
        if "cn" in result:
            result["cn"]["cost"] = cost(result["cn"])
            result["en"]["cost"] = cost(result["en"])
            print(f"按 {args.price} 元/百万 token：中文 {result['cn']['cost']['cost']} 元 / 英文 {result['en']['cost']['cost']} 元")
        else:
            result["cost"] = cost(result)
            print(f"按 {args.price} 元/百万 token：{result['cost']['cost']} 元")

    if args.json:
        Path(args.json).parent.mkdir(parents=True, exist_ok=True)
        Path(args.json).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"JSON：{args.json}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
