---
name: video-voiceover
description: 短视频配音。用户要配音、TTS、换音色、调语速、自带配音处理，或文案完成后要生成逐句音频时使用。产出 public/voice/projects/{pid}/ 逐句 wav + 实测时长。
---

# video-voiceover：配音

配音默认走 **clone 模式（Bella 新闻播报）**，无需用户确认音色；仅当用户点名其他风格时切换。

**默认音色（2026-11-15 用户选定）**：`loongbella_v2`（CosyVoice v2 预置·新闻播报女声，高能量资讯解说风）。
配置在 `backend/.env`：`TTS_CLONE_VOICE=loongbella_v2` + `TTS_CLONE_MODEL=cosyvoice-v2`——
`tts_gen.py` **不传 `--voice` 即自动用它**。命令里显式传 `--rate "+8%"`（≈6.2 字/秒，抖音资讯解说密度；
工具缺省读 `TTS_RATE`，默认 +6%）。healing 类可降回 +0%~+4%。成本约 2 分钱/天（日更）。

**情绪起伏是硬要求**（用户明确要求音调情感顿挫，参考抖音 AI 资讯解说节奏）：
1. **写稿层面**：钩子句用「！」、转折用「？」——工具按句尾标点自动微调音高（问句 +2%、感叹 +1%）。
2. **逐镜情绪指令**（仅 qwen-audio-3.1-tts 系音色支持）：项目目录放 `voice_direction.json`
   （`{"1": "兴奋惊讶，语速稍快，重音强调数字", ...}` 键为镜序号），`voice_clone.py` 自动注入。
   CosyVoice 预置音色（含 Bella）不吃指令，靠其自带播报表现力 + 标点起伏。
3. **发音映射**：专有名词读音错误时往 `voice_clone.py` 的 `_SPOKEN_SUBS` 加映射
   （合成读音替换、字幕保持原文；已有 `JSON→杰森`、`diff→迪夫`）。

## 流程

### tts 模式（edge-tts，备选）

```bash
cd backend && python tools/tts_gen.py --pid <pid> --script storage/projects/<pid>/script.json \
  --voice zh-CN-YunjianNeural [--rate "+6%"]
```

- **备选方案**：默认音色不可用时（如百炼额度/网络异常）的回退。音色候选：`zh-CN-YunjianNeural`（男·沉稳）、`zh-CN-XiaoxiaoNeural`（女·活泼）、`zh-CN-XiaoyiNeural`（女·温柔）、`zh-CN-YunyangNeural`（男·新闻）。
- 输出 stdout JSON 的 `durations`（`{line_id: 秒}`）是**下游 props 的权威时长**，直接采用。
- 工具内部已完成（voice.py）：同场整段合成+词边界切句（保留语调上下文，失败回退逐句）→ 裁静音（头留 30ms/尾留 120ms）→ 轻压缩 + highpass 75Hz + loudnorm **-13 LUFS**（Remotion 精简版 ffmpeg 缺滤子时三级降级，保证必有真 wav）。

### clone 模式（Bella 默认；也支持自有声音克隆）

前提：`backend/.env` 已配 `DASHSCOPE_API_KEY` + `TTS_CLONE_VOICE` + `TTS_CLONE_MODEL`（均已配好）。

```bash
# 默认（Bella 新闻播报）——不传 --voice 即可：
cd backend && python tools/tts_gen.py --pid <pid> --script storage/projects/<pid>/script.json --rate "+8%"
# 显式换音色（预置或复刻音色均可，须与 --clone-model 匹配）：
python tools/tts_gen.py --pid <pid> --script storage/projects/<pid>/script.json \
  --voice clone:<voice_id> --clone-model cosyvoice-v2
# 单句试听（复刻音色）：storage/voice_clone/try_<voice_id>.wav
python tools/clone_voice.py --try <voice_id>
```

- 复刻新声音（自有声音）：`tools/clone_voice.py --check <录音>` → 体验中心网页上传或
  `--audio-url <公网直链>` 复刻（**参考音频质量差会把伪响烙进音色（电流声）**，务必用无损降噪 WAV，
  清洗脚本见 `storage/voice_clone/_clean_ref.py`）。
- 无 WordBoundary → 逐句直合、句间语调独立；问句/感叹句按标点自动微调 pitch（情绪起伏的兜底）。
- 裁静音/响度/实测时长与 tts 模式一致；`--rate` 用法相同（内部映射为 0.5~2.0 倍数）。
- **只重录改动句**：成品 wav 按 `文本/音色/模型/语速/音高/指令` 做内容寻址缓存
  （`backend/storage/tts_cache/<pid>/`），没改的句子直接复用；未命中句默认 4 路并发
  （`TTS_CONCURRENCY` 可调）。缓存的是裁剪+响度归一后的成品，命中即字节级复用，时长不变。
- 语速不合适优先调 `--rate`（±2% 一档）重跑。

### custom 模式

音频放 `public/voice/projects/<pid>/`：整段口播 1 个（按各幕字数占比分摊每句 durationSec）或分幕 `shot_NN.*`（幕内按句长占比分摊）。MP3 会被自动转 wav。

### none 模式

不生成音频；`durationSec = max(1.4, 0.35 + 字数/3.6)`（屏显阅读速度），props 不写 audio 字段。

## 语调工艺（写稿与选参时考虑）

- 问句 +2Hz、感叹句 +1Hz（工具按句尾标点自动处理）——文案的标点就是配音的表情。
- 同一句内语调连贯（整场合成的价值）；不要手动拆句合成。
- 实测时长与 4.5 字/秒估算偏差大时（>±25%），回头检查文案是否太长/太短。

## 完成后

durations 交给 `video-production` 组 props；若全片节奏太慢/太快，优先调 `--rate`（±2% 一档）重跑，而不是改文案。

## 多音字闸门

配音前跑：

```bash
python -X utf8 backend/tools/check_pronunciation.py --script backend/storage/projects/<pid>/script.json --strict
```

词表在 `references/pronunciation.json`（塞/重/行/长/还/得/为/数/调…）。
优先改文案（如「塞进去」→「放进去」、「重复」→「一遍遍」），不要把 SSML 音素硬塞进台词：
edge-tts 与 CosyVoice 对注音标签支持都不稳定。
