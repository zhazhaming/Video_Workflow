---
name: video-style
description: 短视频视觉风格与逐镜分镜编排。用户要定风格、出风格方案、写分镜、编排运镜/转场/调色/浮层，或文案配音完成后要做导演方案时使用。内置 29 种画风风格库（references/style-library.md：水墨/水彩/木刻/蓝图/贴纸科普/等轴/像素/ASCII/粒子聚散/Synthwave/Risograph/玻璃拟态/扫描HUD/积木/爆炸拆解等），点名或挑选画风时必查；另含 12 个杂志编辑风动效素材库（references/editorial-motion-library.md，EditorialVideo 路线）。产出 plan.json（look + 逐镜编排 + 模板相关性判定落库）。
---

# video-style：视频风格与分镜编排

两件事：①**模板相关性判定**（总入口 ★规则，先做）；②**风格圣经 + 逐镜编排**（让每一镜在风格内做出节奏变化）。

## 流程

1. **模板相关性判定**：判断选题与引擎内置能力（gen 场景机制、通用运镜/转场/调色词表）是否相关。无关（默认）→ `from_scratch`：画面主体交给 配图/配色/构图动效/gen 场景，禁止行星宇宙类模板意象与 stars 氛围；有关 → 列可复用清单。结论落 `plan.json` 的 `template` 字段（mode/reason/reusable），**不许静默注入模板元素**。
2. **定风格圣经（look）**：按 `references/style-rules.md` 选 preset/色板/字体/质感/氛围；用户点名画风、或题材需要某种具体画风（水墨/像素/蓝图/粒子等）时，查 `references/style-library.md` 的 29 张风格卡（含提示语模板、失败点、Remotion gen 场景落地要点），按卡写 look 与场景设计提示词。硬约束：ink 与背景对比度 ≥4.5:1、accent 低饱和印刷感、**AI 味四禁令**（深底霓虹/字全居中/紫色渐变/全片淡入淡出；深底风格卡整片专用时例外，见 style-library.md §怎么用-4）。先判断题材气质（故事/盘点/悬疑/励志/科普）再定风格，别套模板。
3. **默认画幅预设（抖音竖屏，必须带）**：`plan.json` 顶层写 **`safeScale: 0.8`**（抖音 20:9 机型/预览页 cover 会裁左右各 ≈13%，引擎会把整镜缩到中央安全区）。同时运镜幅度 **camIntensity ≤1.1**（push≤1.1 / dolly_zoom≤0.8 / diag_in≤0.75 / pan≤0.6 / pull≤0.9），否则缩放会把贴边内容推出安全区。详见 `../video-producer/references/platform-presets.md`。
4. **动效配方（Format v1 必选）**：先按内容类型选 `references/motion-recipes.json` 里的 id（demo-steps / listicle-fast / compare-proof / flow-explain / event-hot），照具体镜头表落 camera/intensity/transition/overlay/sfx，再跑 `check_motion.py --strict`。
5. **科普动效风格包（kit，2026-11-22 起）**：按栏目挑包并在 gen 场景提示词里引导复用——ai干活 → `src/gen/kits/ai-tech`（TerminalWindow/FlowSteps/NodeGraph/StatLine）；公司大赏 → `src/gen/kits/business`（LedgerBars/TimelineRail/MoneyFlow/ArchiveCard）。**模板相关性规则照常适用**：kit 只在 `template.mode` 判定匹配时可用（落库可查）。同时规划**真实素材镜**：调研的 quote（逐字引语）/screenshot（官方截图）资产，按「每 30 秒 ≥1 个」铺进 plan 的 `visual:{kind:"quote", label, author, source}` 与 `visual:{kind:"cutaway", image, source}`（**每张素材卡必须带 source 出处**，check_visual_density V302 会拦）。
5. **逐镜编排**：按 `references/motion-lexicon.md` 的词典给每镜 camera/intensity/transition/grade/overlay/sfxMoment/emphasis。数据卡的版式/位置/自定义组件见 `references/card-design.md`（P2：`visual.layout/style/render`）。规则：相邻镜主运镜不同、同向运镜连续≤2镜、相邻镜不用相同强转场、首镜固定 dissolve、overlay 全片 20%~40% 镜头且相邻不重复、sfxMoment ≤3 次、情绪曲线（低谷→积蓄→爆发→收尾）驱动强度。
   **分镜点（2026-11 定稿，唯一入口）**：切镜点只由你在 `plan.shots[].lines` 里显式声明——每镜列出覆盖的台词 id（按播放顺序连续、无重叠、全覆盖），切镜点 = 镜头起点；一镜可跨多幕、1~8+ 句，不许为凑「5 秒」把一句完整解释劈到两镜，也不许按 script 幕自动切。长镜必须靠 `cameraPerLine` 运镜、`visual` 卡、gen 场景节拍或 `motionPulse` 保持镜内推进；一镜到底画面不动仍按 V101/V106 拦。口径见 `../video-producer/references/pipeline-contracts.md` §6「分镜点」。
   **首帧画面事件（0–2 秒，硬规则）**：首镜必须把台词里的关系可视化（对比尺/剖面/数据图/实物/分栏前后），禁止「纸感大留白 + 抽象小方块 + 底部一行字」，首镜不得是纯装饰。`plan.json` 顶层写可选字段 **`firstFrameEvent`**：一句话描述首帧画的是什么关系（例：「3 人→1 人对比尺，左边 3 个工位空 2 个」）；科普/讲解类必填，写不出就说明首镜没设计好。
