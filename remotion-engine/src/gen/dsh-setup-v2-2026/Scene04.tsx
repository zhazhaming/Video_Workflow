// Scene04 · 先对配置：两台手绘设备卡（Windows 64位 / Mac M系列）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, INK, MUTED, PAPER, easeOut, win, wobbleLine, wobbleRect,
} from "./ui";

const Laptop: React.FC<{ seed: number; draw: number; accent: string; label: string }> = ({ seed, draw, accent, label }) => (
  <svg width={330} height={230} viewBox="0 0 330 230">
    {/* 屏幕外框 */}
    <Draw d={wobbleRect(45, 10, 240, 158, seed)} draw={draw} color={INK} width={3.5} />
    {/* 内屏 */}
    <Draw d={wobbleRect(62, 26, 206, 126, seed + 9)} draw={Math.max(0, draw * 1.25 - 0.25)} color={accent} width={2.5} />
    {/* 底座 */}
    <Draw d={wobbleLine(20, 196, 310, 196, seed + 21)} draw={Math.max(0, draw * 1.4 - 0.4)} color={INK} width={4} />
    <Draw d={wobbleLine(45, 168, 20, 196, seed + 33)} draw={Math.max(0, draw * 1.4 - 0.4)} color={INK} width={3} />
    <Draw d={wobbleLine(285, 168, 310, 196, seed + 45)} draw={Math.max(0, draw * 1.4 - 0.4)} color={INK} width={3} />
    <text x={165} y={222} textAnchor="middle" fontSize={26} fontWeight={800} fill={INK} fontFamily="inherit" opacity={draw > 0.6 ? 1 : 0.25}>{label}</text>
    {/* 内屏小徽章 */}
    <g opacity={draw > 0.85 ? easeOut((draw - 0.85) * 6) : 0}>
      <rect x={118} y={72} width={94} height={38} rx={19} fill={PAPER} stroke={accent} strokeWidth={2.5} />
      <text x={165} y={99} textAnchor="middle" fontSize={22} fontWeight={900} fill={accent} fontFamily="inherit">能装 ✓</text>
    </g>
  </svg>
);

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const leftT = win(p, 0.08, 0.32);
  const rightT = win(p, 0.24, 0.48);
  const tagWT = win(p, 0.5, 0.64);
  const tagMT = win(p, 0.62, 0.76);
  const chipT = win(p, 0.8, 0.92);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <div style={{ position: "absolute", left: 76, top: 360, fontSize: 40, fontWeight: 900, color: INK, letterSpacing: 3, opacity: win(p, 0.04, 0.2) }}>
        动手前，对一眼配置
      </div>

      <Card x={84} y={520} w={430} h={560} rotate={-1.4} t={leftT} seed={seed + 11}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 60, display: "flex", justifyContent: "center" }}>
          <Laptop seed={seed + 3} draw={win(p, 0.14, 0.44)} accent={accent} label="Windows" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 350, textAlign: "center" }}>
          <div style={{ fontSize: 26, color: MUTED }}>系统要求</div>
          <div style={{ fontSize: 40, fontWeight: 900, color: INK, marginTop: 6, opacity: easeOut(tagWT) }}>
            64 位<span style={{ color: accent }}> ✓</span>
          </div>
        </div>
      </Card>

      <Card x={566} y={520} w={430} h={560} rotate={1.3} t={rightT} seed={seed + 23}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 60, display: "flex", justifyContent: "center" }}>
          <Laptop seed={seed + 41} draw={win(p, 0.3, 0.6)} accent={accent} label="Mac" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 350, textAlign: "center" }}>
          <div style={{ fontSize: 26, color: MUTED }}>芯片要求</div>
          <div style={{ fontSize: 40, fontWeight: 900, color: INK, marginTop: 6, opacity: easeOut(tagMT) }}>
            M 系列<span style={{ color: accent }}> ✓</span>
          </div>
        </div>
      </Card>

      <div
        style={{
          position: "absolute", left: 300, top: 1150, padding: "12px 30px",
          background: PAPER, border: `2.5px solid ${accent}`, borderRadius: 999,
          fontSize: 30, fontWeight: 800, color: accent, letterSpacing: 3,
          opacity: easeOut(chipT), transform: `rotate(-1deg) scale(${0.9 + easeOut(chipT) * 0.1})`,
          boxShadow: "0 10px 24px rgba(23,20,16,0.12)",
        }}
      >
        对上了，就能装
      </div>
    </AbsoluteFill>
  );
};

export default Scene04;
