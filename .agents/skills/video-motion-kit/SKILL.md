---
name: video-motion-kit
description: 报告式/盘点式短视频的动效组件库与编排方法。当要做“N 个工具/N 个 Skill 盘点”“数据报告风”“深色或白底信息卡”“HUD 编号 + 进度 + 数据卡 + 引用卡 + 底部结论”的视频，或觉得画面像 PPT、组件只在开头出现、每镜版式雷同时使用。提供可复制的 Remotion 组件（HUD / Big / Panel / Quote / Take / Chips / lineT）与五种分镜骨架，并给出主题切换、组件逐句进入、BGM 与音量的检查清单。
license: MIT
user-invocable: true
---

# video-motion-kit：报告式短视频动效组件库

给“盘点/测评/报告”类竖屏视频用的一套动效语言。核心不是加转场，而是三件事：

1. **每个分镜版式不同**：列表、流程图、三卡对比、双状态对比、清单收尾；
2. **组件跟着台词逐句进入**（`lineT`），不是开场一次性淡入；
3. **画面有信息层**：HUD 编号/进度、数据卡、引用卡、底部结论、来源行。

## 什么时候用

- “市面上最火的 N 个 X”“本月涨星 TOP N”“工具选型”；
- 想要 FredTalk 那种“深色/白底报告感”，而不是纸感手绘或口播人像；
- 现有画面被说“像 PPT”“后面没组件进来”。

## 快速接入（3 步）

1. 把 `assets/report-ui.tsx` 复制到 `remotion-engine/src/gen/<pid>/ui-dark.tsx`（文件名随意，import 路径对应改）。
2. 在 `plan.json` 里给每个分镜挂 `scene: {kind:"gen:<pid>:NN"}`，并让 `script.json` 的分镜行数 ≤6（引擎单幕上限 8，留余量）。
3. 每个场景 `import { Bg, Hud, Big, Panel, Quote, Take, Chips, lineT }`，用 `lineT(p, lines)` 把组件绑到第 i 句台词。

```tsx
const Scene: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  return (
    <AbsoluteFill>
      <Bg c1={c1} c2={c2} />
      <Hud no={2} total={5} name="HyperFrames" t={win(p, 0, 0.08)} />
      <Big value={1700000} label="次安装" p={p} y={250} />
      {/* 第 2 句出现 */}
      <Panel x={72} y={520} w={936} h={360} label="官网口号" t={T(2)}>...</Panel>
      <Take text="视频这件事，被它变成了写网页" t={T(7)} y={1200} />
    </AbsoluteFill>
  );
};
```

## 组件表

| 组件 | 作用 | 关键参数 |
|---|---|---|
| `Bg` | 背景（光晕 + 网格 + 暗角 + 顶部强调线） | `c1/c2` 来自 script 每幕 colors |
| `Hud` | 左上 `No.X + 名称 + N 段进度` | `no/total/name/lit` |
| `Big` | 大数字弹性滚动 + 下划线 | `value/label/size/y` |
| `Panel` | 白色面板，3D 翻起 + 顶边生长 | `x/y/w/h/label/t` |
| `Quote` | 英文打字机 + 中文翻译 + 下划线 | `en/zh/t/y` |
| `Take` | 底部结论条（左侧竖线生长） | `text/t/y` |
| `Chips` | 小标签逐个回弹 | `items/t/y` |
| `lineT` | 按台词行返回 0~1 进度 | `T(i)` 表示“第 i 句开始后” |

## 五种分镜骨架

1. **列表/搜索结果**：`Big` → 提问卡 → 3 张结果条逐张落下 → 按钮 → 三个“不用”划掉。
2. **流程/管线**：`Big` → 一句话气泡 → 代码卡逐行 → 箭头 → 播放器/输出卡 → 组件数。
3. **三卡对比**：`Big` → 前提标签 → 三张不同配色/字体的方案卡 → 关键词 chips。
4. **双状态演示**：`Big` → 左侧输入卡 → 箭头 → 右侧输出（表格/PPT）→ 结论。
5. **收尾清单**：5 行列表 + 分类洞察 + CTA 按钮。

## 主题

- 浅色（默认推荐）：`bg=paper`，`#FDFCF8/#F2ECDF`，墨色文字，朱红 `#C8452D` 强调；
- 深色：`#0B0B0F/#15151A`，米白文字 `#F5F1E8`，琥珀 `#F5C24B`；
- 切主题只改 `ui-dark.tsx` 顶部常量 + `plan.look`，场景代码不动。

## 共享渲染合同（口播与科普共用）

口播和科普的合成画面都优先复用 DataVideo 的通用动效层；有真人口播时由 TalkVideo 复用同一套卡片/字幕合同。项目级 `gen:<pid>:NN` 场景由 `remotion-engine/src/dv/genSceneProps.ts` 统一接收 `palette / accent / speed / marks / lines / layout`，不要在 DataVideo 或 4:3 宿主里各自拼一份 props。

- 通用镜头与转场：`remotion-engine/src/dv/motion.tsx`；渲染端运镜强度按平台安全区封顶 1.1。
- 镜内逐句编排：`remotion-engine/src/dv/ShotTimeline.tsx` + `src/dv/primitives/`；元素时间必须跟 `lines` 对齐。
- 画面事件卡：`remotion-engine/src/dv/visual.tsx`、`cards2.tsx`；自定义卡未注册时应显示显式占位，不要静默降级。
- 真实录屏证据：`remotion-engine/src/dv/evidence.tsx`；`zoom / focus / camera / srcFps` 都必须有实际渲染效果。
- 组件修改后统一检查：`cd remotion-engine && npx tsc --noEmit`，再按 `video-production` 的 props/动效闸门验收。

## 检查清单（交付前）

- [ ] 每个分镜开头 2 秒内至少有一个组件，不是只有数字/空镜（首句就 `T(0)` 或 `T(1)` 起元素）
- [ ] `Take` / `lineT` 的索引不越界；越界应返回 0 或跳过组件，不允许回落到镜头开头
- [ ] 切主题后检查所有硬编码颜色（深色文字/浅色轨道/白色卡片）
- [ ] 长句字幕是否换行（口播稿单句 ≤20 字）
- [ ] BGM 时长 ≥ 视频时长；音量 0.16~0.22；首尾有 fade
- [ ] 每个分镜至少 3 个不同元素进入（数字/卡片/标签/结论/来源）

## 常见坑

| 现象 | 原因 | 处理 |
|---|---|---|
| 后面镜头没有组件进来 | 组件只用 `p` 的整体窗口，没有按 `lines` 触发 | 改用 `lineT`，每句一个元素 |
| 每镜看起来一样 | 所有镜都“一个面板居中” | 用五种骨架换版式，至少换布局方向 |
| 越界索引导致提前 | `T(10)` 但本镜只有 9 行 | 用 `lines.length - 1` 校准 |
| 白底后文字看不见 | 场景里硬编码了深色主题的浅色 | 主题常量集中改，场景只引用常量 |
| BGM 中途断 | 曲子比视频短 | 换长曲或做 187s 的 fade 版 |
