# 解释型（Explainer）镜头配方

> 这不是又一套“风格卡”，而是**先证据、后动效**的生产语法。
> 机器可读版：`explainer-recipes.json`。用在 `format=explainer`（科普/教程/口播讲解）。

## 一、核心顺序

1. 先判 `format`（见 video-producer「先判格式」）：explainer / talking-head / brand / hybrid。
2. 从 `explainer-recipes.json` 选 6–10 个角色，排成一条论证链：
   `hook-result → promise-steps → step-*（2–3 个）→ evidence-before-after → outputs-grid → analogy → recap → cta-end`
3. 每个角色先准备**真实画面**（录屏/截图/实物/数据/波形/时间线），再写字幕，最后才选动效。
4. 一镜一个概念，5–10s（6–10s 更稳）；HOLD ≥1s；不要在 HOLD 里继续加缩放/粒子。
5. 全片每 15s 至少 1 个真实画面；连续纯排版不超过 1 镜。

## 二、角色表

| id | 作用 | 必需画面 | 常见错误 |
|---|---|---|---|
| `hook-result` | 3–5s 给结果 | 真实成品/录屏 + 一个数字 | 黑底大字、页码当数字 |
| `promise-steps` | 承诺看完得到什么 | 三步路线图 | 只报步骤名 |
| `step-lock` | 锁稿/准备 | 文件/脚本/任务列表 + 打勾 | 只有“锁稿”二字 |
| `step-voice` | 配音 | 真实波形 + 句数/时长 | 假波形装饰 |
| `step-edit` | 剪辑 | 时间线/轨道 + 渲染进度 | 时间线只是色块 |
| `evidence-before-after` | 对比 | 旧/新真实画面 + 差异 | 两栏都是抽象字 |
| `outputs-grid` | 结果证明 | 成品缩略图/文件名/总耗时 | 假渐变块 |
| `analogy` | 类比 | 换模/车间实拍或清晰示意图 | 纯文字类比 |
| `recap` | 顺序/结论 | 三步顺序 + 错误顺序 | 重复整片 |
| `cta-end` | 行动 | 真人/品牌卡 + 明确下一步 | 空 CTA |

## 三、在 A/B 路线里怎么落（不新增路线）

`DataVideo` 和 `TalkVideo` 共用 `DVVisual`，所以 6 个证据卡是**直接可用**的 `visual.kind`：

| recipe | 可直接用的 kind | items 写法 |
|---|---|---|
| `hook-result` / `step-lock` | `tasks` | `选题锁稿|DONE|08:10` |
| `promise-steps` | `pipeline` | `01|锁稿|5 个题目` |
| `step-voice` | `waveform` | `12 句|2:13|0 重录` |
| `step-edit` | `timeline` | `画面|0.35`（轨道|占比） |
| `evidence-before-after` | `beforeafter` | `旧|改稿→重录`、`新|锁稿→配音` |
| `outputs-grid` | `outputs` | `final_01|SHIPPED` |

用法：在镜头的 `visual` 里写 `{kind, title, items, at, dur}`；
A 路线放在画面上半部（`placement` 默认 upper），B 路线放在人物下方/字幕上方（`placement=lower`）。
这比整片套 `EditorialVideo` 更轻，也不会把 C 的包装误当讲解。

> **引语卡（quote）只放人话引语**（2026-12-03 起）：用户证言、能转述的短结论、"官方文档大意"
> 都必须先转成人话；**官方技术原文（含 frontmatter / 生命周期 / 解析 / 布尔值 这类词）不许上屏**。
> 机制证据优先用场景动画、对比卡、步骤卡来讲，不要用文档原文截图充数——零背景观众读不懂，
> 等于用一半的屏幕时间讲了一句没人能复述的话（案例：ai-skill-07ca92 v1 的引语卡）。

**更强的做法：整屏证据镜头**（`kind:"screen"` + `layout:"full"`）。上面每个 recipe 都可以
换成「真实录屏区域 + 大标题 + 数据带」，A/B 共用 `FullEvidence`：

| recipe | 录屏区域 | copy 示例 |
|---|---|---|
| `hook-result` | 项目列表/成品列表 2 列 | kicker「结果」title「一下午，5 条全部出完」 |
| `promise-steps` | 六步条 + 第一步 | title「工具六步，我只管三步」 |
| `step-lock` | 任务/研究节点 | title「5 个题目先写死」 |
| `step-voice` | 配音节点 + 时长 | title「12 句，2 分 13 秒」 |
| `step-edit` | 环节/时间线 | title「画面跟着配音走」 |
| `evidence-before-after` | 旧/新实测节点 | title「改一次稿，整条重录」 |
| `outputs-grid` | 已出片列表 | title「每步只做一次」 |

合同与入口见 `video-production/references/engine-contract.md §3.2`：
`evidence.json` → `build_evidence_props.py` → `premix_track.py` → 渲染。
样片 `motion-lab/workflow-demo/final.mp4`（9 镜 / 全句字幕 / 全区域录屏）。

## 四、硬规则

- **数字**：`number` 必须是真实指标并带单位；页码/镜号写 `caption`。
- **眉标**：`kicker` 写内容标签（“成本结构”“实测数据”），不写“结果/承诺/代价”。
- **字幕**：有旁白就有完整句字幕，最多两行；关键词只做高亮，不替代整句。
- **节奏**：explainer 平均 5–10s/镜（6–10s 更稳）；全片画面突变密度 ≤0.35 次/秒。
- **证据**：每 15s 至少 1 个真实画面；没有证据的结论不要做成大字。
- **收尾**：一个明确下一步，不写没有排期的“下期预告”。

## 五、验收（发片前逐条）

- [ ] 静音看前 2 秒，能说出“讲什么、凭什么信”吗？
- [ ] 每 15 秒数一次真实画面，够 1 个吗？
- [ ] 有完整句字幕吗？两行以内吗？
- [ ] 大数字都有单位、有含义吗？有没有 01/02/03 页码冒充数据？
- [ ] 有没有连续 2 镜只有排版字？
- [ ] 平均镜长 ≥5s（6–10s 更稳）、HOLD ≥1s 吗？
- [ ] 把片子发给朋友，他会觉得“有用/想收藏”吗？

## 六、参考样片

`motion-lab/adu-analysis/explain-sample.mp4`（55s / 10 镜 / 18 句全字幕）是这套配方的第一条样片；
`old-vs-new.jpg` 是旧版 24 镜 vs 新版 10 镜的对比；`REPORT.md` 是阿杜Next 的拆解与复盘。
