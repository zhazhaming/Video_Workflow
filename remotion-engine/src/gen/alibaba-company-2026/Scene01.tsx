// Scene01 · 万亿 ÷ 365 = 28 亿/天：收入换算尺 + 员工点阵减员（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, eo, eoq, fmt, seg } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const rev = eoq(seg(p, 0.62, 0.82));
  const shake = r3 > 0 && rev > 0 ? Math.sin(p * Math.PI * 6) * 2 * (1 - rev * 0.6) : 0;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="2026 财年 · 阿里巴巴" x={188} y={292} color={INK_SOFT} />
      <Cap text="RMB 亿元" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      <div style={{ position: "absolute", left: 184, top: 372, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT, opacity: r1 }}>
        2026 财年总收入 · 首破万亿
      </div>
      <div style={{ position: "absolute", left: 178, top: 404, display: "flex", alignItems: "baseline", gap: 12, opacity: r2 * 3 }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 104, fontWeight: 800, color: INK, letterSpacing: -4, lineHeight: 1 }}>{fmt(10236 * r2)}</span>
        <span style={{ fontFamily: FONT_STACK, fontSize: 34, fontWeight: 800, color: RED }}>亿</span>
      </div>
      <div style={{ position: "absolute", left: 188, top: 536, display: "flex", alignItems: "baseline", gap: 10, opacity: r2 }}>
        <span style={{ fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>÷ 365 天 =</span>
        <span style={{ fontFamily: MONO_STACK, fontSize: 42, fontWeight: 900, color: RED }}>28 亿/天</span>
      </div>

      <Hair x={188} y={616} w={704} color={BLUE} thickness={1.5} progress={r3} opacity={0.4} />
      <div style={{ position: "absolute", left: 188, top: 636, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT, opacity: r3 }}>
        员工人数 · 1 点 = 1000 人
      </div>
      <div style={{ position: "absolute", left: 330, top: 676, transform: `translateX(${shake}px)` }}>
        {Array.from({ length: 194 }, (_, i) => {
          const col = i % 10;
          const row = Math.floor(i / 10);
          const gone = i >= 128;
          const born = eo(seg(p, 0.004 + i * 0.0006, 0.05 + i * 0.0006));
          const fade = gone ? eoq(seg(p, 0.64 + (i - 128) * 0.001, 0.76 + (i - 128) * 0.001)) : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: col * 27,
                top: row * 27,
                width: 11,
                height: 11,
                borderRadius: 3,
                background: gone ? RED : BLUE,
                opacity: (0.16 + born * 0.66) * (1 - fade),
                transform: `scale(${(0.5 + born * 0.5) * (gone ? 1 - fade * 0.35 : 1)})`,
              }}
            />
          );
        })}
      </div>
      <Stamp text="少 6.6 万" x={690} y={880} size={34} rotate={-7} t={r3 * 1.2} color={RED} />
      <div style={{ position: "absolute", left: 188, top: 1214, fontFamily: MONO_STACK, fontSize: 17, color: INK_SOFT, opacity: r3 }}>
        194,320 → 128,197 · −66,123（约 −34%）
      </div>
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT, opacity: r1 * 0.9 }}>
        SOURCE: ALIBABA FY2026 / DEC-2025 RESULTS
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
