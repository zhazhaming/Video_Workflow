# 小组件动效素材库：市面方案整理与落库方案

> 2026-12-01｜说明：本次会话的 WebSearch/WebFetch 被网络策略拦截，下面的库/模式来自市面主流方案的既有知识，
> 不是实时榜单；版本、价格、插件授权以官网为准。官方链接见文末。

## 0. 先说结论

当前 01《100 页文档》的动效"单一"，根因不是没有动画，而是**只有一种语法**：

- 组件出现基本是 `fade + 轻微位移`；
- 数字、条形、文件树、时间线、答案卡都用同一套"淡入"；
- 没有"数据在长/线在画/块在转移"的**动作语义**；
- 闸门只查运镜/转场/overlay 类型，不查"组件内部怎么动"。

解决方向：**把"组件动效"做成独立素材层（micro-motion）**，每个镜头声明 2–3 个动作，
再用闸门查"动作类型是否够多、是否连续重复、是否和内容匹配"。

## 1. 市面主流动效方案

| 方案 | 类型 | 强项 | 适合我们 | 注意 |
|---|---|---|---|---|
| **GSAP** | JS 动画引擎 | Timeline、Stagger、DrawSVG、MorphSVG、MotionPath、SplitText、ScrollTrigger | 线条绘制、路径变形、文字拆分、复杂时间轴 | 部分插件收费；React 集成要自己做 |
| **Motion（原 Framer Motion）** | React 动画库 | spring、layout animation、AnimatePresence、gestures、scroll、SVG | 卡片/列表/共享元素/弹入 | React 专属；包体比纯 CSS 大 |
| **Anime.js v4** | 轻量 JS | timeline、stagger、SVG line draw、text、easing | 简单微交互、文字/线条 | 生态比 GSAP 小 |
| **React Spring** | React 物理动画 | spring hooks、自然回弹 | 数字/卡片/列表的自然运动 | 学习曲线；复杂时间轴弱 |
| **Theatre.js** | 关键帧编辑器 | 可视化编排、3D/UI 时间轴 | 复杂镜头编排 | 对简单组件偏重 |
| **Rive** | 交互式动画运行时 | 状态机、输入驱动、循环/角色 | 可交互组件、循环图标、角色 | 需要 Rive 编辑器；不是纯代码 |
| **Lottie / dotLottie** | AE 导出播放格式 | 矢量、跨端、生态大 | 图标/装饰/循环动效 | 主要是线性播放；复杂 AE 效果可能不支持 |
| **Jitter** | 设计优先动效 | 快速做动效模板、导出 Lottie/视频 | 封面/标题/卡片模板 | 设计工具，不是运行时 |
| **Spline** | 3D 场景 | 3D 产品/空间 | 三维产品演示 | 偏重，不适合信息图 |
| **Manim** | Python 程序化动画 | 数学/数据/机制解释 | 科普机制、公式、几何 | 出片管线独立 |
| **Motion Canvas** | 代码驱动动画 | 生成式、程序化 | 数据流/机制 | 生态小 |
| **Remotion** | React 视频 | 数据驱动、可编程、和现有引擎一致 | **我们已经在用** | 组件动效要自己写 |
| **D3 / ECharts / Vega-Lite** | 数据可视化 | 图表动画、比例尺、过渡 | 条形/折线/环形/地图 | 图表风格要统一 |
| **CountUp.js / AutoAnimate** | 微工具 | 数字滚动、列表增删过渡 | 数字/列表 | 只解决单点 |

**我们的选型**：继续用 **Remotion** 做运行时；把 GSAP/Motion 的"动作语义"蒸馏成自己的
`kit:micro-motion` 组件，不直接引入重依赖。需要复杂 SVG 变形时再用 GSAP 插件或手写路径插值。

## 2. 小组件动效分类（已落 `micro-motions.json`）

