# 开源方案调研：让科普口播「去 AI 味 + 有动效」

> 调研时间：2026-11-17 00:35（Asia/Shanghai）。star / 活跃度取自 GitHub API 与 ungh.cc 实时返回，数字会变。
> 触发问题：当前 skill 产出的科普口播片，文案与动效都有明显 AI 味 / PPT 感，自研闸门放行但人耳不买账。

## 0. 本地实测诊断（先定位，再选工具）

对最近三条成片脚本做量化（`t3code-2026` / `huawei-mate60-2026` / `openmausbot-vibe`）：

| 指标 | 实测 | 人味口播的经验值 | 结论 |
|---|---|---|---|
| 句长均值 / 标准差 | 11.9~12.2 字 / **1.9~3.3** | 均值浮动大，std ≥ 6 | 节奏极uniform，一听就是稿 |
| 句尾标点 | 96% 是「。」 | 问句/感叹/省略混用 | 无语气起伏 |
| 数字句占比 | 5%~35%（越新越低） | 关键数字每 15s 至少 1 个 | 缺「可感知事实」 |
| 第一/第二人称 | 几乎为 0 | 「你」「我」高频 | 播报体，不是对谈体 |
| `check_tone --strict` | t3code、openmausbot 均通过 | — | **闸门只查词表，测不出人味** |

画面侧：`src/gen/<pid>/SceneNN.tsx` 均为「静态几何手摆位 + 入场 fade/pop」，没有随时间演化的状态机、数据映射与镜头语言；`plan.json` 的运镜是唯一运动源。→ 换渲染引擎不会自动解决，这是**场景写法**问题。

**关键判断**：继续加禁令词表收益递减。`qu-ai-wei` 规则库明确禁止「用嗯/啊/就是说伪造口语」——那只会造出假口语。真正有效的三步是 ①真实语料锚定 ②best-of-N 择优 ③评测闸门升级。

## 1. 文案 / 去 AI 味（收益最高，优先做）

