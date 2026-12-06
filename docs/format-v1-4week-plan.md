# Format v1 四周改进计划（60/20/20）

> 状态：执行中｜定稿：2026-11-30｜范围：主号，仅 A 路线（DataVideo）
> 格式权威：`.agents/skills/video-script/references/format-v1.md`（本文不复述规则，只排期与验收）
> 视觉配方：`.agents/skills/video-style/references/screen-proof.md`
> 验收清单：`.agents/skills/video-production/references/acceptance.md`

## 0. 这一版要解决什么

不是"加新动效"，而是把"讲知识"改成"交付结果"：

- 观众看完能说「这个我明天就能用」，而不是「学到了」；
- 前 2 秒给结果/成品/反差，前 5 秒说清"看完能得到什么"；
- 每条至少 1 个 before/after、3 个可验证数字、4 个真实素材；
- 先跑通留存，再谈 B/C 路线与新动效。

**冻结项（4 周内）**：B（TalkVideo）、C（EditorialVideo）、新动效、新画风、复杂 gen 场景。
**允许项**：A 路线、真实录屏/截图、数据卡、before/after 对比、Format v1 骨架。

## 1. 定位与配比（已拍板）

主号定位：**「一个人，一条 AI 流水线：把想法变成能发的视频。」**

| 支柱 | 占比 | 作用 | 形态 | 4 周条数（按 10 条） |
|---|---:|---|---|---:|
| AI 实测（任务交付） | 60% | 涨粉主力 | 一个真实任务 → 一个工具 → 3 步 → 前后对比 | 6 |
| 公司/商业拆解 | 20% | 留存锚点 | 一个公司 → 一个数字 → 一条机制 → 一句判断 | 2 |
| 我的生产线 | 20% | 信任/变现 | 我怎么做、成本多少、翻车几次 | 2 |

> 不是 70/20/10：AI 工具负责涨粉，公司负责留人，两条腿都要有。
> 如果 4 周只做 8 条，按 5/2/1 分配；如果做 9 条，按 5/2/2。

## 2. 数据基线（别再混口径）

36 条有效样本（2026-10-31 ~ 11-27，总播放 65,955）：

| 指标 | 播放加权 | 中位数 | 备注 |
|---|---:|---:|---|
| 2s 跳出 | 39.4% | 40.6% | 越低越好 |
| 5s 完播 | 32.9% | 28.9% | 主闸门 |
| 完播率 | 4.0% | 2.6% | 结构性问题 |
| 平均播放 | 11.8s | 9.1s | 与播放量相关性最强 |

品类层面（播放加权）：

| 品类 | n | 5s 完播 | 完播率 | 均播 | 粉/千播 | 藏/千播 |
|---|---:|---:|---:|---:|---:|---:|
| 公司拆解 | 8 | 44.2% | 7.6% | 16.3s | 0.19 | 1.3 |
| 财经数据 | 6 | 35.9% | 4.9% | 15.4s | 0.34 | 1.7 |
| AI 工具 | 13 | 27.4% | 2.2% | 7.7s | 0.58 | 10.0 |
| 科技热点 | 6 | 32.1% | 4.5% | 11.9s | 0.20 | 6.5 |

**读法**：AI 工具拉新强、留存弱；公司/财经留人强、拉新弱。60/20/20 就是让两条腿都走。

## 3. 四周排期

### Week 0（11-30 ~ 12-01）：锁格式、选 3 条 pilot、清基线

- [x] 定 60/20/20 配比与 4 周计划（本文）
- [x] 定 AI 科普系列《AI 是怎么工作的》：01 什么是 token / 02 大模型怎么训练（AI-native，不做工具应用题）
- [x] 从公司池选 1 条：福耀玻璃；落 `docs/format-v1-week0-pilots.md`
- [x] 用 `format_lint.py` 跑 3 条旧稿，记录缺口（见 Week 0 文档）
- [x] 建 3 个项目目录 + topic card（`backend/storage/projects/wk49-ai-token`、`wk49-ai-training`、`wk49-fuyao-glass`）
- [x] 新增 token 统计 `backend/tools/token_stats.py`（真实 tokenizer，输出 TokenGrid 数据）
- [x] 新增 `TokenGrid` 组件到 `remotion-engine/src/gen/kits/ai-tech`（零人工录屏的画面层）
- [ ] 用户确认 3 条选题与拍摄可行性
- [ ] 确定 AI 实测两条用的真实工具/文档（见 pilot 卡）

