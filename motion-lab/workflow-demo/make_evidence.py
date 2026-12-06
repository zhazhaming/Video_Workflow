# -*- coding: utf-8 -*-
"""把 8 段区域录屏 + 9 个镜头文案组装成 evidence.json（共享镜头合同）。

合同字段（A/B 通用）：
  recipe  版式（screen=整屏证据）
  screen  {src, srcW, srcH, crop, start, end, speed, fit}
  copy    {kicker, title, items}
  scriptShots  这一段画面覆盖原脚本的第几幕（1 起）
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EVID = ROOT / "motion-lab/workflow-demo/evidence.json"
RAW = ROOT / "motion-lab/workflow-demo/evidence-raw.json"
VW, VH = 1920, 1080

# 对个别裁切做微调（避免把节点标题切掉一半）
CROP_FIX = {
    "01-hook-result": [48, 268, 1214, 690],
    "02-pipeline": [48, 104, 1080, 600],
    "03-step-lock": [48, 64, 1080, 620],
    "04-waveform": [48, 64, 1080, 600],
    "05-timeline": [48, 64, 1080, 600],
    "06-beforeafter": [48, 58, 1080, 480],
    "07-outputs": [48, 250, 1214, 700],
    "08-recap": [48, 64, 1080, 880],
}

# 每镜的「标注焦点」：在录屏帧坐标(x,y,w,h) + 标签文案。
# 相机推到它、高亮框套住它、标签弹出来——这是“讲解”和“放录像”的分界线。
FOCUS = {
    "01-hook-result": ([48, 300, 600, 340], "已出片"),
    "02-pipeline": ([48, 222, 1000, 72], "第 1 步 · 搜索"),
    "03-step-lock": ([82, 98, 978, 356], "5 条成片"),
    "04-waveform": ([82, 54, 978, 370], "2 分 13 秒"),
    "05-timeline": ([82, 65, 978, 330], "5 个环节"),
    "06-beforeafter": ([82, 37, 978, 327], "38.7 秒 / 条"),
    "07-outputs": ([48, 298, 600, 340], "已出片"),
    "08-assembly": ([419, 137, 701, 46], "六步 · 顺序固定"),
    "09-recap": ([82, 96, 978, 118], "未解锁"),
}

# 个别镜头用同一段素材的另一个裁切区（换景别，不是换素材）
CROP_BY_SHOT = {
    # 08 类比镜：只要“六步 + 第一步”这条横幅，和 02 的全景拉开差别（宽度要够，别把箭头切掉）
    "08-assembly": [48, 124, 1080, 268],
}

# 窗口标题栏文案（让录屏像“被打开的窗口”，不是截图）
SCREEN_LABELS = {
    "01-hook-result": "video-workflow / 项目列表",
    "02-pipeline": "video-workflow / 六步流水线",
    "03-step-lock": "video-workflow / 第一步 · 锁稿",
    "04-waveform": "video-workflow / 第二步 · 配音",
    "05-timeline": "video-workflow / 第三步 · 剪辑",
    "06-beforeafter": "video-workflow / 渲染实测",
    "07-outputs": "video-workflow / 已出片",
    "08-recap": "video-workflow / 步骤解锁",
}

SHOTS = [
    {
        "id": "01-hook-result",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "01-hook-result",
        "scriptShots": [1],
        "kicker": "结果",
        "title": "一下午，5 条全部出完",
        "items": ["5 条 / 天", "72 个项目", "35–52 秒 / 条"],
        "emphasis": ["一下午", "5 条"],
        "enter": "cut",
    },
    {
        "id": "02-pipeline",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "02-pipeline",
        "scriptShots": [2],
        "kicker": "拆解",
        "title": "工具六步，我只管三步",
        "items": ["六步流水线", "锁稿", "配音", "剪辑"],
        "emphasis": ["三步"],
        "enter": "cut",
    },
    {
        "id": "03-step-lock",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "03-step-lock",
        "scriptShots": [3],
        "kicker": "第一步 / 锁稿",
        "title": "5 个题目先写死",
        "items": ["5 条成片", "8 个资料节点", "改稿 = 重跑"],
        "emphasis": ["5 个题目"],
        "enter": "cut",
    },
    {
        "id": "04-waveform",
        "recipe": "screen",
        "variant": "number",
        "screenKey": "04-waveform",
        "scriptShots": [4],
        "kicker": "第二步 / 配音",
        "title": "机器念完，时长就定了",
        "items": ["12 句台词", "2 分 13 秒", "逐句可重跑"],
        "emphasis": ["12 句", "2 分 13 秒"],
        "enter": "cut",
    },
    {
        "id": "05-timeline",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "05-timeline",
        "scriptShots": [5],
        "kicker": "第三步 / 剪辑",
        "title": "画面跟着配音走",
        "items": ["5 个环节", "顺序固定", "不返工"],
        "emphasis": ["配音"],
        "enter": "cut",
    },
    {
        "id": "06-rework",
        "recipe": "screen",
        "variant": "number",
        "screenKey": "06-beforeafter",
        "scriptShots": [6],
        "kicker": "代价",
        "title": "改一次稿，整条重录",
        "items": ["38.7 秒 / 条", "时间全赔在返工", "老办法"],
        "emphasis": ["重录", "返工"],
        "enter": "cut",
    },
    {
        "id": "07-outputs",
        "recipe": "screen",
        "variant": "number",
        "screenKey": "07-outputs",
        "scriptShots": [7],
        "kicker": "新办法",
        "title": "每步只做一次",
        "items": ["5 条 ≈ 2 分钟", "已出片", "同一套 props"],
        "emphasis": ["2 分钟", "一次"],
        "enter": "cut",
    },
    {
        "id": "08-assembly",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "02-pipeline",
        "screenStart": 2.4,
        "scriptShots": [8],
        "kicker": "类比",
        "title": "换产品，不换工序",
        "items": ["流水线换模", "顺序固定", "差的是顺序"],
        "emphasis": ["换产品", "不换工序"],
        "enter": "cut",
    },
    {
        "id": "09-recap",
        "recipe": "screen",
        "variant": "hero",
        "screenKey": "08-recap",
        "scriptShots": [9, 10],
        "kicker": "收尾",
        "title": "先锁稿，再配音，最后剪辑",
        "items": ["锁稿", "配音", "剪辑"],
        "emphasis": ["先锁稿", "顺序别反"],
        "enter": "cut",
    },
]


def norm_rect(r):
    x, y, w, h = r
    return [round(x / VW, 4), round(y / VH, 4), round(w / VW, 4), round(h / VH, 4)]


def camera_for(crop, focus):
    """相机：轻推 + 微移。整帧推太狠会把正文裁掉，所以只做 1.0→1.16；
    真正的“放大细节”交给右下角放大镜（screen.focus），上下文不丢。"""
    cx0, cy0, cw, ch = crop
    fx, fy, fw, fh = focus
    fx_c = min(1.0, max(0.0, (fx + fw / 2 - cx0) / max(1, cw)))
    fy_c = min(1.0, max(0.0, (fy + fh / 2 - cy0) / max(1, ch)))
    cx = fx_c
    cy = fy_c
    return [
        {"t": 0.0, "zoom": 1.0, "cx": 0.5, "cy": 0.5},
        {"t": 1.0, "zoom": 1.11, "cx": round(cx, 3), "cy": round(cy, 3)},
        {"t": 4.6, "zoom": 1.16, "cx": round(cx, 3), "cy": round(cy, 3)},
        {"t": 5.6, "zoom": 1.04, "cx": 0.5, "cy": 0.5},
    ]


def main() -> int:
    raw = {m["id"]: m for m in json.loads(RAW.read_text(encoding="utf-8"))}
    screens = {}
    for key, m in raw.items():
        crop = CROP_FIX.get(key, m["crop"])
        x, y, w, h = crop
        focus, chip = FOCUS.get(key, (None, ""))
        sc = {
            "src": f"screen/projects/wk50-workflow-evidence/{key}.mp4",
            "srcW": VW,
            "srcH": VH,
            "crop": norm_rect(crop),
            "label": SCREEN_LABELS.get(key, ""),
            "start": 0,
            "end": 8.0,
        }
        if focus:
            sc["camera"] = camera_for(crop, focus)
            sc["focus"] = norm_rect(focus)
            sc["marks"] = [
                {"at": 0.8, "dur": 3.8, "type": "underline", "rect": norm_rect(focus)},
                {"at": 1.05, "dur": 3.1, "type": "chip", "rect": norm_rect(focus), "text": chip},
            ]
        screens[key] = sc
    shots = []
    for s in SHOTS:
        sc = dict(screens[s["screenKey"]])
        if s["id"] in CROP_BY_SHOT:
            crop = CROP_BY_SHOT[s["id"]]
            sc["crop"] = norm_rect(crop)
            focus, chip = FOCUS.get(s["id"], (None, ""))
            if focus:
                sc["camera"] = camera_for(crop, focus)
                sc["focus"] = norm_rect(focus)
                sc["marks"] = [
                    {"at": 0.8, "dur": 3.8, "type": "underline", "rect": norm_rect(focus)},
                    {"at": 1.05, "dur": 3.1, "type": "chip", "rect": norm_rect(focus), "text": chip},
                ]
        if s.get("screenStart"):
            sc["start"] = s["screenStart"]
            sc["end"] = 8.0
        shots.append(
            {
                "id": s["id"],
                "recipe": s["recipe"],
                "variant": s.get("variant") or "hero",
                "scriptShots": s["scriptShots"],
                "copy": {"kicker": s["kicker"], "title": s["title"], "items": s["items"]},
                "emphasis": s["emphasis"],
                "enter": s["enter"],
                "screen": sc,
            }
        )
    out = {
        "project": "wk50-workflow-evidence",
        "title": "我一天做 5 条口播的流水线",
        "source": {"script": "wk48-explain-sample", "voice": "wk48-explain-sample"},
        "look": {"mode": "dark", "bg": "dark", "accent": "#7CFFB2"},
        "bgm": {"src": "bgm/hove.mp3", "volume": 0.1},
        "shots": shots,
    }
    EVID.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{EVID}  shots={len(shots)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
