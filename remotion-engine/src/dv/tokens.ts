// 设计令牌（单一事实源）：间距 / 圆角 / 字阶 / 纸墨色。
// 为什么需要它：卡片组件散落在 dv/visual.tsx、dv/cards2.tsx、gen/_lib/templates.tsx，
// 各自写魔法数字会让「同一套视觉语言」慢慢漂移。新组件必须 import 这里的常量，
// 不要再出现 18/24/36 这类裸数字（渐变、描边宽度等结构性数值除外）。
//
// 约定：颜色只有四类来源——调用方传进来的 c1/c2/accent/ink、这里的纸墨常量、
// 以及黑白透明度（rgba(0,0,0,x) / rgba(255,255,255,x)）。不新增第三方色值。

/** 间距：8 / 12 / 16 / 24 */
export const SPACE = { xs: 8, sm: 12, md: 16, lg: 24 } as const;

/** 圆角：8 / 12 / 18 */
export const RADIUS = { sm: 8, md: 12, lg: 18 } as const;

/** 字阶：20 / 28 / 36 / 48 / 64 / 96 */
export const FS = { xs: 20, sm: 28, md: 36, lg: 48, xl: 64, xxl: 96 } as const;

/** 纸感底的墨色（深） */
export const INK = "#1B1B22";
/** 暗场底的字色（白） */
export const INK_REVERSE = "#FFFFFF";
/** 纸色（主 / 次 / 卡面） */
export const PAPER = "#F4EFE6";
export const PAPER_ALT = "#E6DCCB";
export const CARD_PAPER = "#FFFDF8";

/** 次级文字 / 描边 / 轨道（纸感底） */
export const SUB = "rgba(27,24,21,0.62)";
export const HAIRLINE = "rgba(27,24,21,0.14)";
export const TRACK = "rgba(27,24,21,0.10)";

/** 次级文字 / 描边 / 轨道（暗场） */
export const SUB_DARK = "rgba(255,255,255,0.66)";
export const HAIRLINE_DARK = "rgba(255,255,255,0.13)";
export const TRACK_DARK = "rgba(255,255,255,0.14)";

/** 字体栈（中文优先微软雅黑，保证渲染机可复现） */
export const FONT =
  '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Source Han Sans SC", sans-serif';
export const MONO = '"Cascadia Mono", Consolas, "Microsoft YaHei", monospace';

/** 0~1 截断（组件里到处要用，放一份避免各写各的） */
export const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);

/** 出场缓动（与 dv/ease.ts 的 softOut 同形，避免组件各自造曲线） */
export const easeOut = (t: number): number => {
  const x = clamp01(t);
  return 1 - (1 - x) ** 3;
};

/** 纸感底取墨色 / 暗场取白：组件不用自己判断 */
export const inkOf = (paper: boolean): string => (paper ? INK : INK_REVERSE);
export const subOf = (paper: boolean): string => (paper ? SUB : SUB_DARK);
export const trackOf = (paper: boolean): string => (paper ? TRACK : TRACK_DARK);
export const hairlineOf = (paper: boolean): string => (paper ? HAIRLINE : HAIRLINE_DARK);
