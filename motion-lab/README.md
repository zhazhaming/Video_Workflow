# motion-lab：AI 视频动效模板实验

> **新：杂志编辑风高级素材库已上线** → [`advanced/README.md`](advanced/README.md)
> 12 个可逐镜选取的独立动效组件（玻璃 / 液态金属 / 半调拼贴 / 跑马灯 / 快门等）+ 36s 样片，
> 打开 [`advanced/index.html`](advanced/index.html) 直接看。
>
> **工作流录屏演示** → [`workflow-demo/README.md`](workflow-demo/README.md)：真实浏览器录屏 + 昨天口播 + 全句字幕，55s 竖屏成片。

> 用历史成片 **《比亚迪：卖 427 万辆，一台车只赚 9400 块》**（`co-20261125-1`，64s）
> 做同一内容、只改动效层的对比：**10 个动效改进版 + 1 个原片基线**。
> 文案、配音、BGM、画面全部不变，直接看动效差异。

## 一、先看什么

| 文件 | 说明 |
|---|---|
| `index.html` | **双击打开**：11 支视频的本地画廊，按顺序点播 |
| `videos/00-original.mp4` | 原片基线（`backend/storage/renders/co-20261125-1/final.mp4`） |
| `videos/01-whip-pan.mp4` … `videos/10-countup-punch.mp4` | 10 个动效改进版，1080×1920，约 62–66s |
| `videos/_contact-sheet.jpg` | 10 个版本代表帧拼图（转场版取切点，09/10 取 2s 浮层） |
| `videos/_compare-transitions.mp4` | 10 个版本同一转场段落的 5×2 并排对比（2.2s） |

建议按 **01 → 10** 顺序看，每支重点看三处：**0–3s 开场钩子、8s 第一次切镜、数据段（427 万辆 / 9400 / 541 亿）**。

## 二、10 个动效改进版

> 共同点：首镜保持 dissolve + push；从第 2 镜开始套用各自的动效模板。
> 转场重叠帧改变会改变镜头起点，因此每个变体都按新时间轴**重新预混了旁白**，音画仍逐句对齐。
> 这期是 9 个图片镜，切点画面完整，能看清转场到底“翻”了什么。

