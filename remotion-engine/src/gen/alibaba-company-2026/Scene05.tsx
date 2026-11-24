// Scene05 · 利润押进机房：capex 505 亿 +60%，现金池 739 流入 → 466 流出（竖屏）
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

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const flip = eo(seg(p, 0.5, 0.72));
  const water = 0.62 - flip * 0.3;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="利润去哪了 · 押进机房" x={188} y={292} color={INK_SOFT} />
      <Cap text="CAPEX" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* capex 计数 */}
      <div style={{ position: "absolute", left: 184, top: 372, display: "flex", alignItems: "baseline", gap: 12, opacity: r2 * 3 }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 92, fontWeight: 800, color: INK, letterSpacing: -3, lineHeight: 1 }}>{Math.round(505 * r2)}</span>
        <span style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800, color: RED }}>亿</span>
        <span style={{ fontFamily: MONO_STACK, fontSize: 26, fontWeight: 800, color: INK }}>+60%</span>
      </div>
      <div style={{ position: "absolute", left: 190, top: 486, fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT, opacity: r2 }}>
        单季资本开支（2026-07~09 · 同期 315 亿）
      </div>

      {/* 机柜 */}
      <Card x={540} y={620} w={640} h={200} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 16, fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: INK }}>
          钱变成了服务器与算力
        </div>
        {[0, 1, 2].map((rack) => (
          <div key={rack} style={{ position: "absolute", left: 30 + rack * 196, top: 58, width: 176, height: 120, borderRadius: 8, background: `${INK}10`, border: `1.5px solid ${BLUE}44`, opacity: r1 }}>
            {Array.from({ length: 4 }, (_, u) => {
              const on = eo(seg(p, 0.06 + rack * 0.03 + u * 0.014, 0.12 + rack * 0.03 + u * 0.014));
              const blink = 0.5 + 0.5 * Math.sin(p * Math.PI * 2 * (1.4 + u * 0.3) + rack);
              return (
                <div key={u} style={{ position: "absolute", left: 14, top: 10 + u * 27, width: 148, height: 18, borderRadius: 3, background: `${INK}18` }}>
                  <div style={{ position: "absolute", left: 6, top: 6, width: 7, height: 7, borderRadius: 4, background: RED, opacity: on * (0.45 + blink * 0.55) }} />
                  <div style={{ position: "absolute", left: 22, top: 7, width: 104, height: 3, borderRadius: 2, background: `${BLUE}66`, opacity: on * 0.8 }} />
                </div>
              );
            })}
          </div>
        ))}
      </Card>

      {/* 现金池 */}
      <div style={{ position: "absolute", left: 220, top: 850, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, marginBottom: 6 }}>自由现金流 · 蓄水池（全年口径）</div>
        <div style={{ position: "relative", width: 640, height: 330, background: "rgba(253,250,244,0.92)", border: `1px solid ${BLUE}33`, borderRadius: 12 }}>
          <div style={{ position: "absolute", left: 150, top: 60, width: 340, height: 200, border: `2px solid ${BLUE}66`, borderRadius: 10, overflow: "hidden", background: `${INK}08` }}>
            <div style={{ position: "absolute", left: 0, bottom: 0, width: 340, height: 200 * water, background: `linear-gradient(180deg, ${BLUE}55, ${BLUE}88)` }} />
          </div>
          <div style={{ position: "absolute", left: 10, top: 120, opacity: (1 - flip) * r1 }}>
            <div style={{ width: 120, height: 5, backgroundImage: `repeating-linear-gradient(90deg, ${BLUE} 0 8px, transparent 8px 16px)` }} />
            <div style={{ fontFamily: MONO_STACK, fontSize: 16, fontWeight: 800, color: BLUE, marginTop: 6 }}>流入 739 亿</div>
          </div>
          <div style={{ position: "absolute", right: 10, top: 120, opacity: flip, textAlign: "right" }}>
            <div style={{ width: 120, height: 5, backgroundImage: `repeating-linear-gradient(90deg, ${RED} 0 8px, transparent 8px 16px)` }} />
            <div style={{ fontFamily: MONO_STACK, fontSize: 16, fontWeight: 800, color: RED, marginTop: 6 }}>流出 466 亿</div>
          </div>
          <div style={{ position: "absolute", left: 30, top: 288, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT, opacity: r3 }}>
            {flip > 0.5 ? "钱没有留在账上，变成了机房里的算力。" : "上一财年：净流入。"}
          </div>
        </div>
      </div>
      <Stamp text="押进机房" x={800} y={1236} size={28} rotate={-7} t={r3 * 1.15} color={RED} />
      <div style={{ position: "absolute", left: 188, top: 1284, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        SOURCE: ALIBABA FY2026（FCF −466.09 亿）
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
