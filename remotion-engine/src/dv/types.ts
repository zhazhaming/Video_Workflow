// 渲染 props 类型：与 backend/app/schemas.py 的 camelCase 序列化（to_props_json）一一对应。
// 后端改动字段时同步这里。

export type TimedLine = {
  id: string;
  text: string;
  durationSec: number;
  audio?: string | null; // 相对 public/ 的路径
  pauseAfter: number;
  emphasis?: string[] | null; // 金色高亮关键词
}

export type GradeSpec = {
  contrast?: number | null;
  saturate?: number | null;
  brightness?: number | null;
  tintOpacity?: number | null;
}

export type OverlaySpec = {
  kind: string; // counter|typewriter|chat|stat|toast|terminal
  value?: number | null;
  label?: string | null;
  unit?: string | null;
  text?: string | null;
  side?: string | null; // chat: left|right
  name?: string | null;
  from?: number | null; // stat 起始值
  to?: number | null; // stat 目标值
  tone?: string | null; // toast: error|info|success
  lines?: string[] | null; // terminal 逐行文本
}

export type AtmosphereSpec = {
  kind: string; // none|stars|rain|dust|embers
  opacity?: number | null; // 0~1
}

export type SceneSpec = {
  kind: string; // gen:<pid>:<NN>（AI 现场编写场景）；其余 kind 由渲染端内置规则兜底
  palette?: string[] | null;
  accent?: string | null;
  speed?: number | null;
}

/** 画面事件卡：A 路线「每 5 秒必须变一次」的数据载体（字段与 check_visual_density 对齐）。 */
export type VisualSpec = {
  kind: string; // stat|compare|chart|keyword|quote|cutaway
  title?: string | null;
  label?: string | null;
  value?: number | null;
  unit?: string | null;
  from?: number | null;
  to?: number | null;
  items?: string[] | null; // "标签|数值" 或纯标签
  at?: number | null; // 镜内出现位置 0~1（缺省 0.12）
  dur?: number | null; // 持续秒数（缺省 min(4.2, 镜长*0.55)）
  side?: string | null; // TODO(P2): visual.tsx 尚未读取；OverlaySpec.side 已生效
  // ---- 真实素材（批次二 M7/M8）：quote=引用卡，cutaway=照片/截图卡 ----
  image?: string | null; // 相对 public/ 的素材路径（cutaway）
  source?: string | null; // 出处文本（屏上角标，如「来源：阿里 2026 财年业绩公告」）
  author?: string | null; // 引语说话人（quote）
}

export type ToolSpec = {
  index: number;
  name: string;
  repo: string;
  stars: number;
  license: string;
  category: string;
  tagline: string;
  platform: string;
  icon: string;
}

export type LookSpec = {
  accent?: string | null;
  // TODO(P2): palette/preset/support 目前引擎未读取（后续做 look 参数化时接上）
  palette?: string[] | null;
  vignette?: number | null; // 0~1.5
  subtitleStyle?: string | null; // bold|pill
  bg?: string | null; // dark|paper
  atmosphere?: AtmosphereSpec | null;
  ink?: string | null;
  support?: string | null;
  preset?: string | null;
  mode?: string | null;
}

/** 系列 HUD（左上角标 + 右上章节 + 顶部进度），由 plan.header 驱动。 */
export type HeaderSpec = {
  series?: string | null; // 栏目/系列名，如「AI 干活」
  episode?: string | null; // 集数/编号，如「EP.09」
  tag?: string | null; // 话题标签，如「#T3CODE」
}

/** 章节：HUD 的章节进度与 surface 轮换都以它为准（时间由 build_props 算）。 */
export type ChapterSpec = {
  name: string;
  start: number;
  end: number;
  surface?: string | null; // light|dark
}

export type NarrationAudioSpec = {
  src: string; // 相对 public/ 的路径
  volume: number;
}

