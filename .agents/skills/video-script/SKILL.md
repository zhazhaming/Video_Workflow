---
name: video-script
description: 竖屏短视频文案/脚本创作。用户要写视频文案、口播稿、分镜脚本、台词，或做完选题后要进入文案阶段时使用。产出符合渲染契约的 script.json（20字软目标/28字硬上限、完整因果优先、钩子→递进→转折→CTA、逐句可 TTS）。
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

## 写稿前先读两份资料（2026-12-02 起）

- `references/writer-persona.md`：**写稿人格**——AI 专家 + 文学作家 + 短视频文案三合一，含“说人话/说完整的话/说给人听”三条、反广告腔/拟人表达规则与逐段自检。写第一句之前先读它。
- `backend/storage/brand/self_facts.json`：我们是谁、立场、用过的比方、交付记录。写第一人称、引用成绩或费用边界前必查；标 `unverified` 的字段（播放量、涨粉、营收）不许当事实说，仓库里没记录就是没有。
- `references/voice-corpus.md`：10 条人话口播范本。**先按「栏目 + 场景」检索最像的 2 条**（文件开头的表就是索引），把它们的**人称、句子节奏、转折位置、数字用法**当 few-shot 对照着写；抄手法，不抄句子。
- 顺序：读 `meta.json` 的 problem/value/opening_device → 检索 2 条范本 → 动笔 → 再进下面的流程与闸门。

## 流程

1. **读规则**：`references/script-rules.md`（句长/幕数/结构/禁则）——写稿前必读。做 Format v1（90 秒任务交付）时**同时读** `references/format-v1.md`（七件套/禁用项/配比表/版本纪律）。
2. **选语气**：按题材气质从 `references/tone-recipes.md` 五种配方里选一种（story/suspense/knowledge/healing/roast），或采用用户自定义要求（优先级最高）。
3. **定结构**：**幕数只作参考，切点按语意**——故事/情绪类 `clamp(round(target_seconds / 4), 8, 16)`；科普/讲解类走台阶制，台阶数 `clamp(round(target_seconds / 15), 3, 5)`（45s→3、60s→4、75s→5），幕数台阶数+1 起（60 秒约 5~9 幕）；**不为凑幕数把一句解释切碎或强行合并**。总字数 ≈ `target_seconds × 5` 字。**时长由机制决定**：机制讲完就停，不许为卡时长砍解释；超过 90s 拆集。
4. **科普先做两步（硬性，不许跳）**：
   - **选点**：列 research 里的候选事实 → 按「反直觉度 / 观众相关性 / 可视觉化」三维打分（各 1~5）→ **只留 1 主 1 辅**，其余写 `meta.cut_reason`；需要两组机制就拆片子。
   - **写机制卡**：按 `references/mechanism-card.md` 落 `backend/storage/projects/<pid>/mechanism.json`（现象 / 反直觉 / 3 步因果 + keywords / 为什么难 / 代价 / 类比 / 常见误解）。台词只能引用机制卡内容。
   - **次序固定：先写 mechanism.json，再写台词**（科普/讲解类硬性；不许先写词再补卡，补出来的卡一定对不上台词）。
