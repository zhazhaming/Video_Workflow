# BGM 曲库索引（自动生成，勿手改）

> 由 `backend/tools/bgm_index.py` 从目录 + `.beats.json` 生成；选曲前先看这张表。

| 曲目 | 时长 | BPM | 拍数 | 大小 |
|---|---|---|---|---|
| `chaikovsky_neonrabbit.mp3` | 128.3s | 132.5 | 284 | 5.1 MB |
| `close_eyes.mp3` | 132.3s | 95.7 | 211 | 5.3 MB |
| `fluxxwave.mp3` | 150.4s | 74.9 | 188 | 6.0 MB |
| `interlinked.mp3` | 110.2s | 90.7 | 167 | 4.4 MB |
| `lost_memory.mp3` | 157.6s | 114.8 | 302 | 6.3 MB |
| `m3.mp3` | 199.3s | 139.7 | 464 | 6.4 MB |
| `maybe.mp3` | 171.1s | 107.7 | 307 | 5.5 MB |
| `return_to_earth.mp3` | 135.1s | 97.5 | 219 | 4.3 MB |
| `time_to_pretend.mp3` | 314.6s | 79.5 | 318 | 10.1 MB |
| `vibe_we_never.mp3` | 90.0s | 112.3 | 169 | 2.2 MB |
| `vibe_we_never_ocr.mp3` | 89.5s | - | - | 2.2 MB |

用法：`props.bgm = {"src": "bgm/<name>.mp3", "volume": 0.5~0.7, "bpm": <bpm>, "beats": [...]}`，
beats 从同名 `.beats.json` 读取；非 CC 授权的曲目请自行确认版权后再发布。
