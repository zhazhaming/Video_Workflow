# video-workflow 工作区规则（AI 每次会话必读）

## ★ 重点规则：模板相关性检查（每次制作视频前必须执行）

在为任何选题/项目做视频（生成脚本、编排动效、渲染、写提示词）之前，**必须先判断当前视频内容与渲染引擎的内置能力是否相关**。

渲染引擎现状：`remotion-engine/`（仓库内，基于 Remotion 开源工具全新搭建）——
- 三个合成：`DataVideo`（A 路线竖屏口播：片头标题 + 逐句字幕 + 运镜/转场/调色/颗粒/氛围粒子）、
  `TalkVideo`（B 路线真人口播：真人画面 + 绝对时间轴字幕/章标/数据卡）与
  `MotionShow`（轻量版式）。时间轴在 `remotion-engine/src/dv/timeline.ts`，与
  `backend/app/services/voice.py` 的预混音轨数学逐帧对齐，**改一边必须同步另一边**。
- **没有任何内置领域场景**（旧 remotion-life-sim 的行星/太阳系代码场景库已废弃删除，不存在了）。
  `scene.kind` 只支持 `gen:<pid>:<NN>`（六步流程由本地 agent 现场编写的场景，
  契约见 `remotion-engine/src/gen/types.ts` + `src/gen/registry.ts`，确定性随机用 `src/dv/atmosphere.ts` 的 `rand`）；
  其余 scene kind 一律忽略并回退到 图片/渐变。
- 资源目录：`remotion-engine/public/{bgm,sfx}`（`backend/tools/gen_bgm.py`、`gen_sfx.py` 可重新生成），
  运行时产物 `public/pic/projects/<pid>/`、`public/voice/projects/<pid>/`。

判定与执行：

1. **无关 → 从零开始（from_scratch）**：禁止给无关内容编排领域性动效（尤其行星/宇宙类意象）。
   画面与动效通过提示词 + AI 创作：产出从零制作提示词包（参照 `briefs/ppt-20pages-video-brief.md`
   的结构），走六步流程的 gen 场景能力（现场编写 `src/gen/<pid>/SceneNN.tsx`）实现。
   产品内已有自动判定与清洗（backend/app/services/director.py 的 template 相关性阶段），不得绕过。
2. **有关 → 先看能否复用**：列出可复用的部分（哪个 gen 场景 / 哪段音效素材 / 哪张图），
   只复用匹配项，其余仍按内容原创设计，并在方案里注明复用清单。
3. 判定结论要落库可查（plan JSON 的 `template` 字段：mode/reason/reusable），不许静默注入模板元素。

判不准时按"无关"处理（宁可中性渲染 + 提示词包，也不许给无关内容塞领域动效）。

## ★ 双路线：A 合成口播 / B 真人口播（2026-11 起，agent 自动切换）

每条片子开工先定路线，结论落 `backend/storage/projects/<pid>/route.json`（`route_select.py` 写），
渲染统一 `render_video.py --comp auto`（按 props.composition / route.json 解析，别手写合成名）。

| 路线 | 事实依据 | 合成 | 制作入口 |
|---|---|---|---|
| **A** 合成口播（默认） | 只有 `script.json` | `DataVideo` | `build_props.py` → 预混 → 渲染 |
| **B** 真人口播 | `talkinghead.json` + 素材在 `public/video/projects/<pid>/` | `TalkVideo` | `ingest_talkinghead.py` → `build_talk_props.py` → 渲染 |

- **A 路线硬规则：5 秒必变 + 句级覆盖**。`plan.json` 每镜写 `visual`（stat/compare/chart/keyword，`items` 用 `标签|数值`）
  和 `purpose`；交付前跑 `check_visual_density.py --script ... --strict`：单镜 >8s 失败、>5.5s 警告；
  **每条字幕必须有句级画面目标**（`coverage.allSentencesMapped`）；`purpose` 与控件不匹配
  （如 real-comparison 配 stat）直接失败；主体晚入场（`visual.at` 太靠后）严格模式失败。
  引擎另有 5 秒推近脉冲兜底，但不能替代真实画面事件。
