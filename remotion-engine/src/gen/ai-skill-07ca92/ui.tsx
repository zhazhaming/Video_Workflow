// ai-skill-07ca92 · 科普场景共享纸感 UI（浅纸底 + 细墨线 + 单一朱红 accent）
// 由 gen/dsh-setup-v2-2026/ui.tsx 复制而来，按本项目风格基线收敛：
//   · 线宽 2~4px、圆角、手绘抖动（wobble* 家族）；禁深底/霓虹/紫色渐变/发光
//   · 随机只准 rand(seed+k) 家族；动画只由 p 驱动（win + easeOut），确定性可复现
//   · 画布固定 1080×1920；本文件只放布局/绘制原语，不放具体镜头内容
import React from "react";
import { MONO_STACK, rand } from "../../dv/atmosphere";

/** 等宽字体（路径、frontmatter、计数用） */
export const MONO = MONO_STACK;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const backOut = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
};
/** 窗口函数：p 落在 [a,b) 内归一到 0~1。 */
export const win = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

export const INK = "#171410";
export const MUTED = "rgba(23,20,16,0.6)";
export const FAINT = "rgba(23,20,16,0.34)";
export const LINE = "rgba(23,20,16,0.16)";
export const PAPER = "#FFFCF4";
export const SHADOW = "0 18px 44px rgba(23,20,16,0.14), 0 2px 8px rgba(23,20,16,0.08)";

/** 手绘折线：两端点之间分段加确定性抖动。 */
export function wobbleLine(
  x1: number, y1: number, x2: number, y2: number,
  seed: number, amp = 2.2, seg = 6,
): string {
  const pts: string[] = [`${x1},${y1}`];
  for (let i = 1; i < seg; i++) {
    const t = i / seg;
    const jx = (rand(seed + i * 7) - 0.5) * 2 * amp;
    const jy = (rand(seed + i * 13 + 1) - 0.5) * 2 * amp;
    pts.push(`${(x1 + (x2 - x1) * t + jx).toFixed(1)},${(y1 + (y2 - y1) * t + jy).toFixed(1)}`);
  }
  pts.push(`${x2},${y2}`);
  return "M" + pts.join(" L");
}

/** 手绘矩形（四条抖动边拼合）。 */
export function wobbleRect(x: number, y: number, w: number, h: number, seed: number, amp = 2.2): string {
  return [
    wobbleLine(x, y, x + w, y, seed, amp, 5),
    wobbleLine(x + w, y, x + w, y + h, seed + 31, amp, 5),
    wobbleLine(x + w, y + h, x, y + h, seed + 57, amp, 5),
    wobbleLine(x, y + h, x, y, seed + 83, amp, 5),
  ].join(" ");
}

/** 手绘圆（参数方程抖动）。 */
export function wobbleCircle(cx: number, cy: number, r: number, seed: number, amp = 2): string {
  const n = 14;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r + (rand(seed + i) - 0.5) * 2 * amp;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return "M" + pts.join(" L");
}

/** 手绘椭圆（红笔圈「坑」用，比正圆更自然）。 */
export function wobbleEllipse(
  cx: number, cy: number, rx: number, ry: number, seed: number, amp = 3,
): string {
  const n = 16;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.12;
    const k = 1 + ((rand(seed + i * 5) - 0.5) * 2 * amp) / Math.max(rx, ry);
    pts.push(`${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k).toFixed(1)}`);
  }
  return "M" + pts.join(" L");
}

/** 逐段绘制描边：pathLength 归一，draw 0→1。 */
export const Draw: React.FC<{
  d: string;
  draw: number;
  color?: string;
  width?: number;
  opacity?: number;
}> = ({ d, draw, color = INK, width = 3, opacity = 1 }) => (
  <path
    d={d}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    pathLength={1}
    strokeDasharray={"1"}
    strokeDashoffset={1 - clamp01(draw)}
    opacity={opacity}
  />
);

export const CHECK_PATH = "M8 24 L20 36 L42 10";

