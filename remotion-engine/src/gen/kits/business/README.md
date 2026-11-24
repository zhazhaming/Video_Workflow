# kit:business — 商业公司包

公司大赏 栏目的动效组件库。写 `src/gen/<pid>/SceneNN.tsx` 时**优先 import 本包组件再手搓**，
只把包覆盖不了的部分现场写。模板相关性规则照旧：栏目/内容匹配才允许用（判定落 plan.template）。

## 组件

| 组件 | 用途 | 关键 props |
|---|---|---|
| `LedgerBars` | 收入/业务柱状对比（逐柱升起） | `bars[]: {label, value, display}` |
| `TimelineRail` | 时间轴推演（年份节点依次落子） | `events[]: {year, text}` |
| `MoneyFlow` | 资金/流量流向（钱从哪来到哪去） | `from/to/label` |
| `ArchiveCard` | 公告/文件档案卡（红头条+落款+出处） | `head/body/sign/source` |

## 素材呈现语法（与批次二真实素材管线配合）

- 公告/年报截图：`ArchiveCard` 风格（红头条写「公告 · 日期」）——或直接给 plan 写
  `visual:{kind:"cutaway", image, source}`（dv/visual.tsx 白纸框卡 + 来源角标）。
- 引语（CEO 原话/年报原话）：`visual:{kind:"quote", label, author, source}`，落款右对齐。
- 数据：`LedgerBars`/大数字必须带口径行（「全年口径」「按年计费」），数字不许裸奔。

## 调色

米白档案纸 + 深墨 + 红棕强调（accent 由 GenSceneProps 传入），组件不自定背景色。
