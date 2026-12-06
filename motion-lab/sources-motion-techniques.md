# 竖屏短视频动效技术清单（可借鉴到 Remotion）

> 调研时间：2026-11-30 · 目标：为「以历史成片为基础做 10 个动效改进版」提供可落地的动效参考。
> 所有源码已下载到 `motion-lab/templates/`（见 `catalog.json`）；下文路径均指本地克隆内的相对路径，链接指向 GitHub 原文件。
> 参数按 **30fps** 标注；竖屏安全区按工作区约定 x 185–895 / y 300–1460，运镜幅度 ≤1.1。

## 一、动效技术清单（19 项）

| # | 动效 | 视觉效果 | GitHub 来源（repo + 路径） | 可借鉴到 Remotion 的实现思路 |
|---|------|----------|----------------------------|------------------------------|
| 1 | **Luma Wipe 亮度擦除** | 灰度亮度图当遮罩，亮部先切换，像光把旧画面“烧”成新画面 | [gl-transitions · transitions/LumaWipe.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/LumaWipe.glsl) | 灰度 luma 图当遮罩，`interpolate` 阈值 0→1，用 CSS `mask-image` 或 canvas 逐像素混两张 `AbsoluteFill`；`step()` 换成软边过渡更自然。 |
| 2 | **Whip Pan 甩镜** | 画面快速横移，沿运动方向拉伸模糊，切镜像甩头 | [remocn · registry/remocn/whip-pan/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/whip-pan/index.tsx) | 直接复用其 `TransitionPresentation`：位移 ±110%、`scaleX 1.12`、`blur 24px`，用 `sin(πt)` 做速度包络，进出帧各留 8 帧缓动。 |
| 3 | **Optical Zoom Blur 光学变焦模糊** | 镜头猛推/拉，画面边缘拖出放射状虚影 | [remocn · zoom-blur/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/zoom-blur/index.tsx) · [gl-transitions · CrossZoom.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/CrossZoom.glsl) | `scale 1→1.4` 叠 3 层同帧、逐层降透明并加 blur；或 CSS `filter: blur(0→18px)` + scale，切点前 6 帧起爆。 |
| 4 | **Mask Reveal 遮罩揭示** | 文字/画面从一条缝或形状里被“推”出来 | [remocn · mask-reveal-up/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/mask-reveal-up/index.tsx) | `overflow: hidden` 容器内层 `translateY(distance→0)` 配 spring；形状揭示把 `clip-path: polygon()` 关键点插值，别逐帧重建 DOM。 |
| 5 | **Kinetic Type 动态字体** | 单词逐个弹入、缩放、旋转，跟着语音/节拍走 | [codrops-kinetic-typo · js/gl/Type.js](https://github.com/marioecg/codrops-kinetic-typo/blob/master/js/gl/Type.js) · [shorts-kit · typography/type-assembly-moves.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/typography/type-assembly-moves.md) | 按词切分，`delay = i*2f`，spring 控 scale/rotate；只给一个关键词换色/加粗，其余词保持基线，避免整句乱跳。 |
| 6 | **Count-Up 数字滚动** | 数字从 0 跳到目标值，等宽字体不抖动 | [remotion-bits · BasicCounter.tsx](https://github.com/av/remotion-bits/blob/master/docs/src/bits/examples/animated-counter/BasicCounter.tsx) · [remocn · counter-reveal/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/counter-reveal/index.tsx) | `interpolate` 0→目标 + `Intl.NumberFormat`，`tabular-nums` 防抖动；末帧 `scale 1.06` 回弹 4 帧，千分位与单位同帧进场。 |
| 7 | **Parallax Depth 视差推拉** | 前后景以不同速度移动，平面画面出现纵深 | [remocn · parallax-depth/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/parallax-depth/index.tsx) · [shorts-kit · camera/depth-layer-moves.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/camera/depth-layer-moves.md) | 每层 `translateX = camera * (1/depth)`，近层快远层慢；每层多留 15% 画布防露边，配 1.02→1 的轻微 push。 |
| 8 | **Beat Punch-In 卡点推镜** | 鼓点瞬间画面放大 5–8%，再弹回 | [shorts-kit · rhythm/beat-cut-moves.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/rhythm/beat-cut-moves.md) · [remocn · hook-punch/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/hook-punch/index.tsx) | 读 BGM beats 命中帧，`scale 1→1.06` 用 `spring(200,12)` 再回 1；幅度 ≤1.1，只打重拍，连续两拍不叠加。 |
| 9 | **RGB Split Glitch RGB 分离故障** | 红蓝通道错位、横向撕裂几帧 | [remocn · rgb-glitch-text/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/rgb-glitch-text/index.tsx) · [gl-transitions · GlitchMemories.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/GlitchMemories.glsl) | 三层同文字 `mix-blend-mode: screen`，红/蓝各偏移 ±intensity，`clip-path` 横条切片；seed 固定、总时长 ≤6 帧。 |
| 10 | **Light Leak 漏光** | 暖色光斑从边缘扫过，像胶片漏光 | [remocn · light-leak/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/light-leak/index.tsx) | 多枚 `radial-gradient` 光斑 screen 混合，沿轴位移 + sin 强度包络；只在切点前后 12–20 帧出现，峰值 opacity ≤0.85。 |
| 11 | **Page Flip 翻页** | 画面像纸页卷起/翻开到下一页 | [gl-transitions · InvertedPageCurl.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/InvertedPageCurl.glsl) · [remocn · page-turn/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/page-turn/index.tsx) | CSS 3D：`perspective 1200` + `rotateY 0→180`，叠纸背渐变阴影；或按列切 12 片错峰翻，翻完卸载 3D 层换新页。 |
| 12 | **Speed Ramp 变速** | 动作中间骤慢再加速，强调关键瞬间 | [shorts-kit · rhythm/speed-ramp-freeze.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/rhythm/speed-ramp-freeze.md) · [remocn · speed-ramp-word/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/speed-ramp-word/index.tsx) | 分段缓动函数重映射帧号（0–20 慢、20–24 快），或 `OffthreadVideo playbackRate` + 冻结帧；注意音画同步。 |
| 13 | **Lower Third 人名条** | 左下角滑入姓名/头衔条，停 2 秒滑出 | [animated-lower-thirds · lower thirds/browser-source.html](https://github.com/noeal-dac/Animated-Lower-Thirds/blob/master/lower%20thirds/browser-source.html) · [remotion-bits · LowerThird.tsx](https://github.com/av/remotion-bits/blob/master/docs/src/bits/examples/staggered-motion/LowerThird.tsx) | 底板 `translateX(-110%→0)` + 文字 stagger 4f，hold 48f 后反向出场；竖屏把整体抬到 y≈1250，避开底部平台 UI。 |
| 14 | **Split-Flap / Rolodex 翻牌数字** | 数字像机场翻牌/滚轮逐格翻到目标值 | [remocn · caption-split-flap/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/caption-split-flap/index.tsx) · [tiktok-video-skills · digit-flip.md](https://github.com/iart-ai/tiktok-video-skills/blob/main/skills/countdown-video/references/digit-flip.md) | 每位数字一个 3D 翻片 `rotateX 0→-90` 换值，按位错峰 2f；等宽字体，翻动时加 0.02 scale 防边缘闪烁。 |
| 15 | **Marker Underline 手绘下划线** | 荧光笔/马克笔在关键词下扫过、画圈 | [remocn · marker-highlight/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/marker-highlight/index.tsx) · [shorts-kit · marker-underline-title.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/typography/marker-underline-title.md) | SVG path 用 `stroke-dasharray/dashoffset` 0→全长，圆头端点；叠 2% 固定 seed 抖动模拟手绘，颜色用主题强调色。 |
| 16 | **Typewriter 打字机** | 字符逐个出现，带光标闪烁 | [remotion-bits · TypeWriter.tsx](https://github.com/av/remotion-bits/blob/master/src/components/TypeWriter.tsx) · [tiktok-video-skills · caption-animation](https://github.com/iart-ai/tiktok-video-skills/blob/main/skills/caption-animation/SKILL.md) | `text.slice(0, floor(frame/2))`，光标 opacity 按 15f 周期闪；打完停 8f 再进下一句，标点处多停 2f。 |
| 17 | **Ken Burns 缓推** | 静态图缓慢推近/平移，像纪录片镜头 | [remotion-bits · KenBurns.tsx](https://github.com/av/remotion-bits/blob/master/docs/src/bits/examples/scene-3d/KenBurns.tsx) | `scale 1→1.08`、`translate 2–3%`，线性缓动贯穿整镜；图片 `objectFit: cover`，起止各留 4 帧静止。 |
| 18 | **Shader Text Reveal 着色器溶解字** | 文字被噪波/光带溶解显现 | [remocn · shader-text-reveal/index.tsx](https://github.com/Remocn/remocn/blob/main/registry/remocn/shader-text-reveal/index.tsx) · [remocn · RemocnShader.webgl.tsx](https://github.com/Remocn/remocn/blob/main/components/RemocnShader.webgl.tsx) | WebGL 把文字当纹理，噪声阈值 discard 做溶解；Remotion 可用 `@remotion/three`，或预渲染透明 WebM 叠层降成本。 |
| 19 | **Blinds / 3D Blade Wipe 百叶擦除** | 12 片 3D 叶片错峰翻转，像翻书换页 | [shorts-kit · transition/wipe-transitions.md](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/transition/wipe-transitions.md) | 12 片叶片 `rotateY 0→180`，spring damping 13/stiffness 75，片间延迟 `(i/11)^0.78`；翻完整层卸载换成新页。 |

## 二、组合配方（给 10 个改进版直接套）

### 配方 A：开场 3 秒数字钩子（0–90f）
`Count-Up`（第 0–24f 数字冲到目标）→ `Beat Punch-In`（命中重拍 +6% 推镜）→ `Kinetic Type`（关键词逐词砸入）→ `Marker Underline`（划出代价/结论）。
参考：remotion-bits `BasicCounter` + shorts-kit `beat-cut-moves` + codrops `Type.js`。

### 配方 B：段落切换（一个片子最多 2 种“重”转场）
- 轻切换：`Whip Pan`（横移甩镜）或 `Luma Wipe`（亮度擦除），时长 12–18f。
- 章节级：`Blinds Wipe` 或 `Page Flip`，时长 24–40f，前后各留 ≥30f 静止。
- 慎用叠用：连续两个重转场会像 PPT 翻页（shorts-kit 的明确警告）。

### 配方 C：数据段（3–5 秒讲清一个数）
`Count-Up` 到目标值 → `Split-Flap/Rolodex` 强调个位/百分位 → `Marker Underline` 圈出对比项 → `Parallax Depth` 让背景数据层缓慢横移，避免画面死。

### 配方 D：结尾落版
`Light Leak`（切点前 12f 起，暖色扫过）→ `Page Flip`/`Blinds Wipe` 收束 → 标题 `Mask Reveal` 上推 → 停 30f 以上再出 CTA。

## 三、参数与风险清单

- **帧率统一 30fps**：所有“帧数”按 30fps 写；若改 60fps，时长×2、spring 参数需重调。
- **转场预算**：60–110 秒的片子，重转场 ≤4 次，同一转场家族（位移/遮罩/3D）不连续使用。
- **故障类克制**：RGB split / glitch 单次 ≤6 帧，全片 ≤3 次；`seed` 固定，保证多次渲染一致。
- **模糊成本**：全屏 `filter: blur()` 每帧重算很贵，优先“缩放 + 低透明度重影”模拟 zoom blur。
- **安全区**：Lower Third、字幕条放在 y 1250 以上；推镜/视差幅度 ≤1.1，避免裁掉 x 185–895 之外的主体。
- **许可**：上述代码多为 MIT；`shorts-kit` 里 GSAP 是 Webflow “Standard No Charge” 许可，`remotion-template-tiktok` 受 Remotion 商业许可约束。借鉴思路/参数可以，整段复制前先确认许可。
