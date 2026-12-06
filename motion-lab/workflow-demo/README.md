# Workflow Evidence · 区域录屏 + 设计镜头（A 路线样片）

> 同一条口播（《我一天做 5 条口播的流水线》，18 句 / 57s），这次**不再是整页录屏 + 字幕**：
> 9 个镜头，每镜一个语义区域、一个大标题、一条数据带、全句字幕。
> 走的是 **A `DataVideo`** 路线，用的是共享的整屏证据组件 `FullEvidence`，**没有新写合成**。
>
> 复盘与方案：[`GAP-AND-PLAN.md`](GAP-AND-PLAN.md) · 旧版对照：[`old-vs-new.jpg`](old-vs-new.jpg)

## 看片

- 成片：[`final.mp4`](final.mp4)（1080×1920，56.9s，含配音/BGM/全句字幕）
- 旧版（整页录屏）：[`final-v1-raw-screen.mp4`](final-v1-raw-screen.mp4)
- 截帧总览：[`contact-sheet-new.jpg`](contact-sheet-new.jpg)
- 镜头合同：[`evidence.json`](evidence.json) · 8 段区域素材：`remotion-engine/public/screen/projects/wk50-workflow-evidence/`
- 渲染产物：`backend/storage/renders/wk50-workflow-evidence/`

![对照](old-vs-new.jpg)

## 9 个镜头

| # | recipe | 画面（区域录屏） | 台词 |
|---|---|---|---|
| 1 | hook-result | 项目列表 2 列 | 一下午，5 条口播全部出完 / 不是手快，是顺序对 |
| 2 | promise-steps | 六步流水线 + 第一步 | 我把流程拆成三步：锁稿、配音、剪辑 |
| 3 | step-lock | 研究节点「5 条成片」 | 第一步锁稿：5 个题目先写死 / 稿子不改，后面才不返工 |
| 4 | step-voice | 配音节点「12 句 2 分 13 秒」 | 第二步配音：12 句，2 分 13 秒 / 机器念完，时长就定了 |
| 5 | step-edit | 五环节「顺序固定」 | 第三步剪辑：画面跟着配音走 / 字幕不用再对一遍 |
| 6 | evidence-before-after | 渲染实测 38.7 秒/条 | 老办法：改一次稿，整条重录 / 时间全赔在返工上 |
| 7 | outputs-grid | 已出片列表 | 新办法：每步只做一次 / 5 条加起来，渲染不到 2 分钟 |
| 8 | analogy | 六步条特写 | 差的是顺序，不是手速 / 像流水线换模 |
| 9 | recap | 步骤 2–6 锁定态 | 先锁稿，再配音，最后剪辑 / 顺序别反 / 下一条发你 |

## 录屏纪律（P2）

整页 3 列桌面 UI 直接铺满 = 没设计。这次每段只录一个区域：

- 视口 1920×1080 + CSS `zoom:2`（等效 960 布局宽），主栏约 1080px；
- 每段独立 context 录 8s，`ffmpeg` 规范成 30fps mp4，裁切区随素材写进 `evidence.json`；
- 面板最大 936px 宽，主栏 1080px → 0.87x，正文 ≈28–34px，卡标题 ≈40px；
- 录屏窗口加标题栏（三个圆点 + `video-workflow / 第一步 · 锁稿`），像“被打开的窗口”而不是截图。

## 怎么复现

```bash
# 1) 区域录屏（Playwright，需本地 Chromium）
python -X utf8 motion-lab/workflow-demo/record_evidence.py
python -X utf8 motion-lab/workflow-demo/normalize_evidence.py

# 2) 组装镜头合同（8 段素材 + 9 镜文案 → evidence.json）
python -X utf8 motion-lab/workflow-demo/make_evidence.py

# 3) 合同 → props（唯一入口），再预混整轨
python -X utf8 backend/tools/build_evidence_props.py --project wk50-workflow-evidence \
  --evidence motion-lab/workflow-demo/evidence.json
python -X utf8 backend/tools/premix_track.py --pid wk50-workflow-evidence \
  --props backend/storage/renders/wk50-workflow-evidence/props.json

# 4) 渲染
python -X utf8 backend/tools/render_video.py \
  --props backend/storage/renders/wk50-workflow-evidence/props.json \
  --out backend/storage/renders/wk50-workflow-evidence/final.mp4 --concurrency 3
```

## 说明

- 录屏里的项目、数据、时间都是本地真实状态；只做了滚动/打开，没有改数据。
- 脚本从 `backend/.env` 读取 `ACCESS_TOKEN`，不写进视频或仓库。
- 这条**不是新路线**：合成是 A 路线的 `DataVideo`，镜头是 `visual.kind:"screen"` + `layout:"full"`。
  `WorkflowScreen` 这个一次性壳已降级为调试工具，不再作为能力复用证据。
- 以后换主题只要换 `evidence.json`（区域录屏 + 文案），不需要改引擎。
