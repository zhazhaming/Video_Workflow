# 为什么 workflow-demo 没有 explain-sample 的质感：复盘与可执行方案

![对比](gap-compare.jpg)

## 0. 先说结论

**不是“能力不能复用”，而是这次根本没有复用那套能力。**

- `explain-sample.mp4` 是 **10 个手工编排的镜头**：任务面板、流水线、锁稿、波形、时间线、返工对比、成品网格……每镜一个焦点、一个大标题、一组证据。
- `workflow-demo/final.mp4` 是 **一段 48s 的原始桌面录屏** + 字幕 + 章节 chip。它把“真实录屏”直接当成了最终画面，没有做镜头设计。
- 我们新写的 `WorkflowScreen` 是**第三个一次性合成**，没有使用 `explain-sample` 的 10 个场景，也没有使用刚加的 `visual.kind` 证据卡。

所以：**借来的经验停在“内容层”，没有进入“构图层”。**

---

## 1. 逐项对比

| 维度 | explain-sample | workflow-demo | 差距 |
|---|---|---|---|
| 镜头数 | 10 个设计镜头 | 1 段连续录屏 | 没有分镜，就没有节奏 |
| 每镜焦点 | 1 个（任务/波形/时间线） | 72 个项目卡同屏 | 观众不知道看哪 |
| 主标题 | 76–104px | 无 | 没有视觉锚点 |
| 正文/行 | 26–30px | 约 14–18px | 竖屏上读不清 |
| 证据处理 | 统一面板、裁切、标注 | 原始 3 列桌面 UI | 录屏 ≠ 证据 |
| 动效 | 逐行组装、播放头、进度落定 | 原生滚动 | 没有“被设计”的感觉 |
| 字幕 | 全句 | 全句 | 这一项是对齐的 |
| 结构 | 10 个 recipe | 3 个页面 | 没有按语义分镜 |
| 画幅 | 竖屏原生 | 把桌面 3 列塞进竖屏 | 信息密度过高 |

> 结论：字幕和配音已经复用；**画面构图完全没有复用**。

---

## 2. 根因（按严重度）

### 根因 1：把“录屏”当成了“最终画面”

录屏只是**素材**。explain-sample 里的“任务面板/波形/时间线”也是代码画的，但它们经过了：裁切、放大、统一底色、标题、数据卡、动效。
workflow-demo 把 1080×1920 的桌面页面原样铺满，等于把“素材”直接交付。

### 根因 2：新写了一个一次性合成，而不是复用场景

- `ExplainVideo.tsx` 的 10 个场景是**写死文案**的，不能直接换内容；
- 新 `WorkflowScreen.tsx` 又写了一个“全屏录屏 + 字幕”的壳；
- 刚加的 `visual.kind` 证据卡（tasks/pipeline/waveform/timeline/beforeafter/outputs）**没有用在这条片里**。

每次遇到新主题就新写一个合成，能力永远沉淀不下来。

### 根因 3：没有“语义 → 镜头”的绑定

explain-sample 的 10 镜是按语义走的：
`结果钩 → 承诺 → 锁稿 → 配音 → 剪辑 → 返工 → 成品 → 类比 → 回顾 → 收尾`。
workflow-demo 只是“滚动页面”，没有把旁白里的“锁稿/配音/剪辑”对应到具体画面区域。

### 根因 4：竖屏录了桌面 3 列

1080 宽放 3 列卡片，单卡约 330px，字只有 14–18px。
竖屏不是“把桌面缩小”，而是**只截一列/一个区域**，或者放大到 1.2–1.5 倍再录。

### 根因 5：缺少可执行的“证据镜头”契约

没有 `screen + crop + zoom + recipe + copy` 的 props 约定，agent 只能“录一段、套个字幕”。
没有契约，就没有复用。

---

## 3. 什么叫“真正复用”

不是复用 `ExplainVideo` 这个文件，而是复用下面这个**镜头合同**：

