# motion-lab/templates —— 动效参考仓库

本目录是从 GitHub 调研、筛选并下载的竖屏短视频 / 动效模板参考库，服务于后续「以历史成片为基础做 10 个动效改进版」。
**只做只读参考，不安装依赖、不接入渲染引擎**；所有仓库均 `git clone --depth 1`（部分大仓库用 `--filter=blob:none` + sparse checkout 只取源码）。

- 下载仓库：**13 个 git 克隆 + 1 个超大仓库关键文件抽取**
- 总体积：**约 68 MB**（gl-transitions 原仓库 1 GB+，只取 29 个 shader）
- 机器可读索引：[`catalog.json`](./catalog.json)
- 动效技术清单：[`../sources-motion-techniques.md`](../sources-motion-techniques.md)

## 目录一览

| 目录 | 来源 / 许可 | 大小 | 能借鉴什么 | 对应动效 |
|------|-------------|------|------------|----------|
| `remocn/` | [Remocn/remocn](https://github.com/Remocn/remocn) · MIT | 50 MB | 792 个 Remotion 组件 + 919 个预设；转场用 `@remotion/transitions` 的 `TransitionPresentation` 写，caption-* 覆盖逐词字幕 | whip pan、zoom blur、mask reveal、light leak、page turn、RGB glitch、count-up、parallax、speed ramp、split-flap |
| `shorts-kit/` | [howznguyen/shorts-kit](https://github.com/howznguyen/shorts-kit) · MIT | 3.5 MB | 173 张镜头卡（camera / typography / transition / rhythm / effects），带帧参数与“已知陷阱”；`src/shared/motion/gsap.ts` 示范 GSAP 挂 Remotion 时钟 | beat punch-in、speed ramp、kinetic type、blinds wipe、page turn、marker underline |
| `remotion-bits/` | [av/remotion-bits](https://github.com/av/remotion-bits) · MIT（README 声明，无 LICENSE 文件） | 2.1 MB | AnimatedText / AnimatedCounter / TypeWriter / LowerThird / KenBurns 等单文件组件 + 46 个示例 | count-up、typewriter、lower third、ken burns、glitch-in、stagger |
| `remotion-template-tiktok/` | [remotion-dev/template-tiktok](https://github.com/remotion-dev/template-tiktok) · Remotion 商业许可 | 139 KB | 官方 9:16 字幕模板：Whisper 词级时间戳 → 逐词高亮 / 分页；`CaptionedVideo` 的切页与安全区 | 词级字幕、kinetic type |
| `tiktok-video-skills/` | [iart-ai/tiktok-video-skills](https://github.com/iart-ai/tiktok-video-skills) · MIT | 269 KB | 4 个竖屏技能：caption-animation、countdown-video（含 digit-flip）、lower-thirds、short-form-video（留存节奏） | 字幕、翻牌倒计时、lower third |
| `gl-transitions/` | [gl-transitions/gl-transitions](https://github.com/gl-transitions/gl-transitions) · MIT | 133 KB | **关键文件抽取**：LumaWipe、WhipPan、CrossZoom、GlitchMemories、InvertedPageCurl 等 29 个 `.glsl` + LICENSE | luma wipe、whip pan、zoom blur、page curl、glitch |
| `gl-transition-libs/` | [gre/gl-transition-libs](https://github.com/gre/gl-transition-libs) · MIT | 560 KB | 把上面的 GLSL 跑在 WebGL / regl / gl-react 的最小运行时，含 shader 校验与编译 | 同上（WebGL 落地参考） |
| `motion-canvas/` | [motion-canvas/motion-canvas](https://github.com/motion-canvas/motion-canvas) · MIT | 4.2 MB | 代码驱动动画引擎：easing / spring / sequence 抽象干净，适合借“一镜 = 一串步骤”的组织方式 | kinetic type、parallax、count-up |
| `animejs/` | [juliangarnier/anime](https://github.com/juliangarnier/anime) · MIT | 1.1 MB | `src/easings`、timeline、stagger 实现短小清晰；sparse checkout 只保留 src | 缓动、交错、kinetic type |
| `animated-lower-thirds/` | [noeal-dac/Animated-Lower-Thirds](https://github.com/noeal-dac/Animated-Lower-Thirds) · MIT | 1.5 MB | OBS 用 HTML/CSS/JS 人名条：滑入、停留、滑出 + 主题色 | lower third |
| `codrops-kinetic-typo/` | [marioecg/codrops-kinetic-typo](https://github.com/marioecg/codrops-kinetic-typo) · MIT | 1.6 MB | canvas/WebGL 字体粒子化与逐字变形；`js/gl/Type.js` 展示字形采样与噪声 | kinetic type、mask reveal |
| `lottie-studio/` | [diffusionstudio/lottie](https://github.com/diffusionstudio/lottie) · MIT | 2.6 MB | 浏览器内生成 / 编辑 / 导出 Lottie 的工作台；`src/lib/lottie.ts`、`export.ts` 说明 JSON 结构与导出 | Lottie 资产 |
| `lottiefiles-motion-design-skill/` | [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) · MIT | 228 KB | LottieFiles 官方动效原则：timing、easing、choreography、Disney 十二原则 | 节奏与缓动检查表 |
| `motion-skills/` | [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) · MIT | 82 KB | 56 个 AI 动效技能索引（19 个包），含 tiktok-video / explainer / data-animation / lower-third 的“渲染一帧→自检”流程 | 动效落地检查流程 |

## 方向覆盖

| 调研方向 | 对应仓库 |
|----------|----------|
| Remotion 官方/社区模板（竖屏、字幕、转场、text animation） | `remotion-template-tiktok`、`remocn`、`remotion-bits`、`shorts-kit` |
| 转场库（GLSL / Remotion TransitionPresentation） | `gl-transitions`、`gl-transition-libs`、`remocn`、`shorts-kit` |
| 动效/动画库 | `motion-canvas`、`animejs`、`codrops-kinetic-typo` |
| Lottie 动画资源/生成 | `lottie-studio`、`lottiefiles-motion-design-skill` |
| 竖屏模板 / 字幕条 / 数字滚动 / 标题动效 | `tiktok-video-skills`、`animated-lower-thirds`、`shorts-kit`、`codrops-kinetic-typo` |

## 建议上手顺序

1. **`remocn`**：先看 `registry/remocn/whip-pan/index.tsx`、`light-leak/index.tsx`、`zoom-blur/index.tsx`——都是可直接改造的 `TransitionPresentation`。
2. **`shorts-kit`**：读 `docs/shots/` 的 transition / typography / rhythm 三组镜头卡，把“帧参数 + 陷阱”抄成自己的配方表。
3. **`remotion-bits`**：取 `AnimatedCounter.tsx`、`TypeWriter.tsx`、`LowerThird.tsx` 三个单文件，先做竖屏适配。
4. **`gl-transitions` + `gl-transition-libs`**：确定要用 GLSL 转场时再看，先抄 LumaWipe / WhipPan 的算法，不必上 WebGL。
5. **`animated-lower-thirds` / `codrops-kinetic-typo`**：分别补“人名条版式”和“标题级 kinetic type”的视觉参考。

## 下载说明与限制

- 当前网络直连 GitHub 很慢（clone 约 10–30 KB/s，且偶发 `Empty reply from server`），实际使用 `gh-proxy.com` 镜像 + `--depth 1 --filter=blob:none`，再按目录 sparse checkout；因此部分仓库**不是完整工作树**：
  - `animejs` 只保留 `src/`；
  - `remotion-template-tiktok` 未下载 `public/sample-video.mp4` 等媒体；
  - `remotion-bits` 只保留 `src/`、`skills/`、`docs/src/bits/`（示例代码），未取文档站图片；
  - `remocn` 只保留 `registry/` 与 `content/docs/`，未取站点资源。
- `gl-transitions` 原仓库 1 GB+（大量预览图/GIF），按任务约定只 `curl` 了 29 个关键 shader 与 LICENSE/README。
- 各仓库保留 README、LICENSE 与关键源码；`catalog.json` 的 `local_path` 可直接用于后续脚本读取。
- **许可提醒**：`remotion-template-tiktok` 受 Remotion 商业许可约束；`shorts-kit` 依赖的 GSAP 是 Webflow “Standard No Charge” 许可；`remotion-bits` 无 LICENSE 文件（README 声称 MIT）。借鉴参数与实现思路没问题，整段复制前请确认许可。