| 类别 | 代表动作 | 典型画面 | 代码实现 |
|---|---|---|---|
| number | `count-up` / `odometer-roll` / `kpi-ticker` | 账单、KPI、页数、token 数 | requestAnimationFrame / interpolate |
| chart | `bar-grow` / `line-draw` / `area-fill` / `donut-sweep` / `bar-race` / `scatter-pop` | 输入输出、成本、趋势、占比 | SVG stroke-dashoffset / scaleY / clipPath |
| text | `typewriter` / `word-stagger` / `char-wave` / `highlight-sweep` / `underline-draw` / `blur-in` / `mask-reveal` | 标题、关键词、结论 | 字符拆分 + 逐字 transform |
| card | `pop-in` / `spring-scale` / `card-flip` / `card-stack` / `stagger-list` / `accordion-open` / `shared-element` | 卡片、答案、列表、详情 | spring / 3D flip / layout |
| tree | `folder-open` / `row-stagger` / `path-highlight` / `split-merge` / `drag-drop` | 文件树、100 页拆 10 段 | 高度/宽度过渡 + stagger |
| flow | `playhead-sweep` / `node-pulse` / `path-flow` / `orbit` / `progress-ring` / `stepper-check` | 时间线、训练循环、任务清单 | SVG dash / 旋转 / 进度弧 |
| cursor | `cursor-move` / `click-ripple` / `tooltip-pop` | 点击演示、标注、出处 | 绝对定位 + spring |
| transition | `whip-pan` / `zoom-blur` / `iris-open` / `liquid-morph` | 组件切换、块→数字 | transform / clip-path / SVG morph |
| background | `particle-drift` / `grid-drift` / `gradient-mesh` / `scanline` | 氛围、数据流 | canvas / CSS |

完整字段（id/name/use/duration/easing/intensity/props/avoid）见
`.agents/skills/video-style/references/micro-motions.json`。

## 3. 映射到 01 的 7 个概念镜

| 镜 | 现在 | 应该加的动作（每镜 2–3 个） |
|---|---|---|
| 1 翻车 | 文件树/账单淡入 | `folder-open` + `row-stagger` + `count-up`（费用）+ `bar-grow`（输入/输出） |
| 2 计费 | TokenGrid 淡入 | `split-merge`（句→块）+ `pop-in`（逐块）+ `count-up`（7 块）+ `highlight-sweep` |
| 3 记忆 | 时间线淡入 | `playhead-sweep` + `donut-sweep`（上下文占用）+ `node-pulse`（第 50 页缺口） |
| 4 为什么难 | 三组 TokenGrid | `block-transfer`（中文块→英文块）+ `count-up` + `model-switch`（下拉切换） |
| 5 怎么喂 | 文件树/清单 | `split-merge`（拆 10 段）+ `stepper-check`（三步）+ `progress-ring` |
| 6 结果 | 答案网格 | `card-flip` / `stagger-list` + `highlight-sweep`（页码出处）+ `shared-element`（卡→原文） |
| 7 判断 | 训练循环 | `orbit` + `path-flow` + `line-draw`（loss 曲线） |

原则：**一个镜头不要只靠 fade**；主动作 1 个、辅助动作 1–2 个；同一动作不连续超过 2 镜。

## 4. 为什么之前的闸门没拦住

| 问题 | 旧闸门 | 根因 |
|---|---|---|
| 动效单一 | `check_visual_density` 只看画面类型/覆盖；`format_lint` 只看运镜/转场种类 | 没有"组件动效"清单，场景是自由 TSX，闸门不知道里面在动什么 |
| 文案/界面文字重叠 | `check_layout` 只查卡片文字宽度/安全区/字幕带 | 不查"HUD 镜头标签 vs 场景自绘标签"的重复/相邻 |
| 配音多音字 | 没有 TTS 发音闸门 | 文稿没有多音字清单，TTS 也不支持逐词注音 |

**补法**：

1. `plan.shots[].motion` 声明本镜用到的 micro-motion id（从 `micro-motions.json` 取），
   `check_motion_variety.py` 检查：
   - 每镜 ≥2 种；全片 ≥6 种；
   - 同一主类型连续 ≤2 镜；
   - 数字镜必须有 number；文本镜必须有 text；文件树/时间线/答案卡必须匹配 tree/flow/card；
   - 不允许全片只有 fade/pop-in。
2. `check_layout` 增加：
   - `plan.shots[].sceneLabel`（场景自绘左上标签）与 `plan.shots[].label`（HUD 标签）相同/包含 → P1；
   - 卡片/场景文字与字幕带重叠 → P0（已有位置检查，补充场景标签）。