**Week 0 验收**：3 条选题都满足「任务名 + 3 数字 + before/after + 真实录屏」；没有一条靠"星数/专名"当钩子。

### Week 1（12-02 ~ 12-08）：3 条 pilot

- 2 条 AI 实测（《AI 是怎么工作的》01 什么是 token / 02 大模型怎么训练）+ 1 条公司拆解（福耀），全部 A 路线、85–95 秒；
- token 用 `token_stats.py` 拿真实 token 数；训练先写 `research.json`（公开估算，标出处）；公司那条必须过 `check_dossier`；再写 `mechanism.json`（如适用），再写 `script.json`；
- 每条过：`review_script` ≥18/25、`format_lint --strict` P0=0、`check_opening --advisory`、`check_visual_density --strict`；
- 录制真实素材：每条 ≥4 个真实录屏/截图，≥1 组 before/after；
- 发布后 48 小时只看四个数：2s 跳出、5s 完播、平均播放、完播率。

**Week 1 验收**：3 条全部过闸门；至少 1 条 5s ≥40% 或均播 ≥15s。

### Week 2（12-09 ~ 12-15）：复盘 + 骨架 v1.1

- 对照 golden set（华为 / 腾讯 / 纳指 / 电车 / 阿里）看首帧、首句、5s 价值；
- 只改一个变量：开场句式 **或** 配比秒数 **或** 镜头组长度（三选一）；
- 建素材库：`assets/screen/`（10 段录屏）、`assets/shot/`（5 段实拍/空镜）、`assets/data/`（数据卡）、`assets/cover/`（封面底图）；
- 把 Week 1 的问题写进 `format-v1.md` §6.3 基线表；达标才升 v1.1。

**Week 2 验收**：骨架 v1.1 只改一个变量；素材库可复用；golden set 对比表完成。

### Week 3–4（12-16 ~ 12-29）：3 天 2 条，跑 8–10 条

- 按 60/20/20 排：约 6 条 AI 实测、2 条公司、2 条生产线；
- 每周只测一个变量：
  - Week 3：首帧类型（成品画面 vs 关系图 vs 对比尺）；
  - Week 4：时长（75–80s vs 90–95s）或呈现方式（纯录屏 vs 录屏+3 秒真人）；
- 周一复盘：砍掉最差 20% 选题方向；保留最好的钩子类型；
- 每条都回写发布数据到 `meta.json`（由 `publish_stats` 回流）。

**Week 4 结束硬门槛（四条同时满足才进入 B/C pilot）：**

| 指标 | 目标 |
|---|---|
| 5s 完播 | ≥40% |
| 平均播放 | ≥15s |
| 完播率 | ≥6% |
| 2s 跳出 | ≤35% |

### Week 5–6（12-30 ~ 2027-01-12）：只加一个变量

- 若 Week 4 达标：B（真人/数字人出镜）pilot 2 条，同一骨架，测"有人脸"是否提升 5s/关注；
- B 无效再试 C（杂志编辑风）pilot 2 条，只用于品牌/商业题材；
- 每条 pilot 只改"底座"，不改内容骨架；对照 A 路线同题材。
- 若 Week 4 不达标：不加 B/C，回开头和选题，继续 A 路线。

## 4. 每条视频的固定流程

