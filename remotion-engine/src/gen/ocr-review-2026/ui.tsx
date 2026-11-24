// ocr-review-2026 · 共享 UI：暖白纸面 + 工程网格 + 深墨终端 + 朱红结论。
// 所有动画只由 p 驱动；随机只用 rand(seed+k) 家族，保证逐帧可复现。
import React from "react";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

export const INK = "#171410";
export const MUTED = "rgba(23,20,16,0.62)";
export const FAINT = "rgba(23,20,16,0.38)";
export const LINE = "rgba(23,20,16,0.16)";
export const PAPER = "#FFFDF7";
export const SOFTPAPER = "#F6F0E4";
export const RED = "#C8452D";
export const AMBER = "#A66A1E";
export const GREEN = "#2E6B53";
export const BLUE = "#245C5A";
export const TERM = "#1B1C1A";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
export const backOut = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
};
/** p 落在 [a,b) 时归一到 0~1。 */
export const win = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(0.0001, b - a));

export const Font: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: FONT_STACK, color: INK, ...style }}>{children}</div>
);

export const Mono: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({
  children, size = 28, color = INK, style,
}) => (
  <div style={{ fontFamily: MONO_STACK, fontSize: size, color, letterSpacing: 0.2, ...style }}>{children}</div>
);

/** 纸面 + 工程网格。 */
export const Paper: React.FC<{
  c1: string;
  c2: string;
  children?: React.ReactNode;
  grid?: number;
  gridOpacity?: number;
}> = ({ c1, c2, children, grid = 72, gridOpacity = 0.075 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      overflow: "hidden",
      background: `linear-gradient(152deg, ${c1} 0%, ${c2} 100%)`,
      fontFamily: FONT_STACK,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: gridOpacity,
        backgroundImage:
          `linear-gradient(rgba(23,20,16,0.55) 1px, transparent 1px),` +
          `linear-gradient(90deg, rgba(23,20,16,0.55) 1px, transparent 1px)`,
        backgroundSize: `${grid}px ${grid}px`,
        maskImage: "radial-gradient(ellipse 78% 72% at 50% 48%, #000 48%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 78% 72% at 50% 48%, #000 48%, transparent 100%)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(ellipse 70% 55% at 50% 38%, rgba(255,253,247,0.42), transparent 72%)",
      }}
    />
    {children}
  </div>
);

/** 纸卡：可选朱红左侧条。 */
export const Card: React.FC<{
  x: number; y: number; w: number; h: number;
  rotate?: number; t?: number; accent?: string; children?: React.ReactNode;
  fill?: string; border?: string; shadow?: boolean; bar?: boolean;
}> = ({ x, y, w, h, rotate = 0, t = 1, accent = RED, children, fill = PAPER, border = LINE, shadow = true, bar = false }) => {
  const e = easeOut(t);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, height: h,
        opacity: clamp01(t * 2.4),
        transform: `translateY(${(1 - e) * 22}px) rotate(${rotate}deg)`,
        background: fill, border: `1.5px solid ${border}`, borderRadius: 18,
        boxShadow: shadow ? "0 18px 46px rgba(23,20,16,0.13), 0 2px 7px rgba(23,20,16,0.06)" : "none",
        overflow: "hidden",
      }}
    >
      {bar ? <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 8, background: accent }} /> : null}
      {children}
    </div>
  );
};

/** 深墨终端卡。 */
export const Terminal: React.FC<{
  x: number; y: number; w: number; h: number; t?: number; title?: string; children?: React.ReactNode;
}> = ({ x, y, w, h, t = 1, title = "ocr — zsh", children }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: w, height: h,
      opacity: clamp01(t * 2.4), transform: `translateY(${(1 - easeOut(t)) * 24}px)`,
      background: TERM, borderRadius: 18, overflow: "hidden",
      border: "1px solid rgba(255,253,247,0.18)",
      boxShadow: "0 24px 60px rgba(23,20,16,0.24)",
    }}
  >
    <div style={{ height: 64, display: "flex", alignItems: "center", gap: 12, padding: "0 24px", borderBottom: "1px solid rgba(255,253,247,0.12)" }}>
      {["#C8452D", "#A66A1E", "#2E6B53"].map((c) => (
        <div key={c} style={{ width: 14, height: 14, borderRadius: 99, background: c, opacity: 0.9 }} />
      ))}
      <div style={{ marginLeft: 10, fontFamily: MONO_STACK, fontSize: 22, color: "rgba(255,253,247,0.58)", letterSpacing: 2 }}>{title}</div>
    </div>
    <div style={{ padding: "26px 28px" }}>{children}</div>
  </div>
);

export const Tag: React.FC<{
  x?: number; y?: number; t?: number; color?: string; children: React.ReactNode; rotate?: number;
}> = ({ x = 0, y = 0, t = 1, color = INK, children, rotate = 0 }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, opacity: clamp01(t * 2.8),
      transform: `scale(${0.9 + backOut(t) * 0.1}) rotate(${rotate}deg)`,
      border: `2px solid ${color}`, borderRadius: 999, padding: "7px 18px",
      fontFamily: MONO_STACK, fontSize: 24, fontWeight: 700, color, background: "rgba(255,253,247,0.86)",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

export const StepBadge: React.FC<{ n: string; label: string; t?: number; x?: number; y?: number }> = ({
  n, label, t = 1, x = 88, y = 300,
}) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 16, opacity: clamp01(t * 2.4) }}>
    <div
      style={{
        width: 74, height: 74, borderRadius: 18, background: RED, color: PAPER,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: MONO_STACK, fontSize: 34, fontWeight: 800,
        transform: `rotate(-3deg) scale(${0.9 + backOut(t) * 0.1})`,
      }}
    >
      {n}
    </div>
    <div style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800, color: MUTED, letterSpacing: 4 }}>{label}</div>
  </div>
);

export const Check: React.FC<{ x: number; y: number; size?: number; t?: number; color?: string }> = ({
  x, y, size = 38, t = 1, color = GREEN,
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40" style={{ position: "absolute", left: x, top: y, opacity: clamp01(t * 3) }}>
    <path
      d="M7 21 L16 30 L33 10"
      fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(t)}
    />
  </svg>
);

export const Rule: React.FC<{ x: number; y: number; w: number; t?: number; color?: string }> = ({
  x, y, w, t = 1, color = LINE,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w * easeOut(t), height: 1.5, background: color, opacity: 0.9 }} />
);

export const Dot: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number }> = ({
  x, y, size = 10, color = RED, opacity = 1,
}) => <div style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: 99, background: color, opacity }} />;

/** 简笔箭头（横/竖）。 */
export const Arrow: React.FC<{ x: number; y: number; len: number; t?: number; color?: string; vertical?: boolean }> = ({
  x, y, len, t = 1, color = MUTED, vertical = false,
}) => {
  const d = vertical ? `M0 0 L0 ${len} M-8 ${len - 10} L0 ${len} L8 ${len - 10}` : `M0 0 L${len} 0 M${len - 10} -8 L${len} 0 L${len - 10} 8`;
  return (
    <svg width={vertical ? 24 : len + 6} height={vertical ? len + 6 : 24} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(t)} />
    </svg>
  );
};
