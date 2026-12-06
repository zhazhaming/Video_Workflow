# Format v1 落地记录与路线图

> 日期：2026-11-29　状态：D1–D4 + 强制生效 已完成，D5 端到端待跑
> 权威：`.agents/skills/video-script/references/format-v1.md`（改规则先改它）

## 1. 改了什么

| 类型 | 文件 | 作用 |
|---|---|---|
| 新增 | `video-script/references/format-v1.md` | 格式权威：七件套、四条禁用、85–110 秒、版本纪律 |
| 新增 | `video-style/references/screen-proof.md` | 实屏配方（从 koubo-motion 移植） |
| 新增 | `backend/tools/format_lint.py` | 两道闸门（script / props） |
| 新增 | `video-bgm/references/bgm-library.md` | BGM 曲库索引 + 三套歌单 + 轮换规则 |
| 新增 | `docs/content-ops.md` | 频率（3 天 2 条）、双轨排期、素材库、7 天复盘 |
| 新增 | `docs/format-v1-rollout.md` | 本文件 |
| 修改 | `video-producer/references/pipeline-contracts.md` | §7 指向格式/闸门/视觉 |
| 修改 | `video-producer/SKILL.md` | 参考清单 + **Format v1 交付定义（DoD）** |
| 修改 | `video-script/SKILL.md` | 写稿前读 format-v1；第 8 步加格式闸门 |
| 修改 | `video-script/references/opening-formulas.md` | 追加 15 条任务交付型钩子 |
| 修改 | `video-style/references/style-rules.md` | 实屏配方指针 |
| 修改 | `video-topic/references/topic-methodology.md` | 人群宽度评分 + 任务化命名 + 供需校验 |
| 修改 | `AGENTS.md` | 硬闸门加 format_lint；片长加 Format v1 例外（85–110） |

## 2. 怎么用

```bash
python -X utf8 backend/tools/format_lint.py --stage script backend/storage/projects/<pid>/script.json --strict
python -X utf8 backend/tools/format_lint.py --stage props backend/storage/renders/<pid>/props.json --strict
```

- Format v1 项目：`--strict`，P0=0 才算过（AGENTS.md 硬闸门）。
- 非 Format v1：不加 `--strict`，只报告。
- 时长 85–110 秒；超出只报 P1，**不阻断**——内容讲完优先。

## 3. 从 koubo-motion 搬了什么、没搬什么

| 内容 | 处置 | 落到哪 |
|---|---|---|
| paper-editorial 标题卡 | 搬 | `screen-proof.md` §3 |
| focus-screen 焦点镜头数学 | 搬 | `screen-proof.md` §4 |
| split 前后对比 | 搬（转 compare） | `screen-proof.md` §4 |
| evidence-wall 三图 | 搬（转 3 个 cutaway） | `screen-proof.md` §4 |
| 全片纸感皮肤 | 不搬 | — |
| build.py / motion.js / timing.json / film.json | 不搬 | — |

## 4. 版本路线图

| 版本 | 计划 | 变化 | 升版条件 |
|---|---|---|---|
| **v1.0** | 当前 | 85–110 秒、七件套、两道闸门、screen-proof | 立即 |
| **v1.1** | 跑满 10 条 | 只调一个变量（开场句式 或 配比秒数） | 5s≥40%、均播≥25s、P(完播/过5s)≥15% |
| **v2.0** | 跑满 30 条 | 结构升级或时长再放宽 | 连续 2 周达标 + 10 条不退化 |

**变更纪律**：一次只改一个变量；改前记基线；旧片不返工；只改 format-v1.md 与 format_lint.py。

## 5. 基线

| 日期 | 版本 | 条数 | 5s 完播 | 均播 | P(完播/过5s) | 涨粉率 | 结论 |
|---|---|---|---|---|---|---|---|
| 2026-11-29 | v1.0 | 0 | 28.9% | 9.1s | 9.1% | 0.042% | 改造前基线 |

## 6. 回滚

删除 5 个新增文件（format-v1.md / screen-proof.md / format_lint.py / bgm-library.md / content-ops.md / 本文件），
再还原 7 处指针（AGENTS.md、pipeline-contracts §7、video-producer 两处、video-script 两处、style-rules、topic-methodology、opening-formulas）。

## 6.5 追加（2026-11-29 下午）

| 类型 | 文件 | 作用 |
|---|---|---|
| 新增 | `backend/tools/check_cohesion.py` | 连贯性闸门：短句连发 / 平均句长 / 弱衔接，Format v1 硬性 |
| 新增 | `video-style/references/motion-recipes.md` | 5 套内容型动效配方 + 机器下限 |
| 新增 | `docs/weekly-pipeline.md` | 7:3 周排产、缓冲位、定时草稿链路与风险 |
| 修改 | `video-bgm/references/bgm-library.md` | 实测时长/响度，三套歌单，试听任务单 |
| 修改 | `AGENTS.md` / `video-producer` / `video-script` | 连贯性闸门接入硬闸门与 DoD |
| 修改 | `backend/tools/format_lint.py` | props 增加动效下限（转场/视觉事件/首镜/脉冲） |
| 新增 | `video-style/references/motion-recipes.json` | 5 套配方的机器可读版（镜头/强度/转场/视觉/音效） |
| 新增 | `backend/tools/check_motion.py` | 按配方校验 plan/director：运镜重复、强转场、intensity 越界、视觉事件覆盖率 |

**三个新发现（基于真实项目实测）**：
1. 三条历史脚本平均 7.8–9.0 字/句，94–100% 句子 ≤12 字，弱衔接 43–64%——「短句碎」是普遍问题，不是个例。
2. 旧项目 3/4 的 `enter_transition` 为空 → 全片硬切，这是「动效几乎为 0」的主因，不是没有 camera。
3. BGM 只有两档响度（约 -7.8 与 -18.4 LUFS），混用会造成音量感突变。
4. 旧项目 intensity 有 1.15–1.35 的镜头：在 `safeScale=0.8` 下会超出抖音安全区，属于真实裁切风险，不是审美问题。
5. 动效检查样例：合规 plan 9 镜全过；真实项目报「视觉事件 0%」「连续强转场」「intensity 越界」，与主观体感一致。

## 7. 下一步

1. **D5 端到端**：新建 pid，跑通 script→Gate1→props→Gate2→渲染，记录闸门误报。
2. **试听补标注**：`bgm-library.md` 的「气质标注」列需要你听一遍再填。
3. **第 2 周**：误报 >20% 的规则降级；填基线表。
4. **第 4 周**：据 10 条数据决定 v1.1 改哪个变量。