```bash
# 1) 选题与调研（公司/事实类必须）
python -X utf8 backend/tools/check_dossier.py --research backend/storage/projects/<pid>/research.json

# 2) 写稿后：审稿人 + 格式 + 开场 + 密度
python -X utf8 backend/tools/review_script.py --script backend/storage/projects/<pid>/script.json --out backend/storage/projects/<pid>/review.json
python -X utf8 backend/tools/format_lint.py --stage script backend/storage/projects/<pid>/script.json --strict
python -X utf8 backend/tools/check_opening.py --script backend/storage/projects/<pid>/script.json --advisory
python -X utf8 backend/tools/check_visual_density.py --script backend/storage/projects/<pid>/script.json --strict

# 3) 配音 → props → 渲染
python -X utf8 backend/tools/tts_gen.py --pid <pid> --script backend/storage/projects/<pid>/script.json
python -X utf8 backend/tools/build_props.py --project <pid>
python -X utf8 backend/tools/premix_track.py --pid <pid> --props backend/storage/renders/<pid>/props.json
python -X utf8 backend/tools/render_video.py --comp auto --props backend/storage/renders/<pid>/props.json --out backend/storage/renders/<pid>/final.mp4

# 4) 终验
python -X utf8 backend/tools/format_lint.py --stage props backend/storage/renders/<pid>/props.json --strict
python -X utf8 backend/tools/acceptance_frames.py --project <pid>
```

## 5. 工程最小配套（只做 3 件，不重构）

1. **格式硬闸门**：`format_lint.py` 已实现 85–110s、≥3 数字、≥4 真实素材、≥1 对比、无开场专名；Week 2 再补"前 5 秒无自我介绍/无陌生专名"的 strict 项。
2. **golden set**：把华为 / 腾讯 / 纳指 / 电车 / 阿里的 script + props 复制到 `backend/storage/golden/`，加一个 `compare_to_golden.py`（Week 2 做）。
3. **数据回流**：`publish_stats` 每日回填后，把 2s/5s/完播/均播写回 `meta.json`；按品类算基线，闸门用基线（Week 3 做）。

## 6. Kill criteria（防止又走回老路）

- 跑满 **20 条**新格式后，5s 仍 <35% 且均播 <12s → 回到开头/选题，不加新动效；
- 连续 5 条同一开场 + 同一视觉母题 → 换开场句式或母题（A/B 轮换）；
- 每周花在"改流水线"上的时间 >2 小时 → 停，先写稿；
- 单条制作时间 <4 小时且数据不达标 → 不是"效率高"，是"打磨不够"。

## 7. 需要用户提供的输入

| 时间 | 输入 | 说明 |
|---|---|---|
| Week 0 | 确认 3 条 pilot 选题 | 见 `docs/format-v1-week0-pilots.md` |
| Week 0 | 选定 AI 实测的工具/文档 | 夜间编码 Agent、带引用的知识库工具 |
| Week 1 | 录制真实素材 | 录屏、前后对比、成品画面；每条 ≥4 个 |
| Week 1 | 发布 + 48h 数据 | 2s/5s/完播/均播/涨粉 |
| Week 3–4 | 每周复盘 30 分钟 | 砍最差 20% 方向 |

## 8. 关联文件

- `docs/format-v1-week0-pilots.md` —— 3 条 pilot 卡 + Week 0 诊断
- `.agents/skills/video-script/references/format-v1.md` —— 格式唯一事实源
- `.agents/skills/video-production/references/acceptance.md` —— 视觉验收
- `.agents/skills/video-style/references/screen-proof.md` —— 录屏/证据墙视觉配方
- `backend/storage/topics/topic_bank.json` —— 30 条选题池
- `backend/app/services/company_pool.json` —— 35 家公司素材

## 9. 交付记录

### 2026-12-01 · 01《100 页文档丢给 AI，为什么又忘又贵》