5. **写稿**：先读 `meta.json` 的 `problem / value / opening_device`——这条替谁解决什么、用户带走什么、开场用哪个技巧，三者定死后再动笔。接着写一句观众画像（他不知道什么/在乎什么/听完带走什么），列情绪曲线，逐幕落台词。台词面向"观众只看画面上的字"来写——短、口语、有画面感；讲解/科普类严格执行 `references/script-rules.md` 的用户中心规则（术语当场讲人话、名词带定语、台阶背景锚定、数字做换算）、机制与因果规则与 AI 味禁令。**事实句必须标 `evidence`**（research.json 节点 id，见 `references/script-schema.md`）——facts_audit 按它做句子级核查：标错节点（evidence_mismatch）比没标更难看，标之前确认数字真的来自那个节点。
6. **自检**：对照下面清单逐条过，不过就改稿。
7. **落盘**：按 `references/script-schema.md` 写 `backend/storage/projects/<pid>/script.json`，并向用户简报（标题、幕数、预估时长、结构亮点、机制卡三步骤）。语气拿不准时先给 2 个方向让用户挑。
8. **过审稿人与测量闸门（硬性，不许跳过；顺序即流程）**：
   - **审稿人（主闸门，先跑它，改稿成本最低）**：`python -X utf8 backend/tools/review_script.py --script .../script.json --out .../review.json`——按 `references/review-rubric.md` 五维打分、逐句引用、给修改指令；总分 <18 或有维度 ≤2 或有 high finding → 按 findings 改稿后重跑；科普类同时跑复述测试。它只批判不改稿，改稿是你的活。
   - **格式闸门（只报告）**：`python -X utf8 backend/tools/format_lint.py --stage script backend/storage/projects/<pid>/script.json`——P0 清零再进配音；阈值见 `references/format-v1.md`。
   - **连贯性闸门（Format v1 硬性）**：`python -X utf8 backend/tools/check_cohesion.py --script .../script.json --strict`——连续 ≤12 字短句、相邻句无承接 = P0；先合并短句、补承接词，再重跑。
   - 开场测量（只报告）：`check_opening.py ... --advisory`——不过就回改首镜，不要改选题（公式见 `references/opening-formulas.md`）。
   - AI 味测量（只报告）：`check_tone.py ... --strict --advisory`——抓空洞大词/填充词/名词化/零信息自报家门/等长节奏，按提示改写对应句子（禁令见 `references/script-rules.md` AI 味禁令节）。
   - 讲清测量（科普/讲解类，只报告）：`check_explain.py ... --target-seconds <秒> --advisory --out .../explain_check.json`——查因果推进率/数字裸奔/清单体/机制覆盖/台阶幕数；复述测试已并入 review_script。`--target-seconds` 必须在 45~90s（越界是输入错误）。
   - 逻辑链测量（科普/讲解类，只报告）：`check_flow.py ... --mechanism .../mechanism.json --advisory --out .../flow_check.json`——查句间跳跃/新概念无铺垫/顺序混乱；被判跳跃就补承接句（指代/因果/转折），不许硬切话题。
   - 事实闸门（硬拦截）：`python -X utf8 backend/tools/facts_audit.py --script .../script.json --research .../research.json --strict`——台词每个数字必须能溯源到 research 节点；句子标了 `evidence` 却对不上该节点 = evidence_mismatch（比没标更严重）。查不到出处的数字不上屏。

## 开场与片长（硬规则，优先级高于结构模板）

- **0–5 秒 = 数字 → 反差 → 代价**：第 1 句具体数字或事实，第 2 句反差，第 3 句代价。
- **P1 5 秒内必须给「看完的回报」**：第 2~3 句必须给反差/代价/悬念缺口；禁止前 5 秒只报事实——
  测量 `check_explain.py --advisory` 的 `slow_hook` 会报告，最终由 `review_script.py` 的 hook 分把关。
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

