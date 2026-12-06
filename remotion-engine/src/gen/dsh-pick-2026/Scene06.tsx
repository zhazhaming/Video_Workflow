// Scene06 · 引语卡下方的「底图」：慢转齿轮（放大器）+ 插件/技能两张小卡 + 红章「选错就重来」。
// 注意：本镜上方是引语卡（DVVisual quote），本场景只在 y 780 以下作画，避免叠字。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Glyph, INK, MUTED, PAPER, SHADOW, Stamp, easeOut, win, wobbleRect } from "./ui";

const CW = 320;
const CH = 168;

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const gearA = p * 260;
  const pairT = win(p, 0.22, 0.38);
  const badT = win(p, 0.5, 0.6);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 造技能" light />

      <div style={{ position: "absolute", right: 86, top: 806, transform: `rotate(${gearA}deg)`, opacity: win(p, 0.05, 0.16) }}>
        <Glyph kind="gear" size={118} color={accent} width={2.0} />
      </div>
      <div style={{ position: "absolute", right: 90, top: 940, fontSize: 24, letterSpacing: 3, color: MUTED, opacity: win(p, 0.1, 0.2) }}>放大器</div>

      {pairT > 0 && (
        <>
          {[
            { x: 128, label: "插件", sub: "能连什么", kind: "box" as const, dir: -1 },
            { x: 548, label: "技能", sub: "怎么干", kind: "doc" as const, dir: 1 },
          ].map((c, i) => (
            <div
              key={c.label}
              style={{
                position: "absolute", left: c.x, top: 980, width: CW, height: CH,
                opacity: easeOut(pairT),
                transform: `translateX(${(1 - easeOut(pairT)) * 46 * c.dir}px) rotate(${-3 + i * 6}deg)`,
                background: PAPER, borderRadius: 16, boxShadow: SHADOW,
              }}
            >
              <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: "absolute", inset: 0 }}>
                <path d={wobbleRect(6, 6, CW - 12, CH - 12, seed + i * 29)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
              </svg>
              <div style={{ position: "absolute", left: 24, top: 26 }}>
                <Glyph kind={c.kind} size={54} color={INK} />
              </div>
              <div style={{ position: "absolute", left: 24, top: 96, fontSize: 40, fontWeight: 900, color: INK, letterSpacing: 4 }}>{c.label}</div>
              <div style={{ position: "absolute", left: 156, top: 106, fontSize: 24, color: MUTED }}>{c.sub}</div>
            </div>
          ))}
          <Stamp text="选错就重来" t={badT} x={368} y={1150} size={32} rotate={-8} />
        </>
      )}
    </AbsoluteFill>
  );
};

export default Scene06;