/** 印章：scale 1.55→1 砸下 + 固定微转。 */
export const Stamp: React.FC<{
  text: string;
  t: number;
  color?: string;
  size?: number;
  rotate?: number;
  x: number;
  y: number;
}> = ({ text, t, color = "#C8452D", size = 30, rotate = -8, x, y }) => {
  if (t <= 0) return null;
  const s = 1.55 - 0.55 * easeOut(t);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y,
        transform: `rotate(${rotate}deg) scale(${s})`,
        opacity: Math.min(1, t * 1.6),
        border: `4px solid ${color}`, borderRadius: 10,
        padding: "5px 14px", color, fontSize: size, fontWeight: 900,
        letterSpacing: 3, background: "rgba(255,252,244,0.88)",
        whiteSpace: "nowrap", boxShadow: SHADOW,
      }}
    >
      {text}
    </div>
  );
};

/** 弹出标签（overshoot 小回弹）。 */
export const Pop: React.FC<{
  t: number; x: number; y: number; dy?: number; children: React.ReactNode;
}> = ({ t, x, y, dy = 26, children }) => {
  const e = backOut(t);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y,
        opacity: clamp01(t * 2.2),
        transform: `translateY(${(1 - e) * dy}px) scale(${0.92 + e * 0.08})`,
      }}
    >
      {children}
    </div>
  );
};

/** 纸卡容器（可带手绘描边）。 */
export const Card: React.FC<{
  x: number; y: number; w: number; h: number;
  rotate?: number; t?: number; children?: React.ReactNode;
  seed?: number; stroke?: boolean;
}> = ({ x, y, w, h, rotate = 0, t = 1, children, seed = 11, stroke = true }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: w, height: h,
      opacity: clamp01(t * 2.5),
      transform: `rotate(${rotate}deg) translateY(${(1 - easeOut(clamp01(t))) * 26}px)`,
      background: PAPER, borderRadius: 16, boxShadow: SHADOW,
    }}
  >
    {stroke ? (
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0 }}>
        <path d={wobbleRect(6, 6, w - 12, h - 12, seed)} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity={0.85} />
      </svg>
    ) : null}
    {children}
  </div>
);

