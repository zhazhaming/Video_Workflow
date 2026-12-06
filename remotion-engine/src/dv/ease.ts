// 缓动库（EaseLib）：动效原语共用的速度曲线。
// 为什么需要它：PPT 感的第二大来源是"所有东西都用同一条默认缓动"。
// 这里给 8 条有性格的曲线，全部是纯函数、确定性（同输入同输出），可单测。
//
// 约定：p 一律 0~1，返回 0~1（overshoot/elasticLite 允许短暂 >1）。

export type EaseName =
  | "linear" // 匀速：只给机械位移（进度条、扫描线）
  | "softOut" // 默认出场：起步快、收尾软（80% 的元素用它）
  | "softIn" // 离场：起步慢、收尾快
  | "snap" // 硬切感：几乎瞬间到位，留 2 帧余震
  | "overshoot" // 过冲：冲过目标再回来（数字/卡片落位）
  | "anticipate" // 预备：back 一下再出发（强调动作）
  | "elasticLite" // 轻弹：幅度小，不像弹簧玩具
  | "step" // 阶梯：按格跳（计数、逐格点亮）
  | "hold"; // 不动：只有出场那一下

const clamp01 = (p: number): number => (p <= 0 ? 0 : p >= 1 ? 1 : p);

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number): number => t * t * t;

export const EASES: Record<EaseName, (p: number) => number> = {
  linear: (p) => clamp01(p),

  softOut: (p) => easeOutCubic(clamp01(p)),

  softIn: (p) => easeInCubic(clamp01(p)),

  // 前 60% 走完 92%，后 40% 收最后 8%
  snap: (p) => {
    const t = clamp01(p);
    if (t >= 0.6) {
      const r = (t - 0.6) / 0.4;
      return 0.92 + 0.08 * easeOutCubic(r);
    }
    return 0.92 * easeOutCubic(t / 0.6);
  },

  // 峰值约 1.08，落在 78% 处
  overshoot: (p) => {
    const t = clamp01(p);
    const c = 1.7;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  },

  // 先退到 -0.08 再冲过 1
  anticipate: (p) => {
    const t = clamp01(p);
    const back = 1.6;
    return t * t * ((back + 1) * t - back);
  },

  // 衰减摆动：基准走 easeOutCubic，叠一层随 t 衰减的正弦，振幅 0.12（避免"弹簧玩具"观感）
  elasticLite: (p) => {
    const t = clamp01(p);
    if (t === 0 || t === 1) return t;
    const amp = 0.12;
    return easeOutCubic(t) + amp * Math.sin(t * 8 * Math.PI) * (1 - t);
  },

  step: (p) => {
    const t = clamp01(p);
    const steps = 6;
    return Math.min(1, Math.floor(t * steps + 0.0001) / steps);
  },

  hold: (p) => (p > 0 ? 1 : 0),
};

/** 取一条曲线。未知名字回落到 softOut（保证老 props 不会因为拼错就静止）。 */
export function ease(name: EaseName | string | null | undefined, p: number): number {
  const fn = EASES[(name || "softOut") as EaseName] || EASES.softOut;
  return fn(p);
}

/**
 * 三段式信封：入场 → 停留 → 离场。
 * 平台级动效的通用写法（HyperFrames / OpenMotion 都强制这个结构）：
 * 元素不许"永远淡入淡出"，必须有稳定的停留段让人读。
 *
 * 返回 0~1 的"存在度"，直接拿去乘透明度/位移。
 */
export function envelope(
  p: number,
  opts: {
    inRatio?: number; // 入场占整段的比例，默认 0.2
    outRatio?: number; // 离场占比，默认 0.2
    inEase?: EaseName;
    outEase?: EaseName;
  } = {},
): number {
  const inR = opts.inRatio ?? 0.2;
  const outR = opts.outRatio ?? 0.2;
  const t = clamp01(p);
  if (t < inR) return ease(opts.inEase ?? "softOut", inR === 0 ? 1 : t / inR);
  if (t > 1 - outR) {
    const r = outR === 0 ? 0 : (t - (1 - outR)) / outR;
    return 1 - ease(opts.outEase ?? "softIn", r);
  }
  return 1;
}

/** 错峰进度：第 i 个元素在第 start + i*stagger 处开始，持续 dur（都按 0~1 归一）。 */
export function stagger(
  p: number,
  index: number,
  opts: { start?: number; stagger?: number; dur?: number; easeName?: EaseName } = {},
): number {
  const start = opts.start ?? 0.05;
  const st = opts.stagger ?? 0.06;
  const dur = opts.dur ?? 0.25;
  const t = clamp01((p - (start + index * st)) / (dur || 1));
  return ease(opts.easeName ?? "softOut", t);
}

/** 把秒换算成 0~1 的局部进度（渲染层调用时用）。 */
export function progressOf(frame: number, fps: number, startSec: number, durSec: number): number {
  if (durSec <= 0) return 1;
  return clamp01(((frame / fps) - startSec) / durSec);
}
