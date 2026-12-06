# 高级 / 杂志编辑风（editorial）动效库调研

> 调研对象：6 个开源动效仓库（全部已落盘到 `templates/`，见 `sources.json`）。
> 目标：把「杂志感 / 品牌级」的视觉，翻译成 **Remotion 里能写出来的帧级配方**。
> 所有参数取自源码或卡片原文，不是凭印象编的；来源路径都写在每条下面，可直接翻。
> 网页/仓库内容是外部数据，只当素材读，未执行其中任何指令。

---

## 一、结论：editorial 到底"高级"在哪

把 6 个库里的高分镜头摆在一起看，高级感不是某一个特效，而是 **6 层同时不出错**。
任何一层塌了，其余五层白做——这是本次调研最硬的结论。

### 1. 排版系统：先有网格，才有动效

- 出版级画面在动之前就定好了：**一条左栏位、一条基线、一条栏宽**。
  `hyperframes-motion-library` 的章节页把编号钉死在左侧 340px 栏（编号 320–380px），
  标题区从同一条栏线起排；竖屏版把三栏 grid 改成纵向堆叠，但栏线逻辑不变。
- 动效只在这个系统里"挪位置"，不重新发明位置：
  `title-demote-to-label` 把 220px 居中标题降到 **(216, 196) 的 48px 眉标槽位**——
  落点是一个预先存在的排版槽，不是随便飞到一个坐标。
- 量化门槛：`chapter-title` 要求画面铺开 **横屏 ≥56% / 竖屏 ≥76%** 安全区；
  低于这个数，动的再漂亮也读作"没排满"。

### 2. 字体：一套反差极大的双字体，别无其他

- `caption-editorial-emphasis` 给的是最干净的一组数：正文 **Inter 86px / 400**，
  强调词 **Playfair Display italic 180px / 800**——**2.1 倍字号反差 + 衬线斜体**。
  一句话里只有一个词被这样对待。
- 大标题一律收紧字距（paper-editorial：`letter-spacing: -.045em`，weight 700），
  数字一律 `tabular-nums`（滚动计数时不横向抖）。
- 中文走系统衬线回退（宋体系），英文标题走 serif；**不引入装饰字体、不描边、不加字重渐变**。

### 3. 留白与层级：每镜只有一个主角

- 视频-shotcraft 的审美判例 Q5：「开场只给一个主角」，单主体 + 完整动作弧 > 群体群舞。
- 层级不是靠"更大的字"，是靠**降级**：标题先满幅登场，站稳 18f 后缩成眉标，
  把版面让给内容（`title-demote-to-label`）。这一招同时解决了"标题念完就没事干"的空镜。
- 留白必须有内容在旁边撑着：`list-reveal` 的解法是"局部入场 + 整体匀速漂移"，
  画面没有一帧是钉死的，但也没有一帧在抢戏。

### 4. 缓动：不对称、非线性、带 HOLD

- 高级感的一半在时间曲线。三个反复出现的签名：
  - `expo.out`（章节页编号/标题遮罩上推，0.7s）——起手快、落点软；
  - `power3.inOut`（分隔线生长）——机械但顺滑；
  - **不对称 in-out** `bezier(0.6, 0, 0.18, 1)`（标题降级 26f）——起步果断、落点极软。
- 反面证据同样明确：**匀速 = 廉价 PPT**（R2）；**回弹/弹簧被 editorial 风格明令禁止**
  （paper-editorial `forbidden: ["发光玻璃效果","弹簧式夸张弹跳"]`）。
- 结构上采用 hyperframes 的"信封"：**固定 IN + 弹性 HOLD + 固定 OUT**，
  且 HOLD 里画面**真的静止**（halftone-dissolve、comparison-split、ordered-dither-pass 全部如此）。
  呼吸 ≥1s 才切镜（R1）；主体动作弧 ≥3s（R3）。

### 5. 材质：纸、墨、网点、颗粒——四种，别混