- 成片：`backend/storage/renders/wk49-ai-token/final.mp4`（99.6s / 1080×1920 / 30fps / h264+aac / 15MB；4:3 版 1440×1080 同长；4:3 高密度版：HUD + 底部 7 段 rail + 网格 + ghost 数字 + 悬浮 chips）
- 预览：`preview.mp4`（前 10 秒）；封面：`cover.jpg`
- 闸门：`review_script` 20/25（复述 3/3）、`check_opening` 通过（含 key_terms 主题词）、`format_lint` script/props P0=0、`check_visual_density --strict` 通过（14.1/min、句级覆盖 23/23）、`check_layout --strict` P0=0、`check_motion_variety` 7 镜/9 种动作 P0=0、`check_motion_visibility` 9:16/4:3 P0=0（4:3 changed 4.0%-21.3%）、`check_pronunciation` 0 处多音字
- 分镜：7 个概念镜（翻车/计费/记忆/为什么难/怎么喂/结果/判断），真实指涉物：文件树、账单面板、文档时间线、TokenGrid、任务清单、答案网格、训练循环；画面衔接用账单→token 块→时间线→分段→答案卡
- 制作方式：`token_stats.py` 真实 tokenizer + `kit:ai-tech` 的真实指涉物组件 → TTS（edge-tts；CosyVoice 克隆因账户欠费回退）→ premix → Remotion；**零人工录屏**
- 数据：中文 15 字 → 7 token；英文短句 → 3 token；Claude Opus 4.5 24 字符 → 12 块
- 已知：review 仍有"结尾预告"等 medium 建议（Format v1 要求保留「下一条」）；克隆音色充值后可重渲
- 下一步：02《大模型怎么训练》先做 research.json（公开估算）→ 脚本 → 生成画面；03 福耀等真实素材

### 2026-12-02 · 02《大模型不是写出来的，是猜出来的》

- 成片：`backend/storage/renders/wk49-ai-training/final.mp4`（93.7s / 1080×1920 / 30fps / 14MB）；4:3 版 `final_43.mp4`（1440×1080 / 32.8MB，HUD + 7 段 rail + 网格 + ghost + chips + 双栏）
- 预览/封面：`preview.mp4` / `preview_43.mp4` / `cover.jpg` / `cover_43.jpg`
- 闸门：`review_script` 23/25（复述 3/3）、`check_opening` 通过、`format_lint` script/props P0=0、`facts_audit --strict` 4/4、`check_dossier` 8 节点、`check_cohesion --strict` P0=0、`check_explain` 通过（因果 39%）、`check_visual_density --strict` 通过（14.4/min、23/23 句覆盖、4 种画面）、`check_layout --strict` P0=0、`check_pronunciation` 0 处、`check_motion_variety` 7 镜/8 动作 P0=0、`check_motion_visibility` 9:16/4:3 P0=0
- 分镜：100 次接龙 → 下一个词概率条 → 15.6 万亿 token 的搭配 → 航司幻觉案例 → 给上下文 → 裸问 vs 要出处 → 温度预告
- 新增组件：`ProbabilityBars` / `ChatStream` / `ContextWindow` / `TempSlider`（`kits/ai-tech`，9:16 与 4:3 共用）
- 真实指涉物：概率条、token 链、上下文分段窗、答案卡 P.3、温度三答案、客服对话截图；概率/温度均标「示意」
- 已知：review 的「删下期预告」medium 与 Format v1 的「下一条」冲突，保留 hook；03 温度待做

## 10. 2026-12-01 复盘：旧闸门为什么没拦住

| 漏掉的问题 | 旧闸门为什么放行 | 新增的闸门 |
|---|---|---|
| 前 5 秒不知道在讲什么 | `check_opening` 只查"数字/反差/代价"，不查主题词；review rubric 的 hook 也没要求"主题可识别" | `meta.key_terms` + `check_opening` 的 `no_subject`（前 3 句必须出现主题词）；review-rubric 新增硬扣分 |
| 卡片文字竖排/断字 | `check_visual_density` 只查覆盖与类型，不查卡内文字宽度 | 新增 `check_layout.py`：估算文字宽度，超卡宽-40 判 P0；卡出安全区/压字幕也拦 |
| 截图被裁 | `acceptance_frames` 只查抖音裁切，不查卡片内 cover 裁切 | 引擎 cutaway 改 `objectFit: contain`；`check_layout` 检查图片存在与卡片位置 |
| 文案重复/指代悬空 | review 只给 medium，没有硬规则 | review 仍负责；`check_opening` 补主题词；下一版把"重复句"加进 format_lint |

**"动画一次做好"的落点**：`TokenGrid` 已进 `kits/ai-tech`；cutaway 统一 `contain`；卡片位置走 `style.width/x/y` + 安全区检查；没有真实录屏时用 `TerminalWindow`/`TokenGrid`/`FlowSteps` 生成"示意"画面，不伪造真实素材。