3. `check_pronunciation.py` + `pronunciation.json`：
   - 扫描多音字/易错词，给出替换建议；
   - 当前已确认：**“塞”读 sai 非 se → 文案改成“放/放进”**；“重”按语境改成“再/从头/关键”等。
   - TTS 侧优先改文案（edge-tts/CosyVoice 对 SSML 注音支持不稳定），不硬塞音素标签。

## 5. 怎么落进素材库

1. **目录**：`micro-motions.json` 已建；每个动作有 id、use、duration、easing、intensity、props、avoid。
2. **组件**：在 `remotion-engine/src/gen/kits/` 新增 `micro-motion` 包（或扩 `ai-tech`）：
   `CountUp`、`BarGrow`、`LineDraw`、`Pop`、`StaggerList`、`HighlightSweep`、`SplitMerge`、`Playhead`、`ProgressRing`、`Orbit`、`CardFlip`、`Cursor`、`NodePulse`、`PathFlow`。
3. **查询**：`backend/tools/micro_motion_library.py --brief/--suggest "账单 数字 增长"`，
   让 agent 不用读长文档就能选动作。
4. **闸门**：`check_motion_variety.py` 接入 `video-production` 的验收清单。
5. **黄金样片**：每个动作做一个 2 秒 animatic（`motion-lab/micro/`），选型时先看效果。

## 6. 两周落地顺序

| 周 | 做什么 | 验收 |
|---|---|---|
| W1 | 8 个基础动作（count-up/bar-grow/line-draw/pop-in/stagger-list/highlight-sweep/split-merge/playhead）；`micro_motion_library.py` | 01 的 7 镜每镜 ≥2 动作，`check_motion_variety` 通过 |
| W2 | 文件树/答案卡/训练循环专属动作；`check_layout` 标签重复；`check_pronunciation`；重渲 01 | 01 重渲；多音字清零；动效类型 ≥10 |

## 7. 官方参考（版本/价格以官网为准）

- GSAP: https://gsap.com/
- Motion（Framer Motion）: https://motion.dev/
- Anime.js: https://animejs.com/
- React Spring: https://www.react-spring.dev/
- Theatre.js: https://www.theatrejs.com/
- Rive: https://rive.app/
- Lottie: https://airbnb.io/lottie/ ；LottieFiles: https://lottiefiles.com/
- Jitter: https://www.jitter.video/
- Spline: https://spline.design/
- Manim: https://www.manim.community/
- Motion Canvas: https://motioncanvas.io/
- Remotion: https://www.remotion.dev/
- D3: https://d3js.org/
- ECharts: https://echarts.apache.org/
- CountUp.js: https://inorganik.github.io/countUp.js/
- AutoAnimate: https://auto-animate.formkit.com/
- View Transitions API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- CSS scroll-driven animations: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations

## 8. 落地状态（2026-12-01）

- 8 个基础组件已进 `kits/ai-tech`：`CountUp / BarGrow / LineDraw / PopIn / StaggerList / HighlightSweep / SplitMerge / Playhead`。
- 9:16 的 7 镜已接入动效，`check_motion_variety` 7 镜 / 9 种动作 P0=0。
- 新增 `check_motion_visibility.py`：从成片抽 20%/80% 两帧做像素差分，P0=0 才算“动画真的在动”。
- 4:3：`gen/wk49-ai-token/fourthree/Scenes43.tsx` 已建 7 个横屏重排场景，`FourThreeVideo` 已登记 `wk49-ai-token`；输出 1440×1080。
- 4:3 高密度语法：顶部 HUD + 底部 7 段 rail + 背景网格 + ghost 数字 + 悬浮 chips + 主视觉放大；像素可见性 changed 4.0%-21.3%。
- 多音字：`check_pronunciation.py` + `pronunciation.json`；“塞”已改“放”，“重”等 chóng 语境有闸门。
- 02《大模型不是写出来的，是猜出来的》新增 4 个组件：`ProbabilityBars` / `ChatStream` / `ContextWindow` / `TempSlider`，9:16 与 4:3 共用；两版 motion visibility 均 P0=0（9:16 changed 5.98%-15.0%，4:3 6.19%-23.77%）。
