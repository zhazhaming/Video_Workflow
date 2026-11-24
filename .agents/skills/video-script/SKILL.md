---
name: video-script
description: 竖屏短视频文案/脚本创作。用户要写视频文案、口播稿、分镜脚本、台词，或做完选题后要进入文案阶段时使用。产出符合渲染契约的 script.json（一屏≤20字、钩子→递进→转折→CTA、逐句可 TTS）。
---

# video-script：视频文案

把一个选题写成**逐句可配音、逐句可上屏**的竖屏短视频脚本。你负责创作；硬规则与产物契约照本文执行。

## 输入

| 项 | 说明 | 缺省 |
|---|---|---|
| topic | 选题（一句话，含角度/钩子更佳） | 必须有 |
| target_seconds | 目标时长（默认 60；常规 45~75，硬上限 90；超过 90 拆集） | 60 |
| tone | 语气配方 id（见 references/tone-recipes.md）或自定义要求 | 按题材自选 |
| research.json | **必需**（v2，2026-11-22 起）：调研证据底座（过 `check_dossier.py` 的产物）；台词里的事实与数字**只允许用资料里出现的**，并为事实句标 `evidence` 节点 id | 缺失 → 退回 `video-topic` 补调研，不许凭记忆写 |
| mechanism.json | **科普/讲解类必需**：机制卡（现象/反直觉/3 步因果/为什么难/代价/类比），模板见 `references/mechanism-card.md`；台词只能引用卡里内容 | 科普必有 |
| meta.json | `problem`（信息差/不会用/情绪价值）、`value`（这期带走的三个一）、`opening_device`（结果前置/信息差/场景代入/认知纠正） | 必须有 |

## 流程

1. **读规则**：`references/script-rules.md`（句长/幕数/结构/禁则）——写稿前必读。
2. **选语气**：按题材气质从 `references/tone-recipes.md` 五种配方里选一种（story/suspense/knowledge/healing/roast），或采用用户自定义要求（优先级最高）。
3. **定结构**：故事/情绪类幕数 `clamp(round(target_seconds / 4), 8, 16)`；**科普/讲解类走台阶制**——台阶数 `clamp(round(target_seconds / 15), 3, 5)`（45s→3、60s→4、75s→5），幕数 台阶数+1 ~ 台阶数×2+1（60 秒 → 5~9 幕、默认 8 幕），总字数 ≈ `target_seconds × 5` 字。**时长由机制决定**：机制讲完就停，不许为卡时长砍解释；超过 90s 拆集。
4. **科普先做两步（硬性，不许跳）**：
   - **选点**：列 research 里的候选事实 → 按「反直觉度 / 观众相关性 / 可视觉化」三维打分（各 1~5）→ **只留 1 主 1 辅**，其余写 `meta.cut_reason`；需要两组机制就拆片子。
   - **写机制卡**：按 `references/mechanism-card.md` 落 `backend/storage/projects/<pid>/mechanism.json`（现象 / 反直觉 / 3 步因果 + keywords / 为什么难 / 代价 / 类比 / 常见误解）。台词只能引用机制卡内容。
   - **次序固定：先写 mechanism.json，再写台词**（科普/讲解类硬性；不许先写词再补卡，补出来的卡一定对不上台词）。
