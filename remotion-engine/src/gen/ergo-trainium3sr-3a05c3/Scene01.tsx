// gen:ergo-trainium3sr-3a05c3:01 —— 2200 vs 400：两根竖条把「快 5 倍」画出来。
// 对应 s01_0「看完你就能算清，这 5 倍省下多少」。
// 只做图形：柱、刻度、×5 标；数字是唯一的文字（且必须能一眼看清量级）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex } from "../../dv/atmosphere";

const INK = "#1B1B22";
const BASE_Y = 980; // 基线（安全区 y 300~1400 内，避开下方数据卡 1056+）
const MAX_H = 420; // 2200 对应的高度 px
const UNIT = MAX_H / 2200;
const LEFT_H = 400 * UNIT;
const RIGHT_H = 2200 * UNIT;

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};

/** 千分位（手写，避免不同环境 toLocaleString 差异）。 */
const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed }) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const e1 = easeOut((q - 0.04) / 0.24); // 400 先起
  const e2 = easeOut((q - 0.18) / 0.5); // 2200 后冲
  const guide = easeOut((q - 0.64) / 0.12); // 差距标注最后落
  const leftH = LEFT_H * e1;
  const rightH = RIGHT_H * e2;
  const grid = [560, 700, 840];

  const barStyle = (h: number, bg: string): React.CSSProperties => ({
    position: "absolute",
    bottom: 1920 - BASE_Y,
    height: h,
    borderRadius: "10px 10px 0 0",
    background: bg,
    boxShadow: "0 10px 24px rgba(27,24,21,0.12)",
  });

  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
      {/* 竖条背后的暖光，让右侧“冲上去”有存在感 */}
      <div
        style={{
          position: "absolute",
          left: 470,
          top: 380,
          width: 460,
          height: 660,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${accent}26, transparent 72%)`,
          opacity: e2,
        }}
      />

      {/* 刻度线：前三条虚、基线实 */}
      {grid.map((y) => (
        <div
          key={y}
          style={{
            position: "absolute",
            left: 185,
            top: y,
            width: 710,
            borderTop: `1px dashed ${INK}1F`,
            opacity: 0.9,
          }}
        />
      ))}
      <div style={{ position: "absolute", left: 185, top: BASE_Y, width: 710, borderTop: `2px solid ${INK}59` }} />

      {/* 左柱：原速 400 */}
      <div style={{ ...barStyle(leftH, `linear-gradient(180deg, ${INK}40, ${INK}73)`), left: 258, width: 132 }} />
      <div style={{ ...barStyle(rightH, `linear-gradient(180deg, ${mixHex(accent, "#ffffff", 0.16)}, ${accent})`), left: 596, width: 168 }} />

      {/* 柱顶数字：跟着柱高滚动，落定后就是口径本身 */}
      <div
        style={{
          position: "absolute",
          left: 258,
          width: 132,
          top: BASE_Y - leftH - 66,
          textAlign: "center",
          fontFamily: MONO_STACK,
          fontSize: 50,
          fontWeight: 900,
          color: `${INK}A6`,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {fmt(400 * e1)}
      </div>
      <div
        style={{
          position: "absolute",
          left: 596,
          width: 168,
          top: BASE_Y - rightH - 74,
          textAlign: "center",
          fontFamily: MONO_STACK,
          fontSize: 62,
          fontWeight: 900,
          color: accent,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {fmt(2200 * e2)}
      </div>

      {/* 基线下的两个口径标签（短词，不是正文） */}
      <div style={{ position: "absolute", left: 258, width: 132, top: BASE_Y + 18, textAlign: "center", fontSize: 26, fontWeight: 800, letterSpacing: 3, color: `${INK}8C` }}>
        原速
      </div>
      <div style={{ position: "absolute", left: 596, width: 168, top: BASE_Y + 18, textAlign: "center", fontSize: 26, fontWeight: 800, letterSpacing: 3, color: `${INK}CC` }}>
        TURBO
      </div>

      {/* 差距标注：从高柱顶折到低柱顶，中间挂 ×5 */}
      <div style={{ position: "absolute", left: 420, top: BASE_Y - RIGHT_H, width: 596 - 420, borderTop: `2px dashed ${accent}`, opacity: guide }} />
      <div style={{ position: "absolute", left: 419, top: BASE_Y - RIGHT_H, height: RIGHT_H - LEFT_H, borderLeft: `2px dashed ${accent}`, opacity: guide }} />
      <div
        style={{
          position: "absolute",
          left: 372,
          top: BASE_Y - RIGHT_H + (RIGHT_H - LEFT_H) / 2 - 29,
          width: 96,
          height: 58,
          borderRadius: 29,
          background: accent,
          color: "#FFF9F0",
          fontFamily: MONO_STACK,
          fontSize: 34,
          fontWeight: 900,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          letterSpacing: 1,
          transform: `scale(${0.72 + 0.28 * guide})`,
          opacity: guide,
          boxShadow: `0 8px 20px ${accent}59`,
        }}
      >
        ×5
      </div>

      {/* 左上指标题：说明这根轴量的是什么 */}
      <div style={{ position: "absolute", left: 185, top: 352, fontSize: 22, fontWeight: 900, letterSpacing: 6, color: `${INK}73` }}>
        TOKENS / 秒
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
