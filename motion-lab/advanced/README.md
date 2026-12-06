# NOIR EDITORIAL · 12 个杂志编辑风动效素材

> **已加入正式素材库**：组件在 `remotion-engine/src/ed/assets/`，注册表 `src/ed/registry.tsx`，
> 机读目录 `src/ed/catalog.json`；本目录保留预览、props 与调研。
> 独立素材库：**每个动效 = 一个自包含 React 组件 + 一个 4s 预览 + 一份可改的 props**。
> 每个镜头通过 `asset` 字段选一个，不绑定具体片子；换图、换字、换数字即可复用。

![contact sheet](previews/contact-sheet.jpg)

## 一、怎么用（逐镜选取）

合成：`remotion-engine/src/ed/EditorialVideo.tsx`（已注册为 `EditorialVideo`）。
props 里每个 shot 只多一个 `asset` 字段：

```json
{
  "composition": "EditorialVideo",
  "accent": "#E23A2E",
  "shots": [
    {
      "id": "s1",
      "asset": "glass-panel",
      "image": "pic/projects/co-20261125-1/a2-byd-factory.jpg",
      "kicker": "STORY / 04",
      "title": "垂直\n整合",
      "number": "541",
      "unit": "亿",
      "durationSec": 4,
      "theme": "dark"
    }
  ]
}
```

```bash
cd backend
python -X utf8 tools/render_video.py \
  --props ../motion-lab/advanced/props/preview-glass-panel.json \
  --out ../motion-lab/advanced/previews/glass-panel.mp4
```

正式项目里不要手写 props：把每镜写成 `backend/storage/projects/<pid>/editorial.json`，然后

```bash
python -X utf8 backend/tools/build_editorial_props.py --project <pid>
# → backend/storage/renders/<pid>/props.json（composition=EditorialVideo）
```

`asset` 可选值就是下表 12 个 id；组件源码在 `remotion-engine/src/ed/assets/`，
新增/替换只改 registry 与 props，不用改合成。

**Agent 自然语言选型**：不确定选哪个时跑
`python -X utf8 backend/tools/motion_library.py --suggest "高级品牌封面"`
（`--brief` 看全表、`--preview <id>` 看单个预览路径）。

## 二、12 个素材

| id | 名称 | 一句话 | 最适合 |
|---|---|---|---|
| `split-columns` | 四分栏错峰揭示 | 全幅照片切 4 条竖幅错峰上升，宋体标题逐行出遮罩 | 开场 / 封面 / 人像 |
| `duotone-number` | 红黑双色调 + 超大数字 | 照片压成红黑双调，420px 衬线数字从底部翻起 | 数据镜 / 结论镜 |
| `photo-fill` | 照片填字 | 照片填进巨型衬线标题，字内图像缓慢横移 | 品牌名 / 关键词 / 章节页 |
| `glass-panel` | 毛玻璃悬浮卡 | 黑白照缓推 + 760px 毛玻璃卡落位 + 斜向高光 | 数据卡 / 结论 / 卖点 |
| `card-flock` | 卡片群飞入 / 堆叠 | 6 张照片卡错峰飞入叠成扇形 + 红色装订线 | 合集 / 多图 / 回顾 |
| `index-list` | 目录 / 索引页 | 01–06 序号 + 衬线条目 + 右对齐数值 + outline INDEX | 目录 / 排行榜 / 要点 |
| `halftone-collage` | 半调网点拼贴 | 黑白照 + 9px 半调网点 + 红色套色错位 + 撕纸条 | 回顾 / 观点 / 印刷质感 |
| `marquee-slit` | 横向跑马灯 + 横缝 | 照片只在 400px 横缝显色，上下反向跑马灯减速停住 | 口号 / 品牌词 / 转场 |
| `paparazzi-flash` | 三次闪光曝光 | 三次闪光、三次换裁切，第三闪后标题盖章 | 爆点 / 反转 / 结论 |
| `iris-shutter` | 快门叶片开启 | 8 条快门叶片错开露出全幅照片 + 光圈环扩散 | 章节开场 / 机械 / 速度 |
| `liquid-metal` | 铬银液态金属 + 拱窗 | 铬银/红金属色团漂移 + 拱窗照片 + 镜面字 | 品牌 / 封面 / 高级感 |
| `contact-sheet` | 接触印相 / 6 格选片 | 3×2 印相六种裁切，边框/裁切标记先出、选中格红框 | 选片 / 多图 / 纪实 |