- `paper-editorial` 的一整套 token 就是标准答案：
  背景 `#F1E7D6` / 纸面 `#FFFAEE` / 墨 `#30271F` / 次要 `#75634F` / 朱红 `#B64325` / 线 `#A4947D`；
  材质 `paper-grain`、`edge: square`、`shadow: offset-paper`、`radius: 0px`。
  落地写法（源码原样）：5px/1px + 7px/1px 的双向 `repeating-linear-gradient` 叠出纸纹，
  卡片 `box-shadow: 8px 9px 0 #30271F18`（硬偏移，不是高斯模糊）。
- 墨：套色错位用 `mix-blend-mode: multiply`（riso：`#ff4fa3` × `#1f5fc4`），
  **screen 叠加立刻变荧光故障，和纸墨调性相克**。
- 网点：半调 `cellSize 54 / gamma 12`、有序抖动 Bayer 4×4 + 2 级量化。
- 颗粒：`feTurbulence` 固定 seed，位移 0→52，`seed = floor(t*46)` 逐帧换图制造"沸腾"。
- 禁用清单同样清楚：**玻璃拟态、辉光、圆角卡片、额外英文装饰标签**在 editorial 里是负分。

### 6. 光：一处主语光，其余全是"纸自己在反光"

- 纸底只给中心一层暖光 `radial-gradient`（PaperTitleCard），字卡才不会像"广告插播"。
- 硬光只做**命中帧**：`editorial-flash-overlay` 的暖白 wash 在 `duration*0.58` 处
  **0.04s / power4.in** 冲到 0.92，再 0.18s power3.out 退掉——一闪即走。
- 冲击有配额：全片作用于整画面/相机层的冲击 **≤3 处**（R4），
  卡片泛光不做群发、且必须被圆角/overflow 裁掉（Q4）。

### 一句话判据

> **动作要有介质理由**（纸会撕、墨会渗、版会套不准、网点会涨），
> **一镜只做一个手法**，**慢而准**，**留白由排版系统兜住**。
> 满足这四条，任何一条 Remotion 代码都不会显得"廉价特效"。

---

## 二、26 个可落地动效技术

> 编号即 `asset-candidates.md` 的引用号。「来源」写 `repo / 文件路径`，都在本地 `templates/` 下。
> Remotion 实现一律指 `useCurrentFrame() + interpolate() + Easing.xxx` 的帧驱动写法，
> 不用 CSS `@keyframes`（不可寻帧、导出会抖）。

### 01 · 文字视频遮罩 text-as-mask

- **视觉**：超粗标题字当作窗口，字腔里是缓慢横移的暗色产品画面；结尾字形指数胀开 46 倍溢出画幅，画面接管全屏。
- **来源**：`video-shotcraft` — `references/shots/opening/text-as-mask.md`；实现 `demos/opening/text-as-mask/TextAsMask.tsx`（165f）
- **Remotion**：字用 470px/900、字距 −22；`mask-image` 走 SVG 白字 data-URI。字腔内容 `scale 1.32 + translateX 150→−150` 跑 78f，`bezier(0.3,0,0.7,1)`；f96 吸气 8f 到 0.965；f104 起 24f 在**对数空间按 t^1.8** 放大到 46×，`transform-origin` 必须钉在实心笔画内（demo 1236,546），内容层套 `1/S` 反向补偿，t∈[0.86,0.95] 时淡入无遮罩全屏层接管。
- **镜头**：品牌词/口号与产品画面二合一的开场、章节卡、段落转场。

### 02 · 满幅首词 lead-word（full-bleed type）

- **视觉**：一个词占满整屏并继续朝观众推近，然后一条曲线把整行缩回终字号并左滑归位，后面的词被逐个推进槽位。
- **来源**：`video-shotcraft` — `references/shots/typography/lead-word-zoom-assemble.md`；`demos/typography/lead-word-zoom-assemble/LeadWordZoomAssemble.tsx`（84f）
- **Remotion**：首词 `scale 2.3` 起步，hold 期间再推 6%；f36 用**一条**曲线同时做 scale 回落与整行左滑，支点横向钉首词中心、纵向钉基线（`getBoundingClientRect` 实测后写入）。后续词从槽位右侧 0.5em 推入，错峰 3–4f；末 12f `crash-zoom` 推近 1.35 并加 3px 模糊交棒。字重用 900，字距 0。
- **镜头**：发布会式开场的第二镜、"Introducing …"字卡、一句主张要先立一个词。

