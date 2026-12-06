# 引擎契约（remotion-engine）

> 权威定义：`remotion-engine/src/dv/types.ts`（props 类型）、`src/dv/timeline.ts`（时间轴数学）、
> `backend/app/timeline_spec.py`（Python 侧时间轴常量）、`backend/app/schemas.py`（Python 侧镜像）。字段名以 types.ts 为准，props 是唯一渲染输入。

## 1. 七个 Composition（1080×1920@30fps，h264；四开为 1440×1080）

| Composition | 用途 | 特点 |
|---|---|---|
| `DataVideo` | 默认竖屏口播（A 路线） | 片头标题卡（2.2s）+ 逐句字幕 + 运镜/转场/调色/颗粒/氛围粒子/SFX |
| `TalkVideo` | 真人口播（B 路线） | 真人画面 + 绝对时间轴字幕/章标/数据卡；素材不缩放 |
| `EditorialVideo` | 包装素材合成（非路线，可选） | 12 个逐镜可选素材（`shots[].asset`）；冷黑/冷白/信号红；每镜固定时长，无逐句字幕 |
| `ExplainVideo` | 解释型证据参考实现（非路线，样片） | 10 个 UI 证据场景 + 全句字幕；组件文案仍写死，正式复用前需按 `explainer-recipes` 把 `data` 参数化 |
| `MotionShow` | 轻量版式 | 无片头、帧制布局（GAP 11帧/TAIL 18帧/最短镜 72帧），适合版式/图文 |
| `FourThreeVideo` | 四开 1440×1080 | 仅登记过的 pid 可用；另一套字幕/版式 |
| `CinemaVideo` | 横屏外壳 | 把竖屏 DataVideo 缩放居中、两侧补边；不是真正的横屏重排 |

## 2. 时间轴数学（timeline.ts，voice.py 预混逐帧对齐）

常量（以 `timeline.ts` / `timeline_spec.py` 实际值为准；权威记录在总入口 `../../video-producer/references/pipeline-contracts.md §5`）：
`FPS=30`、`INTRO_FRAMES=48`（片头 1.6s）、`TRACK_LEAD=0.45`、`TRACK_TAIL=0.4`、`TRACK_GAP=0.22`、
`TRACK_PAUSE_BONUS=0.12`、转场重叠帧 `{whip:11, zoom:13, flash:7, cut:3, glitch:10, slide:12, dissolve:16}`。

DataVideo 布局：`titleCard=false → offset=0`；否则 `offset = snapToBeat(max(2.0, max(0, (introFrames-15)/30)), beats, 0.45)`（先取 max 再吸拍，
与 timeline.ts 一致）；镜内首句从 0.45s 起，句间 `pauseAfter + 0.12`（末句不加）；
镜长 = 0.45 + Σ(句时长+句间停顿) + tail；镜起点做节拍吸附（容差 0.35s）且不侵入上一镜内容。
总帧 = `ceil((offset + Σ镜长 + 1.0) × 30)`。

**改 timeline.ts 或 voice.py 任一边必须同步另一边**（AGENTS.md 强制）。本 skill 不改这两处，只消费；
核对常量可跑 `backend/tools/timeline_check.py`（精确复刻 timeline.ts）。

## 3. props.json 字段速查（camelCase；完整 schema 见总入口 pipeline-contracts.md §4）

- 顶层：`title`、`shots[]`、`bgm{src,volume,bpm,beats[]}`、`titleCard`、`grainOpacity`(0~0.12)、
  `look{}`、`kicker`、`sfx`、`narrationAudio{src,volume}`、`safeScale`(0.6~1，缺省 1；抖音全屏 cover 裁左右 ~13% 时用 0.78~0.84 把内容缩进安全区)、
  `motionPulse`(false=关闭引擎每 5 秒推近脉冲；缺省 true)。
- 镜：`year/label/colors[2]/image/tail(0.6)/durationSec(卡点镜长下限)/camera/camIntensity(0.6~1.6)/
  enterTransition/cameraPerLine/grade{contrast,saturate,brightness,tintOpacity}/overlay/sfxMoment/
  atmosphere{kind,opacity}/scene{kind,palette,accent,speed}`。
