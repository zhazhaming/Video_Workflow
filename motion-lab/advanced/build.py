# -*- coding: utf-8 -*-
"""生成 12 个素材的预览 props + 一条 9 镜杂志样片 props + 素材目录 assets.json。

用法：python -X utf8 motion-lab/advanced/build.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "motion-lab/advanced"
PROPS = OUT / "props"
ACCENT = "#E23A2E"

P = "pic/projects/co-20261125-1/"


def shot(**kw):
    base = {
        "id": "s1",
        "asset": "split-columns",
        "durationSec": 4,
        "theme": "dark",
        "kicker": "NOIR / EDITORIAL",
        "title": "NOIR",
        "meta": ["BYD", "2026", "SHENZHEN"],
        "caption": "01 / 12",
    }
    base.update(kw)
    return base


ASSETS = [
    dict(
        id="split-columns",
        name="Split Columns",
        cn="四分栏错峰揭示",
        summary="全幅照片切成 4 条竖幅错峰上升，宋体标题逐行从遮罩里出来；冷黑底 + 裁切标记。",
        bestFor="开场 / 封面 / 人像",
        theme="dark",
        file="split-columns.tsx",
        shot=shot(
            asset="split-columns", image=P + "a3-byd-seal.jpg", kicker="封面 / COVER STORY",
            title="电\n动", title2="一家公司，改写一条产业链", number="01", caption="01 / 12",
        ),
    ),
    dict(
        id="duotone-number",
        name="Duotone Number",
        cn="红黑双色调 + 超大数字",
        summary="照片压成红黑双色调，420px 衬线数字从底部翻起，细线与单位收住版面。",
        bestFor="数据镜 / 结论镜",
        theme="dark",
        file="duotone-number.tsx",
        shot=shot(
            asset="duotone-number", image=P + "bg02-han-ev.jpg", kicker="数据 / NUMBERS",
            title="一台车\n净利", number="9400", unit="元", caption="02 / 12",
            meta=["单车净利", "2026"],
        ),
    ),
    dict(
        id="photo-fill",
        name="Photo Fill Type",
        cn="照片填字",
        summary="照片填进巨型衬线标题，字内图像缓慢横移；冷白底 + 黑色裁切线。",
        bestFor="品牌名 / 关键词 / 章节页",
        theme="light",
        file="photo-fill.tsx",
        shot=shot(
            asset="photo-fill", image=P + "a3-byd-seal.jpg", kicker="品牌 / BRAND",
            title="BYD", title2="从电池到整车，垂直整合二十年。", number="03",
            caption="03 / 12", theme="light", meta=["1995—2026", "VERTICAL INTEGRATION"],
        ),
    ),
    dict(
        id="glass-panel",
        name="Glass Panel",
        cn="毛玻璃悬浮卡",
        summary="全幅黑白照缓推 + 反向视差，760px 毛玻璃卡落位，斜向高光扫过；数字与标题压在玻璃里。",
        bestFor="数据卡 / 结论 / 产品卖点",
        theme="dark",
        file="glass-panel.tsx",
        shot=shot(
            asset="glass-panel", image=P + "a2-byd-factory.jpg", kicker="STORY / 04",
            title="垂直\n整合", number="541", unit="亿", caption="04 / 12",
            meta=["研发投入", "2026"],
        ),
    ),
    dict(
        id="card-flock",
        name="Card Flock",
        cn="卡片群飞入 / 堆叠",
        summary="6 张照片卡从画外错峰飞入叠成扇形，红色装订线穿出；标题在首卡上升起。",
        bestFor="合集 / 多图 / 回顾",
        theme="dark",
        file="card-flock.tsx",
        shot=shot(
            asset="card-flock", image=P + "bg02-car.jpg", kicker="合集 / SIX FRAMES",
            title="427\n万辆", number="05", caption="05 / 12", meta=["新能源第一", "2026"],
        ),
    ),
    dict(
        id="index-list",
        name="Index List",
        cn="目录 / 索引页",
        summary="左栏 01–06 序号 + 右栏衬线条目 + 右对齐数值，细线分行；整块缓慢上漂，压底 outline INDEX。",
        bestFor="目录 / 排行榜 / 要点",
        theme="light",
        file="index-list.tsx",
        shot=shot(
            asset="index-list", image=P + "a1-byd-battery.jpg", kicker="INDEX / 目录",
            title="一家公司的\n五个切面", number="06", caption="06 / 12", theme="light",
            meta=["销量|427 万辆", "净利|9400 元", "研发|541 亿", "净利率|5.2%", "成立|1995"],
        ),
    ),
    dict(
        id="halftone-collage",
        name="Halftone Collage",
        cn="半调网点拼贴",
        summary="黑白照叠 9px 半调网点 + 红色套色错位，撕纸条错峰压上，标题做成旋转白贴纸。",
        bestFor="回顾 / 观点 / 印刷质感",
        theme="light",
        file="halftone-collage.tsx",
        shot=shot(
            asset="halftone-collage", image=P + "a2-byd-factory.jpg", kicker="COLLAGE / CUT",
            title="二十\n年", number="07", caption="07 / 12", theme="light",
            meta=["GRAIN 9PX", "OFFSET 08 / 06"],
        ),
    ),
    dict(
        id="marquee-slit",
        name="Marquee Slit",
        cn="横向跑马灯 + 图片横缝",
        summary="全幅照片只在中间 400px 横缝显色，上下两条反向跑马灯逐步减速停住。",
        bestFor="口号 / 品牌词 / 章节转场",
        theme="dark",
        file="marquee-slit.tsx",
        shot=shot(
            asset="marquee-slit", image=P + "a3-byd-seal.jpg", kicker="MARQUEE / 35MM",
            title="VERTICAL\nINTEGRATION", number="08", caption="08 / 12",
        ),
    ),
    dict(
        id="paparazzi-flash",
        name="Paparazzi Flash",
        cn="三次闪光曝光",
        summary="同一画面三次闪光、三次换裁切，第三闪后标题盖章；高对比、高颗粒。",
        bestFor="爆点 / 反转 / 结论",
        theme="dark",
        file="paparazzi-flash.tsx",
        shot=shot(
            asset="paparazzi-flash", image=P + "bg02-han-ev.jpg", kicker="EXCLUSIVE / FLASH",
            title="净利\n5.2%", number="09", caption="09 / 12", meta=["净利率", "2026"],
        ),
    ),
    dict(
        id="iris-shutter",
        name="Iris Shutter",
        cn="快门叶片开启",
        summary="8 条快门叶片左右错开露出全幅照片，光圈环扩散；机械冷峻，适合章节开场。",
        bestFor="章节开场 / 机械 / 速度",
        theme="dark",
        file="iris-shutter.tsx",
        shot=shot(
            asset="iris-shutter", image=P + "a2-byd-factory.jpg", kicker="SHUTTER / 1/8000",
            title="7 纳米\n的车", title2="MECHANICAL / APERTURE", number="10", caption="10 / 12",
        ),
    ),
    dict(
        id="liquid-metal",
        name="Liquid Metal",
        cn="铬银液态金属 + 拱窗",
        summary="大半径模糊的铬银/红金属色团缓慢漂移，拱窗照片与镜面字；最像品牌 campaign 的一版。",
        bestFor="品牌 / 封面 / 高级感",
        theme="dark",
        file="liquid-metal.tsx",
        shot=shot(
            asset="liquid-metal", image=P + "a3-byd-seal.jpg", kicker="LIQUID / METAL",
            title="电\n动", title2="SURFACE / PRECISION", number="11", caption="11 / 12",
        ),
    ),
    dict(
        id="contact-sheet",
        name="Contact Sheet",
        cn="接触印相 / 6 格选片",
        summary="3×2 接触印相，同卷底片六种裁切；边框与裁切标记先出、图像后淡入，选中格红框。",
        bestFor="选片 / 多图 / 纪实",
        theme="light",
        file="contact-sheet.tsx",
        shot=shot(
            asset="contact-sheet", image=P + "a1-byd-battery.jpg", image2=P + "bg05-assembly-line.jpg",
            kicker="CONTACT / 35MM", title="选片\nCONTACT", number="3", caption="12 / 12", theme="light",
        ),
    ),
]


def props(shots):
    return {
        "title": "NOIR EDITORIAL",
        "accent": ACCENT,
        "composition": "EditorialVideo",
        "grain": 0.06,
        "shots": shots,
        "bgm": None,
    }


def main():
    PROPS.mkdir(parents=True, exist_ok=True)
    catalog = []
    for a in ASSETS:
        p = props([a["shot"]])
        path = PROPS / f"preview-{a['id']}.json"
        path.write_text(json.dumps(p, ensure_ascii=False, indent=2), encoding="utf-8")
        catalog.append(
            {
                "id": a["id"],
                "name": a["name"],
                "cn": a["cn"],
                "summary": a["summary"],
                "bestFor": a["bestFor"],
                "theme": a["theme"],
                "component": f"remotion-engine/src/ed/assets/{a['file']}",
                "preview": f"motion-lab/advanced/previews/{a['id']}.mp4",
                "props": str(path.relative_to(ROOT)).replace("\\", "/"),
            }
        )

    # 9 镜样片：每镜换一个素材，展示“逐镜选取”
    picks = [
        "split-columns",
        "duotone-number",
        "photo-fill",
        "glass-panel",
        "card-flock",
        "index-list",
        "halftone-collage",
        "marquee-slit",
        "liquid-metal",
    ]
    byid = {a["id"]: a for a in ASSETS}
    demo_shots = []
    for i, aid in enumerate(picks):
        s = json.loads(json.dumps(byid[aid]["shot"]))
        s["id"] = f"demo{i + 1}"
        s["caption"] = f"{i + 1:02d} / {len(picks):02d}"
        # demo 里统一用更短的两行标题/更干净 meta，避免底部出现原始 |
        s["meta"] = [m.split("|")[0] for m in s.get("meta", [])]
        demo_shots.append(s)
    demo = props(demo_shots)
    demo["bgm"] = {"src": "bgm/co-20261125-1_soft_loud.mp3", "volume": 0.32}
    (PROPS / "demo.json").write_text(json.dumps(demo, ensure_ascii=False, indent=2), encoding="utf-8")

    (OUT / "assets.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"ok: {len(catalog)} previews + demo ({len(demo_shots)} shots)")


if __name__ == "__main__":
    main()
