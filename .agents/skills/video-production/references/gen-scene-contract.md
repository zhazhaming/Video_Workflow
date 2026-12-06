# gen 场景契约（AI 现场编写动画场景）

> 权威定义：`remotion-engine/src/gen/types.ts`、`src/dv/atmosphere.ts`（rand 家族）、`src/gen/registry.ts`。
> 适用：画面需要"演出来"的代码动画时（from_scratch 项目的主要画面手段）。

## 1. 何时写 gen 场景

- 台词命中具体意象且图片/渐变表达不了（如数据流、粒子汇聚、文字雨）。
- from_scratch 项目需要定制画面主体时。
- **模板相关性已判为无关的选题，禁止使用行星/宇宙/太阳系意象**——写贴合本选题的新场景。
- 数量 3~5 个足够（挑全片关键节拍：钩子/比喻/反转/落点），不必每镜都写。

## 1.5 首帧必须是画面事件（0–2 秒，硬规则，2026-11-17 起）

- 首镜画面必须把台词里的**关系**可视化：对比尺（3 人 vs 1 人）、剖面/拆解、数据图、实物、分栏前后。
  观众在 2 秒内要能从画面上读懂「谁和谁比、差多少、发生了什么」。
- **禁止**「纸感大留白 + 抽象小方块 + 底部一行字」当首帧；**首镜不得是纯装饰**——
  抽象形状必须与台词有明确对应关系，否则判定为没有画面事件（2s 跳出会飙到 40%+）。
- 首镜若用 gen 场景：`p` 的前 15% 内就要把对比/剖面的关键差异演出来，不能只做淡入；
  静态卡片 + 入场淡入不算画面事件。对应 `plan.json` 的 `firstFrameEvent` 字段（一句话写清首帧画的是什么关系）。

## 2. 组件契约（硬约束）

文件：`remotion-engine/src/gen/<pid>/SceneNN.tsx`（NN 两位序号 01,02,...）。

```tsx
import React from "react";
import type { GenSceneProps } from "../types";
import { rand, randRange, mixHex } from "../../dv/atmosphere";

const SceneNN: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed, seed }) => {
  // 全部动画由 p（本镜进度 0~1）驱动；随机只用 rand(seed + k) 家族
  const items = React.useMemo(
    () => Array.from({ length: 60 }, (_, k) => ({ x: rand(seed + k), y: rand(seed + k * 3 + 1) })),
    [seed],
  );
  return <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})` }}>...</AbsoluteFill>;
};
export default SceneNN;
```

props 语义：`p` 本镜进度 0~1（唯一时间驱动）；`c1/c2` 调色板两色（大面积铺陈）；`accent` 强调色
（高亮/发光点缀）；`speed` 0.5~2；`seed` 确定性随机种子（`hashStr(kind) % 9973`）。

**P2 叙事上下文**（可选，不写也不影响旧场景）：

```ts
lines?: { text: string; start: number; dur: number; index: number }[]  // 逐句台词 + 镜内秒数
layout?: {
  width: 1080; height: 1920;
  safe: { x: 185; y: 300; w: 710; h: 1160 };   // 平台安全区
  subtitle: { top: 1400; bottom: 1860 };        // 字幕带，主体别进去
  card: { upper: 372; lower: 1056; height: 420 }; // 数据卡默认落点
  hud: { top: 170; left: 72 };
}
```

用法：需要跟旁白同步时读 `lines[i].start/dur`（秒，相对本镜）换算成 `p`；
需要给数据卡让位时把主体压到 `layout.card.upper` 以上或 `layout.card.lower` 之间，
不要把关键信息画进 `layout.subtitle.top` 以下。模板相关性规则不变：场景仍只允许 `gen:<pid>:<NN>`。

**自定义数据卡（P2）**：`src/gen/<pid>/CardNN.tsx`，`export default React.FC<GenCardProps>`，
`GenCardProps = {spec,p,accent,paper,ink,sub,font,width,height}`；在 plan 里写
`visual:{kind:"stat", render:"gen:<pid>:cardNN", layout:"poster", style:{...}}`。
卡组件只画卡内内容，位置/尺寸/进出场由 `style` 控制；tsc 会做类型校验（暂无 still 闸门）。

**禁令**：`Math.random`、`Date.now`、网络/外部图片；随机只准 `rand(seed+k)` 家族；
只允许改 `src/gen/<pid>/` 下的文件；**不许手改 `registry.ts`（后端自动生成），也不许改 `src/gen/` 之外的引擎文件**。

**文字例外（场景即内容）**：默认禁止画面内文字（背景场景规范，避免与字幕打架）。当 gen 场景
本身就是信息主体（如图表、数据可视化）时，允许场景渲染必要的数字/日期/坐标标签，但必须：
与 look 的字体（FONT_STACK）与配色一致；放在安全区（顶部 y<300，避开底部字幕带 y>1400 与
进度条 y>1860）；字号克制（数值类 ≤64px）；并在 plan.json 注明"场景含信息文字"。

**设计要求**：入场动画在前 15% 的 p 内完成、退场在最后 12%；≥3 个视觉层次；粒子数组一次性预生成
（`useMemo` 或模块级常量），全场景元素总数 ≤220；只用 transform/opacity 动画（`spring()` 入场、
`interpolate()` 线性段），避免逐帧 filter；固定画布 1080×1920。
**机制镜三态（科普/讲解类，2026-11-17 起）**：讲机制的镜头必须演出 before → 过程 → after 三个状态
（如：粗线 → 错位再画 → 线变细），元素随 `p` 演化、状态之间可见差异；禁止用「静态卡片 + 入场淡入」
冒充机制解释。三态内容对应机制卡 `steps[].what`，与脚本台词同源。

**粒子类场景豁免**（画面主体就是海量粒子的卡，如 style-library ㉑粒子聚散）：预生成粒子数组可放宽到
1~2 万点（Canvas 逐点 fillRect/arc 30fps 可承受，still 抽验确认不掉帧即可）；但非粒子的标注/交互元素
（连线、数字、锁定框等）仍按 ≤220 计。

## 3. registry 注册（由后端重写，勿手改）

`src/gen/registry.ts` 由后端在 tsc/still 校验通过后自动重写，格式如下（仅供核对，不要手动编辑）：

```ts
import type { GenSceneComponent } from "./types";
import React from "react";
import Scene_skyblue2026_01 from "./skyblue2026/Scene01";

