# 验收清单

> 来源：docs/FLOW.md 第 6 步、PROGRESS.md §14/§15 的 QA 数字、briefs 简报验收节。
> 渲染完成后逐项自查；有工具能验的用工具（shot_timeline.py 可输出每镜时间轴）。

## 工具闸门（有工具能验的用工具）

- [ ] **事实审计**：`python -X utf8 tools/facts_audit.py --script storage/projects/<pid>/script.json --research storage/projects/<pid>/research.json --strict` → `unverifiable=0` 才算过（查不到出处的数字删掉或改定性表述，或补来源进 research.json）。无人值守流水线按最终文件**重算**复核，是硬闸门。
- [ ] **审稿人（判断层主闸门）**：`python -X utf8 tools/review_script.py --script .../script.json --out .../review.json` → 总分 ≥18/25、无维度 ≤2、无 high finding；科普/讲解类复述测试通过。不过就按 findings 改稿重跑（rubric 见 `../../video-script/references/review-rubric.md`）。
- [ ] **开场测量（只报告）**：`check_opening.py ... --advisory` → 报告里的 findings 逐条响应；不通过就回改 `shots[0]`（规则见 `../../video-script/references/opening-formulas.md`）。
- [ ] **AI 味测量（只报告）**：`check_tone.py ... --strict --advisory` → findings 逐条响应（规则见 `../../video-script/references/script-rules.md`）。
- [ ] **讲清测量（科普/讲解类，只报告）**：`check_explain.py ... --target-seconds <秒> --advisory` → findings 逐条响应；机制卡与复述测试仍是硬要求（复述在 review_script 里）。
- [ ] **调研证据闸门（硬闸门，2026-11-22 起）**：`check_dossier.py --research ... --mechanism ...` → 退出码 0；research.json 必须 v2（8+ 带出处节点，number/case/quote/anchor 四类齐），机制卡数字全部可溯源。
- [ ] **逻辑链测量（科普/讲解类，只报告）**：`check_flow.py ... --mechanism ... --advisory` → findings 逐条响应；句间跳跃 / 新概念无铺垫 / 顺序混乱都要改。
- [ ] **机检**：`python -X utf8 tools/qa_report.py --video storage/renders/<pid>/final.mp4 --props .../props.json`（黑帧/静音/响度/落拍；建议级，结果会进 daily 飞书结果卡）。
- [ ] **有界视觉自查**：`python -X utf8 tools/acceptance_frames.py --video .../final.mp4 --props .../props.json --out .../acceptance`（≤6 帧 540×960，前 2 张镜内帧带抖音裁切模拟版）→ Read 图片**一次批量判定**（下一节「画面」+ 安全画幅项），结果落 `.../acceptance.json`（建议级不拦截交付）。硬上限：一轮判定+一次复检，不逐帧反复看图。

- [ ] **切镜语义闸门（硬闸门，2026-12-02 起）**：`check_shot_boundary.py --project <pid> --strict` → 退出码 0；**切在句中（B1）= P0 打回**，镜间断链/长且静/电报体为 P1 提示。规则见 `video-script/references/script-rules.md`「切镜与单句时长」。
- [ ] **单句时长闸门（硬闸门，2026-12-02 起）**：`check_sentence_length.py --project <pid> --strict` → 退出码 0；单句 >6 秒或 >28 字 = P0，>4.5 秒为 P1。已接入 `pipeline_run.py` 的 `gate_script` 阶段。

- [ ] **文案分数闸门（2026-12-02 起，数据定线）**：`copy_score.py --script <pid>/script.json` 总分 **≥69**（10 条新规则样本均值 80.6 − 1σ 12.0 = 68.6，取整 69；分栏目：发布/工具类 ≥75、财报/公司类 ≥65）。基线见 `docs/文案及格线-10条样本统计.md`。

## 音画同步

- [ ] 人声与字幕同步误差 ≤2 帧（≈67ms）：抽 2~3 句听看对照，尤其片头 offset 处与转场重叠处。
- [ ] 整轨预混已生效：props 里 `narrationAudio.src` 指向 `track.wav`（或 `motion_track.wav`），逐句 audio 为 null。
- [ ] 句间无爆音（预混有 3ms 淡入）；无"一句话一半没声音"（那是嵌套 Sequence bug，说明没用整轨）。

## 卡点与节奏

