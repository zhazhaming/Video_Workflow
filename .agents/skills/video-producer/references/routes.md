# 双路线：A 合成口播 / B 真人口播（2026-11 起）

一条片子只走一条路线。路线决定 **props 形状** 与 **合成 id**，不是"风格选项"。
开关只有一个：`backend/storage/projects/<pid>/route.json`。

> 另有 **C 包装素材库**（Editorial 12 素材）和 **`ExplainVideo` 参考实现**，两者都**不是路线**、不参与 route.json：
> C 只做封面/章节/收尾；解释型证据能力已通过 A/B 共用的 `visual.kind` 证据卡复用。
> 配方见 `../../video-style/references/explainer-recipes.md`，路线适配见 `../../video-production/references/explainer-route.md`。

## 1. 怎么选

| 事实 | 路线 | 合成 | 时间轴来源 |
|---|---|---|---|
| 只有 `script.json`（没有真人素材） | **A** 合成口播 | `DataVideo` | TTS 实测时长 |
| 有 `talkinghead.json` + 视频/音频已落 public | **B** 真人口播 | `TalkVideo` | 真实音频（ASR/静音分区对齐） |
| 有 `source/` 素材但没 ingest | **B（pending）** | `TalkVideo` | 先跑 ingest |

自动判定命令（agent 每片开头跑一次，结论落盘）：

```bash
python -X utf8 backend/tools/route_select.py --project <pid>
python -X utf8 backend/tools/route_select.py --project <pid> --route b --style podcast
python -X utf8 backend/tools/route_select.py --list        # 看路线与风格
```

`route.json`（唯一开关，不许手写绕过判定）：

```json
{
  "route": "b",
  "style": "studio",
  "composition": "TalkVideo",
  "build": "backend/tools/build_talk_props.py",
  "fit": "cover",
  "source": "video/projects/<pid>/talk.mp4",
  "reason": "检测到 talkinghead.json 且素材文件齐备，自动选择真人口播",
  "pending": null
}
```

- `render_video.py --comp auto` 先读 props 的 `composition` 戳，再读 route.json，最后回落 `DataVideo`。
- `build_props.py` 遇到 route=b 会**拒绝执行**并给出正确命令；`build_talk_props.py` 遇到 route=a 同理。
- 老项目没有 route.json = A 路线，行为与历史完全一致。

## 2. 风格预设（只改 look/构图，不改流程）

| 路线 | style | 说明 |
|---|---|---|
| A | `paper-clean`（默认） | 纸感浅色知识流 |
| A | `dark-data` | 深色数据流，适合 AI/科技 |
| A | `editorial` | 杂志拼贴，pill 字幕 |
| B | `studio`（默认） | 棚拍满屏裁切，深色包装 |
| B | `podcast` | 模糊补边 + pill 字幕，横屏素材首选 |
| B | `paper-talk` | 浅色叠层，纸感讲解 |

风格只提供缺省值：`plan.json.look` 里显式写的字段优先。

## 3. A 路线：合成口播

```bash
# 文案 → 配音 → props → 预混 → 渲染
python -X utf8 backend/tools/check_opening.py --script backend/storage/projects/<pid>/script.json
python -X utf8 backend/tools/check_tone.py --script ... --strict
python -X utf8 backend/tools/check_explain.py --script ... --target-seconds 60
python -X utf8 backend/tools/check_visual_density.py --script ...        # 画面密度（句级覆盖 + 画面类型多样性，不按秒数强制切镜）
python -X utf8 backend/tools/tts_gen.py --pid <pid> --script ...
python -X utf8 backend/tools/build_props.py --project <pid>
python -X utf8 backend/tools/premix_track.py --pid <pid> --props ...
python -X utf8 backend/tools/render_video.py --comp auto --props ... --out ...
```

**画面事件（硬规则）**：`plan.json` 每镜必须有句级画面目标（`visual` 或 `scene`/`overlay`；优先 `visual`），渲染端在镜内定时弹出数据卡：

```json
{"visual": {"kind": "stat", "title": "前三家份额", "value": 90, "unit": "%", "at": 0.1, "dur": 3.2}}
{"visual": {"kind": "compare", "title": "成本对比", "items": ["别人|100", "它|48"]}}
{"visual": {"kind": "chart", "title": "交付周期", "items": ["它|9", "同行|6"]}}
{"visual": {"kind": "keyword", "title": "拆工序", "items": ["拆开", "并行", "外包"]}}
```

- `kind`：`stat | compare | chart | keyword | quote | cutaway`；`items` 用 `标签|数值`。
- **卡片文案不要和字幕整句重复**：卡片只放数字/对比/关键词（`quote` 仅用于独立金句，且该句不要在字幕里再出现一次）。
- `at` 是镜内 0~1 位置（默认 0.12），`dur` 默认 `min(4.2, 镜长×0.55)`。
- 有 `scene`（gen 场景）或旧 `overlay` 的镜头也算有画面载体，但 **连续 3 镜同类型** 会告警。
- 渲染端另有 5 秒一次的推近脉冲：即使卡片没排满，画面也不会一直静止。
- **句级覆盖（硬闸门）**：每条字幕必须有画面目标；`purpose` 必须与控件匹配
  （`real-comparison` 只能配 compare，`ordered-process` 不能配 quote/keyword）；
  `visual.at` 太靠后（开口后 >max(0.75s, 首句 20%)）算主体晚入场，`--strict` 直接失败。