export const GEN_SCENES: Record<string, GenSceneComponent> = {
  "gen:skyblue2026:01": Scene_skyblue2026_01,
};
```

- 组件名 `Scene_<pid>_<NN>`；key 为 `gen:<pid>:<NN>`。
- **磁盘上所有项目的场景都要保留**：重写前先扫 `src/gen/*/Scene*.tsx`，把已有项目的映射合并进去，只增删本项目的条目。漏了别人项目的条目会让人家的视频黑屏退化为渐变。
- 组件默认导出必须是 `React.FC<GenSceneProps>`，否则 tsc 挂。

## 4. 闸门校验（顺序执行，≤2 轮修复）

1. `cd remotion-engine && npx tsc --noEmit` —— 整项目类型检查；不过则修复，修不好的场景文件直接删除并同步 registry（别让它毒化后续）。
2. still 抽验：为本场景造一个单镜 8s 的最小 props（1 镜 1 句，`scene: {kind: "gen:<pid>:<NN>", palette: [c1,c2], accent}`），渲染帧 72 与 180 两张 PNG（`npx remotion still DataVideo`），PNG ≥8KB 即通过（全黑/空白会小于阈值）。
3. 两轮都过不了 → 放弃该场景，镜头回退 colors 渐变（渲染端对缺失 gen 场景自动退化为渐变，不黑屏），绝不阻塞出片。

## 5. 接入 props

通过校验的场景写进 `plan.json` 对应镜头：`"scene": {"kind": "gen:<pid>:<NN>", "palette": ["#..","#.."], "accent": "#..", "speed": 1.2}`，组装 props 时原样带入 RenderShot.scene。palette 两色贴台词情绪，accent 用 look 的强调色系。

## 6. 确定性 rand 家族（atmosphere.ts，签名冻结勿改）

```ts
rand(seed) = fract(sin(seed * 12.9898 + 78.233) * 43758.5453)  // 0~1
randRange(seed, min, max) = min + (max - min) * rand(seed)
mixHex(a, b, t) / lighten(hex, t) / luminance(hex)
```

同 seed 同输出——保证每次渲染、每帧重算结果一致（Remotion 逐帧渲染依赖此性质）。
