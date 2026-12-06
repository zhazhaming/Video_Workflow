# 配音工程细节（voice.py 蒸馏）

> 权威实现：`backend/app/services/voice.py`。本文件是方法论留档，调参/排障时读。

## 合成链

1. **同场整段合成**：一幕的台词拼成一段（未收句补逗号连读），一次 TTS；用 WordBoundary 事件按台词字数切回逐句文件（切句向前多留 50ms 防吃辅音）。价值：句间语调带上下文，不机械。失败自动回退逐句。
2. **裁剪**：edge-tts 每句自带 ~0.2s 头 / ~0.9s 尾静音 → 按能量找首尾人声，头留 30ms、尾留 120ms。
3. **响度**：RMS 目标 0.105 增益（峰值限 0.9）+ highpass 75Hz + acompressor(-20dB:2.5) + loudnorm **I=-13 / TP=-1.0 / LRA=11**（短视频人声偏响）。滤镜三级降级：全量 → 无压缩 → 仅裁剪+音量，保证 Remotion 精简 ffmpeg 下必有真 wav。
4. **重试**：TTS_TIMEOUT 90s × 重试 3 次 × 退避 1.5s×n；失败清理 0 字节残留。

## 环境变量（backend/.env）

`TTS_VOICE`（默认 zh-CN-YunjianNeural）、`TTS_RATE`（+6%）、`TTS_RETRIES`、`TTS_TIMEOUT_SECONDS`、`TTS_RETRY_DELAY`。

## 整轨预混（渲染前置，为什么必须有）

实测 Remotion 合成器把嵌套 `<Sequence><Audio/>` 切成 ~1.5s 碎片且段间掉声；根级整段 Audio 始终完好。因此渲染前把逐句 wav 按渲染时间轴混成单轨 `track.wav`（DataVideo）/ `motion_track.wav`（MotionShow），经 `narrationAudio` 播放并清空逐句 audio。混音失败自动回退逐句路径（宁可错位不可没声）。

**时间轴常量两处同步**：`backend/app/timeline_spec.py`（权威 Python 常量）⇄ `remotion-engine/src/dv/timeline.ts`；
`voice.py` 只消费这些常量。改一边必须改另一边（AGENTS.md 强制）。

## 逐句落点公式（预混与字幕共用）

镜内首句 start=0.45s（TRACK_LEAD）；句间 = pauseAfter + 0.12s（TRACK_PAUSE_BONUS，末句不加）；镜尾 +0.4s（TRACK_TAIL）；镜起点节拍吸附（±0.35s）且不侵入上一镜（overlap/30 - 0.3 缓冲）。常量权威值见 `backend/app/timeline_spec.py`（INTRO_FRAMES=48 / LEAD 0.45 / TAIL 0.4 / GAP 0.22 / PAUSE_BONUS 0.12），文档表见 `../../video-producer/references/pipeline-contracts.md §5`；核对可跑 `backend/tools/timeline_check.py`。

## 克隆音色链（voice_clone.py · 百炼声音复刻/预置音色，2026-11-15 接入）

- **默认音色（用户选定）**：`loongbella_v2`（CosyVoice v2 预置·新闻播报女声）——
  `.env` 的 `TTS_CLONE_VOICE` + `TTS_CLONE_MODEL=cosyvoice-v2`，`tts_gen.py` 不传 `--voice` 自动走此链路。
  语速 `--rate "+8%"`（≈6.2 字/秒，抖音资讯解说密度）。情绪起伏要求见 SKILL.md 顶部。
- 合成：`HttpSpeechSynthesizer.call`（REST 非流式，wav/24kHz，返回 24h 有效音频 URL → httpx 下载）。
- 参数映射：edge 的 `--rate "+8%"` → 倍数 1.08（官方 0.5~2.0）；`_scene_pitch` 的 +2Hz/+1Hz → pitch 1.02/1.01。
- **发音映射** `_SPOKEN_SUBS`（JSON→杰森、diff→迪夫）：合成输入替换、字幕保持原文；
  已用 ASR 回读实证（s11_0 →「出杰森能接CI」）。新读错词直接往 dict 加。
- **逐镜情绪指令**：`storage/projects/<pid>/voice_direction.json`（{"1": "兴奋...", ...}）→
  input.instruction；**仅 qwen-audio-3.1-tts 系支持**（代码已按模型名守卫，CosyVoice 不会误发）。
- 与 edge 的差异：无 WordBoundary → 不能整场合成为一段再切句，逐句直合（≤20 字是配音技术上限，不是写稿字数规则）。
- 后处理完全复用 voice.py（裁静音 + loudnorm -13 LUFS + 实测时长），逐句 wav 契约与下游零改动。
- 重试/超时与 edge 同参（TTS_RETRIES / TTS_TIMEOUT_SECONDS / TTS_RETRY_DELAY）；超时用 daemon 线程兜底不挂死流水线。
- 成本：CosyVoice v2 预置约 2 元/万字符 → 日更一条约 3 分钱/天。
- **备选模型 qwen-audio-3.1-tts-flash**（2026-11-15 短暂作过默认，后被 loongbella_v2 取代；
  体验中心复刻音色 + 本链路实测通过，计费 输入 1.5 元/百万 token + 输出 12 元/百万 token，
  日更约 2 分钱/天，比 CosyVoice 更便宜；voice_id 形如 qwen-audio-3.1-tts-flash-bailian-xxx，
  合成必须用同名模型）。该音色语速偏从容，rate 建议 +10%；**逐镜情绪指令仅 qwen 系支持**
  （需要情绪起伏导演指令时才切它）。
- 渲染侧配套修复：无 N 卡机器上 `--hardware-acceleration=if-possible` 会让合成器子进程在首次
  编码冲刷时崩（write EOF），renderer.py 已改为无 nvidia-smi 时自动 `disable` 走软件编码。
- 音频验收必须含**频谱判读**（showspectrumpic 不在捆绑 ffmpeg 里，用 numpy STFT 手搓，
  见 storage/voice_clone/_audio_diag.py）：克隆音色可能把参考音频的编码伪响/底噪烙进音色
  （电流声），单看「音轨存在」发现不了——复刻参考务必用无损 WAV 且先降噪（_clean_ref.py）。
- 实测 gotcha（2026-11-15 链路验证）：① REST 非流式返回的 wav 是流式头（RIFF size=0x7FFFFFFF 占位），
  不能用 wave 直接读时长——走 trim_and_normalize（ffmpeg 重写）后正常；② v3.5 系预置音色全部
  418 Invalid voice（文档未更新），预置音色仅可作冒烟（v2 音色要用 _v2 后缀如 longxiaochun_v2），
  正式链路走克隆音色或 v2 预置音色（当前默认 loongbella_v2），已端到端验证：create_voice → 部署 OK → 合成 6.72s。
