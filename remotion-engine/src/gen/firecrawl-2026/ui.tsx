// firecrawl-2026 · 纸面网页工坊视觉系统
// 暖纸底 + 墨线 + 朱红标记；所有动画只由 p 驱动，只用 transform / opacity。
import React from "react";
import { AbsoluteFill } from "remotion";

export const FONT = '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
export const MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';
export const SERIF = '"Noto Serif SC","Songti SC","SimSun",serif';
export const INK = "#1B1B22";
export const INK_SOFT = "#4A4A52";
export const FAINT = "#8A8578";
export const BLUE = "#2F4B66";
export const GREEN = "#3F6B57";
export const PAPER = "#F7F2E8";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
export const eo = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const eio = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const pop = (t: number) => {
  const x = clamp01(t);
  if (x >= 1) return 1;
  return 1 - Math.pow(2, -9 * x) * Math.cos((x * 9 - 0.6) * Math.PI);
};

/** 纸底：暖色渐变 + 点阵 + 两条边线 + 细纸纹 */
export const Paper: React.FC<{ c1: string; c2: string; accent?: string; dots?: boolean }> = ({
  c1,
  c2,
  accent = "#C8452D",
  dots = true,
}) => (
  <AbsoluteFill style={{ background: `linear-gradient(154deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: -240,
        top: -220,
        width: 900,
        height: 900,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}10 0%, transparent 68%)`,
      }}
    />
    {dots ? (
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 150,
          width: 900,
          height: 1300,
          backgroundImage: `radial-gradient(${INK}22 1.2px, transparent 1.3px)`,
          backgroundSize: "26px 26px",
          opacity: 0.5,
        }}
      />
    ) : null}
    <div style={{ position: "absolute", left: 96, top: 170, width: 1, height: 1320, background: `${INK}12` }} />
    <div style={{ position: "absolute", left: 984, top: 170, width: 1, height: 1320, background: `${INK}12` }} />
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(27,27,34,0.025) 0px, rgba(27,27,34,0.025) 1px, transparent 1px, transparent 4px)",
        opacity: 0.55,
      }}
    />
  </AbsoluteFill>
);

export const Stage: React.FC<{ children?: React.ReactNode; scale?: number; originY?: number }> = ({
  children,
  scale = 1.05,
  originY = 820,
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

export const Label: React.FC<{
  text: string;
  x?: number;
  y?: number;
  color?: string;
  size?: number;
  align?: "left" | "right" | "center";
  opacity?: number;
  spacing?: number;
  font?: string;
}> = ({ text, x = 140, y = 286, color = INK_SOFT, size = 20, align = "left", opacity = 1, spacing = 4, font = MONO }) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : align === "right" ? undefined : x,
      right: align === "right" ? 1080 - x : align === "center" ? 0 : undefined,
      top: y,
      textAlign: align,
      fontFamily: font,
      fontSize: size,
      letterSpacing: spacing,
      color,
      opacity,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

export const Rule: React.FC<{ x?: number; y: number; w: number; color?: string; progress?: number; opacity?: number; h?: number }> = ({
  x = 140,
  y,
  w,
  color = INK,
  progress = 1,
  opacity = 0.28,
  h = 1.5,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: Math.max(0.5, w * clamp01(progress)), height: h, background: color, opacity }} />
);

/** 浏览器窗口：纸面卡片 + 顶栏 + 三圆点 */
export const Browser: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  url?: string;
  c1?: string;
  c2?: string;
  t?: number;
  dashed?: boolean;
  children?: React.ReactNode;
  accent?: string;
}> = ({ x, y, w, h, url = "example.com/article", c1 = PAPER, c2 = "#FBF7EF", t = 1, dashed = false, children, accent = "#C8452D" }) => {
  const s = 0.96 + 0.04 * pop(t);
  const bar = Math.min(52, h * 0.13);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 14,
        background: `linear-gradient(158deg, ${c2} 0%, ${c1} 100%)`,
        border: dashed ? `2px dashed ${BLUE}66` : `1.5px solid ${BLUE}55`,
        boxShadow: `0 22px 54px ${INK}1F, inset 0 0 0 1px #ffffff88`,
        opacity: clamp01(t * 1.8),
        transform: `translateY(${(1 - pop(t)) * 22}px) scale(${s})`,
        overflow: "hidden",
      }}
    >
      <div style={{ height: bar, background: `${INK}0D`, borderBottom: `1px solid ${INK}14`, display: "flex", alignItems: "center", padding: "0 16px", gap: 8 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 10, height: 10, borderRadius: 50, background: i === 0 ? accent : `${INK}22` }} />
        ))}
        <div
          style={{
            marginLeft: 10,
            flex: 1,
            height: bar * 0.48,
            borderRadius: 999,
            background: "#fff9",
            border: `1px solid ${INK}14`,
            fontFamily: MONO,
            fontSize: Math.min(16, bar * 0.32),
            color: FAINT,
            display: "flex",
            alignItems: "center",
            padding: "0 12px",
            letterSpacing: 0.5,
          }}
        >
          {url}
        </div>
      </div>
      <div style={{ position: "relative", height: h - bar }}>{children}</div>
    </div>
  );
};