- **系列 HUD + 章节配色（2026-11 新增）**：`plan.json` 可写 `header`（series/episode/tag）与 `chapters`
  （name/shots/surface），`surfaceSequence` 控制 light/dark 轮换。`build_props.py` 算章节时间轴与逐镜 `surface`，
  暗场章节自动压暗并让字幕/HUD 切白字；不写这两个字段的旧项目零变化。
- **B 路线**：素材必须一镜到底；`ingest_talkinghead.py` 负责 1080×1920 归一化（横屏默认模糊补边）、
  `--tighten` 静音收紧（音视频同刀口）、逐句时间轴（有 Whisper 转写更准）、-14 LUFS 音轨；
  `build_talk_props.py` 把 `plan.shots[].visual` 映射成定时卡片 + 章标。B 路线不跑 TTS/预混。
- 两条路线共用开场/讲清/AI 味闸门与 `safeScale 0.8`；细节见
  `.agents/skills/video-producer/references/routes.md`。

## ★ 默认出片预设：抖音竖屏安全画幅（2026-11 起，做竖屏视频默认执行）

出片默认按抖音安全画幅，**不需要用户再提**。原因：抖音在 20:9 机型/作品预览页按 cover 铺满 9:16 视频，
左右各裁 ≈13%（1080 宽 ≈139px/侧），贴边内容会被切。

- `plan.json` 顶层写 **`safeScale: 0.8`**；`build_config.json` 写 **`"safe_scale": 0.8`**
  （`build_props.py` 优先读 config，缺省回落到 `plan.json`）。引擎 `src/dv/DataVideo.tsx` 的
  `props.safeScale` 会把整镜（背景/图形/字幕/镜标签/片头）缩到中央，外圈纸色渐变被平台裁掉，内容不丢。
- 内容安全区（safeScale=0.8）：**x 185~895 / y 300~1460**；字幕、数字、印章都在里面。
- 运镜幅度 **≤1.1**（push≤1.1 / dolly≤0.8 / diag≤0.75 / pan≤0.6 / pull≤0.9），否则缩放会把贴边内容推出安全区。
- UI 避让：右侧 x>880、底部 y>1500、顶部 y<120 不放关键内容。
- 验收必须**按 802×1920（裁 x139~941）模拟裁切抽帧**，确认无切字；封面用整帧 1080×1920。
- 完整预设与换平台公式见 `.agents/skills/video-producer/references/platform-presets.md`。
- 用户明确要「满屏无边框」才改用 9:20（1080×2400，需重排字幕与场景纵向坐标）。

## ★ 开场 5 秒与片长结构（所有视频默认，2026-11-12 起，硬规则）

> 依据本账号 28 条样本实测（2026-11-17 数据诊断）：2s 跳出加权 **39.6%**、5s 完播 **32.3%**、
> 完播 **3.71%**、平均播放 **11.9s**；全样本最好的华为 60.1s：2s 跳出 24.7%、5s 完播 53.2%、完播 8.66%。
> 结论：**不是时长的问题，是开场 2 秒、5 秒和「讲不清」**。以下两条为不可跳过的创作闸门。

**动作 1：开场 0–5 秒 = 数字 → 反差 → 代价**

- 第 1 句：具体数字或事实（能被一眼看懂、能被记住的那种）。
- 第 2 句：反差或矛盾（"但是 / 偏偏 / 结果"）。
- 第 3 句：代价或冲突（为什么这件事重要）。**第 2~3 句必须给反差/代价/悬念缺口，禁止前 5 秒只报事实**（`check_explain` 的 `slow_hook` 硬拦）。
- 前 5 秒禁止：自我介绍、「本期 / 今天 / 大家好 / 这期聊」、栏目名、频道名、空提问式钩子。
- **首帧必须是画面事件（0–2 秒）**：首镜画面必须把「关系」可视化——对比尺（3 人 vs 1 人）、剖面/拆解、
  数据图、实物、分栏前后。禁止「纸感大留白 + 抽象小方块 + 底部一行字」当首帧；**首镜不得是纯装饰**
  （抽象形状与台词没有对应关系 = 没给观众画面事件）。品牌/栏目信息需要时放到 0:05 之后，全片最多 1 句。

