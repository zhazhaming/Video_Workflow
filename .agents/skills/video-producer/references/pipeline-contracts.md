# 共享产物契约（所有阶段必读）

> 本文档是 skill 流程的单一事实源：目录约定、产物 JSON schema、时长/停顿公式。
> 与 `backend/app/schemas.py`、`remotion-engine/src/dv/types.ts` 保持同步；改任何一边必须同步本文。

## 1. 目录约定（仓库根 = `D:\Work\video-workflow`）

```
backend/
  storage/projects/<pid>/        # 项目产物（每步落盘，可追溯）
    script.json                  # ② 文案产物（ScriptDraft）
    plan.json                    # ⑤ 风格/分镜编排方案 + template 相关性判定
    route.json                   # 路线判定（a=合成口播 / b=真人口播），route_select.py 写
    talkinghead.json             # b 路线：素材归一化/静音收紧后的绝对时间轴（ingest_talkinghead.py 写）
    research.json | research.md  # ① 选题/调研产物（可选）
  storage/renders/<pid>/
    props.json                   # ⑥ 渲染输入（camelCase，预混后被改写）
    preview.mp4                  # 前 10 秒预览（--frames 0-299）
    final.mp4                    # 交付成片
    cover.jpg                    # 封面（ffmpeg 取 8% 处帧）
remotion-engine/
  public/voice/projects/<pid>/   # ④ 配音：s01_0.wav... + 预混 track.wav（b 路线为 talk.wav）
  public/video/projects/<pid>/   # b 路线：归一化后的真人口播 talk.mp4
  public/pic/projects/<pid>/     # 图片素材（props 引用相对 public/ 的路径）
  public/bgm/  public/sfx/       # BGM 与音效曲库
  src/gen/<pid>/SceneNN.tsx      # ⑥ 现场编写的动画场景（可选）
```

注意：props 与 BGM/配音/图片里的路径一律**相对 `remotion-engine/public/`**（如 `voice/projects/<pid>/s01_0.wav`、`bgm/warm_piano.mp3`）。

## 2. script.json（文案产物，ScriptDraft）

**开场与片长（硬规则，2026-11-17 修订）**：0–5 秒必须是「数字 → 反差 → 代价」，第 2~3 句就给反差/代价/悬念缺口；
前 5 秒不得出现自我介绍、「本期/今天/大家好」、栏目名。默认 `target_seconds = 60`（常规 45~75，
硬上限 90，超过拆集），台阶数 = `clamp(round(target/15), 3, 5)`，第 10 秒前必须交付第一个完整价值。
**时长只能因为机制讲完而停，不许为卡时长砍解释。** `shots` 不写固定开场白/结束语，不出现「我是阿扎」。

```json
{
  "title": "标题（≤60字，口播标题建议≤24字）",
  "shots": [
    {
      "year": "年代/阶段标签，≤16字，非年代故事留空",
      "label": "本幕小标题，≤40字（建议 4~12 字）",
      "colors": ["#1a1a2e", "#16213e"],
      "lines": [{ "text": "一句台词", "evidence": "n1" }]
    }
  ]
}
```

- `colors`：该镜背景两色（hex `#RRGGBB`），默认浅色纸感（浅底深墨 + 低饱和强调色），贴合该幕情绪；不要默认深底霓虹。
- `lines`：每幕 1~3 句（上限 8）；句长按 `video-script/references/script-rules.md`：20 字软目标、28 字硬上限，20–28 字正常，完整因果优先。
  **`shots` 只是文案/配音单元，不是切镜点**：每个渲染镜覆盖哪些句由 `plan.shots[].lines`
  显式声明（连续、无重叠、全覆盖），见 §6「分镜点」。
- `lines[].evidence`（2026-11-22 起，可选）：research.json 节点 id，句子级事实溯源；
  `facts_audit.py --strict` 校验——数字对不上被引用节点 = `evidence_mismatch`（strict 退出码 1）。
- 幕数只作参考：故事类 `clamp(round(target_seconds / 4), 8, 16)`，科普类按台阶数；**不为凑幕数切碎或强行合并**，
  切点以「一句话/一个因果步骤不被劈开」为准。