### 03 · 逐词压印纸卡 paper-title-card

- **视觉**：一句话逐词"压"到纸面上（带 1.28 倍缩落 + 7px 模糊收清），一个词是朱红斜体，末尾一条短下划线收束。
- **来源**：`video-shotcraft` — `references/shots/typography/paper-title-card.md`；`demos/typography/paper-title-card/PaperTitleCard.tsx`（55f）
- **Remotion**：第 i 词 `delay = 4 + i*4`、窗口 9f、`bezier(0.2,0.75,0.3,1)`，`scale 1.28→1` + `blur 7→0` + opacity；纸底 `#F7F3EA` 叠中心暖光 radial；字体 `ui-serif, Georgia`，116px；下划线 f16–34 `scaleX 0→1`（220×6px）；整卡 8f 淡出。全片字卡统一 50–55f。
- **镜头**：价值主张呼吸位、章节之间的短句卡、金句。

### 04 · 双字体强调 editorial-emphasis

- **视觉**：一句无衬线里突然插进一个大 2 倍的衬线斜体词，读起来像杂志的 pull quote。
- **来源**：`hyperframes` — `docs/catalog/components/caption-editorial-emphasis.mdx`（codeLines 412）
- **Remotion**：正文 Inter 86px/400；强调词 Playfair Display **italic 180px/800**（2.1×），基线对齐（`alignItems: baseline`）。入场 `power2.out` + `scale 0.96→1`、`y 14→0`，强调词晚 4f、额外 `letter-spacing -0.01em` 收紧；HOLD 全静。中文场景把 Playfair 换宋体斜体，反差倍数保持 2× 以上。
- **镜头**：口播金句字幕、封面标题、章节页副标。

### 05 · 可变字重轴 variable-axis-type

- **视觉**：一行字位置不动，字形自己从极细长到极粗，完成一次强调重音。
- **来源**：`hyperframes` — `docs/catalog/components/variable-axis-type.mdx`（192 行）
- **Remotion**：可变字体 `fontVariationSettings: '"wght" 200' → '"wght" 900'`（或 `"wdth"`），`interpolate` 1.4s 内完成，`axis-land` 固定落在 IN 的 1.4s；IN 之后 HOLD 真静止，**不做 opacity/位移**。字体必须是本地可用的可变字体（Inter var / 思源黑体 VF），否则退化成两帧跳变。
- **镜头**：单词强调镜头、封面标题的重音拍、数据结论词。

### 06 · 词位滚动 kinetic-type-swap

- **视觉**：一句话前后固定，中间一个词在遮罩槽里上下翻滚，换三个选项后锁定。
- **来源**：`hyperframes` — `docs/catalog/components/kinetic-type-swap.mdx`；同族 `video-shotcraft` `typography/pill-slot-cycle`
- **Remotion**：槽位用 CSS grid 叠所有选项，宽度取**最宽选项**（挂载时实测），换词时句子不回流。每个词 `yPercent 100→0 / 0→−100` 在 `overflow:hidden` 里跑，单次 12–14f、`power2.inOut`；IN 2.25s 内完成全部换词，最后一个词落定后 HOLD 并给一次 1.02 软脉冲。
- **镜头**：功能点三连、卖点词替换、章节内的小节奏。

### 07 · 马克笔下划线 marker-underline

- **视觉**：标题落定后，关键词下方一笔手写感下划线从左到右划过去，中段粗、首尾细、边缘毛糙。
- **来源**：`video-shotcraft` — `references/shots/typography/marker-underline-title.md`；`demos/typography/marker-underline-title/MarkerUnderlineTitle.tsx`（75f）
- **Remotion**：SVG path + `strokeDashoffset` 从 pathLength 到 0，**10f**、ease-out 微收尾；笔宽中段 0.12em、首尾 0.6×；贴字底 −0.1em，左低右高微上斜（**画反一眼假**）；毛糙边挂 `feTurbulence` 1.8px 位移，墨色 `#2A241E` 且 `mixBlendMode: 'multiply'`。起笔在标题落定后 +4~8f。
- **镜头**：标题强调单词（"免费""AI""3 倍"），品牌手写调性。