**动作 2：时长由机制决定，45~75s 常规，硬上限 90s**

- `target_seconds` 默认 **60**（科普/讲解）；常规区间 **45–75s**，**硬上限 90s**（超过 90s 拆集）。
  依据 2026-11-17 诊断：≤1min 组在 2s/5s/完播/平均播放上全面低于 1-3min 组，时长与留存无单调关系。
- **台阶数 = `clamp(round(target/15), 3, 5)`**：45s→3、60s→4、75s→5 个台阶，每台阶「结论先行 + 证据」，
  每 15 秒必须交付一个新的完整信息点。
- **第 10 秒前必须交付第一个完整价值**——平均观看只有 11.9 秒，铺垫等于弃片。
- **时长只能因为机制讲完而停，不许为卡时长砍解释**；机制卡 3 步 + 1 个代价是字数上限，讲不完就拆集，不要压。
- 幕数 ≈ `round(target_seconds / 4)`（60 秒 ≈ 15±2 幕）；总字数 ≈ `target_seconds × 4.5`。
  **科普/讲解类例外**：走台阶制，幕数 台阶数+1 ~ 台阶数×2+1（60 秒 → 5~9 幕、默认 8 幕），
  一条片子只讲 1 个机制（机制卡见 `.agents/skills/video-script/references/mechanism-card.md`）。
- 不再写固定开场白/结束语，不出现「我是阿扎」式人设句。

**发布后判定线**：2s 跳出 ≤35%、5s 完播 ≥45%、完播 ≥8%。不达标先改开场，不换选题。

**开场闸门（机器校验，不可绕过）**：

```bash
python -X utf8 backend/tools/check_opening.py --script backend/storage/projects/<pid>/script.json
```

退出码非 0 不许渲染。公式库见 `.agents/skills/video-script/references/opening-formulas.md`；
验收清单里它和 facts_audit 同级（都是硬闸门）。

**AI 味闸门（2026-11-15 起，同级硬闸门）**：`python -X utf8 backend/tools/check_tone.py --script backend/storage/projects/<pid>/script.json --strict`
退出码非 0 同样不许渲染；抓空洞大词/填充词/书面语/名词化堆砌/零信息自报家门/等长节奏
（规则库见 `.agents/skills/video-script/references/script-rules.md` 的用户中心规则与 AI 味禁令节）。

**讲清闸门（2026-11-17 起，科普/讲解类必过）**：

```bash
python -X utf8 backend/tools/check_explain.py --script backend/storage/projects/<pid>/script.json \
  --target-seconds <秒> --out backend/storage/projects/<pid>/explain_check.json
```

科普/讲解类**先写机制卡** `backend/storage/projects/<pid>/mechanism.json`（模板见
`.agents/skills/video-script/references/mechanism-card.md`）**再写台词**（选题、文案、制作三阶段都按此顺序，
不许先写词后补卡）；闸门查因果推进率（≥30%）、数字裸奔、清单体、机制步骤覆盖、台阶幕数、
**慢开场（`slow_hook`：前 3 句无反差/代价/问句即硬错误）**、**结尾问句（`ending_question` 硬错误，退出码 1）**，
并做**复述测试**（模型只读台词复述「机制/为什么难/代价」），复述不出即不通过。
`--target-seconds` 必须在 **45~90s**（默认 60），越界报输入错误（退出码 2）。依据：huawei-mate60-2026 复盘——
60s 塞 4 个主题、17 句仅 3 句因果，旧闸门全放行，但观众听完说不出为什么难。

## ★ 选题闸门：热点 → 栏目 → 开场数字（2026-11-13 起）

热点是原料，不是选题。热点雷达与视频流水线的每条候选都必须过三关：

1. **栏目归属**：只能归到 `ai干活` 或 `公司大赏`，归不进 → 淘汰。
2. **硬过滤**：行情预测/个股/纳指 A股 涨跌、彩票、医疗诊断、明星八卦、灾难事故 → 淘汰。
3. **开场数字**：必须给出这条视频开场要用的具体数字，给不出 → 淘汰。