### asset.json（真实素材登记表，批次二，2026-11-22 起）

调研证据 → 可渲染素材的桥梁（`backend/tools/fetch_assets.py` 产出/校验）。节点：
`id`（a1…）、`type`（photo|screenshot|quote|clip）、`evidence`（research 节点 id，溯源链）、
`status`（ready|pending——ready 必须有 file，quote 必须有逐字原话）、`file`（相对
`remotion-engine/public/`）、`source_url`/`page_url`/`license`/`creator`/`captured_at`。
消费端：plan.json 的 `shots[].plan.visual` 直接内联 `image`（asset.file）+ `source`
（屏上出处角标文本）+ `author`（引语说话人）——渲染端 DVVisual 的 quote/cutaway 卡
统一带出处角标（check_visual_density V302 拦无出处素材卡；V303 查 30s 真实素材断档）。

### 科普动效风格包（kits，批次四，2026-11-22 起）

`remotion-engine/src/gen/kits/<kit>/`：ai-tech（TerminalWindow/FlowSteps/NodeGraph/StatLine）、
business（LedgerBars/TimelineRail/MoneyFlow/ArchiveCard）。gen 场景优先 import kit 组件搭骨架
（gen_scenes.py agent 提示词硬合同 2b 引导）；kit 只在 plan.template.mode 判定匹配时可用（★规则照旧）。
`dv/visual.tsx` 的 quote/cutaway 素材卡与 kits 的素材呈现语法在两层各司其职（卡=素材上屏，kit=场景动效）。

### research.json（调研证据底座，v2，2026-11-22 起）

文案阶段的必需输入（video-topic 产出，`check_dossier.py` 校验）。节点：`id`（台词 evidence 引用）、
`kind`（number≥3 / case≥1 / quote≥1 / anchor≥1）、`year/title/what/why`、`sources[]`（≥1 条带 url）、
`quote/who`（quote 节点必填，逐字原话）、`assets[]`（素材线索，视频制作阶段消费）、顶层 `as_of`（调研日期）。
权威校验实现：`backend/tools/check_dossier.py`；审计实现：`backend/tools/facts_audit.py`
（k/w 后缀、中文数字、evidence 句级溯源——2026-11-22 v2）。
文案闸门：`review_script.py` 主闸门（≥18/25、无维度≤2、无 high finding、复述测试通过）；
`check_opening/tone/explain/flow` 统一 `--advisory` 只报告；`facts_audit.py --strict` 仍硬拦截。

## 3. line id 与时长/停顿公式

- **line id**：`s{镜号2位}_{句序}`，如 `s01_0`、`s01_1`、`s02_0`（镜号从 01 起、句序从 0 起）。配音文件名 = `<line_id>.wav`。
- **每句时长 durationSec**（三选一）：
  - `tts`/`clone`：`backend/tools/tts_gen.py` 实测输出（clone 为当前默认配音，走 `.env` 的 `TTS_CLONE_VOICE` 或 `--voice clone:<id>`），直接采用；
  - `custom`（自带配音）：整段口播按各幕字数占比分摊 / 分幕音频按句长占比分摊；
  - `none`（无配音）：屏显阅读速度，`max(1.4, 0.35 + 字数/3.6)` 秒。
  - 兜底：缺时长时按 `max(0.8, 字数/4.5)` 估算（中文口播约 4.5 字/秒）。
- **pauseAfter**（句尾停顿，秒，模拟呼吸感；时间轴会再加 **0.12s** 缓冲，末句除外）：

| 句尾 | ？! | … | 。 | ，、； | 数字/% | 其他 |
|---|---|---|---|---|---|---|
| pauseAfter | 0.50 | 0.55 | 0.38 | 0.20 | 0.40 | 0.30 |

> 2026-11 P0+P1：不再所有句都写 0.4（旧值 + 0.45 缓冲会让每句静音约 1.1s，全片近一半在等）。
> `build_props.py` 会按上表自动给 `pauseAfter`；`backend/app/timeline_spec.py` / `timeline.ts` 只负责加 0.12 缓冲。

## 4. props.json（渲染输入，RenderProps，camelCase）