- `visual`（画面事件卡，P2 扩展）：`kind/title/label/items/at/dur` 之外新增
  `render`（`gen:<pid>:cardNN`）、`layout`（`card|poster|stack`）、
  `style{placement,x,y,width,minWidth,maxWidth,align,fontScale,radius,padding,bg,ink,sub,border,borderLeft,enter,maxItems}`。
- `look`（P2）：`palette` 现在作为 paper 底色/外框真实生效；`typography{display,body,mono}` 覆盖片头/字幕/卡片字体；
  `ink` 同时用于字幕与卡片墨色。
- 句：`id/text/durationSec/audio/pauseAfter/emphasis[]`。
- 所有资源路径**相对 `remotion-engine/public/`**：`voice/projects/<pid>/s01_0.wav`、
  `pic/projects/<pid>/01-xxx.jpg`、`bgm/warm_piano.mp3`。
- 缺省行为：`image` 缺 → 用 colors 渐变占位；`scene` 优先于 `image`；`bgm.beats` 空数组 = 不卡点；
  `sfx` 缺省开（用 `public/sfx/{impact,riser,whoosh}.wav`）；`titleCard` 缺省 true。
- 曲库现状：`public/bgm/` 有 `warm_piano / tense_pad / uplifting`（gen_bgm.py 可再生）等；选曲语义见词表（warm_piano 暖钢琴/治愈，tense_pad 紧张铺底，uplifting 昂扬）。

## 3.1 P2 视觉扩展（AI 可自主设计的部分）

**数据卡三层**（优先级从高到低）：

1. `visual.render = "gen:<pid>:cardNN"`：自定义卡组件 `src/gen/<pid>/CardNN.tsx`，
   契约 `GenCardProps`（`spec/p/accent/paper/ink/sub/font/width/height`）。外壳仍由 `style` 控制，
   组件只画卡内内容；可任意 React/SVG/Canvas。
2. `visual.layout`：`card`（默认）/ `poster`（无壳大字号，适合结论/单数字）/ `stack`（纵向列表）
   / `full`（整屏证据，见 §3.2）。
3. 内置 19 种 `kind`：`stat/compare/chart/keyword/quote/cutaway` + 解释型证据卡
   `tasks/pipeline/waveform/timeline/beforeafter/outputs` + **2026-12-03 新增 6 张**
   （`dv/cards2.tsx`，布局取 `dv/tokens.ts`）：
   - `progress` 进度条（`value` 0~100 + 刻度 + 流动高光）
   - `steps` 步骤条（`items` = 步骤名，✓/当前步高亮 + 箭头）
   - `versus` 上下对阵（`items` = `名|值` ×2，✓/× + VS）
   - `kpi` 2×2 指标宫格（`items` = `值|口径` ×4）
   - `stack` 层级叠放（`items` = 层名）
   - `ring` 环形进度（`value` + `unit`）
   **选卡规则**：相邻两镜不要用同一种卡（`check_motion_quality` 的 Q6 会拦）。
   证据卡用 `items` 的 `|` 分段：`tasks` = 名称|状态|时间；`pipeline` = 编号|名称|说明；
   `timeline` = 轨道|占比；`beforeafter` = 标签|说明；`outputs` = 文件名|状态；`waveform` = 统计|统计|统计。

**逐卡 style**：位置 `placement/x/y/width`、对齐 `align`、字号倍率 `fontScale`（0.6~1.8）、
圆角/内边距/底色/墨色/描边/左边条、进场 `enter(fade-up|fade|slide-left|pop)`、`maxItems`。
`placement:"free"` 时用绝对 `x/y`，否则 upper/lower 默认位。

**gen 场景新增上下文**（`GenSceneProps`）：`lines[{text,start,dur,index}]` 与
`layout{width,height,safe,subtitle,card,hud}`。场景可据此跟旁白推进、主动避开字幕带/卡片落点。

