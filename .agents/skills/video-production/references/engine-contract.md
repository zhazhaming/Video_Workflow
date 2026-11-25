# 引擎契约（remotion-engine）

> 权威定义：`remotion-engine/src/dv/types.ts`（props 类型）、`src/dv/timeline.ts`（时间轴数学）、
> `backend/app/schemas.py`（Python 侧镜像）。字段名以 types.ts 为准，props 是唯一渲染输入。

## 1. 两个 Composition（1080×1920@30fps，h264）

| Composition | 用途 | 特点 |
|---|---|---|
| `DataVideo` | 默认竖屏口播 | 片头标题卡（2.2s）+ 逐句字幕 + 运镜/转场/调色/颗粒/氛围粒子/SFX |
| `MotionShow` | 轻量版式 | 无片头、帧制布局（GAP 11帧/TAIL 18帧/最短镜 72帧），适合版式/图文 |

## 2. 时间轴数学（timeline.ts，voice.py 预混逐帧对齐）

常量（以 `timeline.ts` / `voice.py` 实际值为准；权威记录在总入口 `pipeline-contracts.md §5`）：
`FPS=30`、`INTRO_FRAMES=48`（片头 1.6s）、`TRACK_LEAD=0.45`、`TRACK_TAIL=0.4`、`TRACK_GAP=0.22`、
`TRACK_PAUSE_BONUS=0.12`、转场重叠帧 `{whip:11, zoom:13, flash:7, cut:3, glitch:10, slide:12, dissolve:16}`。

DataVideo 布局：`offset = snapToBeat(max(2.0, max(0, (introFrames-15)/30)), beats, 0.45)`（先取 max 再吸拍，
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
2. `visual.layout`：`card`（默认）/ `poster`（无壳大字号，适合结论/单数字）/ `stack`（纵向列表）。
3. 内置 6 种 `kind`（stat/compare/chart/keyword/quote/cutaway）。

**逐卡 style**：位置 `placement/x/y/width`、对齐 `align`、字号倍率 `fontScale`（0.6~1.8）、
圆角/内边距/底色/墨色/描边/左边条、进场 `enter(fade-up|fade|slide-left|pop)`、`maxItems`。
`placement:"free"` 时用绝对 `x/y`，否则 upper/lower 默认位。

**gen 场景新增上下文**（`GenSceneProps`）：`lines[{text,start,dur,index}]` 与
`layout{width,height,safe,subtitle,card,hud}`。场景可据此跟旁白推进、主动避开字幕带/卡片落点。

**节奏交给 plan**：`props.motionPulse=false` 关闭引擎的每 5 秒推近；镜头内变化完全由
gen 场景与 `visual` 事件负责。改稿期建议关闭，交付前再决定是否保留引擎兜底。

**默认行为不变**：不写 `render/layout/style/typography/palette/motionPulse` 时，
渲染结果与旧版逐像素一致（`p2-default` 对照已验证）。

## 4. 逐镜编排词典

camera/transition/grade/overlay/sfxMoment/emphasis 的完整语义、取值范围与编排规则**只在
`video-style/references/motion-lexicon.md` 维护**（含 safeScale<1 时的 camIntensity 上限）；
合法值枚举另见总入口 `pipeline-contracts.md §4`。本文件不复制词典，组装 props 时按 plan.json 映射即可。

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