只有这份 JSON 喂给 `npx remotion render --props=`。由 `video-production` 阶段组装。

> 本 schema 是 **DataVideo / TalkVideo** 的 props。**EditorialVideo（杂志编辑风）** 是另一套 props：
> `shots[].asset` 选 12 个素材之一、每镜固定 `durationSec`，见
> `video-production/references/engine-contract.md §3.5` 与 `video-style/references/editorial-motion-library.md`。

```json
{
  "title": "视频标题",
  "route": "a",
  "composition": "DataVideo",
  "kicker": "片头标题上方小字（可省）",
  "titleCard": true,
  "grainOpacity": 0.06,
  "shots": [
    {
      "year": "", "label": "",
      "colors": ["#F2EDE4", "#E6DCCB"],
      "image": "pic/projects/<pid>/01-xxx.jpg",
      "tail": 0.6,
      "durationSec": null,
      "lines": [
        {
          "id": "s01_0", "text": "台词", "durationSec": 2.31,
          "audio": "voice/projects/<pid>/s01_0.wav",
          "pauseAfter": 0.5, "emphasis": ["关键词"]
        }
      ],
      "camera": "push", "camIntensity": 1.0,
      "enterTransition": "dissolve",
      "cameraPerLine": null,
      "grade": { "contrast": 1.05, "saturate": 1.1, "brightness": 1.03, "tintOpacity": 0.2 },
      "overlay": null, "sfxMoment": null, "atmosphere": null, "scene": null,
      "visual": { "kind": "stat", "title": "前三家份额", "value": 90, "unit": "%", "at": 0.12, "dur": 3.2 },
      "surface": "light",
      "grainOpacity": null
    }
  ],
  "header": { "series": "AI 干活", "episode": "EP.09", "tag": "#T3CODE" },
  "chapters": [
    { "name": "遥控器", "start": 0.0, "end": 11.97, "surface": "light" },
    { "name": "代价", "start": 47.218, "end": 54.695, "surface": "dark" }
  ],
  "bgm": { "src": "bgm/warm_piano.mp3", "volume": 0.75, "bpm": 96, "beats": [0.0, 0.63] },
  "look": {
    "preset": "paper", "mode": "light", "bg": "paper",
    "accent": "#C8452D", "palette": ["#F2EDE4", "#E6DCCB"], "ink": "#14110F",
    "vignette": 0.3, "subtitleStyle": "bold",
    "atmosphere": { "kind": "none", "opacity": 0.5 }
  },
  "sfx": true,
  "narrationAudio": { "src": "voice/projects/<pid>/track.wav", "volume": 1.0 },
  "safeScale": 0.8,
  "sceneStarts": [2.18, 9.82]
}
```

### 安全画幅（safeScale，2026-11 新增 · **抖音竖屏默认 0.8**）

抖音等平台全屏播放 9:16 视频时会按 **cover** 放大，左右各裁掉约 13%（1080 宽约 139px/侧），贴边内容会被切。
`props.safeScale`（0.6~1，缺省 1 = 旧行为）把整镜内容（背景/图形/字幕/镜标签/片头）缩到中央，外圈铺同色系渐变：
被平台裁掉的正好是边框，内容不丢。**默认预设取 0.8**（内容安全区 x 185~895 / y 300~1460），运镜 `camIntensity ≤1.1`。

来源优先级：`build_config.json` 的 `safe_scale` → `plan.json` 顶层 `safeScale` → 1。
`build_props.py` 写入 `props.safeScale`；引擎侧见 `src/dv/DataVideo.tsx`。完整预设见 `platform-presets.md`。

### 枚举与取值范围（模型输出必须清洗到这些值内）

