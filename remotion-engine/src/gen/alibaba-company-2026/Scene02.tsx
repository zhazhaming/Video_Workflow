// Scene02 · 口径校正：出表带走一批 + 每天走 181 人 + 剩下 12.8 万（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, Card, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, eo, fmt, seg } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const out = eo(seg(p, 0.56, 0.78));
  const perDay = Math.round(181 * eo(seg(p, 0.1, 0.26)));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="口径校正 · 人去哪了" x={188} y={292} color={INK_SOFT} />
      <Cap text="DECONSOLIDATION" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={BLUE} thickness={2} progress={r1} opacity={0.6} />

      {/* 出表卡 */}
      <Card x={540} y={470} w={640} h={220} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 20, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          一部分，是卖公司卖掉的
        </div>
        {["高鑫零售", "银泰"].map((name, i) => (
          <div
            key={name}
            style={{
              position: "absolute",
              left: 30,
              top: 74 + i * 62,
              width: 280,
              height: 48,
              borderRadius: 8,
              background: `${BLUE}14`,
              border: `1.5px solid ${BLUE}66`,
              display: "flex",
              alignItems: "center",
              paddingLeft: 16,
              fontFamily: FONT_STACK,
              fontSize: 21,
              fontWeight: 700,
              color: INK,
              opacity: 1 - out * 0.9,
              transform: `translateX(${out * (250 + i * 70)}px) rotate(${out * 2.5}deg)`,
            }}
          >
            {name}
          </div>
        ))}
        <div style={{ position: "absolute", left: 320, top: 150, fontFamily: MONO_STACK, fontSize: 14, color: FAINT, opacity: out }}>
          → 不再并表
        </div>
      </Card>

      {/* 每天 181 人 */}
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 740,
          width: 640,
          height: 108,
          borderRadius: 12,
          background: "rgba(253,250,244,0.92)",
          border: `1px solid ${BLUE}33`,
          boxShadow: `0 12px 26px ${INK}10`,
          opacity: r2,
          transform: `translateY(${(1 - r2) * 12}px)`,
        }}
      >
        <div style={{ position: "absolute", left: 30, top: 16, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>
          一年少 66,123 人 ≈
        </div>
        <div style={{ position: "absolute", left: 30, top: 52, display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 40, fontWeight: 900, color: RED }}>{fmt(perDay)} 人/天</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 17, color: FAINT }}>（66123 ÷ 365）</span>
        </div>
      </div>

      {/* 剩下的阿里 */}
      <Card x={540} y={1010} w={640} h={330} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 20, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          剩下的，才是瘦身后的阿里
        </div>
        <div style={{ position: "absolute", left: 30, top: 66 }}>
          {Array.from({ length: 128 }, (_, i) => {
            const col = i % 16;
            const row = Math.floor(i / 16);
            const born = eo(seg(p, 0.06 + i * 0.0008, 0.14 + i * 0.0008));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: col * 36,
                  top: row * 36,
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  background: i < 66 ? RED : BLUE,
                  opacity: 0.16 + born * 0.6,
                }}
              />
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: 268, fontFamily: MONO_STACK, fontSize: 30, fontWeight: 900, color: INK }}>
          128,197 人
        </div>
        <Stamp text="真减员" x={520} y={90} size={24} rotate={-8} t={r3} />
      </Card>
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        SOURCE: ALIBABA DEC-2025 QUARTER · EMPLOYEES 128197
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
