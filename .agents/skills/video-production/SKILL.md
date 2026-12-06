---
name: video-production
description: 短视频制作与渲染出片。用户要渲染、出片、成片、合成视频、写 Remotion 动画场景、做预览，或文案/配音已完成要进入制作阶段时使用。组装 props.json、TTS 配音落地、整轨预混、gen 场景编写、preview/final 渲染与验收；含 EditorialVideo 杂志编辑风素材库（12 个逐镜动效）。
---

# video-production：视频内容制作

从 script.json 到 `backend/storage/renders/<pid>/final.mp4`。创作判断（分镜编排、风格落实、gen 场景编写）由你完成，确定性执行走 CLI 工具。

## 前置检查

1. `backend/storage/projects/<pid>/script.json` 存在且合法（schema 见 `video-script` 的 script-schema）。
2. **科普/讲解类先确认机制卡**：`backend/storage/projects/<pid>/mechanism.json` 必须存在且字段完整（现象/反直觉/3 步因果/为什么难/代价/类比），台词只能引用卡内内容。没写机制卡 → 退回 `video-script` 先写卡再写词，**不许在制作阶段补台词**；拍板前跑 `review_script.py`（rubric + 复述测试）确认讲得清；`check_explain.py --advisory` 只做测量（硬闸门见 `references/acceptance.md`）。
3. 若 `plan.json` 不存在（没走 video-style 阶段）：先做**模板相关性判定**（总入口 ★规则），然后自己完成逐镜编排（camera/transition/grade/overlay...，规范见 `references/engine-contract.md` §枚举），落 `plan.json`；每镜必须写 `lines`（本镜覆盖的台词 id，连续、无重叠、全覆盖——切镜点的唯一入口），首镜必须满足「首帧画面事件」（0–2 秒），`plan.json` 写 `firstFrameEvent`。
4. 明确配音模式（四选一，默认走 `backend/.env` 的 `TTS_CLONE_VOICE` 即 clone=Bella，不再逐次确认；用户点名才切）：`clone`（默认，CosyVoice v2 预置 loongbella_v2，不传 `--voice` 自动生效，详见 `video-voiceover`）/ `tts`（edge-tts 备选）/ `custom`（用户提供音频）/ `none`（纯字幕+音乐）。
5. **先定路线**：`python -X utf8 backend/tools/route_select.py --project <pid>`（写 `route.json`，规则见 `../video-producer/references/routes.md`）。只有 script.json → A（`DataVideo`）；有真人素材 → B（`TalkVideo`）。路线是 props 形状与合成 id 的开关，不许绕过。

> **A 路线（合成口播）**：走下面第 1~6 步；每镜必须有句级画面目标（`visual` 的 7 种 kind / gen scene / overlay 任一，优先 `visual`），交付前跑
> `python -X utf8 backend/tools/check_visual_density.py --script ... --strict`（句级覆盖 + 类型多样性；
> **不按秒数强制切镜**；每条字幕必须有句级画面目标，`purpose` 与控件不匹配也失败）。
>
> **B 路线（真人口播）**：跳过 TTS 与预混，命令换成
> `ingest_talkinghead.py --project <pid> --video <素材> [--tighten]` →
> `build_talk_props.py --project <pid>` → `render_video.py --comp auto`。
> 字幕由真实音频驱动，不要另外跑 `tts_gen.py` / `premix_track.py`；细节见 `../video-producer/references/routes.md` §4。
>
> **C 包装素材库（非路线，可选）**：用户要高级/杂志/品牌包装时，可用 Editorial 12 素材做封面/章节/收尾；
> 它不是独立路线，不参与 route_select。用 `editorial.json`（每镜 `asset`）→
> `build_editorial_props.py` → `render_video.py --comp auto` 参考渲染。
> 12 个素材与选型见 `../video-style/references/editorial-motion-library.md`；props schema 见 `references/engine-contract.md` §EditorialVideo。
> 不确定选哪个先跑 `python -X utf8 backend/tools/motion_library.py --suggest "<自然语言>"`（`--brief` 全表、`--preview <id>` 看效果）。
> 旁白可选：把 A 路线预混好的整轨写进 `editorial.json.voice.src`；没有旁白就只放 BGM。
>
> **解释型配方（跨路线）**：科普/教程先按 `../video-style/references/explainer-recipes.md` 选 10 个语义角色
> （结果钩/承诺/步骤/证据/对比/成品/类比/回顾/收尾），再落到对应路线：
> **B 最直接**（真人/录屏 + 全句字幕）；**A 部分**（visual 数据卡 + gen 机制图）；**C 只做包装页**；
> **`ExplainVideo` 参考实现**（非路线，10 个证据场景），正式复用前需按 recipe 参数化。
> 路线适配矩阵与 `explain.json` 结构见 `references/explainer-route.md`。