| 字段 | 允许值 |
|---|---|
| `camera`（11 种） | push 缓推/强调、pull 缓拉/抽离、pan_left、pan_right 横摇/并列、tilt_up、tilt_down 上下摇/压迫、diag_in、diag_out 斜推/动感、dolly_zoom 滑动变焦/眩晕、handheld 手持/纪实、still 静止/沉重 |
| `camIntensity` | 0.6~1.6（平静 0.8~1.0、紧张 1.1~1.3、高潮 1.3~1.6）；**safeScale<1 时 ≤1.1**（平台安全画幅，缩放会把贴边内容推出去） |
| `enterTransition`（7 种） | dissolve 柔和(默认/首镜)、whip 甩镜/情绪突变、zoom 变焦/悬念、flash 闪白/爆点、cut 硬切/冷峻、glitch 故障/崩溃反转、slide 推移/章节 |
| `grade` | contrast 0.9~1.25、saturate 0.7~1.4、brightness 0.9~1.1、tintOpacity 0~0.4（低谷 saturate 低 tint 高，高潮反之） |
| `overlay.kind`（6 种） | counter 数字(配 value/label/unit)、typewriter 打字机(≤18字)、chat 气泡(side/name/text)、stat 状态条(label/from/to/unit)、toast 告警(tone: error\|info\|success)、terminal 终端(≤4行)；全片 20%~40% 镜头有即可，相邻镜不重复 |
| `sfxMoment`（≤3 次/片） | impact 重锤/爆点、riser 上扬/蓄力、whoosh 呼啸/速度感 |
| `atmosphere.kind`（5 种） | none(默认)、stars、rain、dust、embers；**from_scratch 禁用 stars** |
| `visual.kind`（6 种） | stat 数字、compare 对比条、chart 条形图、keyword 关键词、quote 引语、cutaway 图卡；`items` 用 `"标签\|数值"`，`at` 0~1，`dur` 秒 |
| `visual`（P2 扩展） | `layout: card\|poster\|stack`；`render: gen:<pid>:cardNN`（自定义卡组件）；`style{placement,x,y,width,minWidth,maxWidth,align,fontScale,radius,padding,bg,ink,sub,border,borderLeft,enter,maxItems}`；不写则旧行为不变 |
| `scene.kind` | `null` 或 `gen:<pid>:<NN>`（from_scratch 禁止其他；有真实图片的镜 scene 让位给 image） |
| `grainOpacity` | 0~0.12（纪实/回忆 0.08~0.12，干净现代 0.03~0.05；全片顶层统一） |
| `look.preset` | paper 暖白纸感(默认)、editorial 编辑衬线、cinema 电影暗调、graphic 海报图形、dark 深色 |
| `look`（P2） | `palette` 作为 paper 底色真实生效；`typography{display,body,mono}` 覆盖片头/字幕/卡片字体；`ink` 同时用于字幕与卡片 |
| `motionPulse`（P2） | `false`=关闭引擎每 5 秒推近脉冲，镜头内变化交给 gen 场景/visual；缺省 true |
| `emphasis` | 每句 0~3 个，必须是该句台词的**连续子串**（数字/引语优先），渲染端金色高亮 |

硬规则：ink 与背景对比度 ≥4.5:1；accent 低饱和印刷感（禁荧光青/霓虹紫）；相邻镜不用相同强转场、运镜不全同；第一镜转场固定 dissolve。

### 路线戳与两种 props 形状（2026-11 新增）

`route_select.py` 写 `backend/storage/projects/<pid>/route.json`（唯一开关），props 顶层再盖两个戳：
`route: "a"|"b"`、`composition: "DataVideo"|"TalkVideo"`。`render_video.py --comp auto` 以 props 戳优先，
其次 route.json，最后回落 `DataVideo`。老项目无戳 = A 路线，行为不变。

**B 路线 props（`composition: "TalkVideo"`，由 `build_talk_props.py` 生成）**：

```json
{
  "kind": "talk", "route": "b", "composition": "TalkVideo",
  "title": "标题", "kicker": "小字", "titleCard": true,
  "durationSec": 62.3,
  "video": { "src": "video/projects/<pid>/talk.mp4", "fit": "cover|blur", "startSec": 0, "muted": true },
  "narrationAudio": { "src": "voice/projects/<pid>/talk.wav", "volume": 1.0 },
  "lines": [{ "id": "s01_0", "text": "台词", "start": 0.3, "durationSec": 2.2, "emphasis": ["关键词"] }],
  "chapters": [{ "shot": 1, "label": "开场", "year": "", "start": 0, "end": 9.8 }],
  "cards": [{ "kind": "stat", "start": 1.2, "end": 4.4, "title": "份额", "value": 90, "unit": "%",
              "items": null, "from": null, "to": null }],
  "look": { "mode": "dark", "bg": "dark", "accent": "#FFD166", "subtitleStyle": "bold" },
  "safeScale": 0.8, "grainOpacity": 0.045,
  "bgm": { "src": "bgm/fluxxwave.mp3", "volume": 0.42, "bpm": 101.3, "beats": [0.0, 0.59] },
  "sfx": true
}
```

