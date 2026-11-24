// t3code-2026 · 工程图纸视觉系统：暖纸底 + 蓝图墨线 + 印刷红章
// 约束：动画只由 p 驱动，只用 transform / opacity；所有文字落在安全区内。
import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

export const INK = "#16243A";
export const INK_SOFT = "#40536B";
export const FAINT = "#7C8CA2";
export const BLUE = "#1E4E79";
export const BLUE_SOFT = "#7C9AB5";
export const RED = "#C8452D";
export const PAPER = "#F6F0E5";
export const GREEN = "#3F6B57";
export const SERIF_STACK = '"Songti SC", "SimSun", "STSong", "Noto Serif SC", serif';
export { FONT_STACK, MONO_STACK };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
export const eo = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const eoq = (t: number) => 1 - Math.pow(1 - clamp01(t), 4);
export const eio = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const pop = (t: number) => {
  const x = clamp01(t);
  if (x >= 1) return 1;
  return 1 - Math.pow(2, -9 * x) * Math.cos((x * 9 - 0.6) * Math.PI);
};

/** 纸底：暖色渐变 + 蓝图网格 + 图纸边框 + 角标 + 细纸纹 */
export const Paper: React.FC<{ c1: string; c2: string; accent?: string }> = ({ c1, c2, accent = RED }) => (
  <AbsoluteFill style={{ background: `linear-gradient(152deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: -200,
        top: -160,
        width: 860,
        height: 860,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}12 0%, transparent 68%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: -220,
        bottom: -160,
        width: 820,
        height: 820,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${BLUE}12 0%, transparent 70%)`,
      }}
    />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <div
        key={`v${i}`}
        style={{
          position: "absolute",
          left: 120 + i * 120,
          top: 210,
          width: 1,
          height: 1110,
          background: BLUE,
          opacity: 0.055,
        }}
      />
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div
        key={`h${i}`}
        style={{
          position: "absolute",
          left: 120,
          top: 210 + i * 222,
          width: 840,
          height: 1,
          background: BLUE,
          opacity: 0.055,
        }}
      />
    ))}
    <div
      style={{
        position: "absolute",
        left: 112,
        top: 202,
        width: 856,
        height: 1126,
        border: `1.5px solid ${BLUE}`,
        opacity: 0.32,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 124,
        top: 214,
        width: 832,
        height: 1102,
        border: `1px solid ${BLUE}`,
        opacity: 0.14,
      }}
    />
    {[
      [112, 202],
      [968, 202],
      [112, 1328],
      [968, 1328],
    ].map(([x, y], i) => (
      <React.Fragment key={i}>
        <div style={{ position: "absolute", left: x - 10, top: y, width: 20, height: 1, background: BLUE, opacity: 0.55 }} />
        <div style={{ position: "absolute", left: x, top: y - 10, width: 1, height: 20, background: BLUE, opacity: 0.55 }} />
      </React.Fragment>
    ))}
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(22,36,58,0.03) 0px, rgba(22,36,58,0.03) 1px, transparent 1px, transparent 4px)",
        opacity: 0.5,
      }}
    />
  </AbsoluteFill>
);

/** 场景内容统一放大：纸底不缩放，信息层放大到安全区，手机端更易读 */
export const Stage: React.FC<{ children?: React.ReactNode; scale?: number; originY?: number }> = ({
  children,
  scale = 1.12,
  originY = 800,
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      transform: `scale(${scale})`,
      transformOrigin: `50% ${originY}px`,
    }}
  >
    {children}
  </div>
);

