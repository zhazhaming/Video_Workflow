// Scene08 · 收束：把「起家→整合→四件」压成一条链，最终落到一句判断
// 三态：三段链条依次点亮 → 缺口标红（凑不齐）→ 判断句落章
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, clamp01, eo, seg } from "./ui";

const STEPS = [
  { n: "01", t: "起家", d: "2006 飞控板", x: 210 },
  { n: "02", t: "整合", d: "2013 整机", x: 470 },
  { n: "03", t: "四件", d: "全自研", x: 730 },
];

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const chain = eo(seg(p, 0.08, 0.5));
  const gapOn = eo(seg(p, 0.5, 0.68));
  const judgeOn = eo(seg(p, 0.66, 0.86));
  const stampOn = seg(p, 0.8, 0.9);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="RECAP · WHY NO SECOND PLAYER" x={188} y={296} />
      <Cap text="UNIT 环" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        说到底，是同一件事
      </div>

      {/* 链条主线 */}
      <div style={{ position: "absolute", left: 220, top: 500, width: 560 * chain, height: 2.4, background: RED, opacity: 0.4 }} />
      {STEPS.map((s, i) => {
        const on = eo(seg(p, 0.12 + i * 0.11, 0.3 + i * 0.11));
        return (
          <div key={i}>
            <div
              style={{
                position: "absolute", left: s.x - 62, top: 442, width: 124, height: 124, borderRadius: 999,
                background: "rgba(253,250,244,0.96)", border: `2.4px solid ${on > 0.85 ? RED : INK}33`,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
                opacity: 0.25 + on * 0.75, transform: `scale(${0.82 + on * 0.18})`,
                boxShadow: `0 14px 30px ${INK}16`,
              }}
            >
              <div style={{ fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>{s.n}</div>
              <div style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 900, color: on > 0.85 ? RED : INK }}>{s.t}</div>
            </div>
            <div
              style={{
                position: "absolute", left: s.x - 90, top: 582, width: 180, textAlign: "center",
                fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, opacity: on,
              }}
            >
              {s.d}
            </div>
          </div>
        );
      })}

      {/* 断点：缺口标红 */}
      <div
        style={{
          position: "absolute", left: 470 - 66, top: 640, width: 532, textAlign: "center",
          fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: RED, opacity: gapOn,
        }}
      >
        外采拼不出这套协同
      </div>
      <div style={{ position: "absolute", left: 468, top: 688, width: 4, height: 26 * gapOn, background: RED, opacity: 0.5, marginLeft: 30 }} />
      <div
        style={{
          position: "absolute", left: 190, top: 730, width: 700, padding: "8px 0",
          borderTop: `1.5px dashed ${RED}66`, borderBottom: `1.5px dashed ${RED}66`, opacity: gapOn,
        }}
      >
        <div style={{ textAlign: "center", fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: RED }}>
          ← 断在这里 →
        </div>
      </div>

      {/* 判断句 */}
      <div style={{ position: "absolute", left: 188, top: 800, width: 704, opacity: judgeOn, transform: `translateY(${(1 - judgeOn) * 16}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>判断</div>
        <div style={{ marginTop: 12, fontFamily: FONT_STACK, fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1.42 }}>
          买得到零件，
          <br />
          买不到<span style={{ color: RED }}>这套协同</span>。
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 190, top: 990, width: 700, padding: "18px 22px", borderRadius: 10,
          background: "rgba(178,56,42,0.055)", border: `1.5px solid ${RED}2E`, opacity: judgeOn,
        }}
      >
        <div style={{ fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT, lineHeight: 1.5 }}>
          所以这四件，必须自己研发、自己造
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1082, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: judgeOn }}>
        DAILY COMPANY · 大疆 · 2006—2026
      </div>

      <Stamp text="凑齐" x={806} y={1040} size={40} rotate={-8} t={stampOn} color={RED} filled />
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 0.001 }}>{String(clamp01(chain)) + BLUE}</div>
    </AbsoluteFill>
  );
};

export default Scene08;
