// 编辑风视觉基线：黑场 / 冷白 / 信号红 / 铬灰；宋体标题 + 无衬线正文 + 等宽元数据。
// 所有素材共用这一套 token，保证 12 个动效放在一条片子里仍然像同一本杂志。

export const ED = {
  ink: "#09090A",
  ink2: "#141416",
  paper: "#F3F2EE",
  paper2: "#E8E6DF",
  white: "#FFFFFF",
  red: "#E23A2E",
  redDeep: "#A8231B",
  chrome: "#C9CBD1",
  cobalt: "#1D3FA3",
  mutedDark: "rgba(255,255,255,0.56)",
  mutedLight: "rgba(9,9,10,0.55)",
  lineDark: "rgba(255,255,255,0.20)",
  lineLight: "rgba(9,9,10,0.18)",
  serif: '"Times New Roman","Songti SC","STSong","SimSun",serif',
  serifCn: '"Songti SC","STSong","SimSun","Noto Serif SC",serif',
  sans: '"Segoe UI","Helvetica Neue","Microsoft YaHei","PingFang SC",sans-serif',
  mono: '"Consolas","SFMono-Regular","Menlo",monospace',
} as const;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const easeOutExpo = (t: number) => {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

export const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export const easeInOutQuart = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

export const seg = (p: number, a: number, b: number) =>
  clamp01((p - a) / Math.max(0.0001, b - a));

/** 0→1→0 的包络，用于闪光 / 漏光 / 扫光。 */
export const pulse = (t: number, rise = 0.12, fall = 0.55) => {
  const x = clamp01(t);
  if (x < rise) return easeOutExpo(x / rise);
  return 1 - easeInOutCubic(clamp01((x - rise) / Math.max(0.001, fall - rise)));
};

export const themeInk = (theme: string) =>
  theme === "light" ? ED.ink : theme === "red" ? ED.white : ED.white;
export const themePaper = (theme: string) =>
  theme === "light" ? ED.paper : theme === "red" ? ED.red : ED.ink;