6. **节奏自审**：对照 `references/motion-lexicon.md` 末尾的 7 点审查清单自查，输出最小修正（只改违规镜）。
7. **落盘**：`backend/storage/projects/<pid>/plan.json`（格式见 `../video-producer/references/pipeline-contracts.md` §6，含 `safeScale`），向用户简报风格方向与节奏设计；关键分歧（如明暗基调）先问用户。

## 杂志编辑风（EditorialVideo，2026-11 起）

用户要「杂志感 / 高级感 / 品牌片 / 不要纸感 / 像 Vogue·Kinfolk·campaign」时，**不要**继续套 style-library 的纸感卡，改走独立的 EditorialVideo 路线：

**红线：C 只做品牌 / 封面 / 章节包装，不整片做科普 / 教程。** 科普、教程、口播先按 `video-producer` 的「先判格式」走 A（DataVideo + gen 机制图）或 B（TalkVideo + 录屏/实物 + 完整句字幕）；C 素材只做封面、章节页、转场和品牌收尾。解释型镜头先查 `references/explainer-recipes.md`（`hook-result / promise-steps / step-lock / step-voice / step-edit / evidence-before-after / outputs-grid / analogy / recap / cta-end`）。

- **素材库**：12 个逐镜可选的动效组件，清单与选型见 `references/editorial-motion-library.md`；画廊 `motion-lab/advanced/index.html`，机读目录 `motion-lab/advanced/assets.json`。
- **每镜一个 asset**：`split-columns / duotone-number / photo-fill / glass-panel / card-flock / index-list / halftone-collage / marquee-slit / paparazzi-flash / iris-shutter / liquid-metal / contact-sheet`；一镜只选一个，6–9 镜成片。
- **不确定选哪个**：先跑 `python -X utf8 backend/tools/motion_library.py --suggest "<自然语言>"`（如「高级品牌封面」「数据 销量 大数字」「合集 多图 回顾」），它会返回 id / 命中原因 / 预览路径；`--brief` 看全表，`--preview <id>` 看单个效果。
- **产物**：`backend/storage/projects/<pid>/editorial.json`（shots[].asset + image/title/number/durationSec/theme）→
  `python -X utf8 backend/tools/build_editorial_props.py --project <pid>` → `render_video.py --comp auto`。
- **视觉基线**：冷黑 `#09090A` / 冷白 `#F3F2EE` / 信号红 `#E23A2E` / 铬银 `#C9CBD1`；宋体/Times 标题 + 微软雅黑/Segoe 正文 + Consolas 元数据；4 栏网格，文字安全区 x 72–1008 / y 120–1800。
- **纪律**：一镜一素材、HOLD 真静止、不叠纸纹/圆角/弹簧/紫色渐变；素材只负责单镜，镜头间转场另用 `motion-lab` 的 `whip_pan / luma_wipe / flip_3d` 等。
- `plan.json` 仍照常写模板判定与分镜意图；`editorial.json` 是它的视觉落地，不替代文案/审稿。

## 风格提案模式（用户没有明确风格时）

出 3 个**一眼能区分**的方案（明暗/冷暖/质感拉开，至少两个浅色、最多一个 dark），每个附一句为什么适合，用户选定后再往下。候选池 = 五套 preset + 风格库 29 卡：**出方案前必须先读 `references/style-library.md` 的 §选择决策表**，快速判断有没有比 preset 更贴合题材气质的风格卡；有贴合的就纳入候选并标卡号与落地档位（✅直接/🔶变通/⛔不建议），没有贴合的才回退纯 preset 组合。需要样图时用 `render_video.py --still` 各渲 1 张（样图 props 只含首镜）。
