// ui-dark.tsx · 深色报告风共享原语（动效版）
// 动效：背景光斑漂移 + 网格缓移 + 进度条填充 + 数字弹性滚动 + 卡片 3D 入场 +
// 引用打字机 + 结论条生长。全部由 p 驱动，确定性。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

export const BG0 = "#FDFCF8";
export const BG1 = "#F2ECDF";
export const PANEL = "rgba(255,255,255,0.94)";
export const YELLOW = "#C8452D";
export const WHITE = "#15120E";
export const MUTED = "rgba(21,18,14,0.58)";
export const FAINT = "rgba(21,18,14,0.30)";
export const LINE = "rgba(21,18,14,0.10)";
export const CARD = "#FFFFFF";
export const CARD_INK = "#15120E";
export const CARD_SUB = "rgba(21,18,14,0.55)";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const backOut = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
};
export const win = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/** 按台词行同步：返回第 i 句出现后的 0~1 进度。 */
export const lineT = (p: number, lines: { start: number; dur: number }[] | undefined, dur = 0) => {
  const total = Math.max(dur, ...(lines ?? []).map((l) => l.start + l.dur), 1) + 0.4;
  return (i: number, span = 0.28) => {
    const line = lines?.[i];
    // 越界台词不能回落到 0，否则不存在的组件会在镜头开头抢跑。
    if (!line) return 0;
    const st = Math.max(0, line.start);
    return win(p, st / total, (st + total * span) / total);
  };
};

/** 背景：炭黑渐变 + 三团漂移光斑 + 缓移网格 + 顶部黄线。 */
export const Bg: React.FC<{ c1: string; c2: string; tint?: number }> = ({ c1, c2, tint = 0.14 }) => {
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 20% 14%, rgba(200,69,45,0.07) 0%, rgba(200,69,45,0) 44%), radial-gradient(circle at 84% 70%, rgba(120,140,255,0.05) 0%, rgba(120,140,255,0) 46%)",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${LINE} 1px, transparent 1px),linear-gradient(90deg, ${LINE} 1px, transparent 1px)`,
          backgroundSize: "90px 90px",
          opacity: tint,
        }}
      />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 5, background: YELLOW, opacity: 0.9 }} />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 180px rgba(21,18,14,0.10)" }} />
    </AbsoluteFill>
  );
};

