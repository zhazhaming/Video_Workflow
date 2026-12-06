# 杂志编辑风素材库（EditorialVideo）

> 适用：用户要「杂志感 / 高级感 / 品牌片 / 不要纸感 / 像 Vogue·Kinfolk·品牌 campaign」。
> 与 DataVideo 的纸感知识流是**两条视觉路线**，不要混用同一套 props。
>
> **红线：C 只做品牌 / 封面 / 章节包装，不整片做科普 / 教程。** 科普、教程、口播先按
> `video-producer`「先判格式」走 A（机制图/剖面/对比）或 B（录屏/实物 + 完整句字幕）；
> C 素材只做封面、章节页、转场和品牌收尾。24 镜同一张底图 + 大词不是讲解，是 motion poster。
> 反例拆解见 `motion-lab/adu-analysis/REPORT.md`；沉淀复盘见 `motion-lab/adu-analysis/RETRO.md`。

## 1. 什么时候走这条路线

- 用户明确说：高级、杂志、editorial、品牌感、时尚、电影感、不要纸感、不要插画。
- 题材是：公司大赏 / 品牌故事 / 人物 / 产品形象 / 年度盘点 / 高客单营销。
- 有**真实照片**可用（至少 4–6 张），且能接受深色/冷白、宋体大标题、信号红。
- 不适合：需要逐句口播字幕、纸感科普、数据图密集的教学片（继续用 DataVideo）。

### 自然语言任务怎么走（agent 执行顺序）

| 用户说 | agent 动作 |
|---|---|
| 「做一条高级/杂志感的视频」 | 读本文件 → `motion_library.py --suggest "高级品牌封面"` → 按 6–9 镜写 `editorial.json` → `build_editorial_props.py` → 渲染 |
| 「这期数据多，数字要突出」 | `--suggest "数据 销量 大数字"` → `duotone-number` / `glass-panel`，数字镜不超过 2 个 |
| 「封面要震撼 / 品牌片」 | `--suggest "品牌 封面 高级"` → `liquid-metal` / `split-columns` / `photo-fill` |
| 「回顾合集 / 多图」 | `--suggest "合集 多图 回顾"` → `card-flock` / `contact-sheet` / `halftone-collage` |
| 「爆点/反转要抓人」 | `--suggest "爆点 反转"` → `paparazzi-flash`，全片最多 1 次 |
| 「先看看效果再定」 | 打开 `motion-lab/advanced/index.html` 或 `previews/contact-sheet.jpg`，按镜选 |

**不要**在没查素材库的情况下凭名字猜；`--suggest` 会返回命中原因和预览路径。

## 2. 素材库在哪

| 用途 | 路径 |
|---|---|
| 12 个素材的预览画廊 | `motion-lab/advanced/index.html` |
| 12 个素材的说明与 4s 预览 | `motion-lab/advanced/previews/<id>.mp4` |
| 机读目录 | `remotion-engine/src/ed/catalog.json`（构建工具读它；`motion-lab/advanced/assets.json` 是同一份镜像） |
| 组件源码 | `remotion-engine/src/ed/assets/<id>.tsx` |
| 注册表 | `remotion-engine/src/ed/registry.tsx` |
| 合成 | `remotion-engine/src/ed/EditorialVideo.tsx` |
| 调研与配方 | `motion-lab/advanced/research.md`、`asset-candidates.md` |

## 3. 12 个素材与选型

