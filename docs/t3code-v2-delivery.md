# 四项任务交付说明（2026-11-17）

## 任务 1：P0–P4 优化已落进 skill

| 项 | 落点 | 关键内容 |
|---|---|---|
| P0 首帧画面事件 | `AGENTS.md`、`gen-scene-contract.md`（§1.5）、`video-style/SKILL.md`、`acceptance.md` | 0–2s 首镜必须把「关系」可视化（对比尺/剖面/数据图/实物/分栏前后），禁止纸感留白+抽象小方块；`plan.json` 增 `firstFrameEvent`（科普必填） |
| P1 5 秒给回报 | `script-rules.md`、`opening-formulas.md`、`check_explain.py` | 第 2~3 句必须给反差/代价/悬念缺口；新增 `slow_hook` 硬错误 |
| P2 机制卡前置 | `video-topic`、`video-script`、`video-production` | 科普/讲解类必须先写 `mechanism.json` 再写词，三个阶段的文档都写死 |
| P3 判断句结尾 | `check_explain.py`、`AGENTS.md`、`script-rules.md` | `ending_question` 由 warning 改 **硬错误**（退出码 1） |
| P4 工具/收藏型内容 | `video-topic/SKILL.md`、`script-rules.md` | 工具测评必须落到「具体场景+代价/省下什么」；收藏价值放结尾；星数必须换算成可感说法 |

验收：`pytest tests/test_check_explain.py -q` → **12 passed**；`--target-seconds 40/95` → 退出码 2；huawei v2 仍 exit 0，v1 exit 1（含 `ending_question`）。

## 任务 2：时长规则改为「机制决定」

- 统一口径：`target_seconds` 默认 **60**，常规 **45–75s**，**硬上限 90s**；台阶数 `clamp(round(target/15), 3, 5)`；超过 90s 拆集。
- 已同步 `AGENTS.md`、`video-script/SKILL.md`、`script-rules.md`、`mechanism-card.md`（45/60/75 三档台阶表）、`video-producer`、`video-production`、`video-topic`、`pipeline-contracts.md`、`check_explain.py`。
- 旧口径（默认 45 / ≤60 秒 / 30–60s）在规则文件中已无残留；历史复盘 docs 未改。

## 任务 3：t3code v2 成片（保留 v1）

**产物**

| 文件 | 说明 |
|---|---|
| `backend/storage/renders/t3code-2026/final_v2.mp4` | **新成片**：67.3s / 1080×1920@30 / h264+aac / 37.2MB |
| `backend/storage/renders/t3code-2026/final.mp4` | v1 原片，保留未动（51.2s / 31.2MB） |
| `backend/storage/projects/t3code-2026/mechanism.json` | 新增机制卡（遥控器：客户端只发指令 → 服务端在电脑执行 → diff 回传点头） |
| `script.v1.json` / `plan.v1.json` / `durations.v1.json` / `props.v1.json` | v1 产物备份，可复现 |
| `explain_check_v2.json` | 讲清闸门明细（含复述测试） |

**流程（全部按新 skill）**：机制卡 → 9 幕 23 句文案 → 四闸门 → TTS（clone Bella +8%）→ 写 durations → build_props → 渲染。

**闸门结果**

| 闸门 | 结果 |
|---|---|
| `check_opening` | 通过（9 个月 → 但叫 T3 Code → 所以手机发指令） |
| `check_tone --strict` | 通过 |
| `check_explain --target-seconds 70` | 通过：9 镜 / 23 句 / 295 字 / 因果推进率 **57%** / 复述测试 **3/3 步骤、置信度 5/5** |
| `facts_audit --strict` | 通过（3/3 verified，0 unverifiable） |
| `qa_report` | **pass**：8/8 切镜落拍、0 黑帧、0 段 >0.6s 静音、响度 mean −16.9dB / max −1.1dB |
| 视觉抽帧（6 帧含 802×1920 裁切模拟） | 通过：首帧是星数数据图（60,870 + 时间轴），机制镜有手机/电脑分栏与 RPC 连线，无切字 |

**v1 → v2 对照**

| 项 | v1 `final.mp4` | v2 `final_v2.mp4` |
|---|---|---|
| 时长 | 51.2s | 67.3s（机制讲完为止，45–75 区间内） |
| 镜 / 句 | 11 / 15 | 9 / 23 |
| 因果推进率 | 0% | **57%** |
| 结尾 | 问句 | 判断句（「要自由就自己搭，要省心就用现成的」） |
| 结构 | 功能清单（每镜一个卖点） | 机制 3 步 + 代价（常开、默认全权限） |
| 讲清闸门 | 不通过（无机制卡） | 通过（复述 3/3） |

**验收抽帧**：`acceptance_v2/`（f01 首帧、f02 地铁审批、f03 手机/电脑分栏、f04 主机离线、f05 账单、f06 收尾）。

## 任务 4：大众题材要不要捡回来

结论：**捡回来，但换身份——不做「财经/汽车号」，做「公司大赏/产业机制」的载体**。详见对话回复；数据依据来自 `docs/video-data-diagnosis-2026-11-17.md`：
大众实体题材 2s 跳出 24.7%~35.6%，AI 工具测评 41%~52%；垂直不等于题材窄，而是「同一群人 × 同一类问题 × 同一种交付」。

## 复现命令

```bash
cd backend && python -X utf8 tools/tts_gen.py --pid t3code-2026 --script storage/projects/t3code-2026/script.json --rate "+8%"
# 把 stdout 的 durations 写入 storage/projects/t3code-2026/durations.json
cd .. && python -X utf8 backend/tools/build_props.py --project t3code-2026
python -X utf8 backend/tools/render_video.py --props backend/storage/renders/t3code-2026/props.json --out backend/storage/renders/t3code-2026/final_v2.mp4
```