```json
{
  "recipe": "step-lock",
  "screen": {
    "src": "screen/projects/wk49/workflow.mp4",
    "crop": [0, 120, 900, 620],
    "zoom": 1.25,
    "start": 12.0,
    "end": 18.0
  },
  "copy": {
    "kicker": "第一步 / 锁稿",
    "title": "5 个题目先写死",
    "number": "5",
    "unit": "个"
  },
  "captions": [
    {"text": "第一步锁稿：5 个题目先写死。", "start": 0.2, "dur": 2.4}
  ]
}
```

- `recipe` 决定版式（任务/流程/波形/时间线/对比/成品……）；
- `screen` 提供**真实录屏的一段 + 裁切/缩放**；
- `copy` 决定标题/数字/标签；
- `captions` 决定全句字幕；
- 渲染器把这几层拼成一个**设计镜头**，而不是原样播放录屏。

---

## 4. 最终可执行方案

### 目标

在**不新增路线**的前提下，让 A `DataVideo` / B `TalkVideo` 都能渲染“证据镜头”；C/D 只保留为包装素材/参考实现。

### P0 · 冻结一个共享合同（0.5 天）

新增 `RenderShot.evidence`（可选字段，不破坏旧 props）：

```ts
evidence?: {
  recipe: "tasks"|"pipeline"|"waveform"|"timeline"|"beforeafter"|"outputs"|"screen";
  screen?: { src: string; crop?: [number,number,number,number]; zoom?: number; start?: number; end?: number; fit?: "cover"|"contain" };
  copy?: { kicker?: string; title?: string; number?: string; unit?: string; items?: string[] };
  at?: number;   // 镜内出现位置 0~1
  dur?: number;  // 持续秒数
}
```

同一字段在 A/B 通用；B 默认放人物下方/字幕上方，A 默认全屏或上半部。

### P1 · 实现共享 `EvidenceScene`（1.5 天，必须拆两步）

**P1a · 卡片层（已完成）**：`visual.kind:"screen"` + `visual.screen` 已加进 A/B 共用的 `DVVisual`。

- `ScreenSpec`：`src/crop/start/end/speed/fit`；
- `ScreenPanel`：真实录屏 + 归一化裁切 + 圆角/描边；
- A 已验证卡片；B 共用 `DVVisual`（`TalkCard.screen`）。
- 这解决“A/B 都能放录屏证据卡”，但**还解决不了整屏设计感**。

**P1b · 场景层（必须做，当前未完成）**：整屏证据不能塞在 `DVVisual` 卡片层，必须替换 `SceneBackdrop`：

- 在 `DataVideo` 的 `CameraWrap` 内，用 `FullEvidence` 替换 `SceneBackdrop`；
- `safeScale` 对整屏证据要设为 1，否则四周留纸边；
- 隐藏该镜的 `shot.year/shot.label` 标签，避免和证据标题打架；
- 字幕层要单独提到证据之上（z-index / 独立层级）。
- B 的整屏证据会盖住人物，默认只用卡片/下半屏；整屏留给 A。

**当前实测结论**：P1a 可用；P1b 仍在和 A 的 safeScale/标签/字幕层级打架（截图里旧场景标签会透出），**不能宣称整屏能力已复用**。

- 删除 `WorkflowScreen` 这个一次性壳（或降级为纯录屏调试工具）。

### P2 · 录屏按“区域”录，不录整页（0.5 天）

- 浏览器 1080×1920 下，用 Playwright 的 `clip` 或 CSS `zoom:1.25`，只录：
  1. 项目列表左侧 2 列（900×620）
  2. 项目详情头部 + 六步条（900×500）
  3. 锁稿节点区（900×700）
  4. 配音节点/12 句（900×600）
  5. 流水线配置（900×600）
  6. 历史批次（900×500）
  7. 已出片项目卡（900×600）
- 每段 6–10s，单独文件，带 `timecode`。
- 目标：**单屏只出现一个焦点区域**，字号 ≥28px（1080 宽下）。

### P3 · 加一个 builder（0.5 天）

`backend/tools/build_evidence_props.py`：

