// Scene07 · 类比：地主收租，把租金押去盖商场（竖屏）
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

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const floors = Math.round(5 * eo(seg(p, 0.5, 0.82)));
  const arrowDown = eo(seg(p, 0.34, 0.5));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="机制类比 · 收租的地主" x={188} y={292} color={INK_SOFT} />
      <Cap text="OLD RENT → NEW MALL" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 旧铺面 */}
      <Card x={540} y={445} w={640} h={230} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 18, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          旧铺面 · 电商收租
        </div>
        <div style={{ position: "absolute", left: 46, top: 68, width: 130, height: 120, background: `${BLUE}12`, border: `2px solid ${BLUE}66`, borderRadius: 6 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 130, height: 28, background: `${BLUE}44`, borderRadius: "4px 4px 0 0" }} />
          <div style={{ position: "absolute", left: 44, top: 72, width: 42, height: 48, background: `${INK}22`, borderRadius: "4px 4px 0 0" }} />
        </div>
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 210,
              top: 168 - i * 20,
              width: 36,
              height: 14,
              borderRadius: 7,
              background: RED,
              opacity: r1 * (0.9 - i * 0.2),
              transform: `translateY(${Math.sin(p * Math.PI * 2 + i) * 3}px)`,
            }}
          />
        ))}
        <div style={{ position: "absolute", left: 280, top: 90, fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT }}>
          租金刚够养家，但铺面老了
        </div>
        <div style={{ position: "absolute", left: 281, top: 122, fontFamily: MONO_STACK, fontSize: 14, color: FAINT }}>
          CMR +5%/YR → −5% LAST QTR
        </div>
      </Card>

      {/* 向下箭头 */}
      <div style={{ position: "absolute", left: 520, top: 575, width: 40, height: 60 * arrowDown, overflow: "hidden", opacity: arrowDown }}>
        <div style={{ position: "absolute", left: 18, top: 0, width: 4, height: 60, background: RED }} />
        <div style={{ position: "absolute", left: 8, top: 52, width: 0, height: 0, borderLeft: "12px solid transparent", borderRight: "12px solid transparent", borderTop: `14px solid ${RED}` }} />
      </div>
      <div style={{ position: "absolute", left: 580, top: 637, fontFamily: FONT_STACK, fontSize: 21, fontWeight: 800, color: RED, opacity: arrowDown }}>
        把租金押去
      </div>

      {/* 新商场 */}
      <Card x={540} y={940} w={640} h={400} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 18, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          新商场 · AI 算力
        </div>
        <div style={{ position: "absolute", left: 150, top: 70 }}>
          <div style={{ position: "absolute", left: -30, top: 240, width: 260, height: 12, background: `${INK}33`, borderRadius: 3 }} />
          {Array.from({ length: 5 }, (_, i) => {
            const on = eo(seg(p, 0.52 + i * 0.055, 0.6 + i * 0.055));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 240 - (i + 1) * 40,
                  width: 200,
                  height: 34,
                  background: `${RED}80`,
                  border: `2px solid ${RED}77`,
                  borderRadius: 3,
                  opacity: 0.25 + on * 0.75,
                  transform: `scaleY(${0.4 + on * 0.6})`,
                  transformOrigin: "50% 100%",
                }}
              />
            );
          })}
          <div style={{ position: "absolute", left: 216, top: 40, width: 4, height: 200, background: `${INK}55` }} />
          <div style={{ position: "absolute", left: 216, top: 40, width: 110 * r3, height: 4, background: `${INK}55` }} />
          <div style={{ position: "absolute", left: 216 + 110 * r3 - 6, top: 40, width: 2, height: 26 * r3, background: `${INK}55` }} />
          <div style={{ position: "absolute", left: 216 + 110 * r3 - 6, top: 62 * r3 + 40, width: 12, height: 12, background: RED, borderRadius: 2, opacity: r3 }} />
        </div>
        <div style={{ position: "absolute", left: 30, top: 312, fontFamily: FONT_STACK, fontSize: 20, fontWeight: 800, color: INK, opacity: r2 }}>
          旧租约养新楼：已盖 {floors}/5 层
        </div>
        <div style={{ position: "absolute", left: 31, top: 346, fontFamily: MONO_STACK, fontSize: 15, color: INK_SOFT, opacity: r2 }}>
          新租约翻倍 = 回本 · 盖楼期利润最难看
        </div>
      </Card>
      <Stamp text="阿里在盖楼" x={770} y={1240} size={28} rotate={-6} t={r3 * 1.15} color={RED} />
    </AbsoluteFill>
  );
};

export default Scene07;
