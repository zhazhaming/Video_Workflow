# 逐镜编排词典与审查清单（SHOT_DIRECTOR / CRITIC 蒸馏）

## camera（11 种，作用于图片/占位镜；gen 场景镜退化为整体缓动）

| 值 | 语义 | 典型用法 |
|---|---|---|
| push | 缓推 | 走近/强调/递进 |
| pull | 缓拉 | 抽离/释然/收尾 |
| pan_left / pan_right | 横摇 | 并列/环境/时间推进 |
| tilt_up / tilt_down | 上下摇 | 压迫/仰望 |
| diag_in / diag_out | 斜推斜拉 | 动感/失控 |
| dolly_zoom | 滑动变焦 | 眩晕/震惊/违和感爆发 |
| handheld | 手持晃动 | 纪实/慌乱/真实感 |
| still | 静止 | 冷静/定格/沉重（画面本身在动时给 still） |

intensity 0.6~1.6：平静 0.8~1.0、紧张 1.1~1.3、高潮 1.3~1.6。逐句运镜 cameraPerLine（长度=句数）用于多句镜的句间切机位。

> **默认 safeScale=0.8 时（抖音竖屏预设）intensity 必须 ≤1.1**：运镜 transform 是 `scale(1 + k·e·a)`，
> 默认画幅已把整镜缩到 0.8，再叠 1.3 的推镜会把贴边内容推出安全区（x<139/x>941 会被平台裁掉）。
> 推荐：push ≤1.1、dolly_zoom ≤0.8、diag_in ≤0.75、pan/tilt ≤0.6~1.0、pull ≤0.9。

## transition（进本镜的转场，7 种）

dissolve 柔和（**默认，首镜固定**）/ whip 甩镜（情绪突变）/ zoom 变焦模糊（悬念追问）/ flash 闪白（爆点一瞬）/ cut 硬切（冷峻纪实）/ glitch 故障错位（崩溃/系统/反转/数字失误）/ slide 推移（话题切换/章节感）。

## grade 跟情绪

低谷/悬疑：saturate 0.7~0.9、tintOpacity 0.3~0.4（冷色浓）；高潮/励志：saturate 1.15~1.4、contrast 1.1~1.25、tintOpacity 0~0.1；平静取默认附近。grain 见 style-rules。

## overlay（6 种，全片 20%~40% 镜头有，相邻不重复）

counter 数字冲击（台词含重要数字首选，配 value/label/unit）/ typewriter 打字机（悬念揭示 ≤18字）/ chat 聊天气泡（对话/被质疑，side/name/text）/ stat 状态条（能量/进度，from>to 掉血）/ toast 告警卡（tone: error|info|success）/ terminal 终端（代码/报错 ≤4行）。与台词无关不硬塞。

> 卡片的版式/位置/自定义组件见 `card-design.md`（P2：`visual.layout/style/render`）。

## sfxMoment（全片 1~3 次，真爆点才给）

impact 重锤（爆点开局）/ riser 上扬（镜尾蓄力接高潮）/ whoosh 呼啸（速度感）。注意：与生成式 BGM 的烘焙 impact 二选一为主，避免同刻双响。

## emphasis

每镜台词中值得金色高亮的关键词（数字/人名/引语原文），每镜 0~3 个，**必须是台词的连续子串**。

## 编排规则

- **首镜（0–2 秒）必须是画面事件**：把台词里的关系可视化（对比尺/剖面/数据图/实物/分栏前后），
  首镜转场固定 dissolve；禁止「纸感大留白 + 抽象小方块 + 底部一行字」当首帧，首镜不得是纯装饰。
  在 `plan.json` 顶层写 `firstFrameEvent`（一句描述首帧画的是什么关系）。
- 相邻镜头主运镜不得相同；同向运镜（push 与 diag_in 同族）连续不超过 2 镜。
- 情绪曲线整体跟随台词：低谷→积蓄→爆发→收尾；强度与转场服务曲线。
- scene（gen 场景）相邻镜头不要用相同 kind，除非叙事确实连续（连续图表分窗时除外——那是刻意的连续性设计，需在 plan 里注明）。

## 节奏审查清单（自审，只修真问题）

1. 相邻两镜主运镜相同 → 改后一镜
2. 相邻两镜都用强转场（whip/flash/glitch/zoom）→ 后一镜改 dissolve 或 cut
3. 全片连续 4 镜以上同运镜或同转场 → 打破循环
4. overlay 滥用（相邻都有或超过一半镜头有）→ 删信息量低的
5. sfxMoment 超过 3 个或相邻两镜都有 → 删到只剩真爆点
6. 情绪曲线断裂：高潮镜 intensity <1.1、低谷镜 >1.3 → 修正
7. 调色与情绪矛盾（高潮镜 saturate<0.8）→ 修正 grade
8. 首帧不是画面事件（纯留白/抽象装饰/渐变大字）或 `firstFrameEvent` 缺失（科普/讲解类）→ 重做首镜

## 组件动效（micro-motion）

镜头内部的小组件动作（数字滚动/条形生长/线条绘制/文件树展开/卡片翻转/路径流动等）**不在本文件**：
见 `micro-motions.json`（44 个动作，id/use/duration/easing/intensity/props/avoid）。
查询：`python -X utf8 backend/tools/micro_motion_library.py --brief` 或 `--suggest "账单 数字 增长"`。
`plan.shots[].motion` 用它声明本镜动作；`check_motion_variety.py` 查「类型够不够多 / 是否连续重复」（已接入，`--strict` P0=0）。
`check_motion_visibility.py` 从成片抽 20%/80% 两帧做像素差分，查「动画是不是真在动」（changed_ratio/mean_diff 太低 = 动效不明显）。

### 场景标题与 HUD（2026-12-01）

场景自绘标题必须避开 DataVideo 的 HUD 镜头标签：标题容器 `top ≥ 260`，或在 `top: 205`
保留一个 24px 副标签做占位。否则会出现「怎么喂」和「分段喂…」叠在一起。
`check_layout` 目前只读 props，读不到 TSX 里的坐标；这条靠代码审查 + `acceptance_frames` 目检。