每个素材的 4s 预览在 `previews/<id>.mp4`，props 在 `props/preview-<id>.json`，
机读目录在 `assets.json`。

**9 镜样片**：`demo-film.mp4`，按上表挑了 9 个素材顺序拼接（每镜 4s，共 36s），
用来验证「同一套视觉体系下逐镜换素材」是否成立。

## 三、视觉体系（为什么不再是纸感）

这版刻意换掉上一轮的纸感插画：**冷黑 / 冷白 / 信号红 / 铬银**，真实照片优先。

- **色板**：`#09090A` ink / `#F3F2EE` cold white / `#E23A2E` signal red / `#C9CBD1` chrome。
- **字体**：标题 Times + 宋体（`ED.serif` / `ED.serifCn`），正文 Segoe/微软雅黑，元数据 Consolas；
  大标题字距收紧到 −0.03~−0.05em，数字 `tabular-nums`。
- **网格**：4 栏，栏宽 162 / gutter 22；文字安全区 x 72–1008、y 120–1800，大图出血。
- **层级**：每镜只有一个主角；标题、数字、图片三者最多两个同时抢。
- **缓动**：`expo.out`（起手快、落点软）、`power3.inOut`（线/遮罩生长）、不对称 in-out；
  **HOLD 真静止**，不用弹簧回弹。
- **材质**：不再用纸纹/圆角卡片；用毛玻璃、半调网点、铬银渐变、扫描线、真实照片的颗粒。
- **光**：每镜最多一处高光扫过或闪光；全片不做群发 glow。

## 四、调研来源（已下载到 `templates/`）

| 来源 | 许可 | 拿它做了什么 |
|---|---|---|
| [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | Apache-2.0 | 150 个镜头卡；text-as-mask、full-bleed type、paparazzi flash、chapter page 的帧参数与坑 |
| [HyperFrames Motion Library](https://github.com/nutllwhy/hyperframes-motion-library) | MIT | editorial 版式 token、title-demote、chapter title、list reveal |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache-2.0 | 457 个可编辑 block 的分类与 overlay 结构；Glass / lower-third / 数据卡 |
| [OpenMotion](https://github.com/nexu-io/openmotion) | Apache-2.0 | 287 条中文 Motion.md；局部精修与可编辑场景的思路 |
| [motion-anything](https://github.com/nexu-io/motion-anything) | Apache-2.0 | 液态金属、丝绸/波浪、发光边框、故障终端等 218 个 recipe |
| [Remocn](https://github.com/Remocn/remocn) | MIT | 792 个 Remotion 组件；column-reflow / paper-tear / halftone-print / photo-fill-type 的实现参考 |
| [shorts-kit](https://github.com/howznguyen/shorts-kit) | MIT | 173 张镜头卡的节奏与 beat 参数 |

调研结论、26 个技术、竖屏参数在 `research.md` 与 `asset-candidates.md`。
我们**没有**照搬其中的纸感/圆角/发光审美：只取「网格、双字体、不对称缓动、一镜一手法、HOLD 真静止」，
材质与光学换成玻璃 / 金属 / 半调 / 闪光。

## 五、目录

```
motion-lab/advanced/
  assets.json                 # 12 个素材的机读目录（镜像；正式目录在 remotion-engine/src/ed/catalog.json）
  demo-film.mp4               # 9 镜样片
  editorial.example.json      # 可直接复制到项目里的 editorial.json 示例
  previews/<id>.mp4           # 每个素材 4s 预览
  props/preview-<id>.json     # 每个素材的可改 props
  props/demo.json             # 样片 props
  build.py                    # 重新生成 preview/demo props
  research.md                 # 26 个高级技术调研
  asset-candidates.md         # 12 个候选配方
  sources.json                # 调研来源
  templates/                  # 6 个下载的参考仓库（sparse checkout）
  index.html                  # 本地画廊
```

## 六、限制

- 预览使用比亚迪项目的授权素材（`co-20261125-1`）做演示；素材库本身不含版权图片。
- 12 个素材都是**单镜模板**，不负责镜头之间的转场；需要转场时用上一轮的 `motion-lab` 转场或另做。
- `glass-panel` / `halftone-collage` 使用 `backdrop-filter` 与 `mix-blend-mode`，在 Chrome/Remotion 中正常；
  导出到其他浏览器内核前要复核。
- 中文字体走系统回退（宋体/微软雅黑）；换机器若无宋体会落到 Noto Serif，字宽会略变。