/** 左上 HUD：徽标 + 名称 + 5 段进度（逐段填充）。 */
export const Hud: React.FC<{ no: number; total: number; name: string; t: number; lit?: number }> = ({ no, total, name, t, lit }) => {
  const active = lit == null ? no : lit;
  const e = backOut(clamp01(t * 1.4));
  return (
    <div
      style={{
        position: "absolute", left: 72, top: 168, display: "flex", alignItems: "center", gap: 18,
        opacity: clamp01(t * 2), transform: `translateX(${(1 - e) * -26}px)`,
      }}
    >
      <div style={{ background: YELLOW, color: "#FFF9F2", fontFamily: FONT_STACK, fontWeight: 900, fontSize: 34, letterSpacing: 1, padding: "4px 16px", borderRadius: 8, boxShadow: "0 0 28px rgba(245,194,75,0.25)" }}>
        No.{no}
      </div>
      <div style={{ fontFamily: FONT_STACK, fontWeight: 900, fontSize: 40, color: WHITE, letterSpacing: 1.5 }}>{name}</div>
      <div style={{ display: "flex", gap: 7, marginLeft: 10 }}>
        {Array.from({ length: total }, (_, i) => {
          const on = i < active;
          const k = on ? win(t, 0.1 + i * 0.06, 0.3 + i * 0.06) : 0;
          return (
            <div key={i} style={{ width: 22, height: 12, borderRadius: 3, background: "rgba(245,241,232,0.16)", overflow: "hidden" }}>
              <div style={{ width: "100%", height: "100%", background: YELLOW, transform: `scaleX(${on ? easeOut(k) : 0})`, transformOrigin: "left" }} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 大数字：弹性滚动 + 下划线生长。 */
export const Big: React.FC<{ value: number; label: string; p: number; size?: number; color?: string; x?: number; y?: number; align?: "left" | "right" }> = ({ value, label, p, size = 150, color = YELLOW, x = 72, y = 330, align = "left" }) => {
  const e = easeOutExpo(win(p, 0.01, 0.2));
  const n = Math.round(value * e);
  const pop = 0.94 + 0.06 * easeOut(win(p, 0.01, 0.16));
  return (
    <div style={{ position: "absolute", left: x, top: y, textAlign: align, width: 936, transform: `scale(${pop})`, transformOrigin: align === "right" ? "right top" : "left top" }}>
      <div style={{ fontFamily: MONO_STACK, fontSize: size, fontWeight: 900, lineHeight: 1, letterSpacing: -2, color, textShadow: "0 0 30px rgba(200,69,45,0.10)" }}>
        {n.toLocaleString("en-US")}
      </div>
      <div style={{ width: 120, height: 5, background: color, marginTop: 14, transform: `scaleX(${easeOut(win(p, 0.05, 0.3))})`, transformOrigin: "left", borderRadius: 3 }} />
      <div style={{ fontFamily: FONT_STACK, fontSize: 30, color: MUTED, marginTop: 12, letterSpacing: 2 }}>{label}</div>
    </div>
  );
};

/** 面板：轻微 3D 翻起 + 顶部描边生长。 */
export const Panel: React.FC<{ x: number; y: number; w: number; h: number; label?: string; t: number; children?: React.ReactNode }> = ({ x, y, w, h, label, t, children }) => {
  const e = easeOut(t);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, height: h,
        background: `linear-gradient(160deg, rgba(255,255,255,0.98), rgba(250,247,240,0.98))`,
        border: `1.5px solid rgba(21,18,14,0.14)`, borderRadius: 14,
        opacity: clamp01(t * 1.8),
        transform: `perspective(1200px) rotateX(${(1 - e) * 7}deg) translateY(${(1 - e) * 26}px)`,
        boxShadow: "0 26px 70px rgba(21,18,14,0.12), inset 0 1px 0 rgba(255,255,255,0.9)",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, height: 2, width: "100%", background: `linear-gradient(90deg, ${YELLOW}, rgba(245,194,75,0))`, transform: `scaleX(${easeOut(win(t, 0.1, 0.6))})`, transformOrigin: "left" }} />
      {label ? (
        <div style={{ position: "absolute", left: -2, top: -2, background: "rgba(245,194,75,0.12)", borderLeft: `6px solid ${YELLOW}`, padding: "8px 16px", color: WHITE, fontSize: 24, fontWeight: 800, letterSpacing: 1 }}>
          {label}
        </div>
      ) : null}
      {children}
    </div>
  );
};

/** 引用卡：英文打字机 + 中文翻译淡入 + 高亮下划线生长。 */
export const Quote: React.FC<{ en: string; zh: string; t: number; y?: number }> = ({ en, zh, t, y = 540 }) => {
  const type = clamp01((t - 0.15) / 0.45);
  const chars = Math.floor(en.length * type);
  const zhT = win(t, 0.55, 0.85);
  return (
    <Panel x={72} y={y} w={936} h={400} label="README" t={t}>
      <div style={{ position: "absolute", left: 40, right: 40, top: 96, fontFamily: MONO_STACK, fontSize: 48, lineHeight: 1.35, color: WHITE, fontWeight: 700 }}>
        {en.slice(0, chars)}
        <span style={{ opacity: type < 1 && Math.floor(t * 40) % 2 === 0 ? 0.9 : 0, color: YELLOW }}>▌</span>
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, bottom: 52, opacity: zhT, transform: `translateY(${(1 - easeOut(zhT)) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 38, lineHeight: 1.4, color: YELLOW, fontWeight: 800 }}>{zh}</div>
        <div style={{ height: 4, width: 160, background: YELLOW, marginTop: 10, transform: `scaleX(${easeOut(zhT)})`, transformOrigin: "left", borderRadius: 2 }} />
      </div>
    </Panel>
  );
};

/** 来源行。 */
export const Source: React.FC<{ text: string; t: number; y?: number }> = ({ text, t, y = 1272 }) => (
  <div style={{ position: "absolute", left: 72, right: 72, top: y, textAlign: "center", fontFamily: FONT_STACK, fontSize: 21, lineHeight: 1.4, color: "rgba(21,18,14,0.38)", opacity: win(t, 0.45, 0.75) }}>
    {text}
  </div>
);

/** 底部结论条。 */
export const Take: React.FC<{ text: string; t: number; y?: number }> = ({ text, t, y = 1100 }) => {
  const k = easeOut(win(t, 0.06, 0.24));
  return (
    <div style={{ position: "absolute", left: 72, top: y, width: 936, opacity: clamp01(t * 2), transform: `translateX(${(1 - k) * -18}px)` }}>
      <div style={{ position: "absolute", left: 0, top: 4, width: 8, height: 46, background: YELLOW, transform: `scaleY(${k})`, transformOrigin: "top" }} />
      <div style={{ paddingLeft: 28, fontFamily: FONT_STACK, fontSize: 40, fontWeight: 900, color: WHITE, letterSpacing: 1 }}>{text}</div>
    </div>
  );
};

/** 小标签组：逐个弹入。 */
export const Chips: React.FC<{ items: string[]; t: number; y?: number; x?: number }> = ({ items, t, y = 980, x = 72 }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", gap: 16 }}>
    {items.map((s, i) => {
      const k = win(t, 0.1 + i * 0.09, 0.22 + i * 0.09);
      const e = backOut(k);
      return (
        <div key={s} style={{ padding: "14px 26px", border: `2px solid ${YELLOW}`, borderRadius: 10, color: YELLOW, background: "rgba(245,194,75,0.06)", fontFamily: FONT_STACK, fontSize: 32, fontWeight: 800, opacity: clamp01(k * 2), transform: `scale(${0.86 + 0.14 * e})` }}>
          {s}
        </div>
      );
    })}
  </div>
);

/**
 * 真实截图卡：浏览器标题栏 + 网页截图（cover 裁切 + 缓慢推镜）。
 * 用于把真实页面证据铺满画面中带，替代手绘 mock。
 */
export const Shot: React.FC<{
  src: string;
  t: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  url?: string;
  pos?: string;
  zoom?: number;
  radius?: number;
  bar?: boolean;
}> = ({ src, t, x = 72, y = 470, w = 936, h = 560, url, pos = "50% 0%", zoom = 0.05, radius = 16, bar = true }) => {
  const e = easeOut(t);
  const barH = bar ? 40 : 0;
  const push = 1 + zoom * easeOut(t);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: radius,
        overflow: "hidden",
        background: "#0B0B0F",
        border: "1.5px solid rgba(21,18,14,0.22)",
        boxShadow: "0 34px 90px rgba(21,18,14,0.22), 0 2px 0 rgba(255,255,255,0.9) inset",
        opacity: clamp01(t * 2.2),
        transform: `translateY(${(1 - e) * 26}px) scale(${0.985 + 0.015 * e})`,
      }}
    >
      {bar ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: barH, background: "#EFE9DB", borderBottom: "1px solid rgba(21,18,14,0.14)", display: "flex", alignItems: "center", padding: "0 16px", gap: 8 }}>
          {["#C8452D", "#E8B04B", "#7C9A5C"].map((c) => (
            <div key={c} style={{ width: 11, height: 11, borderRadius: 99, background: c, opacity: 0.85 }} />
          ))}
          <div style={{ marginLeft: 12, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 0.6, color: "rgba(21,18,14,0.52)", whiteSpace: "nowrap", overflow: "hidden" }}>{url}</div>
        </div>
      ) : null}
      <img
        src={staticFile(src)}
        style={{
          position: "absolute",
          left: 0,
          top: barH,
          width: "100%",
          height: h - barH,
          objectFit: "cover",
          objectPosition: pos,
          transform: `scale(${push})`,
          transformOrigin: "50% 0%",
          display: "block",
        }}
      />
    </div>
  );
};

/** 马克笔贴纸：斜贴在图上的强调标签。 */
export const Sticker: React.FC<{ text: string; t: number; x: number; y: number; rotate?: number; size?: number; tone?: "accent" | "ink" }> = ({ text, t, x, y, rotate = -3, size = 34, tone = "accent" }) => {
  const e = backOut(clamp01(t));
  const bg = tone === "accent" ? YELLOW : WHITE;
  const fg = tone === "accent" ? "#FFF9F2" : "#FFF9F2";
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `rotate(${rotate}deg) scale(${0.7 + 0.3 * e})`,
        transformOrigin: "left center",
        opacity: clamp01(t * 3),
        background: bg,
        color: fg,
        fontFamily: FONT_STACK,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: 1,
        padding: "8px 18px",
        borderRadius: 6,
        boxShadow: "0 14px 34px rgba(21,18,14,0.28)",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};
