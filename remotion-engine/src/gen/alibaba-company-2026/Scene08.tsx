// Scene08 · 判断：换仓——万亿保现在，算力赌十年后（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, eo, seg, SERIF_STACK } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const tilt = -3.5 + eo(seg(p, 0.3, 0.6)) * 6.5;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="判断 · 换仓" x={188} y={292} color={INK_SOFT} />
      <Cap text="WHAT PROFITS BECOME" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 天平 */}
      <div style={{ position: "absolute", left: 540, top: 420, transform: `rotate(${tilt}deg)`, opacity: r1 }}>
        <div style={{ position: "absolute", left: -270, top: 0, width: 540, height: 8, background: INK, borderRadius: 4 }} />
        {/* 左盘 */}
        <div style={{ position: "absolute", left: -270, top: 8, transform: "translateX(-50%)", opacity: r2 }}>
          <div style={{ width: 2, height: 46, background: `${INK}88`, margin: "0 auto" }} />
          <div style={{ width: 230, height: 104, background: "rgba(253,250,244,0.94)", border: `2px solid ${BLUE}55`, borderRadius: 10, textAlign: "center", paddingTop: 18 }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 28, fontWeight: 900, color: INK }}>10236 亿</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, marginTop: 4 }}>万亿 · 保的是现在</div>
          </div>
        </div>
        {/* 右盘 */}
        <div style={{ position: "absolute", left: 270, top: 8, transform: "translateX(-50%)", opacity: r2 }}>
          <div style={{ width: 2, height: 46, background: `${INK}88`, margin: "0 auto" }} />
          <div style={{ width: 230, height: 104, background: `${RED}0F`, border: `2px solid ${RED}66`, borderRadius: 10, textAlign: "center", paddingTop: 18 }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 28, fontWeight: 900, color: RED }}>算力</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, marginTop: 4 }}>赌的是十年后</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: -14, top: 8, width: 28, height: 80, background: INK, opacity: 0.85, clipPath: "polygon(50% 100%, 0 0, 100% 0)" }} />
      </div>
      <div style={{ position: "absolute", left: 500, top: 600, width: 80, height: 22, background: `${INK}44`, borderRadius: 4, opacity: r1 }} />
      <Stamp text="换仓" x={790} y={430} size={54} rotate={-8} t={r1 * 1.2} color={RED} />

      {/* 判断句 */}
      <div style={{ position: "absolute", left: 188, top: 760, width: 720, opacity: r3 }}>
        <div style={{ fontFamily: SERIF_STACK, fontSize: 40, fontWeight: 800, color: INK, lineHeight: 1.55 }}>
          万亿保的是现在，
          <br />
          <span style={{ color: RED }}>算力赌的是十年后。</span>
        </div>
        <div style={{ marginTop: 20, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>
          看公司别只看挣多少，要看它敢把利润换成什么。
        </div>
        <Hair x={0} y={190} w={560} color={RED} thickness={2.5} progress={r3} opacity={0.6} />
        <div style={{ position: "absolute", left: 0, top: 230, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT, opacity: r3 * 0.9 }}>
          LOOK AT WHAT PROFITS BECOME
        </div>
      </div>
      <Stamp text="公司大赏" x={830} y={1150} size={34} rotate={-6} t={r3 * 0.9} />
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        ALIBABA COMPANY STORY · 公司大赏 2026
      </div>
    </AbsoluteFill>
  );
};

export default Scene08;
