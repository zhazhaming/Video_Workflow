# video-workflow 工作区规则（AI 每次会话必读）

本工作区做竖屏短视频：**AI agent 主导创作判断，确定性步骤调 `backend/tools/` 的 CLI**。
完整流程与方法论在 `.agents/skills/video-producer`（总入口）；本文件只保留路由、硬闸门与目录事实，
**不再复述创作规则**（规则唯一事实源在各 skill 的 references/）。

## 开工顺序

1. 读 `.agents/skills/video-producer/SKILL.md`，按「选题 → 文案 → BGM → 配音 → 风格 → 制作」推进。
2. 每条片子先定路线：`python -X utf8 backend/tools/route_select.py --project <pid>`，
   结论落 `backend/storage/projects/<pid>/route.json`；渲染统一 `render_video.py --comp auto`。
   - A 合成口播（只有 script.json）→ `DataVideo` → `build_props.py`
   - B 真人口播（`talkinghead.json` + 素材）→ `TalkVideo` → `build_talk_props.py`
3. 制作前必须做**模板相关性判定**，结论落 `plan.json` 的 `template` 字段（mode/reason/reusable）。
   引擎没有任何内置领域场景，`scene.kind` 只接受 `gen:<pid>:<NN>`；判不准按 `from_scratch`。

## 硬闸门（退出码非 0 不许渲染/交付）

**判断层（主闸门）**：审稿人按 skill rubric 打分并逐句引用：

```bash
python -X utf8 backend/tools/review_script.py --script backend/storage/projects/<pid>/script.json \
  --out backend/storage/projects/<pid>/review.json
```

通过线：总分 ≥18/25、无维度 ≤2、无 high finding；科普/讲解类还要复述测试通过。
不过就按 findings 改稿后重跑。

**测量层（只报告，不替代审稿人）**：`check_opening.py` / `check_tone.py` /
`check_explain.py` / `check_flow.py` 统一加 `--advisory`（退出码恒 0），
它们的 findings 仍要逐条响应；它们抓的是客观下限，不是“好不好”。

**仍然硬拦截的**：

- 事实溯源：`facts_audit.py --strict`（数字必须能落到 research.json 节点）
- 调研证据：`check_dossier.py`（research.json v2：8+ 节点、number/case/quote/anchor 齐全）
- 机制卡 schema + 时长区间：`check_explain.py` 的输入错误（退出码 2）
- 视觉密度（A 路线）：`check_visual_density.py --strict`（5 秒必变、句级覆盖）

命令与参数见 `.agents/skills/video-script/SKILL.md`、`video-production/references/acceptance.md`。
**机器闸门只是下限**：交付前还要按 skill 的自检清单与审稿人意见改稿，不许带病交付。

## 默认出片预设

抖音竖屏安全画幅：`plan.json` 写 `safeScale: 0.8`、`build_config.json` 写 `"safe_scale": 0.8`；
内容安全区 x 185~895 / y 300~1460；运镜幅度 ≤1.1；验收按 802×1920（裁 x139~941）抽帧。
完整公式见 `.agents/skills/video-producer/references/platform-presets.md`。

## 开场与片长

0–5 秒 = 数字 → 反差 → 代价；前 5 秒禁自我介绍/栏目名/空提问；第 10 秒前交付第一个完整价值。
默认 60 秒（常规 45–75，硬上限 90，超过拆集）；台阶数 = `clamp(round(target/15), 3, 5)`。
细则与公式见 `.agents/skills/video-producer/SKILL.md` 与 `video-script/references/opening-formulas.md`。

## 选题与栏目

只做 `ai干活` / `公司大赏`；行情预测、个股、彩票、医疗诊断、明星八卦、灾难事故一律淘汰；
每条选题必须给得出一个开场数字。规则与词表见 `video-topic/SKILL.md` 与
`backend/app/services/hotspot.py`（共用同一份数据，改一处必须同步另一处）。

## 目录与运行事实

- 项目产物：`backend/storage/projects/<pid>/`（script/plan/mechanism/research/meta/route）
- 配音：`remotion-engine/public/voice/projects/<pid>/`；图片：`public/pic/projects/<pid>/`
- 成片：`backend/storage/renders/<pid>/final.mp4`
- 时间轴常量单一事实源：`backend/app/timeline_spec.py` ↔ `remotion-engine/src/dv/timeline.ts`
  （`backend/tests/test_timeline_spec.py` 做跨语言比对；改一边必须同步另一边）
- 创作词表单一事实源：`.agents/skills/video-script/references/lexicon.json`（代码只读）
- 视觉扩展（数据卡版式/位置/自定义卡、字体/纸色、关闭节奏脉冲）：
  `video-production/references/engine-contract.md §3.1` + `video-style/references/card-design.md`
- 引擎改动后 `cd remotion-engine && npx tsc --noEmit` 必须通过；渲染前注册表会自动收窄，
  Studio 要全量场景跑 `python backend/tools/gen_registry.py --all`
- 后端测试：改测试后先清 `__pycache__` 与 `.pytest_cache`（Windows mtime 精度会导致旧字节码假失败）
- 8000 端口可能有旧实例：改完代码要 taskkill 占用进程后重启

## 单一事实源纪律

高频规则只在一处写全，其余位置一句话 + 指针。发现两处正文冲突时，以 skill 的权威文件为准并立即修另一处；
不许静默新增第二套阈值/词表。