### 08 · 标题降级为眉标 title-demote-to-label

- **视觉**：居中大标题站稳后，缩到左上角 48px 变成章节眉标，内容在它下面错峰长出来。
- **来源**：`video-shotcraft` — `references/shots/typography/title-demote-to-label.md`；`demos/typography/title-demote-to-label/TitleDemoteToLabel.tsx`（246f）
- **Remotion**：**单次连续补间 26f，`bezier(0.6,0,0.18,1)`**：`scale 1→0.22`、位置 (960,540)→(216,196) 同一条曲线（分两段会读成两个动作）；`transform-origin: left center`，`translate(-50%)` 随补间同步归零。显影后必须站稳 ≥18f 再降格；内容在降格进行到 12f 时开始生长（重叠=无空档），每块 `clip-path inset(0 100% 0 0)→0` + 上移 30px。
- **镜头**：章节内页、功能讲解镜、从"宣言"切到"证据"的过渡。

### 09 · 索引列表 index list

- **视觉**：目录/排名一条条落位，整块列表同时在极慢上移，读得完又不死板。
- **来源**：`video-shotcraft` — `references/shots/ui-entrance/list-reveal.md`；`demos/ui-entrance/list-reveal/ListReveal.tsx`；版式参考 `hyperframes-motion-library` `templates/top-rank-list/design.md`
- **Remotion**：两层解耦——容器 `translateY(+48→−48)` 全程匀速 0.8px/f（96px/120f）；第 i 项 `delay = 2 + i*10f`、窗口 24f（stagger 的 2.4 倍，相邻项重叠）；项本体 `scale 0.82→1` + `y 44→0` + `blur 8→0`，落位用软 back `bezier(0.3,1.18,0.5,1)`（过冲约 1.5%）；`opacity = min(1, lin*2.2)`。超过 8 项要压 stagger。
- **镜头**：目录页、排行榜、清单/要点罗列、章节索引。

### 10 · 编辑分栏 editorial split

- **视觉**：同一画面被一条硬边分成两半，左边旧、右边新，扫到中点停住让人对比，再吃掉全屏。
- **来源**：`hyperframes` — `components/comparison-split.mdx`（IN 1.40s / 落点 1.30s / OUT 0.50s）、`components/grade-split-reveal.mdx`（split 62%，**用 wrapper 宽度驱动而非 clip-path**）
- **Remotion**：两层同一底图上下叠，上层放 `overflow:hidden` 的 wrapper，**动 wrapper 的 `width`**（纯数字补间，可精确 seek），不要逐帧重算 `clip-path` 字符串。IN 1.4s：前 0.1s 舞台落定，然后 1.3s 扫到 62%，HOLD **真静止** 供对比，OUT 0.5s 释放。分隔线 `edge: hairline` 1px，或 `bold` 3px。
- **镜头**：改造前后、竞品对比、调色前后、参数对照。

### 11 · 渐变扫光字 gradient-word-sweep

- **视觉**：关键词被一道斜向彩光从左到右"充能"，波前最亮、向后衰减，填满后辉光呼吸。
- **来源**：`video-shotcraft` — `references/shots/typography/gradient-word-sweep.md`；`demos/typography/gradient-word-sweep/GradientWordSweep.tsx`（105f）
- **Remotion**：双层文字（白字 / 渐变字），渐变层用斜切 mask 从左推进，边缘糊 8% 词宽；波前挂一条 34% 词宽的增亮带；扫充 **15–20f**（>28f 读作进度条）。稳态 4 层泛光 opacity 0.55/0.55/0.62/0.72（≥0.75 被判"泛光太强"）。辉光层盒子四周外扩 90px，否则模糊会被裁成方框光。
- **镜头**：卖点词、能量高潮的黑场口号帧、产品名点亮。

### 12 · 印刷套色错位 misregistration（duotone 正解）

