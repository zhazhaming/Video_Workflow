# 解释型（Explainer）配方怎么落到各条路线

> 沉淀自 2026-11-30 的旧/新对比：旧版 24 镜同底图、无完整字幕；新版 10 镜证据讲解。
> 配方本体：`../../video-style/references/explainer-recipes.md` / `.json`。
> 复盘：`motion-lab/adu-analysis/RETRO.md`。

## 1. 先分清两层

| 层 | 是什么 | 属于哪条路线 |
|---|---|---|
| **格式层**（format） | `talking-head / explainer / brand / hybrid` 的判定、证据规则、字幕规则、镜头预算 | **横跨 A/B/C/D**，不属于任何单一路线 |
| **配方层**（recipe） | 10 个语义角色（结果钩/承诺/步骤/证据/对比/成品/类比/回顾/收尾） | **横跨 A/B/C/D**，是写 plan/props 的语法 |
| **实现层**（composition） | `DataVideo` / `TalkVideo` / `EditorialVideo` / `ExplainVideo` | 各路线不同 |

**结论：这次沉淀的是“格式层 + 配方层”，不是某一条路线。** 所以 A/B/C 都能用，只是“证据画面”的落地方式不同。

## 2. 路线适配矩阵

| 路线 | 能否用配方 | 最适合的角色 | 怎么落地 | 限制 |
|---|---|---|---|---|
| **A `DataVideo`** | 全部 | `promise-steps`、`step-*`、`recap`、`cta-end` | 用 `visual.kind` 的 `tasks/pipeline/waveform/timeline/beforeafter/outputs` 证据卡 + `gen` 机制图；字幕由 DataVideo 全句字幕承担 | 证据卡是卡片大小；要全屏录屏需写 gen 场景 |
| **B `TalkVideo`** | **最直接** | 全部 10 个 | 真人/录屏 + 绝对时间轴字幕 + `DVVisual` 证据卡（`placement=lower`） | 需要真实口播/录屏；没有屏幕素材时不要硬用 |
| **C `EditorialVideo`** | 只包装 | `hook-result`（封面）、`cta-end`、章节卡 | 只放在片头/章节/片尾；正文不要用 | **不能整片做科普/教程**；12 个素材是海报，不是证据 |
| **参考实现 `ExplainVideo`（非路线）** | 全部 | 全部 10 个 | 10 个证据场景（任务/流水线/锁稿/波形/时间线/返工/成品/换模/回顾/收尾）+ 全句字幕 | 目前是样片参考实现，面板文案写死在组件里；正式复用前需按 recipe 把 `data` 参数化 |

## 3. 怎么选

1. 有真人原声 + 录屏/实物 → **B**，recipes 直接用。
2. 只有配音/文案，但能做机制图/数据图 → **A**，用 `visual` + gen 场景补证据。
3. 要品牌/封面/章节包装 → **C**，只做包装页。
4. 要做“屏幕证据型讲解”且能接受新合成 → **D**（参考实现），先按 recipe 写 `explain.json`。

## 4. `explain.json` 的最小结构（参考实现，非路线）

```json
{
  "title": "我一天做 5 条口播的流水线",
  "accent": "#7CFFB2",
  "voice": {"src": "voice/projects/<pid>/track.wav", "volume": 1.0},
  "bgm": {"src": "bgm/fluxxwave.mp3", "volume": 0.12},
  "shots": [
    {
      "id": "x01",
      "kind": "tasks",
      "kicker": "结果",
      "title": "一下午，5 条",
      "durationSec": 5.7,
      "captions": [{"text": "一下午，5 条口播全部出完。", "start": 0.0, "dur": 2.4}]
    }
  ]
}
```

`kind` 必须是 10 个之一：`tasks / pipeline / lock / voice / timeline / rework / outputs / assembly / recap / end`。
当前 `ExplainVideo` 的组件文案是样片写死的；**换主题时要按 `explainer-recipes.json` 重写组件或把 `data` 参数化**，不要直接套用比亚迪/流水线文案。

## 5. 发片前检查

```bash
# 旧项目用构建器跑内容诊断（单图/镜数/结构词/页码）
python -X utf8 backend/tools/build_editorial_props.py --project <pid>
```

- 每 15s 至少 1 个真实画面；
- 完整句字幕覆盖 100%；
- 平均镜长 5–10s（6–10s 更稳）；
- 连续纯排版 ≤1 镜；
- 大数字有单位；`kicker` 是内容标签。

## 6. 现在处于什么状态

- **已沉淀**：格式闸门、10 个 recipe、构建 lint、样片与复盘、`ExplainVideo` 参考实现。
- **未沉淀**：参考实现的通用 `build_explain_props.py`、`data` 参数化、真实录屏管线。
- 所以：**A/B 现在就能用配方层；C 只能用包装角色；`ExplainVideo` 是参考实现，正式复用前还要一步工程化。**
