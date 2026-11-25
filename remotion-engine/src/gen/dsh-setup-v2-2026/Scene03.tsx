// Scene03 · DSH 名片卡 + 三枚印章（官方/开源/免费）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Card, INK, MUTED, easeOut, win, wobbleCircle, wobbleLine } from "./ui";

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const cardT = win(p, 0.06, 0.26);
  const stamps: Array<{ text: string; x: number; y: number; rot: number; t: number; size: number }> = [
    { text: "官方", x: 208, y: 610, rot: -10, t: win(p, 0.32, 0.46), size: 46 },
    { text: "开源", x: 610, y: 560, rot: 7, t: win(p, 0.48, 0.62), size: 40 },
    { text: "免费", x: 360, y: 810, rot: -5, t: win(p, 0.64, 0.78), size: 44 },
  ];

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <Card x={170} y={560} w={740} h={470} rotate={1.2} t={cardT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 44, top: 62, fontSize: 120, fontWeight: 900, color: INK, letterSpacing: 6, lineHeight: 1 }}>
          DSH
        </div>
        <div style={{ position: "absolute", left: 48, top: 218, fontFamily: MONO_STACK, fontSize: 30, color: MUTED, letterSpacing: 2 }}>
          DeepSeek Harness
        </div>
        <svg width={640} height={20} style={{ position: "absolute", left: 48, top: 286 }}>
          <path d={wobbleLine(2, 10, 620, 10, seed + 9)} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
        </svg>
        <div style={{ position: "absolute", left: 48, top: 330, fontSize: 26, color: MUTED, letterSpacing: 3, opacity: easeOut(win(p, 0.24, 0.4)) }}>
          你电脑上的 AI 帮手
        </div>
      </Card>

      {stamps.map((s) => {
        if (s.t <= 0) return null;
        const scale = 1.6 - 0.6 * easeOut(s.t);
        return (
          <div
            key={s.text}
            style={{
              position: "absolute", left: s.x, top: s.y,
              transform: `rotate(${s.rot}deg) scale(${scale})`,
              opacity: Math.min(1, s.t * 1.5),
              border: `5px solid ${accent}`, borderRadius: 12,
              padding: "8px 22px", color: accent, fontSize: s.size,
              fontWeight: 900, letterSpacing: 6,
              background: "rgba(255,252,244,0.9)",
              boxShadow: "0 10px 24px rgba(23,20,16,0.12)",
            }}
          >
            {s.text}
          </div>
        );
      })}

      {/* 底部小注 */}
      <svg width={360} height={70} style={{ position: "absolute", left: 360, top: 1160, opacity: win(p, 0.8, 0.92) }}>
        <path d={wobbleCircle(180, 20, 8, seed + 31, 1.5)} fill={accent} opacity={0.25} />
        <text x={200} y={34} fontSize={26} fill={INK} fontWeight={700} fontFamily={FONT_STACK}>装上就能用</text>
      </svg>
    </AbsoluteFill>
  );
};

export default Scene03;