| id | 中文 | 适合镜头 | 关键输入 |
|---|---|---|---|
| `split-columns` | 四分栏错峰揭示 | 开场、封面、人像 | image / title / number |
| `duotone-number` | 红黑双调 + 超大数字 | 数据镜、结论镜 | image / number / unit |
| `photo-fill` | 照片填字 | 品牌名、章节页 | image / title（建议 2–4 个拉丁字母） |
| `glass-panel` | 毛玻璃悬浮卡 | 数据卡、卖点、结论 | image / title / number / unit |
| `card-flock` | 卡片群飞入 | 合集、多图、回顾 | image / title / number |
| `index-list` | 目录 / 索引页 | 目录、排行榜、要点 | title / meta（`标签\|数值`） |
| `halftone-collage` | 半调网点拼贴 | 回顾、观点、印刷质感 | image / title / number |
| `marquee-slit` | 跑马灯 + 横缝 | 口号、品牌词、转场 | image / title（建议英文） |
| `paparazzi-flash` | 三次闪光 | 爆点、反转、结论 | image / title |
| `iris-shutter` | 快门叶片 | 章节开场、机械、速度 | image / title |
| `liquid-metal` | 液态金属 + 拱窗 | 品牌、封面、高级感 | image / title |
| `contact-sheet` | 接触印相 | 选片、多图、纪实 | image / image2 / title / number(1–6) |

### Agent 速查（自然语言选型）

不确定选哪个时，**先跑工具**，不要凭名字猜：

```bash
python -X utf8 backend/tools/motion_library.py --brief
python -X utf8 backend/tools/motion_library.py --suggest "高级品牌封面"
python -X utf8 backend/tools/motion_library.py --suggest "数据 销量 大数字"
python -X utf8 backend/tools/motion_library.py --preview glass-panel
```

`--suggest` 返回 id / 中文名 / 命中原因 / 预览路径；`--preview` 给出可直接 `read_image`/播放的本地路径。
看整体效果：`motion-lab/advanced/previews/contact-sheet.jpg`；看单个：`previews/<id>.mp4`。

| 用户自然语言 | 优先素材 |
|---|---|
| 高级 / 品牌 / 封面 / 不要纸感 | `liquid-metal`、`split-columns`、`photo-fill` |
| 数据 / 数字 / 销量 / 结论 | `duotone-number`、`glass-panel` |
| 合集 / 多图 / 回顾 / 卡片 | `card-flock`、`contact-sheet`、`halftone-collage` |
| 目录 / 要点 / 排行榜 | `index-list` |
| 爆点 / 反转 / 抓拍 | `paparazzi-flash` |
| 章节 / 开场 / 机械 / 速度 | `iris-shutter`、`split-columns` |
| 口号 / 品牌词 / 转场 | `marquee-slit` |
| 品牌名 / 关键词 / 字母 | `photo-fill` |
| 选片 / 纪实 / 胶片 | `contact-sheet` |

**一镜只选一个**。同一支片里 6–9 镜，建议按「封面 → 数据 → 人物/产品 → 目录 → 回顾 → 爆点 → 品牌收尾」组合；
不要连续两镜用同一素材，也不要把 12 个全堆上。

推荐组合（9 镜，36s 左右）：
`split-columns → duotone-number → photo-fill → glass-panel → card-flock → index-list → halftone-collage → marquee-slit → liquid-metal`

## 4. 产物：editorial.json

写在 `backend/storage/projects/<pid>/editorial.json`：

```json
{
  "title": "NOIR EDITORIAL",
  "accent": "#E23A2E",
  "voice": {"src": "voice/projects/<pid>/track.wav", "volume": 1.0},
  "bgm": {"src": "bgm/co-20261125-1_soft_loud.mp3", "volume": 0.32},
  "shots": [
    {
      "id": "s1",
      "asset": "split-columns",
      "image": "pic/projects/<pid>/cover.jpg",
      "kicker": "封面 / COVER STORY",
      "title": "电动\n时代",
      "title2": "一家公司，改写一条产业链",
      "number": "01",
      "caption": "01 / 09",
      "meta": ["BYD", "2026", "SHENZHEN"],
      "theme": "dark",
      "durationSec": 4
    }
  ]
}
```

