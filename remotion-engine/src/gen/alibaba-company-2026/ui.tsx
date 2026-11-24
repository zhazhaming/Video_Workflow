// alibaba-company-2026 · 纸面编辑式数据叙事视觉系统（竖屏 1080×1920）
// 米色点阵纸 + 深墨字 + 朱红强调 + 蓝铅笔批注；动画只由 p 驱动，全部确定性。
import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

export const INK = "#172337";
export const INK_SOFT = "#41536A";
export const FAINT = "#7D8B9C";
export const BLUE = "#315C7C";
export const BLUE_SOFT = "#7F9DB2";
export const RED = "#C8452D";
export const GREEN = "#3F6B57";
export const PAPER = "#F7F0E4";
export const SERIF_STACK = '"Songti SC", "SimSun", "STSong", "Noto Serif SC", serif';
export { FONT_STACK, MONO_STACK };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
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
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 纸底：暖纸渐变 + 点阵网格 + 裁切线 + 细纸纹 */
export const Paper: React.FC<{ c1: string; c2: string; accent?: string }> = ({ c1, c2, accent = RED }) => (
  <AbsoluteFill style={{ background: `linear-gradient(152deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: -260,
        top: -220,
        width: 920,
        height: 920,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}12 0%, transparent 68%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: -260,
        bottom: -240,
        width: 900,
        height: 900,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${BLUE}14 0%, transparent 70%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 118,
        top: 224,
        width: 844,
        height: 1110,
        backgroundImage: `radial-gradient(circle, ${INK}20 1.25px, transparent 1.35px)`,
        backgroundSize: "26px 26px",
        opacity: 0.55,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 112,
        top: 218,
        width: 856,
        height: 1122,
        border: `1.4px solid ${BLUE}`,
        opacity: 0.28,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 126,
        top: 232,
        width: 828,
        height: 1094,
        border: `1px solid ${BLUE}`,
        opacity: 0.12,
      }}
    />
    {[
      [112, 218],
      [968, 218],
      [112, 1340],
      [968, 1340],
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

export const Cap: React.FC<{
  text: string;
  x?: number;
  y?: number;
  align?: "left" | "right" | "center";
  color?: string;
  size?: number;
  opacity?: number;
  weight?: number;
}> = ({ text, x = 188, y = 300, align = "left", color = FAINT, size = 20, opacity = 1, weight = 500 }) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : align === "right" ? undefined : x,
      right: align === "center" ? 0 : align === "right" ? 1080 - x : undefined,
      top: y,
      textAlign: align,
      fontFamily: MONO_STACK,
      fontSize: size,
      letterSpacing: 4,
      fontWeight: weight,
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
}> = ({ x = 188, y, w, color = INK, thickness = 1.5, progress = 1, opacity = 0.35 }) => (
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
}> = ({ x, y, w, h, children, opacity = 1, scale = 1, rotate = 0, dashed = false, accent = RED, bg = "rgba(253,250,244,0.93)", stripe = true }) => (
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
      <div style={{ position: "absolute", left: 0, top: 0, width: 4, height: h, background: accent, opacity: 0.62, borderRadius: "8px 0 0 8px" }} />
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
  rotate?: number;
}> = ({ text, x, y, color = INK, bg = "rgba(49,92,124,0.07)", border, size = 19, opacity = 1, mono = true, rotate = 0 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-50%,-50%) rotate(${rotate}deg)`,
      padding: `${size * 0.42}px ${size * 0.9}px`,
      borderRadius: 999,
      background: bg,
      border: border ? `1.5px solid ${border}` : "none",
      color,
      fontFamily: mono ? MONO_STACK : FONT_STACK,
      fontSize: size,
      letterSpacing: mono ? 1.5 : 0,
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
}> = ({ text, x, y, size = 38, rotate = -7, t = 1, color = RED, filled = false }) => {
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
        background: filled ? color : "rgba(253,250,244,0.55)",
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
  thickness?: number;
}> = ({ x1, x2, y, progress = 1, color = BLUE, opacity = 0.6, dashed = true, thickness = 2 }) => {
  const len = Math.max(0, (x2 - x1) * clamp01(progress));
  return (
    <div style={{ position: "absolute", left: x1, top: y, width: len, height: thickness, opacity }}>
      {dashed ? (
        <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 7px, transparent 7px 14px)` }} />
      ) : (
        <div style={{ position: "absolute", inset: 0, background: color }} />
      )}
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

/** 铅笔下划线：两段轻微抖动的线，模拟手绘 */
export const PencilUnderline: React.FC<{ x: number; y: number; w: number; t?: number; color?: string }> = ({
  x,
  y,
  w,
  t = 1,
  color = RED,
}) => (
  <svg width={w + 20} height={24} style={{ position: "absolute", left: x - 8, top: y - 8, overflow: "visible" }}>
    <path
      d={`M 8 ${12} C ${w * 0.2} ${8}, ${w * 0.55} ${15}, ${w + 8} ${10}`}
      fill="none"
      stroke={color}
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeDasharray={w}
      strokeDashoffset={w * (1 - eo(t))}
      opacity={0.82}
    />
    <path
      d={`M 14 ${17} C ${w * 0.35} ${14}, ${w * 0.7} ${19}, ${w + 2} ${16}`}
      fill="none"
      stroke={color}
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeDasharray={w}
      strokeDashoffset={w * (1 - eo(t))}
      opacity={0.38}
    />
  </svg>
);

/** 小图钉/圆点 */
export const Dot: React.FC<{ x: number; y: number; r?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  r = 5,
  color = RED,
  opacity = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      background: color,
      opacity,
    }}
  />
);