**节奏交给 plan**：`props.motionPulse=false` 关闭引擎的每 5 秒推近；镜头内变化完全由
gen 场景与 `visual` 事件负责。改稿期建议关闭，交付前再决定是否保留引擎兜底。

**默认行为不变**：不写 `render/layout/style/typography/palette/motionPulse` 时，
渲染结果与旧版逐像素一致（`p2-default` 对照已验证）。

## 3.2 整屏证据镜头（`visual.kind:"screen"` + `layout:"full"`）

**用途**：一镜一个真实录屏区域 + 一个大标题 + 一条数据带。这是「解释型视频」的镜头单位，
不是「把录屏铺满」。A `DataVideo` / B `TalkVideo` 共用同一套 `DVVisual`；B 默认只用卡片层，
整屏留给 A（会盖住人物）。

**props 片段**：

```json
{
  "visual": {
    "kind": "screen",
    "layout": "full",
    "label": "第一步 / 锁稿",
    "title": "5 个题目先写死",
    "items": ["5 条成片", "8 个资料节点", "改稿 = 重跑"],
    "screen": {
      "src": "screen/projects/<pid>/03-step-lock.mp4",
      "srcW": 1920, "srcH": 1080,
      "crop": [0.025, 0.0593, 0.5625, 0.4352],
      "start": 0, "end": 8, "speed": 1, "zoom": 1,
      "label": "video-workflow / 第一步 · 锁稿"
    },
    "at": 0, "dur": 1
  }
}
```

**渲染行为**（`dv/visual.tsx::FullEvidence`，由 `DataVideo` 的场景层接管）：

- 整镜不缩安全画幅（`safeScale` 对该镜强制 1），不显示 `shot.year/shot.label`，不叠氛围/浮层；
- 版式固定：kicker（`label`）→ 标题（62px）→ 窗口（含标题栏）→ 数据带 → 底部字幕压暗；
- `crop` 是**源视频像素的归一化矩形**，必须同时给 `srcW/srcH`，否则 16:9 桌面录屏会被拉变形；
- `zoom` 在裁切基础上围绕裁切中心再放大（1~3）；
- 该镜不显示系列 HUD（避免栏目名和证据标题打架）。

**录屏纪律**：整页 3 列桌面 UI 不许直接当画面。按语义区域录（列表/六步/锁稿/配音/成品），
视口 1920×1080 + CSS `zoom:2`（等效 960 布局宽），主栏约 1080px 落到 936px 面板 ≈ 0.87x，字不糊。

**唯一入口**：`backend/tools/build_evidence_props.py --project <pid> --evidence <evidence.json>`，
`evidence.json` 是 `recipe + screen + copy + scriptShots` 的镜头合同，产出 camelCase props 后再跑
`premix_track.py` 出整轨。不要再手写整屏证据的 props，也不要为一条片新写合成。

**动效层（实现在 `dv/evidence.tsx`，整屏证据不是“静态窗口”）**：

| 字段 | 作用 | 写法 |
|---|---|---|
| `visual.variant` | 版式 | `hero`（标题/窗口/数据带）/ `number`（150px 大数字先立结论 + 窗口）/ `screen`（录屏铺满，标题压在录屏上） |
| `screen.camera[]` | 镜头运动 | `[{t:0,zoom:1,cx:.5,cy:.5},{t:1,zoom:1.26,cx:.48,cy:.45},{t:4.6,zoom:1.32,...}]`，t=镜内秒，zoom 1~3.2 |
| `screen.marks[]` | 跟随相机的标注 | `{at,dur,type:"chip"\|"highlight"\|"underline"\|"spotlight",rect,text}`，rect 是**源帧归一化** |
| `screen.focus` | 放大镜焦点 | 源帧归一化矩形（预留） |

固定动效（不需要配置）：标题逐字落位 + 强调下划线、窗口 0.96→1 抬升淡入、入场高光扫过、
数据带错峰出现 + 数字滚动、底部播放头、kicker 左滑。

**判断标准**：一个镜头里如果只有“一张静止窗口 + 一行标题”，就是没做完；
至少要有 3 层同时动（标题/镜头/标注/数字）。录屏本身要按区域录出“镜头运动”素材。