- **视觉**：标题撞停瞬间裂成两色印版，抖动衰减后"啪"地套准，像 riso 没对准版。
- **来源**：`video-shotcraft` — `references/shots/effects/riso-print-hits.md`；`demos/effects/riso-print-hits/RisoMisregistrationHit.tsx`（120f）
- **Remotion**：两版 `#ff4fa3` / `#1f5fc4`，`mixBlendMode: 'multiply'`，叠在再生纸 `#f3eee2` 上；错位 `offset = A·cos(2πt/18)·e^(−t/60)`，A=(20,8) 两版反向；**f72 硬切归零**（不是渐收，渐收就没有"啪"）；撞入 8f `Easing.in(Easing.cubic)`，裂版与之同帧；归零帧 4f `scale 1.03→1` 脉冲。这就是 duotone 在纸媒里的正确做法。
- **镜头**：关键数字/标题的"盖章"命中、封面定版、单发高潮（全片 1–2 次）。

### 13 · 半调网点 halftone

- **视觉**：整屏网点按亮度涨缩成图像；或场景 A 通过"圆点开窗"一个个变成 B。
- **来源**：`hyperframes` — `blocks/halftone-field.mdx`（cellSize 54 / gamma 12 / 四色阶 / 可选 30fps 阶梯量化）、`components/halftone-dissolve.mdx`（1.3s，dot 网格 + 阈值表按 ltr/center/noise 排序）
- **Remotion**：网格与阈值表在 `useMemo` 里用**固定 LCG 种子**（源码 0x4a17f03d）算一次，逐帧只按 (table, progress) 重绘 canvas；点半径 = f(亮度^gamma)。转场时每个点自己开窗成 B 的 `clipPath`，窗口合并即完成。轻量替代：`radial-gradient` + `background-size: 54px` 做静态网点底，只动 `background-position`。
- **镜头**：图片/人像的印刷化处理、章节底纹、纸媒风转场。

### 14 · 有序抖动 ordered dither

- **视觉**：画面从双色噪点里"解出"色彩，逐级降到干净图像，像老式印刷/游戏机的色阶。
- **来源**：`hyperframes` — `components/ordered-dither-pass.mdx`（Bayer matrix 2/4/8，levels 2–6，0.25s 浮入 + 1.6s `power1.inOut` ramp）
- **Remotion**：源图在挂载时栅格化到低分辨率 offscreen buffer（一次）；每帧对每个像素做 `(src, bayer[(x%N)*N+(y%N)], amount)` → 量化色；`levels=2` 时只有纸色与强调色两色。**必须用有序 dither，不用 error diffusion**，否则逐帧状态不定、无法 seek。
- **镜头**：图片入场、故障/低比特段落、印刷风封面。

### 15 · 纸片拼贴 paper-collage

- **视觉**：一叠撕边纸片盖住画面，然后一片片沿各自弧线飞走，露出内容；每片纸有自己的纹理、倾斜和投影。
- **来源**：`hyperframes` — `components/paper-collage-reveal.mdx`（6 片，IN 1.35s，首片 0.1s 起，单片 0.45s 错峰，`rotation 8–15°` 随机正负，tone cream/kraft/mixed）
- **Remotion**：每片的轮廓点、矩形、倾斜、飞走向量在挂载时用**固定种子**算成表；逐帧只插值进度。投影必须放在 `clip-path` **之外**（`filter: drop-shadow` 挂在被裁剪元素外层），否则阴影会被裁掉。撕边用 2–3 段 `polygon` 或 SVG path，边缘加 1px 纸芯色。
- **镜头**：章节转场、情绪化开场、剪贴簿式回顾。

### 16 · 撕纸转场 torn-paper-rip

- **视觉**：一条毛糙的纸裂从画面一侧撕到另一侧，撕口露出 6–14px 纸芯，旧景沿撕向抬起并拖长阴影。
- **来源**：`hyperframes` — `components/torn-paper-rip.mdx`（IN 1.0s：前 20% 行程 `power2.in`"纸在抵抗"，然后 `power3.out` 一下撕开；roughness 55/20–90）
- **Remotion**：一条边表（低频游走 + 每顶点纤维抖动）固定种子算一次，逐帧只推进 x；旧景层用该 path 做 `clipPath`，`translate` 朝撕向并放大 1.02、阴影 `drop-shadow` 随行程从 0 长到 18px。HOLD 阶段 B 层完全静止。
- **镜头**：章节切换、纪实/人文段落、纸质素材之间的换页。