| # | 文件 | 动效模板 | 切点转场 | 主运镜 | 浮层 | 借鉴来源 |
|---|---|---|---|---|---|---|
| 1 | `01-whip-pan.mp4` | 甩镜位移 | `whip_pan` ×8 | pan_left / pan_right 逐句交替 | — | [remocn · whip-pan](https://github.com/Remocn/remocn/blob/main/registry/remocn/whip-pan/index.tsx)、[WhipPan.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/WhipPan.glsl) |
| 2 | `02-zoom-blur.mp4` | 光学变焦模糊 | `zoom_blur` ×8 | dolly_zoom / push / pull | — | [remocn · zoom-blur](https://github.com/Remocn/remocn/blob/main/registry/remocn/zoom-blur/index.tsx)、[CrossZoom.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/CrossZoom.glsl) |
| 3 | `03-luma-wipe.mp4` | 亮度擦除 | `luma_wipe` ×8 | parallax / orbit | — | [LumaWipe.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/LumaWipe.glsl) |
| 4 | `04-mask-reveal.mp4` | 圆形遮罩展开 | `mask_reveal` ×8 | orbit / tracking | — | [remocn · mask-reveal-up](https://github.com/Remocn/remocn/blob/main/registry/remocn/mask-reveal-up/index.tsx) |
| 5 | `05-flip-3d.mp4` | 3D 翻页 | `flip_3d` ×8 | tracking / orbit | — | [remocn · page-turn](https://github.com/Remocn/remocn/blob/main/registry/remocn/page-turn/index.tsx)、[InvertedPageCurl.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/InvertedPageCurl.glsl) |
| 6 | `06-glitch-split.mp4` | RGB 故障错位 | `glitch_split` ×8 | handheld / punch | — | [GlitchMemories.glsl](https://github.com/gl-transitions/gl-transitions/blob/master/transitions/GlitchMemories.glsl)、[remocn · rgb-glitch-text](https://github.com/Remocn/remocn/blob/main/registry/remocn/rgb-glitch-text/index.tsx) |
| 7 | `07-blur-slide.mp4` | 纵向模糊推移 | `blur_slide` ×8 | tilt_up / tilt_down | — | [shorts-kit · wipe-transitions](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/transition/wipe-transitions.md) |
| 8 | `08-light-leak.mp4` | 漏光过渡 | `light_leak` ×8 | push / pull / dolly_zoom | — | [remocn · light-leak](https://github.com/Remocn/remocn/blob/main/registry/remocn/light-leak/index.tsx) |
| 9 | `09-kinetic-type.mp4` | 逐词弹入 kinetic type | 硬切 `cut` | punch（16f 一拍） | `kinetic` ×3：427 万辆 / 每台 9400 / 垂直整合 | [codrops-kinetic-typo · Type.js](https://github.com/marioecg/codrops-kinetic-typo/blob/master/js/gl/Type.js) |
| 10 | `10-countup-punch.mp4` | 数字冲击 + 卡点推镜 | `cut` ×7 + `flash` ×1 | punch | `countup` ×3：427 万辆 / 9400 元 / 541 亿 | [remotion-bits · BasicCounter](https://github.com/av/remotion-bits/blob/master/docs/src/bits/examples/animated-counter/BasicCounter.tsx)、[beat-cut-moves](https://github.com/howznguyen/shorts-kit/blob/main/docs/shots/rhythm/beat-cut-moves.md) |

### 每个版本改了什么（实现层）

- **01 甩镜**：`whip_pan` = 240px 位移 + 8° 斜切 + 14px 方向模糊 + 速度光带；镜头逐句 pan 反向，强化“甩”的连续感。
- **02 变焦模糊**：`zoom_blur` = 1.45→1 缩放 + 18→0px 模糊 + 首帧高光溢出；dolly_zoom 放在开场与数据镜。
- **03 亮度擦除**：斜向软边 `mask-image` 从左缘 20% 扫到全显，首帧已有内容，不会出现纯白空镜。
- **04 遮罩展开**：`clip-path: circle()` 从中心 12% 扩到 94%，圈外压暗角形成 iris；配合 orbit 环绕运镜。
- **05 3D 翻页**：`perspective 1600` + `rotateY 88°→0°` + 落定前压暗，像纸页翻到下一章。
- **06 RGB 错位**：三通道 screen/multiply 错位 + 扫描线 + 横向切片，转场 11 帧内完成，不拖节奏。
- **07 模糊推移**：纵向 140px 位移 + 16px 模糊，适合章节级切换，比 slide 更柔。
- **08 漏光**：暖色径向光 + 斜向高光带 screen 叠加，首帧最亮、10 帧内退干净。
- **09 kinetic type**：每个词错 3 帧弹入，过冲 1.16 后回 1，关键词用强调红；三镜各挂一条。
- **10 count-up punch**：数字 36 帧滚到目标值，叠 16 帧一拍的 1.12→1 缩放脉冲；427 万辆 / 9400 元 / 541 亿三处。

## 三、模板库调研结论

调研与下载产物在：

- `templates/catalog.json` —— 13 个仓库的许可、体积、可借鉴项索引
- `templates/README.md` —— 每个仓库能借什么、上手顺序、许可提醒
- `sources-motion-techniques.md` —— **19 个动效技术清单** + 4 套组合配方（开场数字钩 / 段落切换 / 数据段 / 结尾落版）

19 个动效中，本次已落进引擎并跑成片的有：

| 已落地 | 引擎实现 |
|---|---|
| Luma Wipe | `luma_wipe` 转场（CSS mask 软边） |
| Whip Pan | `whip_pan` 转场（位移+斜切+方向模糊+光带） |
| Optical Zoom Blur | `zoom_blur` 转场 |
| Mask Reveal | `mask_reveal` 转场（iris + 暗角） |
| Page Flip | `flip_3d` 转场 |
| RGB Split Glitch | `glitch_split` 转场（三通道 + 扫描线 + 切片） |
| Light Leak | `light_leak` 转场 |
| Blur Slide | `blur_slide` 转场 |
| Kinetic Type | `kinetic` 浮层 |
| Count-Up | `countup` 浮层 |
| Beat Punch-In | `punch` 运镜（16f 一拍） |
| Parallax Depth | `parallax` 运镜 |
| Orbit | `orbit` 运镜 |
| Tracking | `tracking` 运镜 |

**尚未落地、值得下一轮做**：Split-Flap 翻牌、Marker Underline 手绘下划线、Blinds 3D 百叶擦除、Speed Ramp 变速、Lower Third 人名条、Shader Text Reveal、Ken Burns。前三个最适合补进短视频模板库；Speed Ramp 需要注意音画同步。

## 四、引擎改动（本次）

全部是**增量**，不改变旧 props 行为：

1. `remotion-engine/src/dv/motion.tsx`
   - 新增运镜：`orbit` / `parallax` / `punch` / `tracking`
   - 新增转场：`whip_pan` / `luma_wipe` / `mask_reveal` / `flip_3d` / `zoom_blur` / `glitch_split` / `blur_slide` / `light_leak`
2. `remotion-engine/src/dv/Overlays.tsx`
   - 新增浮层：`kinetic`（逐词弹入）/ `countup`（数字冲击 + 拍点缩放），放在画面卡下方 y≈1135，避开主体与字幕安全区
3. `remotion-engine/src/dv/timeline.ts` + `backend/app/timeline_spec.py`
   - 同步新增转场的重叠帧数（跨语言测试 `backend/tests/test_timeline_spec.py` 已通过）
4. `motion-lab/build_variants.py`
   - 生成 10 个变体 props，并按新时间轴逐变体重预混旁白（`voice/projects/co-20261125-1/motion-lab/<id>.wav`）

> 转场/运镜只改 props 的 `enterTransition` / `camera` / `camIntensity` / `overlay` 字段；
> 文案、场景、配音单句均未改动。

## 五、复现

```bash
# 1. 生成 10 个变体 props + 变体旁白
python -X utf8 motion-lab/build_variants.py

# 2. 逐个渲染（Windows，12 核建议 --concurrency 6；不要多开，Chrome 会抢 CPU）
cd backend
python -X utf8 tools/render_video.py --props ../motion-lab/props/01-whip-pan.json \
  --out ../motion-lab/videos/01-whip-pan.mp4 --concurrency 6
# ……其余 9 个同理

# 3. 校验
cd ../remotion-engine && npx tsc --noEmit
cd ../backend && python -X utf8 -m pytest tests/test_timeline_spec.py -q
```

## 六、验收与取舍建议

看片时按这 5 条打分（每条 1–5 分）：

1. **切点可读性**：转场中主体/字幕是否仍可读，有没有 0.3s 以上的纯空镜；
2. **信息不遮挡**：动效是否盖住字幕、数据卡、主体；
3. **重复疲劳**：同一转场连续用 8 次是否腻，适合“全片统一”还是“仅切点使用”；
4. **情绪匹配**：悬疑/数据/结论段是否用对了强弱；
5. **成本**：全屏 blur / 三层 DOM 的渲染耗时是否可接受。

**初步建议（等你看完成片再定）**：

- **优先入库**：`zoom_blur`、`luma_wipe`、`flip_3d`、`kinetic`、`countup`、`light_leak`
- **按题材选用**：`whip_pan`（快节奏/热点）、`mask_reveal`（揭秘/拆解）、`glitch_split`（故障/反转）、`blur_slide`（章节过渡）
- **慎用**：`glitch_split` 全片连续 8 次会显得脏；`light_leak` 在浅色纸感画面上过亮会洗掉细节；`punch` 全片连续使用会晕。

## 七、已知限制

- 这期画面是**浅色纸感 + 插画卡**，漏光/故障类在浅底上比暗底弱；入库前建议在暗场模板上也各跑一版。
- 变体只改动效层，**没有重写分镜**；如果要验证“动效 + 新分镜”的组合，需要另起一条。
- 10 个版本共用同一套画面，差异集中在切点与运镜；`kinetic` / `countup` 两版还额外叠了文字层，和底部字幕会有语义重复，正式使用时应二选一。
- `glitch_split` / `flip_3d` 在过渡帧会复制 3 层场景 DOM，比普通转场更吃渲染；成片已按 `--concurrency 6` 验证可跑。
- 所有模板仓库仅作**只读参考**，未 `npm install`、未把第三方代码直接拷进引擎；实现是按思路重写的 CSS/React。
