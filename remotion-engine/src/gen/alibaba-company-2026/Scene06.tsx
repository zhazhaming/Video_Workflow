// Scene06 · 代价：经营利润掉 64%，管理层口径 3 年回本（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, Card, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, eo, seg } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const drop = eo(seg(p, 0.06, 0.3));
  const pts: [number, number][] = [
    [0.05, 0.18],
    [0.95, 0.84],
  ];

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="代价 · 盖楼期最难看" x={188} y={292} color={INK_SOFT} />
      <Cap text="PROFIT −64%" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 利润断崖 */}
      <div style={{ position: "absolute", left: 220, top: 380, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>经营利润（亿元/年）</div>
        <div style={{ position: "relative", width: 620, height: 300 }}>
          <svg width={620} height={300} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d={`M ${0.05 * 560} ${0.18 * 220} L ${0.05 * 560 + (0.9 * 560) * drop} ${0.18 * 220 + (0.66 * 220) * drop}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", left: 0, top: 10 }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 32, fontWeight: 900, color: INK }}>1,409</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 15, color: FAINT }}>2025 财年</div>
          </div>
          <div style={{ position: "absolute", left: 440, top: 220 }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, fontWeight: 900, color: RED, opacity: drop }}>501</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 15, color: FAINT, opacity: drop }}>2026 财年</div>
          </div>
        </div>
        <Stamp text="掉了 64%" x={560} y={70} size={32} rotate={-7} t={r1 * 1.3} color={RED} />
      </div>

      {/* 三年回本 */}
      <Card x={540} y={860} w={640} h={260} opacity={r2} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 20, fontFamily: FONT_STACK, fontSize: 23, fontWeight: 800, color: INK }}>
          管理层口径：3 年内回本
        </div>
        <div style={{ position: "absolute", left: 29, top: 56, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
          CEO 吴泳铭 · 2026-08 财报电话会
        </div>
        <div style={{ position: "absolute", left: 40, top: 120, width: 540 }}>
          <Hair x={0} y={0} w={540} color={INK} thickness={2.5} progress={r3} opacity={0.5} />
          {["2026", "2027", "2028", "2029 回本"].map((yr, i) => {
            const on = eo(seg(p, 0.6 + i * 0.045, 0.68 + i * 0.045));
            const last = i === 3;
            return (
              <div key={yr} style={{ position: "absolute", left: i * 172 - (last ? 60 : 0), top: -10, textAlign: "center", opacity: on }}>
                <div style={{ width: last ? 26 : 13, height: last ? 26 : 13, borderRadius: 7, background: last ? RED : INK, margin: "0 auto", transform: `translateY(${last ? 0 : 7}px)`, opacity: 0.25 + on * 0.75 }} />
                <div style={{ marginTop: last ? 24 : 18, fontFamily: MONO_STACK, fontSize: last ? 17 : 14, fontWeight: last ? 800 : 500, color: last ? RED : INK_SOFT }}>{yr}</div>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: 196, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, opacity: r3 }}>
          「AI 算力 Capex，投入可在三年内回本。」毛利率再涨则有望缩至 2.5 年
        </div>
      </Card>
      <div style={{ position: "absolute", left: 188, top: 1180, fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT, opacity: r2 }}>
        盖楼期账面最难看 —— 利润先换成算力，才轮得到回报。
      </div>
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        SOURCE: CLS · FY2027Q1 EARNINGS CALL (2026-08-20)
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