实现：`backend/app/services/hotspot.py::classify_column` 输出 `column / opening_number / reject_reason`；
`video-topic` 与热点雷达共用同一套规则，淘汰项在前端禁用「生成脚本」。
每日热点配额 `DAILY_HOTSPOT_QUOTA=2`、`DAILY_AI_COLUMN_QUOTA=1`（至少 1 条来自 ai干活）。

**2026-11-13 决策：硬科普不再作为栏目。** 账号只保留 `ai干活` 与 `公司大赏` 两个栏目；
宇宙/地球/天文/考古/纯自然科普一律不做（除非能落进这两个栏目的机制视角，例如「某公司为什么押注航天」）。
`vibe知识大赏` 合集停更，不再新增条目。

## ★ 定位与价值交付（2026-11-15 起，每条选题与文案必过）

**用户是谁**：想用 AI 提效的人，和爱看科普知识的人。共同点——想变强，但没路子。

**每条只解决一个问题（三选一，写进 `meta.json` 的 `problem`）**：

- `信息差`：别人已经这么干了，你还不知道；
- `不会用`：知道名字，但卡在第一步；
- `情绪价值`：原来如此 / 我也能试试。

**每条必须交付「三个一」（写进 `meta.json` 的 `value`）**：

- 一个数字：省时间，3 秒抓住；
- 一个类比：听得懂，把陌生变熟悉；
- 一句判断：能复述、能争论。

**开场必须命中四种留存技巧之一（写进 `meta.json` 的 `opening_device`）**：
`结果前置` / `信息差` / `场景代入` / `认知纠正`。
技巧之上仍要带一个具体数字，并照常过 `check_opening.py` 与 `check_tone.py`。

**结尾必须是二选一判断句**：不许「见仁见智」、不许「点赞收藏加关注」式空 CTA、
**不许下期预告**（排期未定，不做承诺）。**问句结尾机器拦截**：`check_explain.py` 的 `ending_question`
是硬错误（退出码 1），科普/讲解类不过闸门不许交付。

判定四条：**省时间、能复述、能争论、可积累**。四条缺一，重写。


## 视频制作的 skill 路径（主路径）

流程与知识已沉淀为 ZCode skill 家族（`.agents/skills/`，总入口 `video-producer`）：
**内容选题 → 视频文案 → BGM → 配音 → 视频风格 → 视频内容**。做视频时优先走 skill：
agent 依据 skill 的方法论做创作判断，确定性步骤（TTS/预混/渲染）调 `backend/tools/`
的 CLI 包装（`tts_gen.py` / `premix_track.py` / `render_video.py`），不经 FastAPI 编排。
产物契约单一事实源：`.agents/skills/video-producer/references/pipeline-contracts.md`
（改 schemas.py / types.ts / voice.py 时间轴常量时同步它）。
FastAPI 六步向导保留双轨（见 skill 的 `references/legacy-backend.md`），不再为其新增功能；
上述 ★ 模板相关性规则在 skill 流程中同样强制（判定落 `plan.json` 的 `template` 字段）。

## 其他约定

- 后端测试：改测试后先清 `__pycache__` 与 `.pytest_cache`（Windows mtime 精度会导致旧字节码假失败）。
- 8000 端口可能有旧实例：改完代码要 taskkill 占用进程后重启，避免请求打到旧代码。
- 引擎改动后：`cd remotion-engine && npx tsc --noEmit` 必须通过（gen_scenes 校验闸门也依赖 tsc）。
- **渲染注册表自动收窄**：每次 render/still 前 `renderer` 会把 `src/gen/registry.ts` 改成
  本片 props 引用的场景（不改进组件源码，只是不编译历史项目）。跑 Studio 前要全量场景：
  `python backend/tools/gen_registry.py --all`；跨注册表一致性用
  `python backend/tools/verify_render_parity.py --props <props> --frame 180` 验（应 md5 相同）。
- **改稿预览别渲正式参数**：`render_video.py --shot N`（单镜）/ `--draft`（半分辨率全片）/
  `--stills 72,180`（多帧一次进程）；交付仍用不带这些参数的正式渲染。
- 交付物路径：成片 `backend/storage/renders/<pid>/final.mp4`；
  项目图片 `remotion-engine/public/pic/projects/<pid>/`。
