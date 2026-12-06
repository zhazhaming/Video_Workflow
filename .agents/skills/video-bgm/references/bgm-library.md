# BGM 曲库索引（2026-12-02 重建）

> **2026-12-02：曲库整体重建。** 旧的 70 个文件（v2/v3/v4 程序化与 CC0 曲、以及各项目专用曲）
> 全部归档到 `backend/storage/_archive/bgm-2026-12-02/`；`public/bgm/` 现在只有 **vibe 小曲 + 5 首新曲**。
> 旧项目若 props 里引用已归档的曲名，重渲会找不到文件——要复现旧片，把对应曲目从归档目录拷回即可。

## 1. 当前曲库（6 首）

| 曲名（props 里写 `bgm/<name>.mp3`） | 时长 | BPM | 拍点数 | 响度（mean / peak） | 来源 |
|---|---:|---:|---:|---|---|
| `vibe_we_never` | 45.0s | 112.3 | 169 | — / — | 旧曲保留（vibe 小曲） |
| `fluxxwave` | 150.4s | **74.9** | 188 | -17.6 dB / -2.9 dB | 用户自备 `D:\MEdownload\fluxxwave.flac` |
| `chaikovsky_neonrabbit` | 128.3s | **132.5** | 284 | -18.1 dB / -9.4 dB | 用户自备 `Chaikovsky - 霓虹兔[Chaikovsky].flac` |
| `close_eyes` | 132.3s | **95.7** | 211 | -14.8 dB / -1.4 dB | 用户自备 `D:\MEdownload\close eyes.flac` |
| `lost_memory` | 157.6s | **114.8** | 302 | -16.2 dB / -1.5 dB | 用户自备 `D:\MEdownload\lost_memory.flac` |
| `interlinked` | 110.2s | **90.7** | 167 | -16.7 dB / -4.0 dB | 用户自备 `D:\MEdownload\interlinked.flac` |

每首都带 `<name>.beats.json`（`beat_analyze.py` 生成，字段 `bpm` / `beats[]` / `n_beats`）：
**切镜吸拍直接读它，不要手写拍点。**

## 2. 这批是怎么进来的（可复现口径）

```bash
# 1) FLAC → mp3 320k
ffmpeg -i <源>.flac -codec:a libmp3lame -b:a 320k public/bgm/<name>.mp3

# 2) 统一到 -16 LUFS / TP -1.5（BGM 要压在人声下面，不能顶到 0dB）
ffmpeg -i <name>.mp3 -af "loudnorm=I=-16:TP=-1.5:LRA=11" -codec:a libmp3lame -b:a 320k <name>.norm.mp3

# 3) 测拍（结果直接落 .beats.json）
python -X utf8 backend/tools/beat_analyze.py --audio <绝对路径>/<name>.mp3 > public/bgm/<name>.beats.json
```

**为什么要第二步**：这三个源 FLAC 的峰值原本都是 **0.0 dB（已削波）**，
直接铺会盖住人声；归一化后 peak 降到 -1.4~-9.4 dB，才有余量做闪避。

## 3. 选曲建议（按 BPM）

| BPM 区间 | 曲目 | 适合什么片 |
|---|---|---|
| 70~80（慢） | `fluxxwave` | 讲原理、公司故事、需要"沉"的段落 |
| 90~100（中） | `close_eyes` / `interlinked` | 通用口播、科普讲解（最百搭） |
| 110~120（中快） | `lost_memory` / `vibe_we_never` | 节奏稳、带一点推进感，适合"盘点/进展" |
| 130+（快） | `chaikovsky_neonrabbit` | 盘点、反差、节奏强的开场 |

`vibe_we_never` 是旧的 vibe 小曲，风格偏轻快，适合"工具盘点/轻松科普"。

## 4. ⚠️ 授权提醒（发之前必须确认）

这 5 首是**你自备的现成歌曲**，不是 CC0。`fluxxwave` / `close eyes` 这类在短视频平台很常见，
但**「平台站内曲库有权」≠「允许离线烘焙进成片再上传」**。商用账号发布前请确认：

1. 有该曲目的商用授权，或平台授权覆盖"下载后再上传"；
2. 若没有 → 走**无 BGM 版**：渲染时 `bgm: null`，上传后在站内选曲（通常还有流量加权）。

历史先例：`PROGRESS.md` 二十节记过抖音热曲「Dynasty」——查证为商业版权曲，最终没扒取，
而是出了 `final_nobgm.mp4` + 站内选曲方案。这次同理，**先确认授权再决定要不要铺进成片**。

## 5. 扩库时要做的（下次你加歌）

1. 丢进 `remotion-engine/public/bgm/`，文件名用**纯 ASCII 小写+下划线**（中文/空格会让 ffmpeg、props 路径出错）；
2. 跑上面第 2 节的 3 条命令（转码 → 归一 → 测拍）；
3. 在本文件第 1 节表格里加一行（曲名/时长/BPM/响度/来源/授权状态）；
4. 不要手写 `.beats.json`。