- `lines[].start` 是**全片绝对秒**（不是镜内相对），字幕窗口 = `[start, start+durationSec]`，构建时已保证不重叠。
- `chapters` 由 script 幕分组，`cards` 由 `plan.shots[].visual`（或旧 `overlay`）映射；同一时刻只留一张卡。
- 视频层 `muted: true` + 整轨旁白：不要同时保留素材原声，否则双声。
- `TalkVideo` 内部画面事件：4.5 秒推近脉冲 + 章节推进 + 卡片 + 章标；不依赖剪辑。

### 系列 HUD 与章节配色（2026-11 新增）

`plan.json` 顶层两个可选字段（不写 = 旧项目零变化）：

```json
{
  "header": { "series": "AI 干活", "episode": "EP.09", "tag": "#T3CODE" },
  "chapters": [
    { "name": "遥控器", "shots": [1, 2], "surface": "light" },
    { "name": "代价", "shots": [8], "surface": "dark" }
  ],
  "surfaceSequence": ["light", "light", "dark", "dark", "light"]
}
```

- `chapters[].shots` 用 1 基镜号（也支持 `from`/`to`）；`surface` 缺省按 `surfaceSequence` 轮换。
- `build_props.py` 会算章节绝对时间（吸附拍后）、逐镜写 `props.shots[].surface`，并把暗场镜的
  `colors` 压到暗底；没被章节覆盖的镜归到前一章。
- 引擎侧 `DVHud` 画：左上 `series` + `episode`、右上 `当前章 / 总章数 + 章名 + tag`、顶部章节刻度进度条；
  暗场章节 HUD/字幕自动切白字，并给场景加 0.28 暗罩（不改场景源码）。
- 现有闸门：`check_visual_density.py` 的 `purpose` 校验与句级覆盖会读 `plan.shots[].purpose` / `visual`，
  HUD/章节不影响文案闸门。

## 5. 时间轴常量（timeline.ts ⇄ timeline_spec.py 强制同步）

`remotion-engine/src/dv/timeline.ts` 与 `backend/app/timeline_spec.py` 的预混音数学逐帧对齐：
`FPS=30`，`INTRO_FRAMES=48`(1.6s)，`TRACK_LEAD=0.45`，`TRACK_TAIL=0.4`，`TRACK_GAP=0.22`，
`TRACK_PAUSE_BONUS=0.12`，转场重叠帧 `{whip:11, zoom:13, flash:7, cut:3, glitch:10, slide:12, dissolve:16}`。

**offset 也必须落在拍网格上**：`titleCard=false → offset=0`；否则 `offset = snap(max(2.0, (INTRO_FRAMES-15)/30), beats, 0.45)`。
110 BPM 时是 2.182s（旧逻辑取 2.0 会让所有切点整体偏 0.18s，BGM 重音再按绝对拍域吸附就晚了）。
`build_props.py` 的切点算法必须与 `timeline.ts` / `timeline_spec.py` 完全一致：
“保底（不侵入上一镜）→ 吸附 → 若吸附后仍低于保底，取保底之后的下一拍”。

**这三处（timeline.ts / voice.py / build_props.py）任何一边改动必须同步另外两处**（预混整轨 `track.wav` 按同一套常量布局，否则人声、字幕、BGM 三轨漂移）。整轨预混由 `backend/tools/premix_track.py` 完成，它调用 voice.py，不复制数学。

时长估算：成片总秒 ≈ `offset(0 或 ≥2.0，按拍吸附) + Σ(每镜: 0.45 + Σ(句时长+句停顿+0.12) + tail 默认 0.4) + 1.0`，preview 用 `--frames 0-299`（前 10 秒）。

## 6. plan.json（风格/分镜方案 + 模板判定落库）