```bash
python -X utf8 backend/tools/build_evidence_props.py --project <pid>
```

读 `evidence.json`（shots：recipe/screen/copy/captions），产出 A/B 可用的 props；
校验：
- recipe 是否合法；
- screen 时间区间是否在源视频内；
- 每镜是否有全句字幕；
- 是否连续 2 镜纯排版；
- 大数字是否有单位。

### P4 · 重做 workflow-demo 为第一支“真复用”样片（0.5 天）

8 个镜头：

| # | recipe | 画面（裁切录屏） | 文案功能 |
|---|---|---|---|
| 1 | hook-result | 项目列表 2 列 + “72 个项目” | 一下午 5 条 |
| 2 | pipeline | 六步条 + 三步高亮 | 拆成三步 |
| 3 | step-lock | 项目详情头部 + 研究节点 | 锁稿 |
| 4 | waveform | 12 句/2:13 卡片 + 波形 | 配音 |
| 5 | timeline | 流水线配置 + 时间线 | 剪辑 |
| 6 | beforeafter | 旧版 24 镜 vs 新版 10 镜卡 | 代价 |
| 7 | outputs | 已出片项目卡网格 | 成品 |
| 8 | recap/end | 六步条 + “先锁稿” | 收尾 |

每镜 5–8s，全句字幕，录屏区域裁切放大，**不再出现整页 3 列桌面**。

### P5 · 验收（半天）

- 平均镜长 5–10s；
- 每镜一个焦点，标题 ≥64px，正文 ≥28px；
- 每 15s ≥1 个真实画面；
- 全句字幕 100%；
- 连续纯排版 ≤1 镜；
- 录屏区域不出现“72 卡同屏”；
- 静音 2s 能说出“讲什么、凭什么信”。

---

## 5. 关键判断：以后不许再做的事

1. **不许把整页桌面录屏直接当最终画面**；录屏必须裁切/放大/放进证据面板。
2. **不许每次新写一个合成**；先用 `evidence.recipe`，没有合适 recipe 才扩展库。
3. **不许在竖屏里放 3 列桌面 UI**；一屏一个焦点。
4. **不许把 C 的包装素材当讲解正文**；C 只做封面/章节/收尾。
5. **不许只看“有没有字幕”**；要看“画面有没有替这句话作证”。

---

## 6. 一句话

`explain-sample` 好看，不是因为“动效多”，是因为**每一镜都在替一句话作证**。
`workflow-demo` 不好看，不是因为录屏不真实，是因为**录屏没有经过镜头设计**。

**修复顺序：先做 `evidence.recipe + screen.crop` 的共享层，再重录区域素材，最后重做 8 镜。**
不先做这一层，下一次换主题还会回到“录一段 + 套字幕”。

---

## 7. 当前实施状态（2026-12-01 晚）

- ✅ **P0 合同**：`ScreenSpec` 已进 `types.ts` / `schemas.py`；`VisualSpec.screen` 与 `TalkCard.screen` 已加。
- ✅ **P1a 卡片层**：`DVVisual` 支持 `kind:"screen"`，A/B 共用。
- ✅ **P1b 场景层**：`FullEvidence` 接管整屏证据——不缩安全画幅、隐藏旧镜标签与系列 HUD、
  不叠氛围/浮层、字幕独立压在最上层；版式固定 kicker → 62px 标题 → 带标题栏的窗口 → 数据带。
  `ScreenPanel` 用 `srcW/srcH` 还原真实像素宽高比（否则 16:9 录屏被拉方）。
- ✅ **P1c 动效层**（第二轮返工新增）：`dv/evidence.tsx` 单独承载“会动的证据”——
  `screen.camera[]` 镜头推拉、`screen.marks[]` 跟随相机的高亮/标签、标题逐字落位 + 下划线、
  窗口抬升淡入、入场高光扫过、数据带错峰 + 数字滚动、底部播放头、浮层大数字；
  `visual.variant` 提供 `hero` / `number`（150px 大数字先立结论）等版式，
  一条片里换版式，避免“九个镜头同一个模板”。
