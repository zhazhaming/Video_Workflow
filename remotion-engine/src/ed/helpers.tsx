// 编辑风共用画面组件：图片、颗粒、细线、裁切标记、遮罩标题、元数据。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ED, clamp01, easeOutExpo, seg } from "./theme";

export const W = 1080;
export const H = 1920;
export const SAFE = { x: 72, y: 150, w: 936, h: 1620 };

/** 镜头内进度：0→1。 */
export const shotProgress = (frame: number, start: number, duration: number) =>
  clamp01((frame - start) / Math.max(1, duration));

export const fsec = (sec: number) => Math.round(sec * 30);

const NOISE_SVG = (() => {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>" +
    "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/>" +
    "<feColorMatrix type='saturate' values='0'/></filter>" +
    "<rect width='240' height='240' filter='url(%23n)' opacity='0.55'/></svg>";
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
})();

export const Grain: React.FC<{ frame: number; opacity?: number; blend?: "overlay" | "screen" | "soft-light" }> = ({
  frame,
  opacity = 0.10,
  blend = "overlay",
}) => (
  <AbsoluteFill
    style={{
      backgroundImage: NOISE_SVG,
      backgroundSize: "240px 240px",
      backgroundPosition: `${(frame * 17) % 240}px ${(frame * 29) % 240}px`,
      opacity,
      mixBlendMode: blend,
      pointerEvents: "none",
    }}
  />
);

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(120% 90% at 50% 45%, transparent 40%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

export const EdImage: React.FC<{
  src?: string;
  filter?: string;
  opacity?: number;
  style?: React.CSSProperties;
  position?: string;
}> = ({ src, filter, opacity = 1, style, position = "50% 50%" }) => {
  if (!src) return null;
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: position,
        filter,
        opacity,
        ...style,
      }}
    />
  );
};

export const Stage: React.FC<{
  bg: string;
  children: React.ReactNode;
  grain?: number;
  frame?: number;
  vignette?: number;
}> = ({ bg, children, grain = 0.1, frame = 0, vignette = 0.5 }) => (
  <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
    {children}
    <Vignette strength={vignette} />
    <Grain frame={frame} opacity={grain} />
  </AbsoluteFill>
);

export const Hairline: React.FC<{
  width?: number | string;
  color?: string;
  thickness?: number;
  style?: React.CSSProperties;
}> = ({ width = "100%", color = ED.lineDark, thickness = 1, style }) => (
  <div style={{ width, height: thickness, background: color, ...style }} />
);

export const Meta: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = ED.mutedDark, size = 22, style }) => (
  <div
    style={{
      fontFamily: ED.sans,
      fontSize: size,
      letterSpacing: "0.22em",
      textTransform: "uppercase",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

export const CropMarks: React.FC<{
  color?: string;
  inset?: number;
  arm?: number;
  thickness?: number;
  opacity?: number;
}> = ({ color = "rgba(255,255,255,0.5)", inset = 46, arm = 26, thickness = 1.5, opacity = 1 }) => {
  const common: React.CSSProperties = { position: "absolute", background: color, opacity };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* 左上 */}
      <div style={{ ...common, left: inset, top: inset, width: arm, height: thickness }} />
      <div style={{ ...common, left: inset, top: inset, width: thickness, height: arm }} />
      {/* 右上 */}
      <div style={{ ...common, right: inset, top: inset, width: arm, height: thickness }} />
      <div style={{ ...common, right: inset, top: inset, width: thickness, height: arm }} />
      {/* 左下 */}
      <div style={{ ...common, left: inset, bottom: inset, width: arm, height: thickness }} />
      <div style={{ ...common, left: inset, bottom: inset, width: thickness, height: arm }} />
      {/* 右下 */}
      <div style={{ ...common, right: inset, bottom: inset, width: arm, height: thickness }} />
      <div style={{ ...common, right: inset, bottom: inset, width: thickness, height: arm }} />
    </AbsoluteFill>
  );
};

/** 大标题逐行从遮罩里升起；每行可单独设置字号/颜色/字距。 */
export const MaskLines: React.FC<{
  lines: string[];
  frame: number;
  startAt?: number;
  stagger?: number;
  duration?: number;
  size?: number;
  lineHeight?: number;
  color?: string;
  font?: string;
  weight?: number;
  letterSpacing?: number | string;
  align?: "left" | "center" | "right";
  style?: React.CSSProperties;
}> = ({
  lines,
  frame,
  startAt = 0,
  stagger = 6,
  duration = 25,
  size = 128,
  lineHeight = 1.02,
  color = ED.white,
  font = ED.serif,
  weight = 500,
  letterSpacing = "-0.02em",
  align = "left",
  style,
}) => (
  <div style={{ textAlign: align, ...style }}>
    {lines.map((line, i) => {
      const p = easeOutExpo(seg(frame - startAt - i * stagger, 0, duration));
      return (
        <div key={i} style={{ overflow: "hidden", lineHeight }}>
          <div
            style={{
              transform: `translateY(${(1 - p) * 112}%)`,
              fontFamily: font,
              fontWeight: weight,
              fontSize: size,
              letterSpacing,
              color,
              whiteSpace: "pre-wrap",
            }}
          >
            {line}
          </div>
        </div>
      );
    })}
  </div>
);

/** 数字 / 英文可单独指定字距，排版更像杂志刊头。 */
export const EdDisplay: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  font?: string;
  weight?: number;
  letterSpacing?: number | string;
  italic?: boolean;
  style?: React.CSSProperties;
}> = ({
  children,
  size = 120,
  color = ED.white,
  font = ED.serif,
  weight = 500,
  letterSpacing = "-0.03em",
  italic = false,
  style,
}) => (
  <div
    style={{
      fontFamily: font,
      fontWeight: weight,
      fontSize: size,
      letterSpacing,
      fontStyle: italic ? "italic" : "normal",
      lineHeight: 0.94,
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** 横向细线 + 左侧强调段，编辑版式常用的“规则线”。 */
export const Rule: React.FC<{
  frame: number;
  startAt?: number;
  duration?: number;
  color?: string;
  accent?: string;
  accentWidth?: number;
  style?: React.CSSProperties;
}> = ({ frame, startAt = 0, duration = 28, color = ED.lineDark, accent = ED.red, accentWidth = 82, style }) => {
  const w = easeOutExpo(seg(frame - startAt, 0, duration));
  return (
    <div style={{ width: "100%", ...style }}>
      <Hairline color={color} />
      <div style={{ height: 3, width: `${w * 100}%`, background: accent, maxWidth: accentWidth, marginTop: -2 }} />
    </div>
  );
};

export const PageNo: React.FC<{ n: string; color?: string; style?: React.CSSProperties }> = ({
  n,
  color = "rgba(255,255,255,0.62)",
  style,
}) => (
  <div
    style={{
      fontFamily: ED.mono,
      fontSize: 20,
      letterSpacing: "0.18em",
      color,
      ...style,
    }}
  >
    {n}
  </div>
);