```json
{
  "template": { "mode": "from_scratch|reuse", "reason": "≤60字", "reusable": ["通用运镜词表"] },
  "firstFrameEvent": "可选：一句话描述首帧画的是什么关系（科普/讲解类必填）",
  "look": { "...同 props.look..." },
  "safeScale": 0.8,
  "kicker": "...", "pacing": "节奏曲线一句话",
  "shots": [
    { "hash": "可选，缓存用", "lines": ["s01_0", "s01_1"],
      "plan": { "camera": "push", "intensity": 1.0, "transition": "dissolve",
      "grade": {...}, "grain": 0.06, "overlay": null, "sfxMoment": null, "atmosphere": null,
      "emphasis": ["关键词"], "layout": "statement", "align": "left", "textStyle": "display" } }
  ]
}
```

props 可含 `sceneStarts`（各镜全局起点秒，已吸附拍上；build 工具写入，qa_report/卡点对齐消费）。
组装 props 时先按 `plan.shots[i].lines` 展开本镜台词（缺 `lines` 直接报错，见 §6），再把 `plan.shots[i].plan` 映射进 `RenderShot`（`intensity→camIntensity`、`transition→enterTransition`、`grain→顶层 grainOpacity 平均值`），并过滤 `emphasis` 为该句台词子串。
**`plan.safeScale` 默认 0.8**（抖音竖屏安全画幅，见 §4 与 `platform-presets.md`）；`camIntensity` 同步 ≤1.1。

### 分镜点（2026-11 定稿：唯一入口）

**切镜点只由 `plan.shots` 决定，代码不再按 script 的幕自动切镜**——旧「一幕一刀」入口、
`cut` 开关、按秒数/句数判切镜的 V102/V103 与幕数闸门（`check_explain` 的 `shot_count`）全部删除。
按幕机械切会把一句完整解释劈到两镜，切点两侧语意断裂。

- **`plan.shots[i].lines`**：本镜覆盖的台词 id 数组，必须按播放顺序**连续、无重叠、无遗漏**
  覆盖 script 的全部台词。切镜点 = 每个 plan 镜头的起点。
- 一镜可跨多幕、1~8+ 句：把多幕的台词 id 连着写进同一镜即可；镜头属性
  （`camera/scene/visual/label/colors`）取该镜第一句所属的幕（锚点幕）。
- 配音 id 仍是 `s{幕号}_{句号}`，并镜不触发重新配音。
- 缺 `lines` / 有缝 / 重叠 / 漏句 → `build_props` 与 `check_visual_density` 都直接报输入错误，
  **不会静默回退成按幕切**；无 plan 的纯渲染才用 `script_spans` 做 1:1 兜底（不是切镜策略）。
- 章节与 BGM 事件里的 `shot` 号都是**渲染镜号**（`plan.shots` 下标 1 基），不是 script 幕号。
- 长镜仍要保证镜内推进：`cameraPerLine` 运镜、`visual` 卡、gen 场景节拍或 `motionPulse`；
  一镜到底且画面不动按 V106/V101 拦（无画面载体，与切点无关）。
- 旧项目迁移：`python -X utf8 backend/tools/migrate_plan_lines.py --apply`（按原 1:1 切点补 `lines`）。

### 镜内元素（timeline）纪律（2026-12-03 起，硬规则）

> 事故：ai-skill-07ca92 v2 的 shot3 用 `timeline` mask 把字幕「装一次，以后都按你的标准」又写了一遍，
> 压在中场卡片上、被裁成半句，既重叠又像字幕重复。根因：把 timeline 当成“第二套字幕”用。

- `plan.shots[].plan.timeline` 只承载**字幕之外**的内容：数字滚动（count）、图示路径（path）、
  标签/编号、非文字图示；**禁止复述台词字幕**（`mask/cascade` 的 `text/words/lines` 与字幕重合 → V111）。
- 文字类元素必须给 `y`，并避开字幕带（y>1400）与卡片区；常驻时间 ≤ 镜长 60%，不要全程压在画面上。
- 一镜要“动”，优先用 gen 场景的 p 驱动动画或非文字原语（`path/count/depth/parallax`）；
  靠重复文字条“制造动效”直接判不合格。
