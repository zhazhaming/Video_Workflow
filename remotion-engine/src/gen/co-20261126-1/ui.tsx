// co-20261126-1 · 大疆 · 纸面工程制图视觉系统
// 设计语言：米白工程纸 + 墨色线稿 + 朱红强调 + 蓝铅笔批注。
// 一切动画由 p（镜内进度 0~1）驱动，全部确定性（禁止 Math.random / Date.now）。
import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

export const INK = "#16181D";
export const INK_SOFT = "#454B57";
export const FAINT = "#8A8F9B";
export const RED = "#B2382A";
export const BLUE = "#2C5578";
export const BLUE_SOFT = "#7C99B0";
export const GREEN = "#3E6653";
export const PAPER = "#F8F3E8";
export const SERIF = '"Songti SC","SimSun","STSong","Noto Serif SC",serif';
export { FONT_STACK, MONO_STACK };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
export const eo = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const eoq = (t: number) => 1 - Math.pow(1 - clamp01(t), 4);
export const eio = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** 阻尼回弹：数值从 0 弹到 1，用于印章/落点 */
export const pop = (t: number) => {
  const x = clamp01(t);
  if (x >= 1) return 1;
  return 1 - Math.pow(2, -9 * x) * Math.cos((x * 9 - 0.6) * Math.PI);
};
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 纸底：暖纸渐变 + 点阵 + 双描边裁切框 + 纸纹 + 四角裁切线 */
export const Paper: React.FC<{ c1: string; c2: string; accent?: string; bleed?: number }> = ({
  c1,
  c2,
  accent = RED,
}) => (
  <AbsoluteFill style={{ background: `linear-gradient(152deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute", left: -240, top: -200, width: 900, height: 900, borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}10 0%, transparent 68%)`,
      }}
    />
    <div
      style={{
        position: "absolute", right: -250, bottom: -230, width: 880, height: 880, borderRadius: "50%",
        background: `radial-gradient(circle, ${BLUE}12 0%, transparent 70%)`,
      }}
    />
    <div
      style={{
        position: "absolute", left: 118, top: 224, width: 844, height: 1110,
        backgroundImage: `radial-gradient(circle, ${INK}1A 1.2px, transparent 1.3px)`,
        backgroundSize: "26px 26px", opacity: 0.5,
      }}
    />
    <div style={{ position: "absolute", left: 112, top: 218, width: 856, height: 1122, border: `1.4px solid ${BLUE}`, opacity: 0.24 }} />
    <div style={{ position: "absolute", left: 126, top: 232, width: 828, height: 1094, border: `1px solid ${BLUE}`, opacity: 0.1 }} />
    {([[112, 218], [968, 218], [112, 1340], [968, 1340]] as [number, number][]).map(([x, y], i) => (
      <React.Fragment key={i}>
        <div style={{ position: "absolute", left: x - 13, top: y, width: 26, height: 1, background: BLUE, opacity: 0.5 }} />
        <div style={{ position: "absolute", left: x, top: y - 13, width: 1, height: 26, background: BLUE, opacity: 0.5 }} />
      </React.Fragment>
    ))}
    <div
      style={{
        position: "absolute", inset: 0,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(22,24,29,0.026) 0px, rgba(22,24,29,0.026) 1px, transparent 1px, transparent 4px)",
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
  spacing?: number;
}> = ({ text, x = 188, y = 296, align = "left", color = FAINT, size = 19, opacity = 1, spacing = 4 }) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : align === "right" ? undefined : x,
      right: align === "center" ? 0 : align === "right" ? 1080 - x : undefined,
      top: y, textAlign: align, fontFamily: MONO_STACK, fontSize: size, letterSpacing: spacing,
      fontWeight: 500, color, opacity, whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

export const Hair: React.FC<{
  x?: number; y: number; w: number; color?: string; thickness?: number; progress?: number; opacity?: number;
}> = ({ x = 188, y, w, color = INK, thickness = 1.5, progress = 1, opacity = 0.35 }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: Math.max(0.5, w * clamp01(progress)),
      height: thickness, background: color, opacity,
    }}
  />
);

/** 竖向刻度尺：tick 数量 + 生长进度（工程图语气） */
export const Ruler: React.FC<{
  x: number; y: number; h: number; ticks?: number; progress?: number; color?: string; label?: string;
}> = ({ x, y, h, ticks = 20, progress = 1, color = BLUE, label }) => (
  <>
    <div style={{ position: "absolute", left: x, top: y, width: 1.5, height: h * clamp01(progress), background: color, opacity: 0.55 }} />
    {Array.from({ length: ticks + 1 }, (_, i) => {
      const t = i / ticks;
      const vis = t <= clamp01(progress) + 0.001;
      const long = i % 5 === 0;
      return (
        <div
          key={i}
          style={{
            position: "absolute", left: x, top: y + t * h, width: long ? 16 : 8, height: 1.4,
            background: color, opacity: vis ? (long ? 0.75 : 0.4) : 0,
          }}
        />
      );
    })}
    {label ? (
      <div
        style={{
          position: "absolute", left: x - 6, top: y - 30, fontFamily: MONO_STACK, fontSize: 13,
          letterSpacing: 2, color, opacity: 0.6, transform: "rotate(-90deg)", transformOrigin: "left top",
        }}
      >
        {label}
      </div>
    ) : null}
  </>
);