5. **写稿**：先读 `meta.json` 的 `problem / value / opening_device`——这条替谁解决什么、用户带走什么、开场用哪个技巧，三者定死后再动笔。接着写一句观众画像（他不知道什么/在乎什么/听完带走什么），列情绪曲线，逐幕落台词。台词面向"观众只看画面上的字"来写——短、口语、有画面感；讲解/科普类严格执行 `references/script-rules.md` 的用户中心规则（术语当场讲人话、名词带定语、台阶背景锚定、数字做换算）、机制与因果规则与 AI 味禁令。**事实句必须标 `evidence`**（research.json 节点 id，见 `references/script-schema.md`）——facts_audit 按它做句子级核查：标错节点（evidence_mismatch）比没标更难看，标之前确认数字真的来自那个节点。
6. **自检**：对照下面清单逐条过，不过就改稿。
7. **落盘**：按 `references/script-schema.md` 写 `backend/storage/projects/<pid>/script.json`，并向用户简报（标题、幕数、预估时长、结构亮点、机制卡三步骤）。语气拿不准时先给 2 个方向让用户挑。
8. **过机器闸门（硬性，不许跳过，每个退出码都必须为 0；顺序即流程）**：
   - 审稿人（先跑它，改稿成本最低）：`python -X utf8 backend/tools/critic_script.py --script backend/storage/projects/<pid>/script.json --out .../critique.json`——五维打分（具体度/逻辑/口语/价值/开场），总分 <18 或有维度 ≤2 → 按 `directives` 改稿后重跑；它只批判不改稿，改稿是你的活。
   - 开场闸门：`python -X utf8 backend/tools/check_opening.py --script backend/storage/projects/<pid>/script.json`——不过就回改首镜，不要改选题（公式见 `references/opening-formulas.md`）。
   - AI 味闸门：`python -X utf8 backend/tools/check_tone.py --script backend/storage/projects/<pid>/script.json --strict`——抓空洞大词/填充词/名词化/零信息自报家门/等长节奏，按提示改写对应句子（禁令见 `references/script-rules.md` AI 味禁令节）。
   - 讲清闸门（科普/讲解类必跑）：`python -X utf8 backend/tools/check_explain.py --script backend/storage/projects/<pid>/script.json --target-seconds <秒> --out .../explain_check.json`——查因果推进率/数字裸奔/清单体/机制覆盖/台阶幕数，并做**复述测试**（模型只读台词复述机制、步骤顺序、为什么难、代价）；复述不出就回去补机制步骤，不许加事实点。复述测试调用失败**不再降级放行**（重试一次后仍失败 = 不通过）。
   - 逻辑链闸门（2026-11-22 起，科普/讲解类必跑）：`python -X utf8 backend/tools/check_flow.py --script backend/storage/projects/<pid>/script.json --mechanism .../mechanism.json --out .../flow_check.json`——查句间跳跃/新概念无铺垫/顺序混乱；被判跳跃就补承接句（指代/因果/转折），不许硬切话题。
   - 事实闸门：`python -X utf8 backend/tools/facts_audit.py --script backend/storage/projects/<pid>/script.json --research backend/storage/projects/<pid>/research.json --strict`——台词每个数字必须能溯源到 research 节点；句子标了 `evidence` 却对不上该节点 = evidence_mismatch（比没标更严重）。查不到出处的数字不上屏。

## 开场与片长（硬规则，优先级高于结构模板）

- **0–5 秒 = 数字 → 反差 → 代价**：第 1 句具体数字或事实，第 2 句反差，第 3 句代价。
- **P1 5 秒内必须给「看完的回报」**：第 2~3 句必须给反差/代价/悬念缺口；禁止前 5 秒只报事实——
  机器闸门 `check_explain.py` 的 `slow_hook` 会硬拦（前 3 句无反差词/代价词/问句 → 不通过）。
- 前 5 秒禁止：自我介绍、「本期 / 今天 / 大家好 / 这期聊」、栏目名、频道名、空提问式钩子。
- **默认 60 秒（45~75 区间，硬上限 90）**：台阶数 = `clamp(round(target/15), 3, 5)`，每台阶「结论先行 + 证据」；**第 10 秒前必须交付第一个完整价值**（实测平均观看仅 11.9 秒）。
- **时长只能因为机制讲完而停**，不许为卡时长砍解释；一条 60s 科普 ≈ 300~330 字，讲不完就拆集。
- 全片不写固定开场白/结束语，不出现「我是阿扎」；品牌/栏目信息放 0:05 之后，最多 1 句。

## 工具/收藏型内容（P4，2026-11-17 起，硬规则）

> 依据：本账号收藏率与 2s 跳出轨 +0.46、与平均播放 −0.43 → 工具测评类「收藏不看完」，不推流。

- **必须落到「一个具体场景 + 代价/省下什么」**：写清谁在什么场景、原来卡多久/亏多少、用完省下多少分钟或多少钱；**禁纯功能清单**（「支持 A/B/C，还能…」一律删）。
- **收藏价值（清单/步骤）放到结尾「看完才拿到」**：开场与中段只讲问题和机制，完整清单/操作步骤放最后，别在第 2 句就把干货倒完。
- **选题优先找大众认知里有实体的载体**（公司/产品/事件/人）；星数、参数量等圈内数字必须换算成可感说法（「11 万星 = 每 3 个开发者就有 1 个收藏」），换算不了就不进开场。

## 自检清单（全过才交付）

