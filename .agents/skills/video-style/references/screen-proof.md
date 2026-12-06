# screen-proof：实屏证据风格（Format v1 专用配方）

> 从 koubo-motion 的 `paper-editorial`（标题卡）与 `focus-screen`（焦点镜头）移植，
> 不改引擎、不加套件；只用现有 look 字段 + `visual` 卡 + 真实素材实现。
> 硬约束（对比度/配色/AI 味四禁令）仍以 `style-rules.md` 为准，本文件只写差异。

## 1. 一句话

**纸感只做标题与章节，主体是真实屏幕。** 观众要看的是「工具真的动了」，不是「一张好看的海报」。

## 2. look（plan.json 的 look 字段）

```json
{"preset": "paper", "mode": "light", "bg": "paper", "accent": "#D9483B",
 "palette": ["#F4EFE4", "#EAE2D2"], "ink": "#17191C",
 "vignette": 0.12, "subtitleStyle": "bold",
 "typography": {"display": "SmileySans", "body": "NotoSansSC", "mono": "JetBrainsMono"},
 "texture": {"grain": 0.05, "paper": 0.35, "vignette": 0.12}}
```

| 项 | 值 | 说明 |
|---|---|---|
| palette | `#F4EFE4` / `#EAE2D2` | 纸色底 + 次纸色；只用于标题卡/章节卡 |
| ink | `#17191C` | 与纸底对比 >12:1，满足 style-rules 硬约束 |
| accent | `#D9483B` 朱红 | 标题下划线、关键数字、焦点框 |
| vignette | 0.12 | 轻压角，不抢屏幕内容 |
| grain | 0.05 | 纸纹轻质感；超 0.08 会脏 |

## 3. 标题卡（从 paper-editorial 搬）

| 元素 | 规格 |
|---|---|
| 左上角 | `01 / HOOK` 形式的小标签，字号 12–14px，字距 +8% |
| 主标题 | 两行内、900 字重、字号撑满宽度的 70–80%；关键词下划朱红粗线 |
| 右上角 | 章节号大字（01/02/03），透明度 8–12%，不抢主体 |
| 底部 | 进度轨（细线 + 当前点），全片保留 |
| 四角 | 裁切标记（细线 1px，长 8px），只在标题卡出现 |
| 副标题 | 一行落点，600 字重，颜色 `#6C675C` |

**只用在 0–3 秒与章节切换**；正文镜一律让位给真实屏幕。

## 4. 实屏舞台（从 focus-screen 搬，映射到现有 visual）

koubo-motion 的 stage → video-workflow 的落地方式：

| koubo stage | video-workflow 写法 | 用途 |
|---|---|---|
| `focus-screen` | `shot.image` + `camera: push_in` + `visual.kind: cutaway` | 真实界面为主画面，镜头轻推 |
| `split` | `visual.kind: compare`（左右/上下两栏 + label） | before/after |
| `evidence-wall` | 3 张 `cutaway` 连续镜，label 写 01/02/03 | 结果证据墙 |
| `focus-full` | `shot.image` 满幅 + 压暗 + 大字 | 开场/收束 |

**镜头语言参数（沿用 focus-screen 的数学）**：

| 参数 | 值 | 说明 |
|---|---|---|
| 焦点缩放 | `scale = clamp(min(1/(w*1.18), 1/(h*1.18)), 1.15, 2.8)` | w/h 是焦点框相对宽高 |
| 焦点夹紧 | `xPercent/yPercent ∈ [-(s-1)*100, 0]` | 不露空边 |
| 聚光 | 焦点框 + `box-shadow: 0 0 0 9999px rgba(6,8,12,.66)` | 只暗不糊 |
| 标签 | 左上角 cap，一拍一个，下一拍前 0.16s 出 | 同屏只留一个标签 |
| 回全图 | `w=h=1 → scale=1, x=0, y=0` | 不要继续放大 |

在 `plan.json` 里对应 `cameraPerLine` / `camIntensity`（≤1.1，按 platform-presets）与 `visual.style.placement`，不新增字段。

## 5. 素材规则（Format v1 的视觉侧）

1. **≥4 个真实录屏/截图**，任意 30 秒内至少 1 个（与 `check_visual_density` V302 同向）。
2. 截图必须**可读**：窗口宽度 ≥720px，关键区域不缩到 <40%；做不到就拍局部+箭头。
3. 每张素材带 `source` 出处角标（官方页面/产品界面），不伪造。
4. 顺序：先给「成品/结果」，再给「操作过程」；不要一上来就是终端黑屏。

## 6. 禁用（在 style-rules 四禁令之外的风格专属）

- 全片纸感 + 大字 + 堆叠截图（这是 vw 输出被嫌「雷同」的原因）
- 一张截图里塞 4 个红框（观众找不到重点）
- 标题卡超过 4 秒
- 焦点框乱跳（同一屏只推一次）

## 7. 验收（人工 30 秒）

抽 3 帧：标题卡、第一个操作镜、对比镜。问三个问题：
1. 不看字幕，知道在干什么吗？
2. 截图里的字能看清吗？
3. 这一帧和上一帧，是同一个风格吗？