- [ ] 80% 以上的切镜落在 BGM 节拍 ±2 帧内（无 BGM 项目跳过）。
- [ ] 无连续 4 镜以上相同运镜/转场；相邻镜无相同强转场（whip/flash/glitch/zoom）。
- [ ] sfxMoment 全片 ≤3 次且都在真爆点；overlay 出现在 20%~40% 镜头且相邻不重复。

## 画面

- [ ] **首帧是画面事件（0–2 秒）**：首镜画面能把台词里的关系画出来（对比尺/剖面/数据图/实物/分栏前后），与 `plan.json.firstFrameEvent` 描述一致；不是「纸感大留白 + 抽象小方块 + 底部一行字」，首镜不是纯装饰。
- [ ] 字幕无出框/重叠/过小（逐帧抽查 3~5 处：still 帧或 preview 播放）。
- [ ] 年份/标签/文案与 script.json 一致；emphasis 高亮的词确实是台词子串。
- [ ] 颜色对比度 ≥4.5:1（ink vs 背景）；无 AI 味四禁令（深色配霓虹、字全居中、紫色渐变、全片淡入淡出）。
- [ ] from_scratch 项目无模板意象（无 stars 氛围、无越权 scene.kind）；gen 场景画面无文字、无外部图片。
- [ ] 图片镜：图清晰、无明显版权水印；scene 让位给已选图（prefer_images 规则）。
- [ ] **整屏证据镜（`layout:"full"`）**：一镜一个录屏区域，没有整页 3 列桌面 UI；窗口内正文 ≥28px
      （列表元信息可到 26px）；标题 ≥60px 且只有一句；数据带 ≤4 条、有单位；字幕压在最上层不被窗口盖住；
      该镜不出现 `shot.year/label` 与系列 HUD（会和证据标题打架）。

## 交付物

- [ ] `backend/storage/renders/<pid>/preview.mp4` 先行给用户过目，**确认后才渲 final**。
- [ ] `backend/storage/renders/<pid>/final.mp4` 存在、可播放、时长符合估算（±10%）；片长在 **45~75s 常规区间（硬上限 90s，超过拆集）**，时长因为机制讲完而停，没有为卡时长砍解释。
- [ ] props.json、渲染日志同目录留存（可追溯）。
- [ ] 封面（可选）：`ffmpeg -ss <时长8%> -i final.mp4 -frames:v 1 cover.jpg`。

## 平台安全画幅（默认预设，2026-11 起必查）

- [ ] `props.safeScale` 存在且为 0.8（或按平台预设；见 `../../video-producer/references/platform-presets.md`）。
- [ ] 运镜 `camIntensity ≤1.1`（push≤1.1 / dolly_zoom≤0.8 / diag_in≤0.75 / pan≤0.6 / pull≤0.9）。
- [ ] **按抖音可见区模拟裁切抽帧**：`crop=802:1920:139:0`，片头/每镜字幕/数字/印章无切字。
- [ ] 关键内容不在右侧 x>880、底部 y>1500、顶部 y<120（抖音 UI 遮挡区）。

## 交付话术模板

> 成片已生成：`backend/storage/renders/<pid>/final.mp4`（时长 X 秒，N 镜 M 句）。
> 卡点：x/n 个切镜在拍上；音画同步抽查 3 处无漂移。
> 遗留：……（如有）。

## 组件动效与多音字闸门（2026-12-01 起）

- [ ] `python -X utf8 backend/tools/check_motion_variety.py --plan backend/storage/projects/<pid>/plan.json --strict`
      → **P0 = 0**（每镜 ≥2 个动作、全片 ≥6 种、无连续 3 镜同类型）。
- [ ] `python -X utf8 backend/tools/check_motion_visibility.py --video backend/storage/renders/<pid>/final.mp4 --props backend/storage/renders/<pid>/props.json --plan backend/storage/projects/<pid>/plan.json`
      → **P0 = 0**（抽 20%/80% 两帧做像素差分，changed_ratio ≥1.5%、mean_diff ≥2.0；太低 = 动画不明显）。
- [ ] `python -X utf8 backend/tools/check_pronunciation.py --script backend/storage/projects/<pid>/script.json --strict`
      → **0 处多音字风险**（塞/重/行/长/还/得/为/数/调…；优先改文案）。
- [ ] 场景自绘标题避开 HUD：标题容器 `top ≥260`，或在 `top:205` 保留 24px 副标签占位。
