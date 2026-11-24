// Scene14 · CTA：评论气泡弹出数字1 + 四步回顾小卡 + 账号印章
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Stamp, INK, MUTED, PAPER, backOut, easeOut, win, wobbleLine, wobbleRect,
} from "./ui";

const RECAP = ["下载", "安装", "配Key", "派活"];

const Scene14: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const bubbleT = win(p, 0.06, 0.26);
  const oneT = win(p, 0.34, 0.52);
  const burstT = win(p, 0.48, 0.66);
  const sealT = win(p, 0.78, 0.92);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <div style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", fontSize: 40, fontWeight: 900, color: INK, letterSpacing: 4, opacity: win(p, 0.04, 0.18) }}>
        想学的，评论区扣 1
      </div>

      {/* 大评论气泡 */}
      <div style={{ position: "absolute", left: 230, top: 560, opacity: easeOut(bubbleT), transform: `translateY(${(1 - easeOut(bubbleT)) * 30}px)` }}>
        <svg width={620} height={430} viewBox="0 0 620 430">
          <path d={wobbleRect(6, 6, 608, 350, seed + 5)} fill={PAPER} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <Draw d="M180 356 L150 420 L250 356" draw={bubbleT} color={INK} width={3.5} />
        </svg>
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: 60, textAlign: "center",
            fontSize: 150, fontWeight: 900, color: accent,
            transform: `scale(${backOut(oneT)})`, transformOrigin: "center",
            opacity: clamp01Safe(oneT),
          }}
        >
          1
        </div>
        {/* 爆点小线 */}
        <svg width={620} height={430} viewBox="0 0 620 430" style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            const r1 = 120 + i * 4;
            const cx = 310 + Math.cos(ang) * r1;
            const cy = 185 + Math.sin(ang) * r1;
            return (
              <Draw
                key={i}
                d={wobbleLine(cx, cy, cx + Math.cos(ang) * 36, cy + Math.sin(ang) * 36, seed + i * 7)}
                draw={burstT}
                color={accent}
                width={4}
              />
            );
          })}
        </svg>
      </div>

      {/* 四步回顾 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "flex", justifyContent: "center", gap: 22 }}>
        {RECAP.map((label, i) => {
          const t = win(p, 0.56 + i * 0.06, 0.7 + i * 0.06);
          return (
            <div
              key={label}
              style={{
                padding: "12px 26px", borderRadius: 14, background: PAPER,
                border: "2px solid rgba(23,20,16,0.2)", boxShadow: "0 8px 18px rgba(23,20,16,0.1)",
                opacity: easeOut(t), transform: `translateY(${(1 - easeOut(t)) * 18}px)`,
              }}
            >
              <span style={{ fontSize: 20, color: MUTED, marginRight: 8, fontWeight: 800 }}>{i + 1}</span>
              <span style={{ fontSize: 27, fontWeight: 900, color: INK, letterSpacing: 2 }}>{label}</span>
            </div>
          );
        })}
      </div>

      {/* 账号印章 */}
      <Stamp text="AI干活" t={sealT} x={700} y={1230} size={34} rotate={-8} />

      {/* 底部预告小纸条 */}
      <div style={{ position: "absolute", left: 120, top: 1240, opacity: win(p, 0.84, 0.95), transform: "rotate(2deg)" }}>
        <svg width={280} height={110} viewBox="0 0 280 110">
          <path d={wobbleRect(6, 6, 268, 98, seed + 31)} fill={PAPER} stroke={MUTED} strokeWidth={2.5} />
        </svg>
        <div style={{ position: "absolute", left: 30, top: 34, fontSize: 24, fontWeight: 800, color: INK }}>下期：派活收活</div>
      </div>
    </AbsoluteFill>
  );
};

function clamp01Safe(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export default Scene14;
