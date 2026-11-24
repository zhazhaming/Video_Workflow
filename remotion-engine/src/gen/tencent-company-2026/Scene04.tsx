// Scene04 · 游戏 2415 亿：手柄 + 国内 / 海外双柱
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  Hair,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stamp,
  eo,
  seg,
} from "./ui";

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const draw = eo(seg(p, 0.01, 0.12));
  const domestic = eo(seg(p, 0.05, 0.18));
  const overseas = eo(seg(p, 0.08, 0.2));
  const float = Math.sin(p * Math.PI * 2) * 4;
  const stamp = seg(p, 0.55, 0.68);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="最大收入块 · 游戏" x={188} y={292} color={INK_SOFT} />
      <Cap text="2025" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={draw} opacity={0.65} />

      <div style={{ position: "absolute", left: 184, top: 390, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>
        一年游戏收入
      </div>
      <div style={{ position: "absolute", left: 178, top: 420, display: "flex", alignItems: "baseline", gap: 12 }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 104, fontWeight: 800, color: INK, letterSpacing: -3, lineHeight: 1 }}>
          2415
        </div>
        <div style={{ fontFamily: FONT_STACK, fontSize: 32, fontWeight: 800, color: RED }}>亿</div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 540, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        GAMES · 32% OF TOTAL REVENUE
      </div>

      {/* 手柄 */}
      <svg
        width={370}
        height={260}
        viewBox="0 0 370 260"
        style={{ position: "absolute", left: 170, top: 620, transform: `translateY(${float}px)`, opacity: draw }}
      >
        <path
          d="M 92 54 C 150 20, 220 20, 278 54 C 318 78, 330 128, 322 174 C 316 212, 286 226, 258 206 L 226 180 L 144 180 L 112 206 C 84 226, 54 212, 48 174 C 40 128, 52 78, 92 54 Z"
          fill="rgba(253,250,244,0.9)"
          stroke={INK}
          strokeWidth={4}
        />
        <path d="M 96 66 C 154 38, 216 38, 274 66" fill="none" stroke={BLUE} strokeWidth={2} opacity={0.4} />
        {/* 十字键 */}
        <rect x="92" y="102" width="30" height="64" rx="5" fill={INK} opacity={0.82} />
        <rect x="75" y="119" width="64" height="30" rx="5" fill={INK} opacity={0.82} />
        {/* 摇杆 */}
        <circle cx="142" cy="176" r="25" fill={`${BLUE}18`} stroke={BLUE} strokeWidth={3} />
        <circle cx="142" cy="176" r="11" fill={BLUE} opacity={0.72} />
        <circle cx="238" cy="176" r="25" fill={`${RED}10`} stroke={RED} strokeWidth={3} />
        <circle cx="238" cy="176" r="11" fill={RED} opacity={0.72} />
        {/* 四键 */}
        <circle cx="250" cy="105" r="11" fill={RED} opacity={0.88} />
        <circle cx="274" cy="129" r="11" fill={BLUE} opacity={0.82} />
        <circle cx="226" cy="129" r="11" fill={BLUE} opacity={0.82} />
        <circle cx="250" cy="153" r="11" fill="#C7A24A" opacity={0.88} />
        {/* 中间小灯 */}
        <circle cx="185" cy="78" r="5" fill={RED} opacity={0.8} />
      </svg>

      {/* 国内 / 海外 */}
      <div style={{ position: "absolute", left: 560, top: 630, width: 330 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
          <span>国内</span>
          <span style={{ fontFamily: MONO_STACK, fontWeight: 800, color: INK }}>1642 亿</span>
        </div>
        <div style={{ marginTop: 10, width: "100%", height: 26, background: `${INK}0D`, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${domestic * 100}%`, height: "100%", background: RED, opacity: 0.78 }} />
        </div>
        <div style={{ marginTop: 16, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.4, color: FAINT }}>DOMESTIC · 68%</div>

        <div style={{ marginTop: 48, display: "flex", justifyContent: "space-between", fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
          <span>海外</span>
          <span style={{ fontFamily: MONO_STACK, fontWeight: 800, color: INK }}>774 亿</span>
        </div>
        <div style={{ marginTop: 10, width: "100%", height: 26, background: `${INK}0D`, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${overseas * 0.471 * 100}%`, height: "100%", background: BLUE, opacity: 0.78 }} />
        </div>
        <div style={{ marginTop: 16, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.4, color: FAINT }}>INTERNATIONAL · 32%</div>
      </div>

      <div style={{ position: "absolute", left: 190, top: 1064, width: 706, height: 1, background: `${BLUE}24` }} />
      <Stamp text="每天 6.6 亿" x={760} y={1138} size={32} rotate={-5} t={stamp} color={RED} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        SOURCE: TENCENT 2025 ANNUAL REPORT · SEGMENT NOTE
      </div>
    </AbsoluteFill>
  );
};

export default Scene04;
