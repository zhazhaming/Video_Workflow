# -*- coding: utf-8 -*-
"""生成 advanced 素材库的画廊 index.html 与 12 宫格 contact-sheet.jpg。

用法：python -X utf8 motion-lab/advanced/make_index.py
依赖：ffmpeg（PATH）、Pillow。
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "motion-lab/advanced"
PREV = OUT / "previews"
FONT = r"C:\Windows\Fonts\msyh.ttc"


def font(size: int):
    try:
        return ImageFont.truetype(FONT, size)
    except Exception:
        return ImageFont.load_default()


def sheet(assets):
    W, H, LABEL = 270, 480, 42
    cols = 4
    rows = (len(assets) + cols - 1) // cols
    img = Image.new("RGB", (W * cols, (H + LABEL) * rows), (16, 16, 18))
    for i, a in enumerate(assets):
        src = PREV / f"{a['id']}.mp4"
        tmp = PREV / f"_s-{a['id']}.jpg"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-ss", "2", "-i", str(src), "-frames:v", "1", "-y", str(tmp)],
            check=True,
        )
        im = Image.open(tmp).convert("RGB").resize((W, H))
        x, y = (i % cols) * W, (i // cols) * (H + LABEL)
        img.paste(im, (x, y + LABEL))
        d = ImageDraw.Draw(img)
        d.text((x + 10, y + 10), f"{a['id']}", fill=(226, 58, 46), font=font(19))
    img.save(PREV / "contact-sheet.jpg", quality=84)
    print("=> previews/contact-sheet.jpg")


def html(assets):
    cards = []
    for a in assets:
        cards.append(
            f"""
      <article class="card">
        <video controls preload="metadata" src="./previews/{a['id']}.mp4"></video>
        <div class="meta">
          <span class="tag">{a['theme']}</span>
          <h2>{a['cn']} <small>{a['name']}</small></h2>
          <p>{a['summary']}</p>
          <p class="best">适合：{a['bestFor']}</p>
          <code>{a['id']}</code>
        </div>
      </article>"""
        )
    page = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>NOIR EDITORIAL · 12 个杂志动效素材</title>
<style>
:root{{--bg:#09090A;--card:#141416;--ink:#F3F2EE;--sub:#9A9CA3;--red:#E23A2E}}
*{{box-sizing:border-box}} body{{margin:0;background:var(--bg);color:var(--ink);
font:15px/1.6 "Segoe UI","Microsoft YaHei",sans-serif}}
header{{padding:40px 5vw 20px;border-bottom:1px solid #242428}}
h1{{margin:0 0 8px;font:600 30px/1.2 "Times New Roman","SimSun",serif;letter-spacing:-.02em}}
p{{margin:6px 0;color:var(--sub)}} a{{color:#F0B429;text-decoration:none}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:22px;padding:26px 5vw 70px}}
.card{{background:var(--card);border:1px solid #26262b;border-radius:2px;overflow:hidden}}
.card video{{width:100%;aspect-ratio:9/16;background:#000;display:block}}
.meta{{padding:14px 16px 18px}} .meta h2{{font:600 17px/1.35 "Songti SC","SimSun",serif;margin:0 0 8px}}
.meta h2 small{{font:400 11px/1 "Consolas",monospace;color:var(--sub);letter-spacing:.12em}}
.meta p{{font-size:12.5px;margin:4px 0}} .best{{color:#C9CBD1}}
.tag{{display:inline-block;font:11px/1 "Consolas",monospace;letter-spacing:.16em;text-transform:uppercase;
color:#09090A;background:var(--red);padding:4px 8px;margin-bottom:8px}}
code{{display:inline-block;margin-top:8px;font:11px/1.4 "Consolas",monospace;color:#7C7F87}}
.demo{{grid-column:1/-1}} .demo video{{aspect-ratio:auto}}
</style></head><body>
<header>
<h1>NOIR EDITORIAL · 12 个杂志编辑风动效素材</h1>
<p>每个素材 = 一个自包含组件 + 4s 预览 + 可改 props；每个镜头用 <code>asset</code> 字段选一个。</p>
<p><a href="./README.md">README</a> · <a href="./research.md">调研</a> · <a href="./assets.json">assets.json</a></p>
</header>
<section class="grid">
  <article class="card demo">
    <video controls preload="metadata" src="./demo-film.mp4"></video>
    <div class="meta"><span class="tag">DEMO</span><h2>9 镜样片 <small>demo-film · 36s</small></h2>
    <p>按 split-columns → duotone → photo-fill → glass → card-flock → index → halftone → marquee → liquid-metal 顺序拼接。</p></div>
  </article>
{''.join(cards)}
</section></body></html>"""
    (OUT / "index.html").write_text(page, encoding="utf-8")
    print("=> index.html")


def main():
    assets = json.loads((OUT / "assets.json").read_text(encoding="utf-8"))
    sheet(assets)
    html(assets)


if __name__ == "__main__":
    main()