- 闸门：**分镜点只由 `plan.shots[].lines` 声明**（旧按幕自动切、V102/V103 时长线已删除；切点由 agent 按语意定）；
  前 3 镜无数字型画面警告；密度 <9 次/分钟警告；
  `--strict` 把「缺 visual / 晚入场 / 缺句级目标」升级为失败（建议交付前用）。

**系列 HUD + 章节配色（可选，建议系列号用）**：

```json
{
  "header": {"series": "AI 干活", "episode": "EP.09", "tag": "#T3CODE"},
  "chapters": [
    {"name": "遥控器", "shots": [1, 2], "surface": "light"},
    {"name": "代价", "shots": [8], "surface": "dark"}
  ],
  "surfaceSequence": ["light", "light", "dark", "light"]
}
```

`build_props.py` 会算章节时间、逐镜写 `surface`，暗场镜自动压暗 + 字幕/HUD 白字；
HUD 画栏目/集数、章名与章节进度。不写这两个字段 = 旧项目完全不变。

## 4. B 路线：真人口播（自动包装）

```bash
# ① 素材 → 竖屏归一化 + 静音收紧 + 逐句时间轴
python -X utf8 backend/tools/ingest_talkinghead.py --project <pid> --video D:\clips\talk.mp4 --tighten
#    有 Whisper/WhisperX 转写时（推荐，字幕更准）：
python -X utf8 backend/tools/ingest_talkinghead.py --project <pid> --video ... --transcript asr.json
# ② props（字幕/章标/数据卡/BGM）
python -X utf8 backend/tools/build_talk_props.py --project <pid> --bgm bgm/fluxxwave.mp3 --volume 0.42
# ③ 渲染（comp 自动 = TalkVideo）
python -X utf8 backend/tools/render_video.py --comp auto --props backend/storage/renders/<pid>/props.json --out backend/storage/renders/<pid>/preview.mp4 --frames 0-299
```

`ingest_talkinghead.py` 做的事：

1. **归一化**：1080×1920 / 30fps。竖屏 `cover` 满屏裁切；横屏默认 `blur`（上下模糊补边，不裁脸），`--fit cover|blur` 可改。
2. **收紧**（`--tighten`，默认关）：`silencedetect` 找停顿 → 保留段重编码，视频/音频同刀口，不会音画不同步。
3. **对齐**：有 `--transcript` 用 segments 文本匹配；没有则按「语音区间 + 字数占比」估算（能看，但不如 ASR）。
4. **音轨**：抽 48k 单声道并 `loudnorm -14 LUFS`，作为整轨旁白；视频层静音，避免双声。
5. **落盘** `talkinghead.json`：`video/audio/duration/fit/lines[]`（绝对秒）/`tighten`/`asr`。

`build_talk_props.py` 产出：

- `lines`：绝对秒 + 时长，字幕不重叠（下一句开始前自动截断）；
- `chapters`：按 script 幕分组，换章给章标（也是一次画面事件）；
- `cards`：`plan.shots[].visual` / 旧 `overlay` → 定时卡片，压在人物下方、字幕上方；
- `bgm`：`--bgm` 或 `build_config.json` 的 `bgm_out`（文件必须存在）；
- `titleCard`：**默认关闭**（真人一开口就是画面，1.4s 标题卡会挡开场钩子）；要栏目感时加 `--title-card`。

`TalkVideo` 的画面事件：4.5 秒一次推近脉冲 + 章节推进 + 卡片 + 换章章标。口播**不靠剪辑**制造节奏，
所以素材本身要有信息量；提词器稿仍然按 `video-script` 的开场公式写。

## 5. 口播录制要求（决定 B 路线上限）

- **一镜到底**，不要分镜录；口误后停 1 秒再说，`--tighten` 会吃掉停顿。
- 手机竖屏 1080×1920 最好；横屏也能用（`blur` 补边），但人物别贴边。
- 环境底噪尽量低；`silencedetect` 默认 -35dB/0.35s，嘈杂环境调 `--silence-db -30`。
- 语速 4.5~5.5 字/秒；每 15 秒要有一个"可看的证据"（数据/截图/对比），否则纯人像会掉。
- 录音时不要放 BGM（后期统一混），否则静音检测会失效。

## 6. 常见坑

| 现象 | 原因 | 处理 |
|---|---|---|
| 渲染报 composition 找不到 | `--comp` 还是 `DataVideo` | 用 `--comp auto`，或确认 props.composition |
| 字幕整体偏早/偏晚 | 没有转写，按字数占比估算 | 加 `--transcript`（faster-whisper 输出即可） |
| 音画不同步 | 只裁了视频没裁音频 | 用 `--tighten`，别用外部工具单独剪 |
| 口播画面糊 | 横屏素材用了 `cover` | 改 `--fit blur` / `--style podcast` |
| 卡片压脸 | 人物构图偏下 | 调 `visual.at` / 换 `side`，或减少卡片 |
| B 路线字幕被安全区裁 | `safeScale` 缺失 | `plan.json.safeScale: 0.8`（默认） |

## 7. 无人值守例外（与 gen 场景的关系）

夜间 `daily` 批次默认**不写 gen 场景**（`backend/app/services/daily.py` 的任务书第 5 条）：
无人值守时 agent 超时/改坏共享文件的风险高于收益，画面用图片/渐变/内置版式。
交互式六步流程与 skill 制作默认**应该写** gen 场景（这是去模板化的主要手段）。
两者不矛盾：无人值守是可靠性例外，不是“gen 场景不推荐”。