/** 灰色占位行 */
export const TextLine: React.FC<{ x: number; y: number; w: number; h?: number; color?: string; opacity?: number; t?: number }> = ({
  x,
  y,
  w,
  h = 9,
  color = INK,
  opacity = 0.22,
  t = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: Math.max(0, w * clamp01(t)),
      height: h,
      borderRadius: h / 2,
      background: color,
      opacity,
    }}
  />
);

export const Chip: React.FC<{
  text: string;
  x: number;
  y: number;
  w?: number;
  color?: string;
  bg?: string;
  border?: string;
  size?: number;
  mono?: boolean;
  opacity?: number;
  rotate?: number;
  t?: number;
}> = ({ text, x, y, w, color = INK, bg = "#ffffffB8", border, size = 18, mono = true, opacity = 1, rotate = 0, t = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      transform: `rotate(${rotate}deg) scale(${0.9 + 0.1 * pop(t)})`,
      transformOrigin: "50% 50%",
      padding: `${size * 0.36}px ${size * 0.7}px`,
      borderRadius: 7,
      background: bg,
      border: border ? `1.2px solid ${border}` : "none",
      color,
      fontFamily: mono ? MONO : FONT,
      fontSize: size,
      fontWeight: mono ? 500 : 700,
      letterSpacing: mono ? 1.2 : 0,
      opacity: clamp01(t * 1.6) * opacity,
      whiteSpace: "nowrap",
      textAlign: "center",
      boxSizing: "border-box",
    }}
  >
    {text}
  </div>
);

/** 手绘箭头（水平或垂直） */
export const Arrow: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress?: number;
  color?: string;
  width?: number;
  opacity?: number;
  dashed?: boolean;
}> = ({ x1, y1, x2, y2, progress = 1, color = BLUE, width = 2.5, opacity = 0.7, dashed = false }) => {
  const t = clamp01(progress);
  const x = x1 + (x2 - x1) * t;
  const y = y1 + (y2 - y1) * t;
  const len = Math.hypot(x - x1, y - y1);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x1,
          top: y1,
          width: len,
          height: width,
          background: dashed ? `repeating-linear-gradient(90deg, ${color} 0 8px, transparent 8px 15px)` : color,
          transformOrigin: "0 50%",
          transform: `rotate(${ang}deg)`,
          opacity,
          borderRadius: width,
        }}
      />
      {t > 0.06 ? (
        <div
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: 0,
            height: 0,
            borderTop: `${width * 3.4}px solid transparent`,
            borderBottom: `${width * 3.4}px solid transparent`,
            borderLeft: `${width * 4.6}px solid ${color}`,
            transform: `translate(-30%, -50%) rotate(${ang}deg)`,
            transformOrigin: "0 50%",
            opacity,
          }}
        />
      ) : null}
    </>
  );
};

/** 小圆点 */
export const Dot: React.FC<{ x: number; y: number; r?: number; color?: string; opacity?: number; glow?: boolean }> = ({
  x,
  y,
  r = 6,
  color = "#C8452D",
  opacity = 1,
  glow = false,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      background: color,
      opacity,
      boxShadow: glow ? `0 0 0 ${r * 1.6}px ${color}22` : undefined,
    }}
  />
);

/** 勾选 */
export const Check: React.FC<{ x: number; y: number; size?: number; t?: number; color?: string }> = ({
  x,
  y,
  size = 26,
  t = 1,
  color = GREEN,
}) => {
  const d = eo(t);
  return (
    <svg width={size * 1.6} height={size * 1.6} style={{ position: "absolute", left: x - size * 0.8, top: y - size * 0.8, opacity: clamp01(t * 1.8) }}>
      <path
        d={`M ${size * 0.25} ${size * 0.85} L ${size * 0.68} ${size * 1.25} L ${size * 1.38} ${size * 0.42}`}
        fill="none"
        stroke={color}
        strokeWidth={size * 0.16}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={120}
        strokeDashoffset={120 * (1 - d)}
      />
    </svg>
  );
};

/** 文件夹/堆叠卡片 */
export const FileCard: React.FC<{ x: number; y: number; i: number; text?: string; t?: number; color?: string }> = ({
  x,
  y,
  i,
  text = ".md",
  t = 1,
  color = "#FBF7EF",
}) => (
  <div
    style={{
      position: "absolute",
      left: x + (i % 3) * 5,
      top: y,
      width: 210,
      height: 68,
      borderRadius: 7,
      background: color,
      border: `1px solid ${INK}22`,
      boxShadow: `0 8px 18px ${INK}14`,
      transform: `translateY(${(1 - pop(t)) * 26}px) rotate(${((i % 5) - 2) * 0.7}deg)`,
      opacity: clamp01(t * 1.4),
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "0 14px",
      boxSizing: "border-box",
    }}
  >
    <div style={{ width: 26, height: 32, border: `1.4px solid ${BLUE}77`, borderRadius: 3, position: "relative" }}>
      <div style={{ position: "absolute", right: -1, top: -1, width: 8, height: 8, background: PAPER, borderLeft: `1.4px solid ${BLUE}77`, borderBottom: `1.4px solid ${BLUE}77` }} />
    </div>
    <div style={{ fontFamily: MONO, fontSize: 15, color: INK_SOFT, letterSpacing: 1 }}>{text}</div>
  </div>
);
