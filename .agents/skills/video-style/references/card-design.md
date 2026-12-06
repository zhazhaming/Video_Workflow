# 数据卡设计手册（P2）

> 引擎已经开放卡片层：`visual.layout` + `visual.style` + `visual.render`。
> 目标不是“每张卡都长一样”，而是**每张卡为台词服务**：该大就大、该让位就让位、该换排版就换排版。
> 契约见 `../../video-production/references/engine-contract.md §3.1`。

## 1. 先选版式（layout）

| layout | 长相 | 什么时候用 |
|---|---|---|
| `card`（默认） | 带底/描边/左边条的信息卡 | 需要和场景分层、信息密度中等 |
| `poster` | 无壳，大字号居中 | 单数字、结论、金句、片头/片尾 |
| `stack` | 纵向列表，序号+标签 | 3~6 条清单、步骤、对比项 |

## 2. 再定位置（style）

- `placement: "upper"`：字幕上方（无 gen 场景时的默认）。
- `placement: "lower"`：人物/场景主体上方（有 gen 场景时的默认）。
- `placement: "free"` + `x/y/width`：场景里已经有一块空地，或要做“贴边/角标/半屏”。
- **避让硬线**：字幕带 `y≥1400`、进度条 `y≥1860`、HUD `y<170`、右侧 `x>880` 不放关键内容。
- 有 gen 场景时，先看 `layout.card.upper/lower` 与场景主体的实际位置；卡片和场景二选一做主角，
  不要两张都抢中心。

## 3. 风格覆盖（style）

`fontScale`（0.6~1.8）、`align`、`radius`、`padding`、`bg/ink/sub/border`、`borderLeft`、
`enter(fade-up|fade|slide-left|pop)`、`maxItems`。

常用配方：

| 意图 | style |
|---|---|
| 纸感信息卡 | `bg:"rgba(246,241,231,0.94)"`, `ink:"#1B1B22"`, `borderLeft:8` |
| 暗场结论卡 | `bg:"#12211B"`, `ink:"#F5F2EA"`, `sub:"rgba(245,242,234,.72)"`, `borderLeft:0`, `radius:24` |
| 大数字海报 | `layout:"poster"`, `fontScale:1.2`, `align:"center"`, `enter:"pop"` |
| 贴边角标 | `placement:"free"`, `x:620`, `y:320`, `width:360`, `align:"left"` |
| 慢入场 | `enter:"fade"`（不要全片都用 fade-up） |

## 4. 自定义卡（visual.render）

当内置版式表达不了（时间轴、进度环、剖面、票据、对话、地图标记）时，写
`src/gen/<pid>/CardNN.tsx`：

```tsx
import type { GenCardProps } from "../types";
const Card01: React.FC<GenCardProps> = ({ spec, p, accent, ink, sub, font }) => (
  <div style={{ fontFamily: font }}>{/* 任意 React/SVG/Canvas */}</div>
);
export default Card01;
```

plan 里写 `visual:{kind:"stat", render:"gen:<pid>:card01", layout:"poster", style:{...}}`。
纪律：只用 `p` 驱动、随机只用 `rand(seed+k)` 家族（卡组件没有 seed，需要随机就用固定常量）、
不引外部资源、画面文字与台词同源。

## 5. 自检

- 卡和字幕/场景主体有没有重叠？用 `acceptance_frames.py` 抽帧看。
- 这张卡是不是只是“把台词再写一遍”？是 → 删卡，把时间让给场景。
- 同一镜有没有两个主角（场景主体 + 大卡）？有 → 卡片降级为角标或延后出现。
- 全片卡片的版式/位置/进场是否至少有两种变化？全一样 = 新的模板感。

## 19 种卡的版式与令牌（2026-12-03）

新增 6 张卡（`progress/steps/versus/kpi/stack/ring`）的版式、数据约定与"什么时候用哪张"，
见 `video-production/references/engine-contract.md §3.1` 与 `remotion-engine/src/dv/tokens.ts`。
**新卡一律从 `tokens.ts` 取间距/圆角/字号，不许写裸数字。**
