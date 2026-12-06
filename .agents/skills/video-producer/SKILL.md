---
name: video-producer
description: 竖屏短视频制作总入口与流程规范（内容选题→视频文案→BGM→配音→视频风格→视频内容）。凡用户要做视频、出片、短视频口播稿、AI 生成视频，或提到选题/文案/脚本/配音/BGM/背景音乐/视频风格/渲染/成片任一环节时，必须先读本 skill 建立全局约定（pid、目录契约、产物 schema、模板相关性规则），再进入对应阶段 skill。含 A/B 口播路线与 C 杂志编辑风（12 个逐镜动效素材）。
---

# video-producer：视频制作流程总规范

本工作区的视频由 **AI agent 主导编排**：创作判断（选题、写稿、选曲决策、风格设计、分镜编排）由你直接完成，方法论与规范从本 skill 家族的知识库中读取；确定性执行（TTS、混音、渲染、搜索、节拍分析）调用 `backend/tools/` 下的 CLI 工具，不复制其内部逻辑。FastAPI 旧流程（六步门禁向导）保留可用但不再是主路径，见 `references/legacy-backend.md`。

## 六阶段流水线

| # | 阶段 | Skill | 产物 | 依赖的 CLI 工具 |
|---|---|---|---|---|
| 1 | 内容选题 | `video-topic` | `backend/storage/projects/<pid>/meta.json`（+ 可选 research.json） | WebSearch 或后端热点雷达 |
| 2 | 视频文案 | `video-script` | `backend/storage/projects/<pid>/script.json` | — |
| 3 | BGM | `video-bgm` | `public/bgm/<name>.mp3` + bpm/beats | `tools/gen_event_bgm.py`、`tools/beat_analyze.py` |
| 4 | 配音 | `video-voiceover` | `public/voice/projects/<pid>/s01_0.wav...` | `backend/tools/tts_gen.py` |
| 5 | 视频风格 | `video-style` | `backend/storage/projects/<pid>/plan.json` | — |
| 6 | 视频内容 | `video-production` | `backend/storage/renders/<pid>/final.mp4`（+ `facts_audit.json` 事实审计 / `acceptance.json` 视觉自查） | `tools/tts_gen.py`、`tools/premix_track.py`、`tools/render_video.py`、`tools/facts_audit.py`、`tools/acceptance_frames.py` |


### 2.5~5.5 新增的确定性步骤（2026-12 起，走 `pipeline_run.py` 自动跑）

| 步骤 | 工具 | 作用 |
|---|---|---|
| 2.3 文案打分 | `copy_score.py` | 0~100 七维打分；及格线 69（10 样本均值 80.8−1σ） |
| 2.4 三版择优 | `pick_best_script.py` | 同题 3 版盲评选 1 版 |
| 2.6 文案闸门 | `check_copy_rules.py` | 开场承诺 / 术语翻译 / 结尾可带走（P0 拦） |
| 2.7 单句时长 | `check_sentence_length.py` | >6s 或 >28 字 = P0 |
| 4.5 分镜重排 | `recut_plan.py` | 语义优先切镜（只在句末切，不切碎） |
| 4.6 切镜语义 | `check_shot_boundary.py` | 切在句中 = P0；断链/电报体 = P1 |
| 5.1 分镜底稿 | `plan_from_script.py` | 没人工分镜时自动生成合格分镜 |
| 5.2 镜内编排 | `gen_timeline.py` | 每镜 2~3 个元素，均匀铺开 |
| 5.3 场景生成 | `gen_scenes_auto.py` | 按台词类型套模板（数字/对比/流程/清单/关键词） |

> 这些步骤已接进 `backend/tools/pipeline_run.py` 的对应阶段；**不要绕过流水线手工拼**，
> 否则闸门不会跑（这正是"改动没生效"的常见原因）。

**阶段顺序即数据依赖**：文案定字数与幕数 → 配音定每句实测时长 → BGM 节拍与配音时长是风格/分镜的输入（切镜卡拍、幕长规划）→ 制作阶段组装全部产物。用户跳阶段（如只要文案）没问题，但要做完整视频时按此顺序推进，每阶段产物落盘后再进下一阶段。注意：需要事件级卡点时，BGM 生成分两步——先填节拍网格组 props 算出分镜时间轴，再按事件时刻生成（`video-bgm` 有完整流程）。

### 脚本修改后的失效规则

通过项目编辑器或 `/api/projects/<pid>/script` 修改脚本后，系统按脚本指纹使旧的导演方案、分镜、审查、时长、提示词和 props 失效，并重置文案之后的确认门；已有 `preview.mp4` 与 `final.mp4` 会保留，作为历史结果供对照。重新出片前必须让流水线重建受影响产物，不能把旧成片当成当前脚本的结果。