- [ ] 前 5 秒是「数字 → 反差 → 代价」，且第 2~3 句就给了反差/代价/悬念缺口（`slow_hook` 测量不报问题）
- [ ] 已跑 `check_opening.py --advisory`（测量报告），findings 已逐条响应；开场最终由 `review_script.py` 的 hook 分把关
- [ ] 第 10 秒前已给出第一个完整结论（不是铺垫）
- [ ] 片长 45~75 秒（默认 60，硬上限 90），台阶数 `clamp(round(target/15), 3, 5)`，每台阶结论先行；没有为卡时长砍解释
- [ ] 工具/收藏类：落到了「一个具体场景 + 代价/省下什么」，不是纯功能清单；清单/步骤放在结尾「看完才拿到」；圈内数字已换算成可感说法
- [ ] 无固定开场白/结束语，全片不出现「我是阿扎」
- [ ] 每句以 20 字为软目标、28 字为硬上限；完整因果可写到 20–28 字，结论句可 6–10 字；不为凑 20 拆句；句子长短交错、不等长；每幕按一个信息节拍分组，默认 1~3 句，语意需要时 1~8 句（分镜点由 video-style 阶段按语意定，代码不按 5 秒/句数强制切）
- [ ] 结构四要素：开场数字反差代价 → 中段至少一个生活化比方 → 一次反转/高潮 → 结尾落到普通人 + 二选一判断句（不写空 CTA）
- [ ] 交付了「三个一」：一个数字、一个类比、一句判断（对应 `meta.value`，不跑偏）
- [ ] 开头命中了 `meta.opening_device` 指定的技巧（结果前置/信息差/场景代入/认知纠正）
- [ ] 结尾是二选一判断句，可复述、可争论；无「见仁见智」、无空 CTA；下期预告最多一行且选题已确认（判断句在预告前面）
- [ ] 无书面语、无成语堆砌、无 emoji、无括号说明、台词里无引号/书名号
- [ ] 术语首次出现当场讲人话（定义或比方 ≤2 句），关键名词带定语，无裸抛缩写
- [ ] **屏上文字也过了同一关**：字幕、引语卡、场景文字里没有未解释的技术词；引语卡只放人话引语，官方文档原文不上屏（规则见 `references/script-rules.md`「屏上文字与引语卡」，确定性测量 `check_copy_rules.py` R5）
- [ ] **零背景复述测试**：只看屏上文字，没接触过 AI 的人能回答「这是什么 / 我能拿它干嘛 / 怎么装」三问
- [ ] 每个关键数字跟了一句通俗换算（钱/时间/身边物），无数字裸奔
- [ ] 每个信息台阶开头有一句信息性背景锚定（时间/地点/主体），锚定完立刻给结论
- [ ] AI 味自检过：无空洞大词、无排比三连、无填充词、句子长短交错，全片默读像给朋友讲事（测量 `check_tone.py --strict --advisory` 的 findings 已响应，最终由 review_script 的 tone 分把关）
- [ ] 全部事实来自 research.json，数字/年份/人名与资料一致，没有编造；每条事实/数字句标了 `evidence` 节点 id，`facts_audit.py --strict` 退出码 0
- [ ] 已跑 `review_script.py`：总分 ≥18/25、无维度 ≤2、无 high finding，按 findings 改稿后重跑通过（改稿 → 重跑，不许带病交付）
- [ ] 已跑 `check_flow.py --advisory`（测量报告），findings 已响应：无句间跳跃、无新概念裸抛、机制步骤顺序不乱
- [ ] **科普/讲解类**：`mechanism.json` 已落盘，3 步因果 + 为什么难 + 代价 + 类比齐全，台词只引用卡内内容
- [ ] **科普/讲解类**：全片只讲 1 个机制，幕数按台阶制作参考（60s 约 5~9 幕），切点按语意，不是 4 秒一镜切碎
- [ ] 因果推进率 ≥30%（每 3 句至少 1 句「因为/所以/于是/结果」）；无连续 3 句并列清单
- [ ] 含数字的句子后 2 句内有解释或换算；机制关键词在 12 秒内出现
- [ ] 结尾是判断句（不是问句），可复述、可争论；**问句结尾由 `review_script.py` 的 rubric 判问题**（`check_explain --advisory` 的 `ending_question` 只报告）
- [ ] 已跑 `review_script.py` 且复述测试通过（只读台词能讲出机制/为什么难/代价）；测量报告（check_* --advisory）的 findings 已逐条响应
- [ ] colors：每幕两个协调 hex，默认浅色纸感底 + 低饱和强调色，贴合该幕情绪（暖=亮/燃，冷=暗/沉）
- [ ] 总字数与 target_seconds 匹配（±20%）

## 与其他阶段的关系

- 本 skill 只产出 script.json（科普类同时产出 mechanism.json）；配音（tts_gen）、BGM、风格分镜（plan.json）、渲染由后续阶段做。
- 科普类的 `mechanism.json` 三步骤要同步给视频风格阶段：每个机制镜按 before → 过程 → after 三态编排，别做成静态卡片。
- 用户对稿子提修改意见 → 直接改 script.json 重落盘，不必重跑其他阶段。
- 台词的标点会影响后续停顿（？!→0.50s、。→0.38s、，→0.20s；完整表见总入口 pipeline-contracts §3），该断句断句、该收尾收尾，别一逗到底。
