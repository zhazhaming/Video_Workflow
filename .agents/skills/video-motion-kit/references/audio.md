# 声音：BGM 与混音

## 选曲

- 先量视频时长：`ffprobe -show_entries format=duration`；
- BGM 必须 **不短于视频**，否则会在中途断掉（常见事故：150s 的曲子配 187s 的片）；
- 曲库不够长时，用 ffmpeg 做一条与视频等长的编辑版，并在首尾加 fade：

```bash
ffmpeg -y -i bgm/time_to_pretend.mp3 \
  -af "afade=t=in:st=0:d=1.5,afade=t=out:st=183:d=4,volume=0.9" \
  -t 187 -c:a libmp3lame -q:a 2 bgm/time_to_pretend_187.mp3
```

## 音量

- 旁白优先：BGM 音量 **0.16~0.22**（`build_config.json.bgm_volume`）；
- 如果用户说“人声小、BGM 大”，先降到 0.16，再听；
- 旁白整轨按 -14 LUFS 归一，BGM 只在下面垫。

## 检查

```bash
# 结尾是否还有 BGM（不应该出现长静音）
ffmpeg -i final.mp4 -af silencedetect=noise=-40dB:d=2 -f null - 2>&1 | grep silence_start
# 全片响度
ffmpeg -i final.mp4 -af volumedetect -f null - 2>&1 | grep mean_volume
```

- 结尾只允许 0.5~1.5s 余音；
- 中途 2s 以上静音 = 断档，必须修。