## 全局约定

1. **pid**：项目标识，小写字母数字短横线（如 `sky-blue-2026`）或 12 位 hex。每个视频一个 pid，全程不变。
2. **目录契约**（读写都在仓库根 `D:\Work\video-workflow` 下）：
   - 项目产物：`backend/storage/projects/<pid>/`（`script.json`、`plan.json`、`research.json` 等）
   - 配音：`remotion-engine/public/voice/projects/<pid>/s01_0.wav`...（预混整轨 `track.wav`）
   - 图片：`remotion-engine/public/pic/projects/<pid>/`（props 里引用相对 `public/` 的路径）
   - BGM/SFX 曲库：`remotion-engine/public/bgm/`、`public/sfx/`
   - 成片：`backend/storage/renders/<pid>/`（`props.json`、`preview.mp4`、`final.mp4`、`cover.jpg`）
   详细 schema 见 `references/pipeline-contracts.md`——**写任何产物 JSON 前必读**。
3. **Windows 环境**：Python 用 `python`（在 `backend/` 下跑工具，依赖已装）；仓库内 Node 命令在 `remotion-engine/` 下跑 `npx`。
4. **默认出片预设（抖音竖屏安全画幅，必须默认带上）**：`plan.json` 写 `safeScale: 0.8`，`build_config.json` 写
   `safe_scale: 0.8`；内容落在 x 185~895 / y 300~1460；运镜幅度 ≤1.1；验收按 802×1920 模拟平台裁切抽帧。
   原因：抖音 20:9 机型/预览页 cover 铺满会裁掉左右各 ≈13%。完整预设见
   `references/platform-presets.md`（换平台公式、UI 避让区、9:20 备选都在这）。

## ★ 先判格式（2026-12 起，先于路线）

做任何片子先判 **format**，再选路线。**只有两条路线：A `DataVideo`（合成口播）和 B `TalkVideo`（真人口播）。**
C（Editorial 包装素材）和 `ExplainVideo`（解释型参考实现）**都不是路线**，不参与 `route_select`。

| format | 触发 | 主画面 | 路线 |
|---|---|---|---|
| `talking-head` 口播 | 有真人/原声，讲工具、经验、教程 | 真人窗口 + 屏幕录制/实物/截图 + 完整句字幕 + 数据卡 | **B `TalkVideo`** |
| `explainer` 科普/机制 | 无真人或只有配音，要讲清一个机制 | 机制图/剖面/对比/实测/录屏 + 完整句字幕 | **A `DataVideo`**（+gen 场景）；有真人时用 B |

**红线**：
- **C 只做品牌/封面/章节包装，不整片做科普/教程**。整片 24 镜同一张底图 + 大词 = motion poster，不是讲解。
- 科普/教程每 15 秒至少 1 个**真实画面**（录屏/实物/截图/图表/实验），不能连续 2 镜只有排版字。
- 有旁白就必须有**完整句字幕**；不能用关键词替代整句。
- `number` 必须承载真实指标并带单位；页码放 `caption`。`kicker` 写内容标签，不写“结果/承诺/代价”等脚本结构词。
- 解释型镜头配方（先证据后动效）：`../video-style/references/explainer-recipes.md`；样片与前后对比：`motion-lab/adu-analysis/`。
- 反例拆解与沉淀复盘：`motion-lab/adu-analysis/REPORT.md`、`motion-lab/adu-analysis/RETRO.md`（用 C 整片做讲解 → 24 镜同一张底图 + 无完整字幕，播放/可信度双输）。

## ★ 两条路线（A 合成口播 / B 真人口播）

每条片子先定路线，再进制作；判定结论必须落 `backend/storage/projects/<pid>/route.json`，不许静默切。

| 路线 | 触发事实 | 合成 | 制作入口 |
|---|---|---|---|
| **A 合成口播**（默认） | 只有 script.json，没有真人素材 | `DataVideo` | `build_props.py` |
| **B 真人口播** | `talkinghead.json` + 素材已落 public | `TalkVideo` | `build_talk_props.py` |

> C 的 12 个 Editorial 素材是**包装素材库**，可选地用在 A/B 的封面/章节/收尾（当前用 `EditorialVideo` 参考渲染）；
> `ExplainVideo` 是解释型证据的**参考实现**，能力已通过 A/B 共用的 `visual.kind` 证据卡复用，不单独成路线。

```bash
python -X utf8 backend/tools/route_select.py --project <pid>      # A/B 自动判定并写 route.json
```

