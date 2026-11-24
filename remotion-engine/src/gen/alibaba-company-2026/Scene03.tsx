// Scene03 · 万亿从哪来：淘宝天猫收租簿 + 租金走势先涨后掉（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, Card, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, Chip, eo, seg } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Poly: React.FC<{ x: number; y: number; w: number; h: number; progress: number }> = ({ x, y, w, h, progress }) => {
  const pts: [number, number][] = [
    [0, 0.62],
    [0.14, 0.58],
    [0.28, 0.54],
    [0.42, 0.5],
    [0.56, 0.47],
    [0.7, 0.44],
    [0.84, 0.46],
    [1, 0.66],
  ];
  const n = Math.max(2, Math.round(pts.length * Math.min(1, Math.max(0.02, progress))));
  const d = pts.slice(0, n).map(([px, py], i) => `${i === 0 ? "M" : "L"} ${px * w} ${py * h}`).join(" ");
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <path d={d} fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const dip = eo(seg(p, 0.52, 0.72));
  const shake = r3 > 0 ? Math.sin(p * Math.PI * 7) * 2.4 * dip : 0;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="万亿从哪来 · 电商收租" x={188} y={292} color={INK_SOFT} />
      <Cap text="CMR" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={BLUE} thickness={2} progress={r1} opacity={0.6} />

      {/* 收租簿 */}
      <Card x={540} y={440} w={640} h={210} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 18, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          淘宝天猫 · 收租簿
        </div>
        <div style={{ position: "absolute", left: 29, top: 54, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
          佣金 + 广告 = 客户管理收入
        </div>
        {[0, 1, 2].map((i) => {
          const row = eo(seg(p, 0.06 + i * 0.02, 0.14 + i * 0.02));
          return (
            <div key={i} style={{ position: "absolute", left: 30, top: 92 + i * 36, width: 560, height: 24 }}>
              <div style={{ position: "absolute", left: 0, top: 8, width: 300, height: 9, background: `${INK}14`, borderRadius: 4, opacity: row }} />
              <div style={{ position: "absolute", left: 330, top: 0, width: 74, height: 24, borderRadius: 6, background: `${RED}12`, border: `1.5px solid ${RED}55`, opacity: row }} />
              <div style={{ position: "absolute", left: 424, top: 4, fontFamily: MONO_STACK, fontSize: 15, color: INK_SOFT, opacity: row }}>租 #{i + 1}</div>
            </div>
          );
        })}
      </Card>

      {/* 租金走势 */}
      <div style={{ position: "absolute", left: 220, top: 700, transform: `translateX(${shake}px)`, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, marginBottom: 6 }}>租金走势（示意）</div>
        <div style={{ position: "relative", width: 640, height: 380, background: "rgba(253,250,244,0.92)", border: `1px solid ${BLUE}33`, borderRadius: 12 }}>
          <Poly x={36} y={36} w={560} h={260} progress={r2} />
          <div style={{ position: "absolute", left: 360, top: 190, opacity: r2 }}>
            <Chip text="全年 +5%" x={0} y={0} color={BLUE} size={19} />
          </div>
          <div style={{ position: "absolute", left: 500, top: 60, opacity: dip }}>
            <Chip text="本季 −5%" x={0} y={0} color={RED} bg={`${RED}14`} size={19} />
          </div>
          <div
            style={{
              position: "absolute",
              left: 552,
              top: 150,
              width: 56,
              height: 56,
              borderRadius: "50%",
              border: `3px solid ${RED}`,
              opacity: dip * 0.85,
              transform: `scale(${0.6 + dip * 0.4})`,
            }}
          />
          <div style={{ position: "absolute", left: 36, top: 336, fontFamily: MONO_STACK, fontSize: 13, color: FAINT }}>
            FY2025 → FY2027Q2 · 最近一季同口径 +1%
          </div>
        </div>
      </div>
      <Stamp text="租金开始晃" x={730} y={1160} size={30} rotate={-6} t={r3 * 1.15} color={RED} />
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        SOURCE: ALIBABA FY2026 / SEP-2026 QUARTER（CMR +5% / −5%）
      </div>
    </AbsoluteFill>
  );
};

export default Scene03;
