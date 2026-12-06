# -*- coding: utf-8 -*-
"""生成 wk49-ai-training 的 4 张真实指涉物截图（1080×460）。

全部本地绘制，不联网；数字/概率为示意，图上标「示意」，不冒充模型输出。
Pillow 用 RGB 画布，所有半透明色先手动混成实色，避免把 #RRGGBBAA 当成实色刷满。
用法：python -X utf8 backend/tools/gen_ai_training_assets.py
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "remotion-engine" / "public" / "pic" / "projects" / "wk49-ai-training"
W, H = 1080, 460
PAPER = "#FFFDF8"
INK = "#1B1B22"
SUB = "#6B6258"
ACCENT = "#C8452D"
LINE = "#DDD5C9"
WASH = "#F1ECE3"
RED_WASH = "#F8E5DF"
TRACK = "#E8E2D9"

F_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
F_REG = "C:/Windows/Fonts/msyh.ttc"
F_MONO = "C:/Windows/Fonts/consolab.ttf"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def card(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int]) -> None:
    draw.rounded_rectangle(box, radius=16, fill=PAPER, outline=LINE, width=2)
    x1, y1, x2, _ = box
    draw.rounded_rectangle((x1, y1, x2, y1 + 48), radius=16, fill=WASH)
    draw.rectangle((x1, y1 + 32, x2, y1 + 48), fill=WASH)
    for i, c in enumerate(("#E5484D", "#F5B32C", "#46A758")):
        cx = x1 + 22 + i * 20
        draw.ellipse((cx - 6, y1 + 18, cx + 6, y1 + 30), fill=c)


def header(draw: ImageDraw.ImageDraw, title: str) -> None:
    draw.text((76, 16), title, font=font(F_MONO, 18), fill=SUB)


def footer(draw: ImageDraw.ImageDraw, text: str) -> None:
    draw.text((48, 418), text, font=font(F_REG, 18), fill=SUB)


def next_token() -> None:
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    card(d, (12, 12, W - 12, H - 12))
    header(d, "next_token_demo.py")
    d.text((48, 78), "今天天气真 ▁", font=font(F_BOLD, 44), fill=INK)
    rows = [("好", 0.62), ("不错", 0.21), ("热", 0.09)]
    for i, (label, prob) in enumerate(rows):
        y = 170 + i * 76
        on = i == 0
        if on:
            d.rounded_rectangle((40, y - 10, 1040, y + 52), radius=10, fill=RED_WASH, outline=ACCENT, width=2)
        d.text((60, y), label, font=font(F_BOLD, 34), fill=ACCENT if on else SUB)
        d.rounded_rectangle((210, y + 10, 820, y + 32), radius=11, fill=TRACK)
        d.rounded_rectangle((210, y + 10, 210 + int(610 * prob), y + 32), radius=11, fill=ACCENT if on else "#8A8178")
        d.text((850, y), f"{prob * 100:.0f}%", font=font(F_MONO, 26), fill=ACCENT if on else SUB)
    footer(d, "示意：真实概率随模型与上下文变化；选完接上去，再猜下一个")
    im.save(OUT / "next_token.png")


def hallucination_case() -> None:
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    card(d, (12, 12, W - 12, H - 12))
    header(d, "Chat · Air Canada")
    d.text((48, 72), "客服机器人", font=font(F_BOLD, 20), fill=SUB)
    d.rounded_rectangle((520, 104, 1010, 158), radius=14, fill=INK)
    d.text((548, 118), "我奶奶刚去世，能退票吗？", font=font(F_REG, 23), fill=PAPER)
    d.rounded_rectangle((48, 178, 860, 270), radius=14, fill=RED_WASH, outline=ACCENT, width=2)
    d.text((70, 192), "可以。购票后 90 天内，", font=font(F_BOLD, 25), fill=INK)
    d.text((70, 226), "可申请丧亲优惠。", font=font(F_BOLD, 25), fill=INK)
    d.rounded_rectangle((900, 188, 1028, 252), radius=10, outline=ACCENT, width=4)
    d.text((928, 204), "编的", font=font(F_BOLD, 30), fill=ACCENT)
    d.text((48, 300), "没有这条政策，但语气很确定。", font=font(F_REG, 21), fill=SUB)
    d.text((48, 342), "2024 年 · 一家航司赔了 812 加元", font=font(F_BOLD, 28), fill=ACCENT)
    footer(d, "来源：CBC · Moffatt v. Air Canada（2024 BCCRT 149）")
    im.save(OUT / "hallucination_case.png")


def context_window() -> None:
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    card(d, (12, 12, W - 12, H - 12))
    header(d, "context_window · 128K token")
    chunks = [f"P{i}-{i + 9}" for i in range(1, 101, 10)]
    for i, c in enumerate(chunks):
        col, row = i % 5, i // 5
        x = 48 + col * 198
        y = 82 + row * 56
        on = i == 2
        d.rounded_rectangle((x, y, x + 184, y + 44), radius=8, fill=RED_WASH if on else WASH, outline=ACCENT if on else LINE, width=2 if on else 1)
        d.text((x + 54, y + 11), c, font=font(F_MONO, 17), fill=ACCENT if on else SUB)
    d.rounded_rectangle((48, 210, 1032, 268), radius=10, fill=WASH, outline=LINE, width=1)
    d.text((64, 224), "问题：只根据第 3 段回答，违约金是多少？", font=font(F_BOLD, 23), fill=INK)
    d.rounded_rectangle((48, 288, 1032, 372), radius=10, fill=RED_WASH, outline=ACCENT, width=2)
    d.text((64, 302), "答：违约金 3.7%，见 P.27（第 3 段）。", font=font(F_BOLD, 26), fill=ACCENT)
    d.text((64, 344), "这段里没有，就说找不到。", font=font(F_REG, 16), fill=SUB)
    footer(d, "示意：上下文窗口装的是 token；资料要分段放进去")
    im.save(OUT / "context_window.png")


def temperature() -> None:
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    card(d, (12, 12, W - 12, H - 12))
    header(d, "temperature · 0 ~ 2")
    d.text((48, 78), "0", font=font(F_MONO, 18), fill=SUB)
    d.text((992, 78), "2", font=font(F_MONO, 18), fill=SUB)
    d.rounded_rectangle((60, 106, 1020, 126), radius=10, fill=TRACK)
    d.rounded_rectangle((60, 106, 540, 126), radius=10, fill=ACCENT)
    d.ellipse((514, 96, 566, 148), fill=PAPER, outline=ACCENT, width=6)
    answers = [
        ("0.2", "北京今天晴，18 度。"),
        ("1.0", "北京今天晴，微风，适合出门。"),
        ("2.0", "北京今天像一块刚烤好的面包。"),
    ]
    for i, (t, text) in enumerate(answers):
        x = 48 + i * 330
        on = i == 1
        d.rounded_rectangle((x, 176, x + 314, 350), radius=12, fill=PAPER, outline=ACCENT if on else LINE, width=2 if on else 1)
        d.text((x + 16, 190), t, font=font(F_MONO, 20), fill=ACCENT if on else SUB)
        lines = [text[:9], text[9:]] if len(text) > 9 else [text]
        for j, line in enumerate(lines):
            d.text((x + 16, 228 + j * 34), line, font=font(F_BOLD if on else F_REG, 22), fill=INK)
    footer(d, "示意：同一个问题，采样不同，答案就不同")
    im.save(OUT / "temperature.png")


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    next_token()
    hallucination_case()
    context_window()
    temperature()
    for p in sorted(OUT.glob("*.png")):
        print(p.relative_to(ROOT), Image.open(p).size)
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    raise SystemExit(main())
