# kit:ai-tech — AI 技术包

ai干活 栏目的动效组件库。写 `src/gen/<pid>/SceneNN.tsx` 时**优先 import 本包组件再手搓**，
只把包覆盖不了的部分现场写。模板相关性规则照旧：栏目/内容匹配才允许用（判定落 plan.template）。

## 组件

| 组件 | 用途 | 关键 props |
|---|---|---|
| `TerminalWindow` | 工具安装/命令执行/抓取过程 | `lines[]`（逐行打字）、`title` |
| `FlowSteps` | 三步机制（before→过程→after） | `steps[]`（依次点亮） |
| `NodeGraph` | 连接类机制（整站抓取/应用接入/多端同步） | `center`、`nodes[]` |
| `StatLine` | 单个大数字 + 口径注释 | `value/unit/note` |

## 素材呈现语法（与批次二真实素材管线配合）

- 截图：白底浏览器框 + 2px 墨色描边 + **右下 16px 出处角标（来源：xxx）**——已由
  `dv/visual.tsx` 的 cutaway 卡实现，gen 场景里直接给 plan 写 `visual:{kind:"cutaway", image, source}` 即可。
- 引语：等宽/大字排版 + 左强调色竖线 + 说话人右对齐——用 `visual:{kind:"quote", label, author, source}`。
- 数据：`StatLine`，等宽 tabular-nums，强调色只给当前讲到的那一个数字。

## 调色

组件吃 GenSceneProps 的 `c1/c2/accent`（纸感浅底），不要在组件里写死背景色。