export type RenderShot = {
  year?: string;
  label?: string;
  image?: string | null; // 相对 public/ 的路径
  source?: string | null; // 全幅图片镜的出处角标文本（批次二 M8；缺省不渲染）
  colors: string[]; // [背景, 次色]
  lines: TimedLine[];
  tail: number;
  durationSec?: number | null; // 镜长下限（卡点）
  camera?: string | null;
  camIntensity?: number | null; // 0.6~1.6
  enterTransition?: string | null; // dissolve|whip|zoom|flash|cut|glitch|slide
  cameraPerLine?: string[] | null;
  grade?: GradeSpec | null;
  grainOpacity?: number | null; // TODO(P2): 引擎未读取（当前只有 props.grainOpacity 生效）
  overlay?: OverlaySpec | null;
  visual?: VisualSpec | null; // 画面事件卡（A 路线）
  sfxMoment?: string | null; // impact|riser|whoosh
  atmosphere?: AtmosphereSpec | null;
  /** 章节底色：light=纸感深墨，dark=暗场白字；缺省跟全局 look。 */
  surface?: string | null;
  scene?: SceneSpec | null; // 代码绘制场景（优先于 image）
  layout?: string | null; // TODO(P2): 引擎未读取（MotionShow 的 layout 走 LookSpec）
  align?: string | null;
  focal?: number[] | null; // 图片焦点 0~1
  textStyle?: string | null;
  tool?: ToolSpec | null;
}

export type BgmSpec = {
  src: string; // 相对 public/ 的路径
  volume: number;
  bpm: number;
  beats: number[];
}

export type RenderProps = {
  title: string;
  shots: RenderShot[];
  /** 路线戳：a=合成口播 / b=真人口播；缺省按 a 处理。 */
  route?: string | null;
  /** 合成 id 戳：渲染入口 --comp auto 以此为准（DataVideo / TalkVideo / MotionShow）。 */
  composition?: string | null;
  /** 系列 HUD：不给则不渲染（旧项目零变化）。 */
  header?: HeaderSpec | null;
  /** 章节时间轴（absolute 秒）：HUD 章节进度用。 */
  chapters?: ChapterSpec[] | null;
  bgm?: BgmSpec | null;
  titleCard?: boolean;
  grainOpacity?: number | null;
  look?: LookSpec | null;
  kicker?: string | null;
  sfx?: boolean | null;
  narrationAudio?: NarrationAudioSpec | null;
  /** 安全画幅缩放（0.6~1，缺省 1）：抖音等平台全屏播放会按 cover 裁掉左右约 13%，
   *  把整镜内容缩到中央安全区后，被裁掉的正好是纸色边框；1 = 不缩放（旧行为）。 */
  safeScale?: number | null;
}

// ---- B 路线（TalkVideo）：真人素材 + 绝对时间轴字幕/卡片 ----

export type TalkLine = {
  id: string;
  text: string;
  start: number; // 全片绝对秒
  durationSec: number;
  emphasis?: string[] | null;
}

export type TalkChapter = {
  shot: number;
  label: string;
  year?: string | null;
  start: number;
  end: number;
}

export type TalkCard = {
  kind: string; // stat|compare|chart|keyword|quote|cutaway
  start: number;
  end: number;
  title?: string | null;
  label?: string | null; // quote 卡的引语正文（批次二 M7）
  value?: number | null;
  unit?: string | null;
  from?: number | null;
  to?: number | null;
  items?: string[] | null;
  // ---- 真实素材（批次二 M7/M8），与 VisualSpec 对齐 ----
  image?: string | null;
  source?: string | null;
  author?: string | null;
}

export type TalkVideoSpec = {
  src: string; // 相对 public/
  fit?: string | null; // cover|blur
  startSec?: number | null;
  muted?: boolean | null;
}

export type TalkProps = {
  kind?: string | null;
  route?: string | null;
  composition?: string | null;
  title: string;
  kicker?: string | null;
  titleCard?: boolean;
  durationSec: number;
  video: TalkVideoSpec;
  narrationAudio?: NarrationAudioSpec | null;
  lines: TalkLine[];
  chapters: TalkChapter[];
  cards: TalkCard[];
  header?: HeaderSpec | null;
  look?: LookSpec | null;
  safeScale?: number | null;
  grainOpacity?: number | null;
  bgm?: BgmSpec | null;
  sfx?: boolean | null;
}
