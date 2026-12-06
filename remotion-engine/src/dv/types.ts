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
export type VisualStyleSpec = {
  /** upper=字幕上方（默认）；lower=人物下方；free=用 x/y 绝对定位 */
  placement?: "upper" | "lower" | "free" | null;
  x?: number | null;
  y?: number | null;
  width?: number | null;
  minWidth?: number | null;
  maxWidth?: number | null;
  align?: "left" | "center" | "right" | null;
  /** 卡片整体字号倍率（1=默认） */
  fontScale?: number | null;
  radius?: number | null;
  padding?: number | null;
  bg?: string | null;
  ink?: string | null;
  sub?: string | null;
  border?: string | null;
  borderLeft?: number | null;
  enter?: "fade-up" | "fade" | "slide-left" | "pop" | null;
  maxItems?: number | null;
};

export type ScreenMark = {
  at: number; // 镜内秒
  dur?: number | null; // 默认 2.4
  type: "highlight" | "spotlight" | "chip" | "underline";
  rect?: [number, number, number, number] | null; // 源帧归一化 x/y/w/h
  text?: string | null;
  color?: string | null;
};

export type ScreenCamera = {
  t: number; // 镜内秒
  zoom?: number | null; // 1~3.2
  cx?: number | null; // 相机中心在基础裁切框内的归一化位置（0~1）
  cy?: number | null;
};

export type ScreenSpec = {
  src: string;
  crop?: [number, number, number, number] | null;
  zoom?: number | null;
  srcW?: number | null;
  srcH?: number | null;
  srcFps?: number | null;
  start?: number | null;
  end?: number | null;
  speed?: number | null;
  fit?: "cover" | "contain" | null;
  label?: string | null;
  /** 相机关键帧：让录屏不是“一张静止截图”，而是被镜头扫过 */
  camera?: ScreenCamera[] | null;
  /** 标注：高亮框/聚光/标签，坐标是源帧归一化，会跟着相机走 */
  marks?: ScreenMark[] | null;
  /** 放大镜焦点（源帧归一化）：右下角会弹出一个放大的细节窗 */
  focus?: [number, number, number, number] | null;
};

/** 画面卡类型（与 backend/tools/check_visual_density.py 的 VALID_KINDS 一一对应）。
 *  C3 新增：progress | steps | versus | kpi | stack | ring（dv/cards2.tsx）。 */
export type VisualKind =
  | "stat"
  | "compare"
  | "chart"
  | "keyword"
  | "quote"
  | "cutaway"
  | "tasks"
  | "pipeline"
  | "waveform"
  | "timeline"
  | "beforeafter"
  | "outputs"
  | "screen"
  | "progress"
  | "steps"
  | "versus"
  | "kpi"
  | "stack"
  | "ring"
  | "none";

export type VisualSpec = {
  kind: VisualKind; // 见 VisualKind（与密度闸门的合法 kind 列表一致）
  /** 整屏证据版式：hero=标题/窗口/数据带；screen=录屏铺满+标题压在上面；number=大数字+窗口 */
  variant?: "hero" | "screen" | "number" | null;
  /** P2：自定义卡组件 slug（gen:<pid>:cardNN）；缺省走内置版式 */
  render?: string | null;
  /** 版式：card=默认卡片；poster=大数字/大字居中（无壳）；stack=纵向列表；full=整屏证据 */
  layout?: "card" | "poster" | "stack" | "full" | null;
  /** 视觉覆盖：位置/尺寸/颜色/字体倍率/进场动画，AI 可逐卡定制 */
  style?: VisualStyleSpec | null;
  title?: string | null;
  label?: string | null;
  value?: number | null;
  unit?: string | null;
  from?: number | null;
  to?: number | null;
  items?: string[] | null; // "标签|数值" 或纯标签
  at?: number | null; // 镜内出现位置 0~1（缺省 0.12）
  dur?: number | null; // 持续秒数（缺省 min(4.2, 镜长*0.55)）
  side?: string | null;
  // ---- 真实素材（批次二 M7/M8）：quote=引用卡，cutaway=照片/截图卡 ----
  image?: string | null; // 相对 public/ 的素材路径（cutaway）
  source?: string | null; // 出处文本（屏上角标，如「来源：阿里 2026 财年业绩公告」）
  author?: string | null; // 引语说话人（quote）
  screen?: ScreenSpec | null; // kind=screen：真实录屏 + 裁切窗口
};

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
  /** 画面主色调两色：paper 模式下作为底色/外框，缺省用内置纸色 */
  palette?: string[] | null;
  /** 字体覆盖：display=片头/大标题，body=字幕/正文，mono=数字/代码 */
  typography?: {
    display?: string | null;
    body?: string | null;
    mono?: string | null;
  } | null;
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

/** 镜内编排项（P1-A2）：一个镜头内的单个元素，按镜内秒数 出场 → 停留 → 离场。
 *  由 dv/ShotTimeline.tsx 渲染；未知 el 返回 null（不崩）。 */
export type TimelineItem = {
  /** 原语别名：count|path|mask|cascade|parallax|depth（见 ShotTimeline 的 EL_MAP） */
  el: string;
  at: number; // 出场秒（镜内相对）
  dur: number; // 整段生命（含进场/离场）秒
  props?: any; // 原语自己的参数，原样透传
  x?: number | null; // 左边界 px（缺省水平居中）
  y?: number | null; // 上边界 px（缺省画面 32% 高度）
  w?: number | null; // 宽度 px
  ease?: string | null; // dv/ease.ts 的曲线名（缺省 softOut）
};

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
  /** 镜内元素编排（P1-A2）：缺省=不渲染这一层，老 props 行为零变化。 */
  timeline?: TimelineItem[] | null;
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
  /** 节奏脉冲：true/缺省=引擎每 5 秒推近 0.8%；false=完全交给 plan 的视觉事件 */
  motionPulse?: boolean | null;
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
  kind: string; // stat|compare|chart|keyword|quote|cutaway|tasks|pipeline|waveform|timeline|beforeafter|outputs|screen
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
  screen?: ScreenSpec | null;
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