### 17 · 墨渗揭示 ink-bleed-reveal

- **视觉**：新画面从一滴墨点开始洇开，边缘是须状渗边，快慢不匀地吃掉旧景。
- **来源**：`video-shotcraft` — `references/shots/transition/print-texture-transitions.md`；`demos/transition/print-texture-transitions/InkBleedReveal.tsx`
- **Remotion**：SVG mask 里画白圆，挂 `feTurbulence(fractalNoise, baseFrequency 0.02, octaves 3, seed 固定)` + `feDisplacementMap scale 60→160` 随帧涨；半径 f20–98 从 0 到 1450px、`Easing.out(Easing.quad)`，再乘 `1 + 0.08·sin(0.32f)·env`（env 末 20f 归零）做"墨的脾气"；墨边两层圆领先 20–42px（外沿 0.42 + 3.2px 羽化 / 内芯 0.86 + 1px）；洇满后**摘掉 mask**，否则亚像素抖动永不静止。
- **镜头**：叙事调性的换景、书写/手记主题、纸媒专题片。

### 18 · 颗粒溶解 grain-dissolve

- **视觉**：一行字"沸腾"成噪点颗粒，噪点云再凝聚成一个更大的发光短标。
- **来源**：`video-shotcraft` — `references/shots/outro/grain-dissolve.md`；`demos/outro/grain-dissolve/GrainDissolve.tsx`（60f）
- **Remotion**：滤镜链 `feTurbulence(baseFrequency 0.9→1.3) + feDisplacementMap(0→52) + feGaussianBlur(0→1.1px)` 由同一条 `burst` 曲线（t 0.13–0.28, outCubic）驱动；`seed = floor(t*46)` 逐帧换图才有"沸腾"；t 0.60–0.71 交叉淡化换字（发生在最沸腾时看不出穿帮）；t 0.68–0.90 `lock` 把位移与模糊拉回 0 凝固。SVG 按 1920 原尺寸栅格化，颗粒才细。
- **镜头**：收尾"XX. Now Live"、长句压缩成品牌短标、能量聚合拍。

### 19 · 拍立得连闪 paparazzi-flash

- **视觉**：三次白闪，每次硬切到同一画面更近的裁切（全景→卡片→特写），闪前有对焦框预告，快门余韵下沉后停在特写。
- **来源**：`video-shotcraft` — `references/shots/rhythm/beat-cut-moves.md`（A 式）；`demos/rhythm/beat-cut-moves/PaparazziFlash.tsx`（140f）
- **Remotion**：三闪切点钉 **30 / 52 / 70**（间隔 22f→18f 渐紧）；每闪白层 `opacity 0.95→0` 走 **4f** ease-out + 闪帧 ±2px 哈希抖动；切入视图 `scale 1.03→1` 6f + `y −16→0` 余韵；裁切 `zoom 1.0 / 1.6 / 2.8` 层层逼近；下一闪前 8f 对焦框从 1.3× 收到范围；末段 hold 70f 只做 1→1.015 缓推。
- **镜头**：颁奖/加冕式高光、关键数字定格、封面"拍摄"仪式感。

### 20 · 中性暖白闪 editorial-flash-overlay

- **视觉**：一次克制的暖白闪光叠在硬切上，带一点旋转的眩光条，0.2s 内退干净。
- **来源**：`hyperframes` — `blocks/editorial-flash-overlay.mdx`（4s / 129 行）
- **Remotion**：命中点 `hit = max(0.12, duration*0.58)`；wash `opacity 0→0.92` 用 **0.04s `power4.in`**（几乎瞬间），随后 0.18s `power3.out` 归零；眩光条 2 层，`rotation −5°`、`xPercent 8`、`scale 1→1.18`，0.34s 退场；全层 `mixBlendMode: 'screen'`。它只负责盖住硬切，**不当装饰光效**。
- **镜头**：硬切接缝、社交封面揭示、章节突转。

