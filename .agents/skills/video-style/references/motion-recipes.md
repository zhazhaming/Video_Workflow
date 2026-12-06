# 动效配方 v1（具体到每个镜头）

> 机器可读版本：`motion-recipes.json`（同目录）。
> 校验：`python -X utf8 backend/tools/check_motion.py --plan .../plan.json --recipe <id> --strict`。
> 前提：`safeScale=0.8` 时 **intensity ≤1.1**，超过会把贴边内容推出抖音安全区。

## 通用规则（所有配方）

1. 首镜转场固定 `dissolve`；相邻镜主运镜不得相同；同族运镜（push/diag_in）连续 ≤2 镜。
2. 强转场 = `whip / flash / glitch / zoom`，占比 ≤30%，不得相邻。
3. `intensity` 0.75–1.1；相邻镜差值 ≥0.05（否则节奏平）。
4. 视觉事件（overlay/visual/scene）覆盖率 20%–40%，相邻不同类。
5. 音效 `sfxMoment` 全片 ≤3 次，只给爆点/反转。
6. 首帧必须是画面事件；`plan.json` 顶层写 `firstFrameEvent`。

---

## 1. `demo-steps`：工具实测 3 步（主力）

| 时间 | 角色 | camera / intensity | 转场 | 视觉事件 | 音效 |
|---|---|---|---|---|---|
| 0–3s | 结果钩 | push / 0.95 | dissolve | counter | impact |
| 3–8s | 承诺 | pull / 0.90 | cut | — | — |
| 8–18s | 代价 | pan_left / 0.85 | cut | stat | — |
| 18–33s | 第一步 | push / 1.00 | cut | terminal | — |
| 33–48s | 第二步 | pan_right / 0.90 | cut | typewriter | — |
| 48–60s | 第三步 | push / 1.05 | zoom | counter | — |
| 60–72s | 对比 | dolly_zoom / 0.80 | dissolve | stat | riser |
| 72–84s | 行动 | pull / 0.90 | cut | — | — |
| 84–90s | 下一条 | pull / 0.85 | dissolve | typewriter | — |

**画面事件**：18–60 秒每步必须是一段真实录屏（`focus-screen`），48–60 秒叠 `counter` 给最终数字。

## 2. `listicle-fast`：清单/合集

| 时间 | 角色 | camera / intensity | 转场 | 视觉事件 |
|---|---|---|---|---|
| 0–3s | 结果钩 | push / 0.95 | dissolve | counter |
| 3–8s | 承诺 | pan_right / 0.85 | cut | — |
| 8–20s | 第 1 个 | pan_left / 0.90 | slide | stat |
| 20–32s | 第 2 个 | push / 0.95 | cut | counter |
| 32–44s | 第 3 个 | pan_right / 0.85 | slide | keyword |
| 44–56s | 第 4 个 | push / 1.00 | cut | stat |
| 56–68s | 排序 | pull / 0.90 | cut | typewriter |
| 68–78s | 行动 | push / 0.95 | zoom | counter |
| 78–90s | 下一条 | pull / 0.85 | dissolve | — |

## 3. `compare-proof`：前后对比

| 时间 | 角色 | camera / intensity | 转场 | 视觉事件 | 音效 |
|---|---|---|---|---|---|
| 0–3s | 结果钩 | push / 1.00 | dissolve | counter | impact |
| 3–10s | 承诺 | dolly_zoom / 0.80 | zoom | stat | — |
| 10–30s | 改前 | pan_left / 0.85 | cut | typewriter | — |
| 30–55s | 改后 | pan_right / 0.90 | cut | counter | — |
| 55–70s | 对比 | dolly_zoom / 0.80 | dissolve | stat | riser |
| 70–84s | 行动 | push / 0.95 | cut | — | — |
| 84–90s | 下一条 | pull / 0.85 | dissolve | typewriter | — |

**硬要求**：55–70 秒必须是 `visual.kind = compare`（左右/上下两栏 + label），不许用嘴说“更快了”。

## 4. `flow-explain`：机制/流程讲解