- 渲染统一用 `--comp auto`（按 props/route.json 自动选合成），不要手写 `--comp DataVideo`。
- A 路线每镜必须有句级画面目标（`visual` 的 7 种 kind / gen scene / overlay 任一，优先 `visual`），并过 `check_visual_density.py`（句级覆盖 + 类型多样性；不按秒数强制切镜）。
- B 路线先 `ingest_talkinghead.py`（归一化/静音收紧/对齐）再 build；口播素材要一镜到底。
- C 路线：`editorial.json` 每镜用 `asset` 从 12 个素材里选一个 → `build_editorial_props.py` → `render_video.py --comp auto`；清单见 `../video-style/references/editorial-motion-library.md`。
  不确定选哪个先跑 `python -X utf8 backend/tools/motion_library.py --suggest "<自然语言>"`（`--brief` 全表、`--preview <id>` 看效果）。
- 解释型证据参考实现（`ExplainVideo`，非路线）：配方已沉淀在
  `../video-style/references/explainer-recipes.md`，正式复用前先按 `../video-production/references/explainer-route.md` 参数化。
- 完整对照表、风格预设、录制要求与坑：`references/routes.md`。

### 动效素材库（C 路线，自然语言可查）

用户说「高级 / 杂志 / 品牌感 / 不要纸感 / 动效多一点」时，先让 agent 查素材库，而不是凭记忆选：

```bash
python -X utf8 backend/tools/motion_library.py --brief
python -X utf8 backend/tools/motion_library.py --suggest "高级品牌封面"
python -X utf8 backend/tools/motion_library.py --preview glass-panel
```

12 个素材（`split-columns / duotone-number / photo-fill / glass-panel / card-flock / index-list /
halftone-collage / marquee-slit / paparazzi-flash / iris-shutter / liquid-metal / contact-sheet`）
的说明、选型表、`editorial.json` schema 与构建命令，见
`../video-style/references/editorial-motion-library.md`；整体效果看
`motion-lab/advanced/previews/contact-sheet.jpg`。

## ★ 开场 5 秒与片长结构（所有视频默认，2026-11-12 起，硬规则）

依据本账号 28 条样本实测（2026-11-17 数据诊断）：2s 跳出加权 39.6%、5s 完播 32.3%、平均播放 11.9 秒、完播 3.71%；最好一条华为 60.1s：2s 跳出 24.7%、5s 完播 53.2%。问题不在时长，在 0–2 秒、5 秒和讲不清。

- **动作 1（开场）**：0–5 秒 = 数字 → 反差 → 代价。第 1 句给具体数字/事实，第 2 句给反差，第 3 句给代价；**第 2~3 句必须给反差/代价/悬念缺口，禁止前 5 秒只报事实**（`check_explain --advisory` 的 `slow_hook` 会报出来，审稿人 `review_script.py` 会把关）。前 5 秒禁止自我介绍、禁止「本期/今天/大家好/这期聊」、禁止栏目或频道信息；**首帧必须是画面事件（0–2 秒）**：首镜把关系可视化（对比尺/剖面/数据图/实物/分栏前后），禁止「纸感大留白 + 抽象小方块 + 底部一行字」，首镜不得是纯装饰；`plan.json` 写可选字段 `firstFrameEvent`。
- **动作 2（结构）**：`target_seconds` 默认 **60**；常规 **45–75 秒**，**硬上限 90 秒**（超过 90 拆集）。台阶数 = `clamp(round(target/15), 3, 5)`，每台阶结论先行 + 证据；**第 10 秒前必须交付第一个完整价值**（实测平均观看仅 11.9 秒）。**时长只能因为机制讲完而停，不许为卡时长砍解释。**
- **不注入人设**：全片不写固定开场白/结束语，不出现「我是阿扎」式自我介绍；品牌/栏目信息需要时放 0:05 之后，全片最多 1 句。
- 判定线：2s 跳出 ≤35%、5s 完播 ≥45%、完播 ≥8%。不达标先改开场，不换选题。

## ★ 价值交付（2026-11-15 起，继承自 AGENTS.md）

- **用户**：想用 AI 提效的人 + 爱看科普知识的人；共同点是"想变强，但没路子"。
- **每条只解决一个问题**：`信息差` / `不会用` / `情绪价值`，写进 `meta.json` 的 `problem`。
- **每条交付「三个一」**：一个数字、一个类比、一句判断，写进 `meta.json` 的 `value`。
- **开场命中四种技巧之一**：`结果前置` / `信息差` / `场景代入` / `认知纠正`，写进 `opening_device`。
- **结尾必须是二选一判断句**：不许和稀泥、不许空 CTA；下期预告**最多一行**，且下一期选题必须已确认
  （写成「下一条，我把……」），判断句必须在预告前面。