### 21 · 卡群翻飞 card-flock-tumble

- **视觉**：三张页卡像被甩出的扑克在 3D 里翻飞，列队站定后慢转，突被吸进中心炸出烟雾环，巨字穿环而出。
- **来源**：`video-shotcraft` — `references/shots/transition/card-flock-tumble.md`；`demos/transition/card-flock-tumble/CardFlockTumble.tsx`（4.5s）
- **Remotion**：k0→k1→k2 三姿态用**一条 Catmull-Rom 样条**（分段 lerp 会出台阶），`Easing.out(Easing.cubic)` 跑 44f，全程**零 blur**；站定后 `ry +0.34°/f` 永不静止；收束 10f `Easing.in(Easing.quad)`；烟雾环单个、`feTurbulence` 三组位移 + `screen` 叠加；巨字在收束后 4f 砸入：14f `1.22→1`、字距 `+0.06em→−0.025em`。
- **镜头**：全片能量顶点的功能群→口号转场、高潮段。

### 22 · 主题涟漪 palette-theme-ripple

- **视觉**：命令面板收缩成一个亮点，深色从该点以圆形涟漪荡开，整个界面"换肤"，相机顺势退回。
- **来源**：`video-shotcraft` — `references/shots/interaction/theme-switch-moves.md`（B 式）；`demos/interaction/theme-switch-moves/PaletteThemeRipple.tsx`（156f）
- **Remotion**：命令面板先"CRT 关机"收缩（纵向压成亮线 → 横向收成点，5f），亮点钉 5f；涟漪 `clip-path: circle(r)`，r 6px→1260px（≈圆心到最远角×1.1），强 ease-out，**起始帧 = 亮点结束帧、圆心 = 收缩点**；3px 白热环 + 珊瑚外辉，晚 4f 一道回声环；深色版 `scale 1.035→1` 坐实。
- **镜头**：产品"换主题"叙事、界面状态突变、"一键切换"的功能演示。

### 23 · 四宫格并行 quad-split

- **视觉**：画面硬切成 2×2，四个象限各跑各的微场景，关键节拍错开 3–6 帧，信息轰炸感。
- **来源**：`video-shotcraft` — `references/shots/rhythm/quad-split-parallel-scenes.md`（90f）
- **Remotion**：`gridTemplateColumns: '1fr 1fr'` 四个独立 `Sequence`，各自内容用**不同**的微动作（打字/急推/逐词/交互链），起点错 3–6f；全程**无转场**，靠 `border: 1px` 或 2px 留白分格；末 28f 终态 hold。
- **镜头**：功能密集段、预告片密度峰值、"同时发生"的蒙太奇。

### 24 · 发光描边 electric-border

- **视觉**：卡片外沿一圈电流虚线在跑，带 4px 外发光，像通电。
- **来源**：`motion-anything` — `recipes/web/electric-border/electric-border.css`（2px dashed 6/6 + `drop-shadow(0 0 4px)` + `translateX(6px)` 0.9s linear 循环）
- **Remotion**：把 `animation` 换成帧驱动：`translateX(${(f%27)/27*6}px)`，`border-style: dashed`、`stroke-dasharray: 6 6`、`filter: drop-shadow(0 0 4px ${accent})`；发光色只取强调色一档，**不要彩虹渐变**。同族 `border-beam` 可做纸媒里的"烫金边"（金色 + 0.5px 实线 + 内侧 1px 高光）。
- **镜头**：重点卡片选中态、关键结论框、"正在生成"的活性提示。

### 25 · 液态金属 / 丝绸 GPU 光 liquid-chrome & silk

- **视觉**：整屏缓慢流动的金属/丝绸光影，作为文字背后的品牌级底，不是特效主体。
- **来源**：`motion-anything` — `recipes/web/liquid-chrome/liquid-chrome.js`、`recipes/web/silk/silk.js`（配 `recipes/web/_fx/shaderbg.js` 无依赖 WebGL；同族 `ferrofluid`、`waves`、`faulty-terminal`）
- **Remotion**：Remotion 里不要用 `requestAnimationFrame` 循环——把 shader 的 `u_time` 直接绑 `frame/fps`，用 `<canvas>` + 一个 `useEffect` 按帧重绘（或用 `@remotion/three`）。护栏（源码 `restraint`）：**一屏只允许 1 个 GPU 背景**，文字后面必须加 scrim（`linear-gradient` 40%→0 的暗角），否则读不清。
- **镜头**：封面底、章节过渡、暗场品牌段（不适合信息密集镜）。