/** 手绘小图标（24 viewBox 线条）。 */
export const Glyph: React.FC<{
  kind:
    | "search" | "download" | "key" | "terminal" | "sheet" | "slides" | "calendar"
    | "alarm" | "doc" | "gear" | "film" | "chat" | "box" | "copy" | "user"
    | "folder" | "file" | "check";
  size?: number; color?: string; width?: number; opacity?: number;
}> = ({ kind, size = 34, color = INK, width = 2.4, opacity = 1 }) => {
  const g = () => {
    switch (kind) {
      case "search":
        return <><circle cx={10.5} cy={10.5} r={6.2} /><path d="M15.2 15.2 L20.5 20.5" /></>;
      case "download":
        return <><path d="M12 3.5 L12 14" /><path d="M7.5 9.5 L12 14 L16.5 9.5" /><path d="M4 17.5 L4 20 L20 20 L20 17.5" /></>;
      case "key":
        return <><circle cx={7.5} cy={12} r={3.8} /><path d="M11.3 12 L20.5 12" /><path d="M16.5 12 L16.5 15.5" /><path d="M19.5 12 L19.5 14.5" /></>;
      case "terminal":
        return <><rect x={3} y={4.5} width={18} height={15} rx={2} /><path d="M7 10 L10 12.5 L7 15" /><path d="M12.5 15.5 L17 15.5" /></>;
      case "sheet":
        return <><rect x={4} y={3.5} width={16} height={17} rx={2} /><path d="M4 9 L20 9" /><path d="M4 14.5 L20 14.5" /><path d="M12 9 L12 20.5" /></>;
      case "slides":
        return <><rect x={3.5} y={5} width={17} height={12} rx={2} /><path d="M12 17 L12 20" /><path d="M8.5 20 L15.5 20" /><path d="M9.5 8.5 L14.5 11 L9.5 13.5 Z" /></>;
      case "calendar":
        return <><rect x={3.5} y={5} width={17} height={15.5} rx={2} /><path d="M3.5 9.5 L20.5 9.5" /><path d="M8 3 L8 6.5" /><path d="M16 3 L16 6.5" /><path d="M8 13.5 L10.5 13.5" /><path d="M13.5 13.5 L16 13.5" /></>;
      case "alarm":
        return <><circle cx={12} cy={13.5} r={7} /><path d="M12 9.5 L12 13.5 L15 15.5" /><path d="M4.5 6 L7.5 3.5" /><path d="M19.5 6 L16.5 3.5" /></>;
      case "doc":
        return <><path d="M6 3.5 L15 3.5 L18.5 7 L18.5 20.5 L6 20.5 Z" /><path d="M15 3.5 L15 7 L18.5 7" /><path d="M9 11 L15.5 11" /><path d="M9 14.5 L15.5 14.5" /><path d="M9 18 L13 18" /></>;
      case "gear":
        return <><circle cx={12} cy={12} r={4} /><path d="M12 3.5 L12 6.5" /><path d="M12 17.5 L12 20.5" /><path d="M3.5 12 L6.5 12" /><path d="M17.5 12 L20.5 12" /><path d="M6 6 L8 8" /><path d="M16 16 L18 18" /><path d="M18 6 L16 8" /><path d="M8 16 L6 18" /></>;
      case "film":
        return <><rect x={3.5} y={4.5} width={17} height={15} rx={2} /><path d="M3.5 8 L20.5 8" /><path d="M3.5 16 L20.5 16" /><path d="M7.5 4.5 L7.5 8" /><path d="M16.5 4.5 L16.5 8" /><path d="M7.5 16 L7.5 19.5" /><path d="M16.5 16 L16.5 19.5" /></>;
      case "chat":
        return <><path d="M4 5 L20 5 L20 16 L10.5 16 L6 20 L6.5 16 L4 16 Z" /><path d="M8 9 L16 9" /><path d="M8 12 L13.5 12" /></>;
      case "box":
        return <><path d="M4 8 L12 4 L20 8 L20 16.5 L12 20.5 L4 16.5 Z" /><path d="M4 8 L12 12 L20 8" /><path d="M12 12 L12 20.5" /></>;
      case "copy":
        return <><rect x={8.5} y={8.5} width={11.5} height={11.5} rx={2} /><path d="M15.5 5 L5.5 5 L5.5 15.5" /></>;
      case "user":
        return <><circle cx={12} cy={8.5} r={3.8} /><path d="M5 20 C5 15.5 8.5 13.8 12 13.8 C15.5 13.8 19 15.5 19 20" /></>;
      case "folder":
        return <><path d="M3 7 L3 19 L21 19 L21 8.5 L11.5 8.5 L9 6 L3 6.5 Z" /><path d="M3 10 L21 10" /></>;
      case "file":
        return <><path d="M6 3.5 L14 3.5 L18.5 8 L18.5 20.5 L6 20.5 Z" /><path d="M14 3.5 L14 8 L18.5 8" /></>;
      case "check":
        return <><path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" /></>;
    }
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ opacity }}>
      <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{g()}</g>
    </svg>
  );
};

/** 手绘步骤徽章（圆圈 + 数字 + 文案）。 */
export const StepBadge: React.FC<{ n: number; label: string; t: number; accent: string }> = ({ n, label, t, accent }) => {
  const e = backOut(t);
  return (
    <div
      style={{
        position: "absolute", left: 76, top: 330, display: "flex", alignItems: "center", gap: 14,
        opacity: clamp01(t * 2.5), transform: `scale(${0.8 + e * 0.2})`, transformOrigin: "left center",
      }}
    >
      <svg width={78} height={78} viewBox="0 0 78 78">
        <path d={wobbleCircle(39, 39, 30, n * 17 + 3)} fill="none" stroke={accent} strokeWidth={3.5} strokeLinecap="round" />
        <text x={39} y={51} textAnchor="middle" fontSize={38} fontWeight={900} fill={accent} fontFamily="inherit">{n}</text>
      </svg>
      <div style={{ fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 2 }}>{label}</div>
    </div>
  );
};