## 制作流程（A 路线）

### 第 1 步 · 配音落地（默认 clone，细节见 `video-voiceover`）

```bash
cd backend && python tools/tts_gen.py --pid <pid> --script storage/projects/<pid>/script.json --rate "+8%"
# 不传 --voice 即走 .env 的 TTS_CLONE_VOICE（默认 Bella=loongbella_v2）；换 edge-tts 备选加 --voice zh-CN-YunjianNeural
```

输出 JSON 的 `durations`（`{line_id: 秒}`）直接用于 props。`custom` 模式：把用户音频放到 `public/voice/projects/<pid>/`，按字数占比分摊每句 durationSec（整段）或按句长占比（分幕）。`none` 模式：`durationSec = max(1.4, 0.35 + 字数/3.6)`，不写 audio 字段。

### 第 2 步 · 组装 props.json

按 `references/engine-contract.md` 的 schema 组 camelCase props，写到 `backend/storage/renders/<pid>/props.json`：
- 逐句：`id`/`text`/`durationSec`（TTS 实测）/`audio`（`voice/projects/<pid>/<lid>.wav`）/`pauseAfter`（标点表）/`emphasis`（plan 的关键词过滤为台词子串，兜底用数字/引语）。
- 逐镜：colors/image/scene/camera/enterTransition/grade/overlay/sfxMoment/atmosphere 来自 plan.json（映射规则见 `../video-producer/references/pipeline-contracts.md` §6）。
- 顶层：title/kicker/look/grainOpacity（各镜 grain 的均值）/bgm（有 BGM 时带 `beats` 数组）/**`safeScale`（默认 0.8，抖音安全画幅；来自 `build_config.json` 的 `safe_scale`，缺省回落 `plan.json.safeScale`）**。
- 首镜 `enterTransition` 固定 `dissolve`；首帧必须是画面事件（关系可视化，见 `plan.json.firstFrameEvent`），禁止纯渐变底 + 大字标题；from_scratch 项目 `scene` 只允许 null 或 `gen:<pid>:<NN>`、atmosphere 禁 `stars`。
- 用 `build_props.py --project <pid>` 组装时，`build_config.json` 里写 `"safe_scale": 0.8`（默认预设，见 `../video-producer/references/platform-presets.md`）。

**讲解/科普类优先走「整屏证据」而不是整页录屏**：一镜一个录屏区域 + 大标题 + 数据带，
`visual.kind:"screen"` + `layout:"full"`。不要手写这类 props，用镜头合同生成：

```bash
python -X utf8 backend/tools/build_evidence_props.py --project <pid> --evidence motion-lab/<dir>/evidence.json
```

`evidence.json` = `recipe + screen{src,srcW,srcH,crop,start,end} + copy{kicker,title,items} + scriptShots`；
版式与录屏纪律见 `references/engine-contract.md §3.2`，样片 `motion-lab/workflow-demo/`（9 镜）。


### 第 3 步 · 整轨预混（tts/custom 逐句音频时必须）

```bash
cd backend && python tools/premix_track.py --pid <pid> --props storage/renders/<pid>/props.json
# MotionShow 加 --template motionshow
```

工具把逐句 wav 按 timeline.ts 同款常量混成 `track.wav` 并改写 props（narrationAudio 指整轨、逐句 audio 清空）。**不要跳过**：Remotion 嵌套 Sequence 音频有碎片化 bug，根级整轨才可靠。

### 第 4 步 · gen 场景（可选，画面需要代码动画时）

读 `references/gen-scene-contract.md`，在 `remotion-engine/src/gen/<pid>/SceneNN.tsx` 现场编写组件；`src/gen/registry.ts` 由后端校验通过后自动重写，**不要手改**。过 `npx tsc --noEmit` + still 抽验，≤2 轮修复，失败回退渐变不阻塞。from_scratch 项目的定制画面主要靠这一步。

**P2 视觉扩展**：句子级数据卡可以不用内置 6 种壳——在 plan 里写 `visual.layout`（card/poster/stack）+ `visual.style`（位置/尺寸/字体/颜色/进场），或写 `src/gen/<pid>/CardNN.tsx`（`GenCardProps`）并用 `visual.render` 引用；`look.typography/palette` 可改字体与纸色，`motionPulse:false` 可关掉引擎每 5 秒推近。设计配方见 `../video-style/references/card-design.md`。

### 第 5 步 · 渲染（先预览后整片）

```bash
cd backend
# ① 抽帧快检（可选但推荐，比渲染快得多；多帧一次进程，bundle/浏览器复用）
python tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/check.png --still 180
python tools/render_video.py --props storage/renders/<pid>/props.json --out-dir storage/renders/<pid>/stills --stills 72,180,300
# ② 前 10 秒预览，给用户过目
python tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/preview.mp4 --frames 0-299
# ②b 只改了一个镜头：只渲该镜窗口（几秒出结果，别等整片）
python tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/shot5.mp4 --shot 5
# ②c 改稿期看整片节奏：半分辨率草稿（仅预览，交付必须重渲正式版）
python tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/draft.mp4 --draft
# ③ 用户确认后渲整片（正式参数，与历史成片逐帧一致）
python tools/render_video.py --props storage/renders/<pid>/props.json --out storage/renders/<pid>/final.mp4
```

preview/final 之间**必须**等用户确认（避免整段废片）。预览不合格 → 改 props/场景 → 重跑预混与预览。

> **注册表自动收窄**：每次渲染前 `renderer` 会把 `src/gen/registry.ts` 改成本片 props 实际引用的场景
> （只影响编译范围，不改组件代码；一致性由 `tools/verify_render_parity.py` 验证）。Studio 要全量场景时跑
> `python backend/tools/gen_registry.py --all`。

### 第 6 步 · 验收

对照 `references/acceptance.md` 清单自查。**默认预设下必须加一步「平台裁切模拟」**：按抖音可见区（裁 x139~941 → 802×1920）抽 3~5 帧，确认片头/字幕/数字/印章无切字。交付时报告：成片路径、时长、镜数、卡点情况、safeScale、遗留问题。

**事实审计（硬闸门：交互式也必须过，无人值守流水线会按最终文件重算复核）**：

```bash
cd backend && python -X utf8 tools/facts_audit.py \
  --script storage/projects/<pid>/script.json \
  --research storage/projects/<pid>/research.json --strict
```

出现 `unverifiable` 的数字：改 script 删掉/改定性表述，或把权威事实连同来源补进 research.json，重跑到 0 为止。daily 流水线会按最终 script+research **重算**复核（不过关自动派返修会话）。

**视觉自查（建议级，严格控 token）**：渲完 final 后跑 `tools/acceptance_frames.py`（≤6 帧，540×960，前 2 张镜内帧带抖音裁切模拟版），Read 图片**一次批量判定**（字幕贴边/乱码/黑屏/构图/深色背景），能小修的改后重渲并只复检失败帧；结果落 `backend/storage/renders/<pid>/acceptance.json`（schema 见 `../video-producer/references/pipeline-contracts.md` §8）。硬上限：一轮判定+一次复检，不逐帧反复看图。daily 流水线把该结果记录进飞书结果卡（不拦截交付）。

## 渲染失败排查顺序

1. 看 stdout JSON 的 `tail`（渲染日志最后 15 行）；
2. props 路径错误（必须相对 `public/`）→ 修 props；
3. tsc 类型错（有 gen 场景时）→ 修场景，或临时删该场景文件（下次渲染后端会自动重写 registry）；
4. `npx remotion` 报 composition 找不到 → 确认在 `remotion-engine/` 下、comp 名为 `DataVideo`/`TalkVideo`/`MotionShow`/`FourThreeVideo`/`CinemaVideo`/`EditorialVideo`；优先用 `--comp auto`（按 props.composition / route.json 解析）。

## 环境注意

- Python 工具在 `backend/` 下执行；npx 命令在 `remotion-engine/` 下执行。
- 渲染超时默认 1800 秒；preview（300 帧）通常 1~3 分钟，整片视时长 5~20 分钟。
- 引擎源码（`src/dv/*`）默认不改（时间轴/布局数学冻结）；平台画幅适配已内置为 `props.safeScale` 参数，直接用，别改布局数学。确需改引擎时：timeline.ts 与 voice.py 时间轴常量必须同步 + `npx tsc --noEmit` 通过。
