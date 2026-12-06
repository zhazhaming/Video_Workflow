# templates/ —— 下载的 6 个仓库

全部用 `git clone --depth 1 --filter=blob:none`（`gh-proxy.com` 镜像）拉取，
再 sparse checkout 只取**卡片 / 文档 / 源码**，**跳过 gallery 大视频、预览图、模型与依赖**。
`.git` 已删除（省空间，也避免父仓库出现嵌套 git），所以这里不是可 pull 的仓库副本，
要看上游请直接开 `repo` 链接。机器可读的清单见 [`catalog.json`](catalog.json)。

| 目录 | 许可 | 大小 | 文件 | 一句话 |
|---|---|---|---|---|
| [`video-shotcraft/`](video-shotcraft/) | Apache-2.0 | 12 MB | 487 | 125 张中文镜头卡 + 对应 Remotion TSX，参数表/已知坑齐全，**第一优先读** |
| [`hyperframes-motion-library/`](hyperframes-motion-library/) | MIT | 3 MB | 254 | 成套 editorial 画风 token（paper-editorial）+ 逐模板 design.md |
| [`hyperframes/`](hyperframes/) | Apache-2.0 | 12 MB | 510 | 210 block + 238 component 的 mdx，内嵌完整 HTML/GSAP 源码 |
| [`openmotion/`](openmotion/) | Apache-2.0 | 34 MB | 2147 | 287 条中文 motion 指南，写分镜时找措辞 |
| [`motion-anything/`](motion-anything/) | Apache-2.0 | 24 MB | 1250 | 218 个 recipe，液态金属/丝绸/电流边等单文件实现 |
| [`tareabox-catalog-free/`](tareabox-catalog-free/) | 自定义（非标准） | 6 MB | 426 | 100+ 竖屏/横屏双版本 block，做版式对照 |

合计 **约 91 MB**。每个目录根上都保留了原仓库的 `README*` 与 `LICENSE`。

## 建议的上手顺序

1. `video-shotcraft/references/aesthetic-rules.md` —— 编辑风审美的判例集（R1–R4 / Q1–Q11），
   先读这个，再读任何动效代码。
2. `video-shotcraft/gallery/llms.txt` —— 124 张卡的一句话索引，按关键词挑卡。
3. 挑中的卡：`references/shots/<cat>/<name>.md`（参数表）+ `demos/<cat>/<name>/<Name>.tsx`（Remotion 实现）。
4. 要成套视觉：`hyperframes-motion-library/styles/catalog.json` 的 `paper-editorial` +
   `templates/chapter-title/design.md`。
5. 要材质与转场：`hyperframes/docs/catalog/components/` 里的
   `paper-collage-reveal`、`torn-paper-rip`、`halftone-dissolve`、`ordered-dither-pass`。
6. 要品牌级光影：`motion-anything/recipes/web/{liquid-chrome,silk,electric-border}/`。

## 许可提醒

- Apache-2.0 的三个（video-shotcraft / hyperframes / openmotion / motion-anything）保留版权与 NOTICE 即可，
  但**代码抄进引擎仍要在文件头注明来源**。
- `hyperframes-motion-library` 是 MIT，注意保留版权声明。
- `tareabox-catalog-free` 是**自定义免费目录许可**，不是 OSI 开源；本仓库只作版式参考，
  未复制其代码进 `research.md` 的配方。

## 未下载的内容（明确跳过）

- `video-shotcraft`：`gallery/media/`（150 个预览 mp4/jpg）、`videos/`、`shot-polish/`、`workbench/`。
- `hyperframes`：`packages/`（5000+ ts/tsx）、`registry/`（与 docs 内嵌源码重复）。
- `openmotion`：模型、desktop/gateway/app 应用代码、webp 预览资源。
- `motion-anything`：`*.glb` 3D 模型、app 代码。
- `tareabox`：`tb-media/*.webm` 抠像演示视频。

需要补某一项时，在原目录重跑一次 sparse-checkout 即可，命令写在 `catalog.json` 的 `kept` 字段里。