export const Cap: React.FC<{
  text: string;
  x?: number;
  y?: number;
  align?: "left" | "right" | "center";
  color?: string;
  size?: number;
  opacity?: number;
}> = ({ text, x = 150, y = 300, align = "left", color = FAINT, size = 21, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : align === "right" ? undefined : x,
      right: align === "center" ? 0 : align === "right" ? 1080 - x : undefined,
      top: y,
      textAlign: align,
      fontFamily: MONO_STACK,
      fontSize: size,
      letterSpacing: 5,
      color,
      opacity,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

export const Hair: React.FC<{
  x?: number;
  y: number;
  w: number;
  color?: string;
  thickness?: number;
  progress?: number;
  opacity?: number;
}> = ({ x = 150, y, w, color = INK, thickness = 1.5, progress = 1, opacity = 0.35 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: Math.max(0.5, w * clamp01(progress)),
      height: thickness,
      background: color,
      opacity,
    }}
  />
);

/** 图纸卡片：白纸面、左侧强调条、可选虚线框 */
export const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  opacity?: number;
  scale?: number;
  rotate?: number;
  dashed?: boolean;
  accent?: string;
  bg?: string;
  stripe?: boolean;
}> = ({ x, y, w, h, children, opacity = 1, scale = 1, rotate = 0, dashed = false, accent = RED, bg = "rgba(252,249,243,0.94)", stripe = true }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      background: bg,
      border: dashed ? `1.5px dashed ${BLUE}66` : `1px solid ${BLUE}33`,
      borderRadius: 8,
      boxShadow: `0 18px 40px ${INK}14, inset 0 0 0 1px rgba(255,255,255,0.6)`,
      opacity,
      transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${scale})`,
      transformOrigin: "50% 50%",
    }}
  >
    {stripe ? (
      <div style={{ position: "absolute", left: 0, top: 0, width: 4, height: h, background: accent, opacity: 0.6, borderRadius: "8px 0 0 8px" }} />
    ) : null}
    {children}
  </div>
);

export const Chip: React.FC<{
  text: string;
  x: number;
  y: number;
  color?: string;
  bg?: string;
  border?: string;
  size?: number;
  opacity?: number;
  mono?: boolean;
}> = ({ text, x, y, color = INK, bg = "rgba(30,78,121,0.07)", border, size = 19, opacity = 1, mono = true }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%,-50%)",
      padding: `${size * 0.42}px ${size * 0.9}px`,
      borderRadius: 999,
      background: bg,
      border: border ? `1.5px solid ${border}` : "none",
      color,
      fontFamily: mono ? MONO_STACK : FONT_STACK,
      fontSize: size,
      letterSpacing: mono ? 2 : 0,
      fontWeight: mono ? 500 : 700,
      opacity,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

export const Stamp: React.FC<{
  text: string;
  x: number;
  y: number;
  size?: number;
  rotate?: number;
  t?: number;
  color?: string;
  filled?: boolean;
}> = ({ text, x, y, size = 38, rotate = -8, t = 1, color = RED, filled = false }) => {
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
        color: filled ? "#FBF6EC" : color,
        background: filled ? color : "transparent",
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

/** 横向虚线 + 箭头，progress 控制生长 */
export const HArrow: React.FC<{
  x1: number;
  x2: number;
  y: number;
  progress?: number;
  color?: string;
  opacity?: number;
  dashed?: boolean;
}> = ({ x1, x2, y, progress = 1, color = BLUE, opacity = 0.6, dashed = true }) => {
  const len = Math.max(0, (x2 - x1) * clamp01(progress));
  return (
    <div style={{ position: "absolute", left: x1, top: y, width: len, height: 2, opacity }}>
      {dashed ? (
        <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 7px, transparent 7px 14px)` }} />
      ) : (
        <div style={{ position: "absolute", inset: 0, background: color }} />
      )}
      <div
        style={{
          position: "absolute",
          left: Math.max(0, len - 1),
          top: -5,
          width: 0,
          height: 0,
          borderTop: "6px solid transparent",
          borderBottom: "6px solid transparent",
          borderLeft: `9px solid ${color}`,
          opacity: progress > 0.04 ? 1 : 0,
        }}
      />
    </div>
  );
};

export const Check: React.FC<{ x: number; y: number; r?: number; t?: number; color?: string }> = ({
  x,
  y,
  r = 18,
  t = 1,
  color = GREEN,
}) => {
  const draw = eo(t);
  return (
    <svg width={r * 2.4} height={r * 2.4} style={{ position: "absolute", left: x - r * 1.2, top: y - r * 1.2, opacity: clamp01(t * 2) }}>
      <circle cx={r * 1.2} cy={r * 1.2} r={r} fill="none" stroke={color} strokeWidth={3} />
      <path
        d={`M ${r * 0.55} ${r * 1.2} L ${r * 1.02} ${r * 1.72} L ${r * 1.85} ${r * 0.72}`}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={60}
        strokeDashoffset={60 * (1 - draw)}
      />
    </svg>
  );
};