- 判定四条：省时间、能复述、能争论、可积累；缺一重写。

## ★ 模板相关性规则（每次制作前必须执行，继承自 AGENTS.md）

渲染引擎没有内置领域场景，`scene.kind` 只支持 `gen:<pid>:<NN>`（由你现场编写的 Remotion 组件）。制作前判断选题与引擎能力是否相关：

- **无关（from_scratch，默认）**：禁止编排行星/宇宙/太阳系等模板性意象动效。画面通过 图片/配色/构图 + 你现场编写的 gen 场景实现；风格与分镜照常设计。判定结论写入 `backend/storage/projects/<pid>/plan.json` 的 `template` 字段：`{"mode": "from_scratch", "reason": "...", "reusable": ["通用运镜词表", ...]}`。
- **有关（reuse）**：列出可复用项（哪个 gen 场景/音效/图），只复用匹配项，其余原创，结论同样落 `plan.json`（`mode: "reuse"`）。
- **判不准按无关处理**。产出 props 时落实：from_scratch 的镜头 `scene` 只允许 `null` 或 `gen:<pid>:<NN>`，`atmosphere.kind` 禁用 `stars`。

## 阶段路由

- 用户给了主题要"做一条视频" → 从选题或文案开始，依次推进，最后必走 `video-production`。
- 用户只说"写个文案/口播稿" → `video-script`，写完停，问是否继续配音/制作。
- 用户说"渲染/出片/成片"，且 script.json 已存在 → `video-production`。
- 每个阶段产物落盘后向用户简报（产物路径 + 关键决策），需要用户拍板的点（语气、风格方向、预览确认）先问再做。

## Format v1 交付定义（Definition of Done）

做 Format v1 时，交付前必须同时满足（非 Format v1 项目不受前两条约束）：

1. `format_lint.py --stage script --strict` **P0 = 0** + `check_cohesion.py --strict` **P0 = 0**，回复里贴输出摘要；
2. `format_lint.py --stage props --strict` **P0 = 0** + `check_motion.py --strict --recipe <id>` **P0 = 0**（props 生成后、渲染前）；
3. 成片 **85–110 秒**；内容完整优先，**不许为卡时长砍解释**；
4. ≥4 个真实素材镜 + ≥1 个 `visual.kind = compare`；
5. 结尾是「下一条，我把……」。
不满足任一条，不算交付。

## 本 skill 的参考文档

- `references/pipeline-contracts.md` —— pid 目录契约、script.json / props.json / plan.json 完整 schema、line id 约定、时长与停顿公式。**所有阶段共用，写产物前必读。**
- `references/routes.md` —— **A 合成口播 / B 真人口播** 双路线：自动判定、route.json、风格预设、A 的 visual 画面事件、B 的 ingest/build 命令、录制要求与常见坑。
- `../video-style/references/editorial-motion-library.md` —— **C 杂志编辑风素材库**：12 个逐镜可选动效（玻璃/液态金属/半调拼贴/快门等）、editorial.json schema、选型与构建命令。
- `references/platform-presets.md` —— **平台发布预设（默认）**：抖音 9:16 安全画幅 `safeScale 0.8`、内容安全区、运镜上限、UI 避让、裁切验收命令、换平台公式、9:20 备选。做竖屏视频默认按它执行。
- `../video-script/references/format-v1.md` —— **Format v1 格式权威**（90 秒七件套、四条禁用、配比表、版本纪律）；闸门 `backend/tools/format_lint.py`；视觉配方 `../video-style/references/screen-proof.md`。
- `references/legacy-backend.md` —— 双轨说明：FastAPI 旧六步端点一览、何时还需要启动后端、skill 流程与旧流程的产物如何互通。

## 单一事实源纪律（防规则漂移）

高频规则只在一处写全，其余位置一句话 + 指针：模板相关性 → AGENTS.md（skill 侧权威复述在上文 ★ 节）；
产物 schema / 停顿表 / 时间轴常量 → `references/pipeline-contracts.md`；平台安全画幅 → `references/platform-presets.md`；视频格式 → `../video-script/references/format-v1.md`（闸门 `format_lint.py`）；
逐镜词典 → `../video-style/references/motion-lexicon.md`；开场公式 → `../video-script/references/opening-formulas.md`；
机制卡与讲清规则 → `../video-script/references/mechanism-card.md`（审稿人 `backend/tools/review_script.py`；测量 `check_explain.py --advisory`）；
配音模式与默认音色 → `../video-voiceover/SKILL.md`。改规则先改权威文件再同步指针；
发现两处正文冲突时以权威文件为准并立即修另一处。