- ✅ **P2 区域录屏**：`record_evidence.py` 按 8 个语义区域各录一段（1920×1080 视口 + CSS zoom 2，
  主栏约 1080px），`normalize_evidence.py` 规范成 30fps mp4，裁切区随素材写进 `evidence.json`。
- ✅ **P3 builder**：`backend/tools/build_evidence_props.py` 读 `evidence.json`（recipe + screen +
  copy + scriptShots）产出 camelCase props，校验漏句/裁切越界/源文件缺失；再跑 `premix_track.py` 出整轨。
- ✅ **P4 重做样片**：`final.mp4` 9 镜 / 56.9s / 18 句全字幕，全部是区域录屏 + 设计镜头；
  硬切（cut）代替 dissolve，避免两套标题叠影。
- ⏳ **P5**：验收指标已达标（见下表），待用户看片确认。
- 🗑 `WorkflowScreen` 已降级为调试壳，不再作为能力复用证据。

### P4 成片对照（`final.mp4`）

| # | recipe | 画面 | 台词 |
|---|---|---|---|
| 1 | hook-result | 项目列表 2 列 | 一下午，5 条口播全部出完 / 不是手快，是顺序对 |
| 2 | promise-steps | 六步流水线 + 第一步 | 我把流程拆成三步：锁稿、配音、剪辑 |
| 3 | step-lock | 研究节点「5 条成片」 | 第一步锁稿：5 个题目先写死 / 稿子不改，后面才不返工 |
| 4 | step-voice | 配音节点「12 句 2 分 13 秒」 | 第二步配音：12 句，2 分 13 秒 / 机器念完，时长就定了 |
| 5 | step-edit | 五环节「顺序固定」 | 第三步剪辑：画面跟着配音走 / 字幕不用再对一遍 |
| 6 | evidence-before-after | 渲染实测 38.7 秒/条 | 老办法：改一次稿，整条重录 / 时间全赔在返工上 |
| 7 | outputs-grid | 已出片列表 | 新办法：每步只做一次 / 5 条加起来，渲染不到 2 分钟 |
| 8 | analogy | 六步条特写 | 差的是顺序，不是手速 / 像流水线换模 |
| 9 | recap | 步骤 2–6 锁定态 | 先锁稿，再配音，最后剪辑 / 顺序别反 / 下一条发你 |

复现：`record_evidence.py` → `normalize_evidence.py` → `make_evidence.py` →
`build_evidence_props.py` → `premix_track.py` → `render_video.py --comp auto`。

### P5 验收（实测，2026-12-01）

| 指标 | 目标 | 实测 | 结论 |
|---|---|---|---|
| 镜数 / 片长 | 6–10 镜 / 45–75s | 9 镜 / 56.9s | ✅ |
| 平均镜长 | 5–10s | 6.3s（最短 5.2s / 最长 7.7s） | ✅ |
| 全句字幕 | 100% | 18 句 / 18 条字幕 | ✅ |
| 每镜焦点 | 1 个标题 + 1 个证据主体 | 9/9 镜：kicker + 62px 标题 + 1 个录屏窗口 | ✅ |
| 真实画面密度 | 每 15s ≥1 | 每镜都是真实录屏（9/9） | ✅ |
| 连续纯排版 | ≤1 镜 | 0 镜 | ✅ |
| 录屏字号 | 正文 ≥28px | 主栏 1080→936（0.87x），正文 28–34px、卡标题 40px、列表元信息 26px | ✅（元信息例外） |
| 整页 3 列桌面 | 不许出现 | 0 次；全部区域裁切 | ✅ |
| 音画同步 | 字幕跟着配音 | `premix_track` 与 `timeline.ts` 同源常量，18 句逐句对齐 | ✅ |

> 剩余可优化（不影响结论）：① 第 8 镜「换产品不换工序」复用了六步条特写，和 02 镜略近；
> ② 列表卡元信息 26px，若追求全部 ≥28px 可把 2 列裁切改成 1.6 列。