| 项目 | star | license | 最近 push | 作用 | 价值 |
|---|---|---|---|---|---|
| [LifelongLazyLearner/qu-ai-wei](https://github.com/LifelongLazyLearner/qu-ai-wei) | 754 | MIT | 2026-09-10 | 简体中文去 AI 味 skill：8 节 30 条五段式模式（骨架/触发/保护/动作/复扫），带 CCL 2023、CCL 2025、EMNLP 2024 中文实证 | **高：唯一值得整库搬** |
| [blader/humanizer](https://github.com/blader/humanizer) | 69.8k | MIT | 2026-11-10 | 英文去 AI 味 skill，9 杠杆 + 审计-重写-复扫回环 | 中：借工作流，不借条目 |
| [harshaneel/humanize](https://github.com/harshaneel/humanize) | 626 | MIT | 2026-09-22 | humanize + ai-check 双 skill，9 信号打分 rubric | 中：借评测 rubric |
| [seyedehsanhadi/sloptrim](https://github.com/seyedehsanhadi/sloptrim) | 425 | Apache-2.0 | 2026-11-10 | 纯 stdlib 本地文体学打分器，零依赖 | 中：借指标实现 |
| [modelscope/FunASR](https://github.com/modelscope/FunASR) | 21.0k | MIT | 2026-11-15 | 中文 ASR（带标点），用于自建真实口播语料 | **高：语料来源** |
| [wenet-e2e/WenetSpeech](https://github.com/wenet-e2e/WenetSpeech) | 643 | Apache-2.0 | 2026-01-09 | 1 万小时中文语音数据集 | 中：只做统计基线 |

**可落地动作**

1. 把 `pattern-catalog.md` 的第 6 节「句长与句式节奏过齐」和第 5 节「词汇与语义复现」的统计口径，直接补进 `backend/tools/check_tone.py`：句长标准差、相邻句重复率、对称骨架正则族（不是…而是 / 不仅…也 / 从X到Y再到Z）、三连检测。必须同时搬它的 `whitelists.md` 白名单机制，否则误杀合法并列。
2. 升级为 **best-of-N 择优**：同一选题生成 3~5 版（解码温度 0.9~1.1），用「口播感 rubric」打分选优（`humanize` 的 9 信号可移植；`qu-ai-wei` 自带 `tests/blind-review/prepare.py` 盲测准备脚本）。这是文献中单步收益最大的做法。
3. **正向语料**比禁令更重要：用 FunASR 转写 20~30 条真实高播放科普口播（B 站/播客/访谈），存成 `references/voice-corpus.md`，写稿前先检索最相似的 2 条做 few-shot。当前 skill 全是「不许怎样」，缺「应该像这样」。
4. 结构性缺口：现有稿子几乎不写「具体的人/时间/地点/动作」和第一人称。科普口播的人味 = 具体性 + 解释链（为什么→所以→可是），不是把句子改短。

**不推荐**：`epoko77-ai/im-not-ai`（6.6k，韩语）、`academic-humanizer`（学术论文向）、任何「爆款口播智能体」（LuoGen-agent 等 GPL + 卖课引流）。中文 AI 检测模型目前**无可用开源**（候选仓库均为个位数 star 或 license 不明）。

## 2. 配音 / TTS（口播表现力）

结论：**先不换本地，换百炼模型即可**。念稿感主要来自「news 音色 + 无 instruct」，不是云/本地之别。

| 项目 | star | license | 显存 | 中文表现力 | 商用 |
|---|---|---|---|---|---|
| [IndexTTS2](https://github.com/index-tts/index-tts) | 25.1k | 自定义(NOASSERTION) | 8G | ★★★★★ 情感+时长可控 | 需核 LICENSE |
| [CosyVoice 3 / QwenAudio](https://github.com/QwenAudio/CosyVoice) | 24.4k | Apache-2.0 | 4~8G | ★★★★☆ instruct+标签+流式 | 可 |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | 42.5k | Apache-2.0 | 6~8G | ★★★★☆ 文本控音色/48k | 可 |
| [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) | 65.2k | MIT | 2~4G/可 CPU | ★★★☆ 仅参考音频 | 可 |
| [fish-speech](https://github.com/fishaudio/fish-speech) | 33.8k | Fish 社区许可 | 8~16G | ★★★★☆ 情绪标记 | 有营收门槛/禁托管 |
| [MegaTTS3](https://github.com/bytedance/MegaTTS3) | 6.1k | Apache-2.0 | 8G | ★★★ 像人、无情绪 | 权重需申请 |
| [F5-TTS](https://github.com/SWivid/F5-TTS) | 15.6k | MIT(代码)/CC-BY-NC(权重) | 6~8G | ★★★ | 权重非商用 |
| [ChatTTS](https://github.com/2noise/ChatTTS) | 40.0k | AGPL-3.0 | 4G | ★★ 长句不稳 | 权重非商用 |
| [seed-tts-eval](https://github.com/BytedanceSpeech/seed-tts-eval) | 1.6k | — | — | 评测（WER+SIM+test-zh） | — |

**可落地动作**

1. **P0（0.5~1 天）**：把 `.env` 的 `TTS_CLONE_MODEL` 从 `cosyvoice-v2` 升到 v3 系（或改用 Qwen-Audio-3.0-TTS），`voice_clone.py` 增加逐句 `instruction` / inline tag（`[breath]`、`<fast>`、`<sad>`）通道——现有 `voice_direction.json` 机制已预留，只是模型不支持。**需先在百炼控制台确认该模型与音色可用性**。
2. 语速不再依赖 `--rate` 单一旋钮：用 tag 做句内快慢（结论句提速、数字句放慢），比整体 +8% 自然。
3. **P3（2~3 天，可选）**：有 ≥8G GPU 时上 IndexTTS2 做正式稿（情感描述 + 指定每句时长，可卡点），本地无 `--rate`，用 tag/atempo 替代；固定 seed + 同一参考音频防音色漂移。
4. 后处理没有现成「口播配音后处理」开源项目：`auto-editor`（Unlicense，裁静音/节奏）+ ffmpeg `silenceremove`/`loudnorm` + WhisperX 回填时长即可。

## 3. 动效 / 科普可视化

结论：**不换引擎，先补原语与「机制镜头」**。Motion Canvas / Revideo 与 Remotion 能力重叠，迁移成本 > 收益。

| 项目 | star | license | 最近活跃 | 用途 | 接入 |
|---|---|---|---|---|---|
| [Remotion](https://github.com/remotion-dev/remotion) + `@remotion/three` | 73.5k | 自有（>3 人公司需付费） | 11-15 | 已在用；补 R3F 3D 与组件原语 | 同仓组件 |
| [Manim 社区版](https://github.com/ManimCommunity/manim) | 42.6k | MIT | 11-14 | 3b1b 式「讲清机制」动画 | 出透明 WebM/PNG 序列 → 合成 |
| [Manim (3b1b)](https://github.com/3b1b/manim) | 96.6k | MIT | 09-09 | 同上，API 变动大 | 同上 |
| [ECharts](https://github.com/apache/echarts) / [D3](https://github.com/d3/d3) | 67.7k / 113.9k | Apache/ISC | 10-13 | 数据图逐帧动画 | SSR 逐帧 SVG → `<Img>` |
| [D2](https://github.com/d2lang/d2) | 25.8k | MPL-2.0 | 10-11 | 结构/机制图（LLM 易生成 DSL） | CLI → SVG，按节点分组动画 |
| [Mermaid](https://github.com/mermaid-js/mermaid) | 91.1k | MIT | 11-16 | 流程图/时序图 | mmdc → SVG |
| [Excalidraw](https://github.com/excalidraw/excalidraw) + [excalidraw-mcp](https://github.com/excalidraw/excalidraw-mcp) | 135.7k | MIT | 11-15 | 手绘风图解，LLM 可生成 | JSON → SVG |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | 20.0k | MIT | 07-02 | 程序化 2D 动画 | 独立渲染 mp4 → 合成 |
| [Revideo](https://github.com/midrender/revideo) | 4.2k | MIT | 07-15 | headless 视频 API | 独立渲染 |
| [Wan2.2](https://github.com/Wan-Video/Wan2.2) | 18.7k | Apache-2.0 | 09-21 | B-roll 视频生成 | 独立出 5s 片段 |
| [HunyuanVideo-1.5](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5) | 4.6k | 腾讯社区许可 | 04-10 | 同上，8.3B/720p | 14G 可跑 |
| [Duix-Avatar (HeyGem)](https://github.com/duixcom/Duix-Avatar) | 16.4k | 自定义 | 04-21 | 数字人口播 | 不推荐 |
| [MuseTalk](https://github.com/TMElyralab/MuseTalk) / [LatentSync](https://github.com/bytedance/LatentSync) | 7.0k / 6.3k | 自定义/Apache | 2025 | 唇形同步 | 不推荐 |

**可落地动作**

1. **P1（1~2 天）**：`remotion-engine/src/gen/_kit/` 建原语库——`StepReveal`（按句 marks 揭示）、`Morph`（路径插值/flubber）、`CameraRig`（推拉/景深）、`DataChart`（ECharts SSR 逐帧 SVG）、`ThreeStage`（@remotion/three）。场景从「摆几何」改为「编排原语」。注意确定性：只用 `rand(seed+k)`，禁 `Math.random/Date`；渲染耗时 +20~40%。
2. **P1（0.5 天）**：D2/Mermaid/Excalidraw 出结构图 → SVG → 按节点分组做「逐节点出现 + 连线生长」，直接解决「机制讲不清」。
3. **P2（1~2 天）**：加 `backend/tools/manim_render.py` + `plan.json` 的 `scene.kind:"clip"`；每期 1~2 个机制镜头（720×1280 透明 WebM，嵌 710×1160 安全区）。Windows 需 cairo/pango/ffmpeg，中文用 `Text`+系统字体别走 LaTeX；单镜 10~60s，靠句长反推时长。
4. **训练场替代品**：3D 用 `@remotion/three` 而非 Blender；拼接用现有 ffmpeg。

**不推荐**：数字人（账号是纯字幕+图形，数字人降可信度；许可全是自定义）；AI 视频生成做科普主体（文字/数字会糊，平台要求 AI 标注）；Motion Canvas/Revideo 迁移；Editly（2025-05 停更）；Blender 管线。

## 4. 评测闭环（缺这一环，前面全是盲调）

- **LLM-as-judge rubric**：搬 `humanize` 的 9 信号 + `qu-ai-wei` 的中文实证四项（信息密度、语义复现、名词化、句长标准差），做 1~5 分打分表，best-of-N 用它择优。
- **盲测**：`qu-ai-wei/tests/blind-review/prepare.py` 可直接借来做「两版稿子 A/B」。
- **发布后回填**：现有判定线（2s 跳出 ≤35%、5s 完播 ≥45%、完播 ≥8%）应按稿子特征回归，找出「哪种写法真的留人」，而不是继续加规则。

## 5. 建议顺序与工期

| 优先级 | 内容 | 工期 | 预期收益 |
|---|---|---|---|
| P0 | best-of-N 3~5 版 + LLM judge 择优；check_tone 补句子分布/骨架/三连指标 + 白名单 | 1~2 天 | 文案人味最直接 |
| P1 | FunASR 建 20~30 条真实口播 few-shot 语料；`_kit` 原语 + D2 结构图 | 1~2 天 | 正向范本 + 机制可视化 |
| P2 | TTS 升 v3/instruct（先确认模型可用）；语速 tag 化 | 0.5~1 天 | 听感起伏 |
| P3 | Manim 机制镜头（每期 1~2 个） | 1~2 天 | 3b1b 式讲解 |
| P4 | IndexTTS2 本地化 / R3F 3D / 视频生成 B-roll | 2~3 天 | 视 GPU 而定 |

## 6. 参考

- CCL 2023 中文 AI 文本统计特征：https://aclanthology.org/2023.ccl-1.46/
- CCL 2025 平台语体差异：https://aclanthology.org/2025.ccl-1.64/
- EMNLP 2024 句法模板：https://aclanthology.org/2024.emnlp-main.368/
- ACL 2024 篇章 motif：https://aclanthology.org/2024.acl-long.298/
- RAID benchmark（解码参数与检测）：https://arxiv.org/abs/2405.07940
- 维基百科《AI 生成文的特征》（中文版）：https://zh.wikipedia.org/wiki/Wikipedia:AI%E7%94%9F%E6%88%90%E6%96%87%E7%9A%84%E7%89%B9%E5%BE%B5