- [ ] 前 5 秒是「数字 → 反差 → 代价」，且第 2~3 句就给了反差/代价/悬念缺口（`slow_hook` 不报错）
- [ ] 已跑 `check_opening.py` 且退出码为 0（机器校验，不靠自我感觉）
- [ ] 第 10 秒前已给出第一个完整结论（不是铺垫）
- [ ] 片长 45~75 秒（默认 60，硬上限 90），台阶数 `clamp(round(target/15), 3, 5)`，每台阶结论先行；没有为卡时长砍解释
- [ ] 工具/收藏类：落到了「一个具体场景 + 代价/省下什么」，不是纯功能清单；清单/步骤放在结尾「看完才拿到」；圈内数字已换算成可感说法
- [ ] 无固定开场白/结束语，全片不出现「我是阿扎」
- [ ] 每句 ≤20 字（硬规则，超了拆句）；每幕 1~3 句
- [ ] 结构四要素：开场数字反差代价 → 中段至少一个生活化比方 → 一次反转/高潮 → 结尾落到普通人 + 互动引导（CTA 最多一句）
- [ ] 交付了「三个一」：一个数字、一个类比、一句判断（对应 `meta.value`，不跑偏）
- [ ] 开头命中了 `meta.opening_device` 指定的技巧（结果前置/信息差/场景代入/认知纠正）
- [ ] 结尾是二选一判断句，可复述、可争论；无「见仁见智」、无空 CTA、**无下期预告**
- [ ] 无书面语、无成语堆砌、无 emoji、无括号说明、台词里无引号/书名号
- [ ] 术语首次出现当场讲人话（定义或比方 ≤2 句），关键名词带定语，无裸抛缩写
- [ ] 每个关键数字跟了一句通俗换算（钱/时间/身边物），无数字裸奔
- [ ] 每个信息台阶开头有一句信息性背景锚定（时间/地点/主体），锚定完立刻给结论
- [ ] AI 味自检过：无空洞大词、无排比三连、无填充词、句子长短交错，全片默读像给朋友讲事（机器闸门 check_tone.py --strict 退出码 0）
- [ ] 全部事实来自 research.json，数字/年份/人名与资料一致，没有编造；每条事实/数字句标了 `evidence` 节点 id，`facts_audit.py --strict` 退出码 0
- [ ] 已跑 `critic_script.py`：总分 ≥18 且无维度 ≤2，按 directives 改稿后重跑通过（改稿 → 重跑闸门，不许带病交付）
- [ ] 已跑 `check_flow.py` 退出码 0：无句间跳跃、无新概念裸抛、机制步骤顺序不乱
- [ ] **科普/讲解类**：`mechanism.json` 已落盘，3 步因果 + 为什么难 + 代价 + 类比齐全，台词只引用卡内内容
- [ ] **科普/讲解类**：全片只讲 1 个机制，幕数按台阶制（60s → 5~9 幕），不是 4 秒一镜切碎
- [ ] 因果推进率 ≥30%（每 3 句至少 1 句「因为/所以/于是/结果」）；无连续 3 句并列清单
- [ ] 含数字的句子后 2 句内有解释或换算；机制关键词在 12 秒内出现
- [ ] 结尾是判断句（不是问句），可复述、可争论；**问句结尾机器拦截**（`ending_question` 硬错误）
- [ ] 已跑 `check_explain.py` 且退出码 0（含复述测试：只读台词能讲出机制/为什么难/代价）
- [ ] colors：每幕两个协调 hex，默认浅色纸感底 + 低饱和强调色，贴合该幕情绪（暖=亮/燃，冷=暗/沉）
- [ ] 总字数与 target_seconds 匹配（±20%）

## 与其他阶段的关系

- 本 skill 只产出 script.json（科普类同时产出 mechanism.json）；配音（tts_gen）、BGM、风格分镜（plan.json）、渲染由后续阶段做。
- 科普类的 `mechanism.json` 三步骤要同步给视频风格阶段：每个机制镜按 before → 过程 → after 三态编排，别做成静态卡片。
- 用户对稿子提修改意见 → 直接改 script.json 重落盘，不必重跑其他阶段。
- 台词的标点会影响后续停顿（？!→0.50s、。→0.38s、，→0.20s；完整表见总入口 pipeline-contracts §3），该断句断句、该收尾收尾，别一逗到底。