## 3.5 · EditorialVideo（杂志编辑风素材库）

**定位**：与 DataVideo 的纸感知识流并列的视觉路线。每镜通过 `shots[].asset` 选一个独立素材，
素材自带 IN/HOLD/OUT 与排版；合成只负责顺序播放、BGM/旁白和页码。

**12 个 asset**（完整说明与选型见 `../../video-style/references/editorial-motion-library.md`）：
`split-columns` / `duotone-number` / `photo-fill` / `glass-panel` / `card-flock` / `index-list` /
`halftone-collage` / `marquee-slit` / `paparazzi-flash` / `iris-shutter` / `liquid-metal` / `contact-sheet`。

**props 结构**（camelCase，写在 `backend/storage/renders/<pid>/props.json`）：

```json
{
  "composition": "EditorialVideo",
  "title": "NOIR EDITORIAL",
  "accent": "#E23A2E",
  "grain": 0.06,
  "voice": {"src": "voice/projects/<pid>/track.wav", "volume": 1.0},
  "bgm": {"src": "bgm/xxx.mp3", "volume": 0.32},
  "shots": [
    {
      "id": "s1",
      "asset": "glass-panel",
      "image": "pic/projects/<pid>/a.jpg",
      "kicker": "STORY / 04",
      "title": "垂直\n整合",
      "title2": "VERTICAL INTEGRATION",
      "number": "541",
      "unit": "亿",
      "caption": "04 / 09",
      "meta": ["研发投入", "2026"],
      "theme": "dark",
      "durationSec": 4
    }
  ]
}
```

- `asset` 必填且必须是 12 个 id 之一；`theme` = `dark|light|red`；`durationSec` 1.5–12。
- `image` / `image2` 相对 `remotion-engine/public/`；`voice` / `bgm` 同理。
- 每镜固定时长；总时长 = Σ`durationSec`。无逐句字幕，字幕由素材内的标题/元数据承担。
- **构建工具**：`python -X utf8 backend/tools/build_editorial_props.py --project <pid>`（读 `storage/projects/<pid>/editorial.json`）。
- **渲染**：`python -X utf8 backend/tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/final.mp4 --concurrency 6`；`--comp auto` 会按 props 的 `composition` 选 `EditorialVideo`。

## 4. 逐镜编排词典

camera/transition/grade/overlay/sfxMoment/emphasis 的完整语义、取值范围与编排规则**只在
`../../video-style/references/motion-lexicon.md` 维护**（含 safeScale<1 时的 camIntensity 上限）；
合法值枚举另见总入口 `../../video-producer/references/pipeline-contracts.md §4`。本文件不复制词典，组装 props 时按 plan.json 映射即可。

## 5. 渲染命令（也可直接用，工具已包装）

```bash
cd remotion-engine
npx remotion render DataVideo "<out.mp4>" --props="<props.json>" --codec=h264 --log=info --overwrite
npx remotion render DataVideo "<preview.mp4>" --props="<props.json>" --frames=0-299 --codec=h264 --overwrite
npx remotion still DataVideo "<still.png>" --props="<props.json>" --frame=180 --overwrite
npx tsc --noEmit   # gen 场景闸门（改了 src/gen 后必须过）
```

推荐统一走 `backend/tools/render_video.py`（自动写日志、JSON 输出、参数校验）。

## 6. 组装 props 的易错点（实测踩过）

1. `pauseAfter` 忘写 → 默认 0.35 也能跑，但节奏不对；按标点表填。
2. `emphasis` 写了非台词子串 → 不生效；必须逐字匹配。
3. `durationSec` 单位是**秒**不是帧；`bgm.beats` 是**秒**数组。
4. `cameraPerLine` 长度必须等于句数且全为合法值，否则整表作废。
5. 预混后 props 被改写（narrationAudio 指向 track.wav、逐句 audio 为 null）——重渲直接用改写后的文件。
6. `look.bg: "paper"` 时 palette 必须浅色、ink 深色（对比度 ≥4.5:1）。