### 26 · 纸感章节页 editorial chapter page

- **视觉**：超大章节编号占左栏、竖分隔线、标题遮罩上推、短横线生长——像杂志的分辑跨页，不是"PPT 页眉"。
- **来源**：`hyperframes-motion-library` — `templates/chapter-title/design.md` + `index.html`；画风 `styles/catalog.json#paper-editorial`
- **Remotion**：横屏编号 320px / 竖屏 380px，标题 108–128px；编号 `yPercent 105→0` 0.7s `expo.out` → 分隔线 `scaleY 0→1` `power3.inOut` → 短横线 `width 0→96` → 标题遮罩上推 0.66s `expo.out` → 副标/要点 `y 12→0` `power2.out`；4.0s 整体 `clip-path: inset(0 100% 0 0)` 0.4s `power3.in` 擦出。竖屏 `padding-bottom: 210px` 避平台 UI。
- **镜头**：章节分隔、栏目封面、系列片的分辑页。

---

## 三、Remotion 落地约定（所有条目共用）

1. **一切按帧驱动**：`const f = useCurrentFrame()`，配 `interpolate(f, [a,b], [x,y], { easing, extrapolateLeft/Right: 'clamp' })`。
   不用 CSS `@keyframes`/`gsap.to`——导出和 seek 会不同步。
2. **时间常量化**：每个组件导出 `export const XXX_DURATION = 55;`，与 `<Sequence durationInFrames>` 同源。
3. **IN / HOLD / OUT 信封**：IN 固定时长、HOLD 弹性且**真静止**、OUT ≤0.5s。短于 IN+OUT 时等比压缩，不要拉伸曲线。
4. **确定性**：所有随机用固定种子（`mulberry32(seed)` 或 LCG），`feTurbulence` 的 `seed` 写死；同一帧任意顺序 seek 结果必须一致。
5. **材质用 SVG filter**：`feTurbulence + feDisplacementMap + feGaussianBlur` 是纸/墨/噪点的主力；滤镜盒子要外扩，否则边缘被裁。
6. **混合模式**：纸墨 `multiply`、光效 `screen`、阴影 `normal`——三者不要混用在同层。
7. **字体**：中文衬线栈 `"Songti SC", "Source Han Serif SC", "Noto Serif CJK SC", serif`；无衬线 `"PingFang SC", "Source Han Sans SC", "Microsoft YaHei", sans-serif`；数字 `fontVariantNumeric: 'tabular-nums'`。
8. **竖屏安全区**：1080×1920 画布，内容锚 x 185–895 / y 300–1460（本工作区 `safeScale 0.8`），字号按最终像素量（字幕 ≥56px）而不是 `fontSize` 数字。
9. **一镜一手法**：同一支片里 01–26 各用一次即可；整画面级冲击全片 ≤3 处。

---

## 四、建议的搭建顺序

| 阶段 | 建什么 | 理由 |
|---|---|---|
| 第一批 | 26（章节页）、03（纸卡）、07（下划线）、09（索引列表） | 纯排版 + 纸材质，不依赖滤镜，一天能出 4 个镜头 |
| 第二批 | 02（满幅首词）、04（双字体强调）、08（标题降级）、10（编辑分栏） | 建立"层级会变化"的能力，编辑感的主力 |
| 第三批 | 19（连闪）、20（暖白闪）、12（套色）、13（半调） | 材质与冲击，决定"像不像杂志" |
| 第四批 | 01（文字遮罩）、15（拼贴）、16（撕纸）、17（墨渗） | 重资产，先有前 3 批再上 |
| 收尾 | 18（颗粒溶解）、21（卡群翻飞） | 只在大高潮/收尾用，一年用两次 |