字段说明：
- `asset` 必填，只能是上表 12 个 id。
- `image` / `image2` 是**相对 `remotion-engine/public/`** 的路径；构建工具会校验存在。
- `theme`：`dark`（默认）/ `light` / `red`。
- `durationSec`：1.5–12；一镜 3–5s 最稳。
- `voice`：可选，整轨旁白；没有就只放 BGM。
- `meta`：底部元数据；`index-list` 里用 `标签|数值` 解析成目录行，其余素材会原样显示。

## 5. 构建与渲染

```bash
# 看 12 个素材
python -X utf8 backend/tools/build_editorial_props.py --list

# 生成 props（读 storage/projects/<pid>/editorial.json）
python -X utf8 backend/tools/build_editorial_props.py --project <pid>

**构建后必须读 `warnings` 并逐条改 `editorial.json`**。构建器会抓四类“像 PPT”的问题：
全片只有 1 张图、24 镜/108s 这种排版镜过密、`kicker` 用了“结果/承诺/代价”等脚本结构词、
`number` 连续 01/02/03 像页码或没有单位。带着这些 warning 出片，基本就是本次翻车的原因。

# 预览前 10 秒
cd backend
python -X utf8 tools/render_video.py \
  --props storage/renders/<pid>/props.json \
  --out storage/renders/<pid>/preview.mp4 --frames 0-299

# 整片
python -X utf8 tools/render_video.py \
  --props storage/renders/<pid>/props.json \
  --out storage/renders/<pid>/final.mp4 --concurrency 6
```

`render_video.py --comp auto` 会读 props 里的 `composition: "EditorialVideo"`，不需要手写 `--comp`。

## 6. 硬规则

- **一镜一素材**：不要在一个 shot 里叠两个素材的动效；要组合就拆镜。
- **HOLD 真静止**：素材内部已经有 IN/HOLD/OUT；不要在 HOLD 段再叠缩放/呼吸，会显廉价。
- **不要纸感**：不要再加纸纹、圆角卡片、弹簧回弹、紫色渐变、深底霓虹；这些和本库冲突。
- **字体**：标题用宋体/Times，正文微软雅黑/Segoe，元数据 Consolas；不要引入装饰字体。
- **安全区**：文字 x 72–1008 / y 120–1800；大图可出血，但标题/数字不能贴边。
- **图片**：优先真实照片（产品、人物、工厂、街景）；插画只用于拼贴/半调类。
- **时长**：36–48s 的视觉样片用 8–10 镜；完整口播片按旁白分段，一镜 3–6s。

## 7. 常见坑

- `photo-fill` 的标题建议 2–4 个拉丁字母（BYD / NOIR / EV）；中文两字也可以，但字腔太细会看不清。
- `contact-sheet` 的 `number` 是 1–6，用来指定哪一格红框；不是页码。
- `index-list` 的 `meta` 必须用 `标签|数值`，否则右栏没有数值。
- `glass-panel` 依赖 `backdrop-filter`；Remotion/Chrome 正常，换内核要复核。
- 中文宋体走系统回退；换机器可能落到 Noto Serif，字宽会略变。
- 素材库只提供**单镜模板**，镜头之间的转场仍用 `motion-lab` 那套 `whip_pan / luma_wipe / flip_3d` 等，或直接硬切。

## 8. 与 DataVideo 的关系

| | DataVideo（A 路线） | EditorialVideo（本库） |
|---|---|---|
| 视觉 | 纸感 / 浅色 / 逐句字幕 | 冷黑 / 冷白 / 信号红 / 真实照片 |
| 输入 | script.json + plan.json + 配音 | editorial.json（每镜 asset） |
| 时间轴 | 逐句配音驱动 | 每镜固定时长（可挂整轨旁白） |
| 适合 | 科普 / 口播 / 数据讲解 | 品牌 / 公司故事 / 高级感包装 |

需要「口播 + 杂志画面」时：先用 A 路线出配音与整轨，再把 `voice.src` 指到该整轨，用 EditorialVideo 重排画面；
不要把 DataVideo 的 props 直接喂给 EditorialVideo。