- 确定性测量：`check_visual_density.py` 的 **V111**（strict 时是 error）；长镜（≥8s）既无 gen 场景、
  也无 timeline 时由 **V112** 提示「只靠一张卡撑着、画面会停」。

## 7. 交付与验收基线

- 成片：`backend/storage/renders/<pid>/final.mp4`（1080×1920@30fps，h264，默认带 `safeScale: 0.8` 安全画幅）。
- 先渲 `preview.mp4`（前 10 秒）过目，确认后才渲整片。
- 渲完自查：字幕无出框/重叠/过小；年份文案正确；切镜卡拍（±1~2 帧）；人声与字幕同步（≤2 帧）。
- **平台裁切模拟**：`crop=802:1920:139:0` 抽帧，确认片头/字幕/数字/印章无切字（抖音 20:9 机型/预览页会裁掉左右约 139px/侧）。
- **事实审计（硬闸门，无人值守流水线强制）**：`tools/facts_audit.py` 重算 script.json 数字 ↔ research.json 来源，unverifiable>0 不过关（daily 流水线自动派返修会话，最多 `DAILY_FACTS_RETRIES=3` 次）。交互式制作也建议渲 final 前跑一次。
- **视觉自查（建议级，不拦截交付）**：`tools/acceptance_frames.py` 有界抽帧 ≤6 张（540×960，前 2 张镜内帧带抖音裁切模拟版），agent 会话内 Read 一次判定并落 `acceptance.json`；结果只记录/提醒，不卡交付。

## 8. 验收与回流产物 schema

**research.json**（事实底座，`backend/storage/projects/<pid>/`；选题/文案阶段产物）：

```json
{"topic": "主题",
 "nodes": [{"year": "年份/时期", "title": "谁、做了什么", "what": "具体经过",
            "why": "为什么重要", "sources": [{"title": "来源标题", "url": "来源链接"}]}]}
```

**facts_audit.json**（`tools/facts_audit.py` 产出；daily 闸门按当前 script+research **重算**，手改快照无效）：

```json
{"generated_at": "...", "script_hash": "sha1(script.json 原始字节)",
 "research_topic": "...",
 "items": [{"line_id": "s01_0", "text": "台词前 40 字", "value": "1.08%",
            "status": "verified|unverifiable", "source_url": "..."}],
 "summary": {"total": 0, "verified": 0, "unverifiable": 0}}
```

**acceptance.json**（`backend/storage/renders/<pid>/`；agent 视觉自查落盘，建议级）：

```json
{"verdict": "pass|warn|fail",
 "frames": [{"file": ".../acceptance/f01.jpg", "t": 1.1, "kind": "title|shot|end",
             "crop_file": "（可选）裁切模拟版路径", "ok": true, "issues": []}],
 "notes": "...", "video_size": 0, "duration_seconds": 0}
```

**publish_log.json**（发布台账，`backend/storage/`；与 `tools/publish_log.py` CLI 共用）：

```json
{"entries": [{"id": "hex8", "pid": "...", "platform": "douyin", "url": "", "title": "",
              "note": "", "task_id": "发布中心任务 id（自动登记去重键）",
              "published_at": "...",
              "stats": [{"at": "...", "plays": 0, "likes": 0, "collects": 0,
                         "comments": 0, "shares": 0, "source": "creator|manual"}]}]}
```

自动回流：发布中心任务发布成功 → 自动登记（`publish_stats.register_published`）；
每日一次 / `POST /api/publish/stats/sync` / `tools/publish_log.py sync` →
创作者中心「内容管理」页抓表现数据按标题回填（同一台账条目一天最多一条）。

## 7. 视频格式（Format v1）

**格式的唯一事实源**：`../video-script/references/format-v1.md`（七件套、禁用项、90 秒配比、版本演进）。
**机器闸门**：`backend/tools/format_lint.py`（`--stage script` / `--stage props`，只警告不阻断）。
**视觉配方**：`../video-style/references/screen-proof.md`（实屏证据风格）。

本文件不重复格式阈值；三处互相引用，改规则先改 format-v1.md，再同步闸门，其它文档不动。