| 时间 | 角色 | camera / intensity | 转场 | 视觉事件 | 音效 |
|---|---|---|---|---|---|
| 0–3s | 结果钩 | push / 0.95 | dissolve | counter | impact |
| 3–10s | 承诺 | tilt_up / 0.85 | cut | — | — |
| 10–30s | 现象 | pan_right / 0.85 | cut | stat | — |
| 30–50s | 机制 1 | push / 1.00 | cut | terminal | — |
| 50–70s | 机制 2 | diag_in / 0.90 | dissolve | typewriter | — |
| 70–84s | 结论 | pull / 0.90 | cut | counter | riser |
| 84–90s | 下一条 | pull / 0.85 | dissolve | — | — |

## 5. `event-hot`：热点/事件（24 小时内）

| 时间 | 角色 | camera / intensity | 转场 | 视觉事件 | 音效 |
|---|---|---|---|---|---|
| 0–3s | 事件钩 | push / 1.05 | dissolve | counter | impact |
| 3–10s | 承诺 | handheld / 0.90 | cut | toast | — |
| 10–30s | 发生了什么 | pan_right / 0.90 | flash | stat | — |
| 30–50s | 为什么 | push / 1.00 | cut | typewriter | — |
| 50–70s | 谁受影响 | diag_in / 0.95 | cut | chat | — |
| 70–84s | 判断 | pull / 0.90 | dissolve | counter | riser |
| 84–90s | 下一条 | pull / 0.85 | dissolve | — | — |

---

## 6. 镜头数不等于 9 怎么办

| 实际镜数 | 做法 |
|---|---|
| 7 镜 | 合并“承诺”与“代价”，保留结果/3 步/对比/行动/下一条 |
| 10–12 镜 | 把 3 步各拆 2 镜（动作 / 结果），转场交替，不要新增同类卡 |
| >12 镜 | 说明配比失控，回 `format-v1.md` 重分幕 |

## 7. 怎么落到 plan.json

```json
{"motion_recipe": "demo-steps",
 "firstFrameEvent": "改前 30 分钟 vs 改后 2 分钟，左右对比尺",
 "shots": [
  {"plan": {"camera": "push", "intensity": 0.95, "transition": "dissolve",
            "overlay": {"kind": "counter", "value": "2", "unit": "分钟"},
            "sfxMoment": "impact"}},
  {"plan": {"camera": "pull", "intensity": 0.9, "transition": "cut"}}
 ]}
```

跑一次：`check_motion.py --plan .../plan.json --recipe demo-steps --strict`，P0=0 再进渲染。

---

## 8. Format v1 适配（2026-11-30 起）

配方只负责**镜头节奏**；Format v1 的硬指标在 plan 阶段同时满足，别拿配方当挡箭牌：

| 指标 | 要求 | 校验 |
|---|---|---|
| 时长 | 85–110s（内容讲完才停） | `format_lint.py --stage props --strict` |
| 真实素材 | ≥4 个真实录屏/截图，任意 30s 内至少 1 个 | `check_visual_density.py --strict` V303 |
| 对比 | ≥1 个 `visual.kind = compare` | `format_lint` + 人工 |
| 分镜点 | `plan.shots[].lines` 逐镜列台词 id（连续/无重叠/全覆盖） | `check_visual_density.py` |
| 收尾 | 固定句式「下一条，我把……」 | `format_lint --stage script` |

`motion-recipes.json` 顶层的 `format` 字段是这份约束的机读版；配方 `beats` 的时间码只是节奏参考，
台词时长以实测配音为准（90s 说满 85–110s，别为卡点砍解释）。

## 9. EditorialVideo 素材序列（另一条视觉路线）

杂志编辑风不走上面 5 个配方：它按「每镜一个 asset」组片，序列与选型在
`editorial-recipes.json`（3 套：`editorial-story` / `editorial-data` / `editorial-review`）。

- 校验：`python -X utf8 backend/tools/check_editorial.py --project <pid>`（6–9 镜、素材不重邻、图片存在、主题合法）。
- 硬规则：一镜一 asset、HOLD 真静止、不叠纸纹/圆角/弹簧；不与 DataVideo 的 paper props 混用。
- 适用：品牌/公司/人物故事（有真实照片）；**逐句口播科普仍走 DataVideo**（Editorial 不挂逐句字幕）。