export const Stamp: React.FC<{
  text: string; x: number; y: number; size?: number; rotate?: number; t?: number;
  color?: string; filled?: boolean;
}> = ({ text, x, y, size = 36, rotate = -7, t = 1, color = RED, filled = false }) => {
  const s = 1.45 - 0.45 * pop(t);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y,
        transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${s})`,
        opacity: clamp01(t * 2.4), border: `3.5px solid ${color}`, color: filled ? "#FBF6EC" : color,
        background: filled ? color : "rgba(253,250,244,0.5)", borderRadius: 6,
        padding: `${size * 0.12}px ${size * 0.28}px`, fontFamily: SERIF, fontSize: size,
        fontWeight: 700, letterSpacing: 4, lineHeight: 1.1, whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

/** 铅笔下划线：两段抖动曲线，模拟手绘强调 */
export const PencilUnderline: React.FC<{ x: number; y: number; w: number; t?: number; color?: string }> = ({
  x, y, w, t = 1, color = RED,
}) => (
  <svg width={w + 20} height={24} style={{ position: "absolute", left: x - 8, top: y - 8, overflow: "visible" }}>
    <path
      d={`M 8 12 C ${w * 0.2} 8, ${w * 0.55} 15, ${w + 8} 10`}
      fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round"
      strokeDasharray={w} strokeDashoffset={w * (1 - eo(t))} opacity={0.8}
    />
    <path
      d={`M 14 17 C ${w * 0.35} 14, ${w * 0.7} 19, ${w + 2} 16`}
      fill="none" stroke={color} strokeWidth={1.3} strokeLinecap="round"
      strokeDasharray={w} strokeDashoffset={w * (1 - eo(t))} opacity={0.36}
    />
  </svg>
);

/** 铅笔箭头（可任意方向），progress 控制生长 */
export const PArrow: React.FC<{
  x1: number; y1: number; x2: number; y2: number; progress?: number; color?: string; opacity?: number; dashed?: boolean;
}> = ({ x1, y1, x2, y2, progress = 1, color = BLUE, opacity = 0.6, dashed = true }) => {
  const t = clamp01(progress);
  const ex = x1 + (x2 - x1) * t;
  const ey = y1 + (y2 - y1) * t;
  const ang = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity, overflow: "visible" }}>
        <line
          x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={2.2}
          strokeDasharray={dashed ? "8 7" : undefined} strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: "absolute", left: ex, top: ey, width: 0, height: 0,
          borderTop: "7px solid transparent", borderBottom: "7px solid transparent",
          borderLeft: `11px solid ${color}`, transform: `translate(-2px,-7px) rotate(${ang}deg)`,
          transformOrigin: "0 50%", opacity: t > 0.05 ? 1 : 0,
        }}
      />
    </>
  );
};

/** 4 角锁定框：工程图「定位」语气，用于强调某一块区域 */
export const Bracket: React.FC<{
  x: number; y: number; w: number; h: number; t?: number; color?: string; corner?: number;
}> = ({ x, y, w, h, t = 1, color = RED, corner = 20 }) => {
  const e = eo(t);
  const c = corner;
  const arms: [number, number, number, number][] = [
    [x, y, c, 0], [x, y, 0, c],
    [x + w, y, -c, 0], [x + w, y, 0, c],
    [x, y + h, c, 0], [x, y + h, 0, -c],
    [x + w, y + h, -c, 0], [x + w, y + h, 0, -c],
  ];
  return (
    <>
      {arms.map(([ax, ay, dx, dy], i) => (
        <div
          key={i}
          style={{
            position: "absolute", left: dx < 0 ? ax + dx : ax, top: dy < 0 ? ay + dy : ay,
            width: Math.max(1, Math.abs(dx) || 2) * e, height: Math.max(1, Math.abs(dy) || 2) * e,
            background: color, opacity: 0.85,
          }}
        />
      ))}
    </>
  );
};

/** 数值计数：从 0 数到 target，带缓出 */
export const Count: React.FC<{
  target: number; t: number; decimals?: number; suffix?: string; size?: number; color?: string; weight?: number;
}> = ({ target, t, decimals = 0, suffix = "", size = 64, color = INK, weight = 900 }) => {
  const v = target * eoq(t);
  const txt = decimals > 0 ? v.toFixed(decimals) : fmt(v);
  return (
    <span style={{ fontFamily: MONO_STACK, fontSize: size, fontWeight: weight, color, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>
      {txt}
      {suffix}
    </span>
  );
};
