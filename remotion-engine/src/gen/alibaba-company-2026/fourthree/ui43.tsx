// alibaba-company-2026 · 4:3 横屏版 · 纸面编辑式数据叙事
// 1440×1080；内容落在 x 80~1360 / y 120~850，底部 900 以下留给字幕。
import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT_STACK, MONO_STACK } from "../../../dv/atmosphere";

export const INK = "#172337";
export const INK_SOFT = "#41536A";
export const FAINT = "#7D8B9C";
export const BLUE = "#315C7C";
export const RED = "#C8452D";
export const GREEN = "#3F6B57";
export const SERIF_STACK = '"Songti SC", "SimSun", "STSong", "Noto Serif SC", serif';
export { FONT_STACK, MONO_STACK };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
export const eo = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const eoq = (t: number) => 1 - Math.pow(1 - clamp01(t), 4);
export const pop = (t: number) => {
  const x = clamp01(t);
  if (x >= 1) return 1;
  return 1 - Math.pow(2, -9 * x) * Math.cos((x * 9 - 0.6) * Math.PI);
};
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const Paper43: React.FC<{ c1: string; c2: string; accent?: string }> = ({ c1, c2, accent = RED }) => (
  <AbsoluteFill style={{ background: `linear-gradient(150deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: -260,
        top: -300,
        width: 980,
        height: 980,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}12 0%, transparent 68%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: -300,
        bottom: -380,
        width: 1000,
        height: 1000,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${BLUE}14 0%, transparent 70%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 60,
        top: 42,
        width: 1320,
        height: 820,
        backgroundImage: `radial-gradient(circle, ${INK}1C 1.15px, transparent 1.3px)`,
        backgroundSize: "24px 24px",
        opacity: 0.55,
      }}
    />
    <div style={{ position: "absolute", left: 56, top: 38, width: 1328, height: 824, border: `1.5px solid ${BLUE}`, opacity: 0.28 }} />
    <div style={{ position: "absolute", left: 70, top: 52, width: 1300, height: 796, border: `1px solid ${BLUE}`, opacity: 0.12 }} />
    {[
      [56, 38],
      [1384, 38],
      [56, 862],
      [1384, 862],
    ].map(([x, y], i) => (
      <React.Fragment key={i}>
        <div style={{ position: "absolute", left: x - 12, top: y, width: 24, height: 1, background: BLUE, opacity: 0.55 }} />
        <div style={{ position: "absolute", left: x, top: y - 12, width: 1, height: 24, background: BLUE, opacity: 0.55 }} />
      </React.Fragment>
    ))}
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(23,35,55,0.028) 0px, rgba(23,35,55,0.028) 1px, transparent 1px, transparent 4px)",
        opacity: 0.5,
      }}
    />
  </AbsoluteFill>
);

export const Cap43: React.FC<{
  text: string;
  x?: number;
  y?: number;
  align?: "left" | "right" | "center";
  color?: string;
  size?: number;
  opacity?: number;
}> = ({ text, x = 82, y = 56, align = "left", color = FAINT, size = 18, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : align === "right" ? undefined : x,
      right: align === "center" ? 0 : align === "right" ? 1440 - x : undefined,
      top: y,
      textAlign: align,
      fontFamily: MONO_STACK,
      fontSize: size,
      letterSpacing: 4,
      color,
      opacity,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

export const Hair43: React.FC<{ x?: number; y: number; w: number; color?: string; thickness?: number; progress?: number; opacity?: number }> = ({
  x = 82,
  y,
  w,
  color = INK,
  thickness = 1.5,
  progress = 1,
  opacity = 0.35,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: Math.max(0.5, w * clamp01(progress)), height: thickness, background: color, opacity }} />
);

export const Card43: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  opacity?: number;
  scale?: number;
  rotate?: number;
  accent?: string;
  bg?: string;
  dashed?: boolean;
}> = ({ x, y, w, h, children, opacity = 1, scale = 1, rotate = 0, accent = RED, bg = "rgba(253,250,244,0.93)", dashed = false }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      background: bg,
      border: dashed ? `1.5px dashed ${BLUE}66` : `1px solid ${BLUE}33`,
      borderRadius: 10,
      boxShadow: `0 18px 40px ${INK}14, inset 0 0 0 1px rgba(255,255,255,0.6)`,
      opacity,
      transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${scale})`,
      transformOrigin: "50% 50%",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: 0, width: 5, height: h, background: accent, opacity: 0.62, borderRadius: "10px 0 0 10px" }} />
    {children}
  </div>
);

export const Stamp43: React.FC<{ text: string; x: number; y: number; size?: number; rotate?: number; t?: number; color?: string }> = ({
  text,
  x,
  y,
  size = 36,
  rotate = -7,
  t = 1,
  color = RED,
}) => {
  const s = 1.45 - 0.45 * pop(t);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${s})`,
        opacity: clamp01(t * 2.4),
        border: `4px solid ${color}`,
        color,
        background: "rgba(253,250,244,0.55)",
        borderRadius: 6,
        padding: `${size * 0.12}px ${size * 0.28}px`,
        fontFamily: SERIF_STACK,
        fontSize: size,
        fontWeight: 700,
        letterSpacing: 4,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

export const HArrow43: React.FC<{ x1: number; x2: number; y: number; progress?: number; color?: string; opacity?: number; thickness?: number }> = ({
  x1,
  x2,
  y,
  progress = 1,
  color = BLUE,
  opacity = 0.6,
  thickness = 2,
}) => {
  const len = Math.max(0, (x2 - x1) * clamp01(progress));
  return (
    <div style={{ position: "absolute", left: x1, top: y, width: len, height: thickness, opacity }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 7px, transparent 7px 14px)` }} />
      <div
        style={{
          position: "absolute",
          left: Math.max(0, len - 1),
          top: -(6 - thickness / 2),
          width: 0,
          height: 0,
          borderTop: "7px solid transparent",
          borderBottom: "7px solid transparent",
          borderLeft: `10px solid ${color}`,
          opacity: progress > 0.04 ? 1 : 0,
        }}
      />
    </div>
  );
};

export const Pill43: React.FC<{ text: string; x: number; y: number; color?: string; bg?: string; size?: number; opacity?: number; rotate?: number }> = ({
  text,
  x,
  y,
  color = INK,
  bg = "rgba(49,92,124,0.07)",
  size = 18,
  opacity = 1,
  rotate = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-50%,-50%) rotate(${rotate}deg)`,
      padding: `${size * 0.4}px ${size * 0.9}px`,
      borderRadius: 999,
      background: bg,
      color,
      fontFamily: MONO_STACK,
      fontSize: size,
      letterSpacing: 1.5,
      fontWeight: 500,
      opacity,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);
