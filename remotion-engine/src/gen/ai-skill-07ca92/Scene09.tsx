// Scene09 · 台灯下的一张摊开 SKILL.md 纸页。
// 三态：① 台灯亮起、光圈落在纸页上（正文行逐步显影）→ ② 页边铅笔批注出现、红笔把一行圈成「坑」
//       → ③ 纸页合上，右侧盖一枚「按你的规矩干」印章。
// 语义：先读一遍正文再决定装不装；技能不是让它变聪明，是让它按你的规矩干。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Draw, INK, MUTED, PAPER, SHADOW, Stamp, easeOut, win, wobbleEllipse, wobbleLine, wobbleRect } from "./ui";

const PX = 120, PY = 470, PW = 640, PH = 760;
const PENCIL = "#6E655C";

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const lampT = win(p, 0.02, 0.12);
  const linesT = win(p, 0.08, 0.34);
  const noteT = win(p, 0.3, 0.46);
  const circleT = win(p, 0.42, 0.58);
  const closeT = win(p, 0.68, 0.82);
  const stampT = win(p, 0.82, 0.94);

  const pageSX = 1 - 0.7 * easeOut(closeT);
  const lampDim = 1 - 0.45 * closeT;
  // 纸页合上时，画在纸外的红圈/批注跟着淡出（不能硬切）
  const circFade = Math.min(1, Math.max(0, (pageSX - 0.5) / 0.35));

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(162deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      <div style={{ position: "absolute", left: 76, top: 300, opacity: win(p, 0.02, 0.1) }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>先读一遍，再装</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>别人的经验，也可能是别人的坑</div>
      </div>

      {/* 台灯光锥（铺在纸上） */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: lampT * lampDim }}
      >
        <defs>
          <linearGradient id="coneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF9E4" stopOpacity={0.62} />
            <stop offset="100%" stopColor="#FFF9E4" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <path d="M812,412 L996,412 L900,1330 L78,1330 Z" fill="url(#coneGrad)" />
        <path
          d={wobbleLine(812, 412, 78, 1330, seed + 3, 2)}
          fill="none" stroke="#C89B62" strokeWidth={2} strokeOpacity={0.42} strokeDasharray="12 10"
        />
        <path
          d={wobbleLine(996, 412, 900, 1330, seed + 5, 2)}
          fill="none" stroke="#C89B62" strokeWidth={2} strokeOpacity={0.42} strokeDasharray="12 10"
        />
      </svg>

      {/* 台灯（右上，纸板画法） */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: lampT }}>
        <path d="M812,412 L996,412 L948,316 L860,316 Z" fill={PAPER} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M948,316 L1052,286" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={904} cy={412} rx={92} ry={11} fill="#FFF3C6" stroke={INK} strokeWidth={2.5} />
      </svg>

      {/* 纸页（合上时横向收拢） */}
      <div
        style={{
          position: "absolute", left: PX, top: PY, width: PW, height: PH,
          background: PAPER, borderRadius: 6, boxShadow: SHADOW,
          transform: `scaleX(${pageSX})`,
          transformOrigin: "left center",
          opacity: win(p, 0.02, 0.1),
        }}
      >
        <div style={{ position: "absolute", left: 30, top: 22, fontFamily: MONO_STACK, fontSize: 22, color: MUTED, letterSpacing: 1 }}>
          SKILL.md
        </div>

        <svg width={PW} height={PH} viewBox={`0 0 ${PW} ${PH}`} style={{ position: "absolute", inset: 0 }}>
          <Draw d={wobbleRect(10, 10, PW - 20, PH - 20, seed + 11, 2)} draw={1} color="rgba(23,20,16,0.7)" width={2.5} />
          <Draw d={wobbleLine(30, 62, 610, 62, seed + 13, 1.4)} draw={1} color="rgba(23,20,16,0.22)" width={2} />
        </svg>

        <div style={{ position: "absolute", left: 30, top: 84, fontFamily: MONO_STACK, fontSize: 25, color: INK, letterSpacing: 1 }}>
          ## 步骤
        </div>

        {/* 正文行：逐步显影 */}
        {[
          { y: 136, w: 420 },
          { y: 186, w: 470 },
          { y: 268, w: 380, pit: true },
          { y: 320, w: 440 },
          { y: 368, w: 300 },
        ].map((r, i) => (
          <div
            key={r.y}
            style={{
              position: "absolute", left: 30, top: r.y, width: r.w, height: 10, borderRadius: 5,
              background: r.pit && circleT > 0.3 ? accent : "rgba(23,20,16,0.26)",
              opacity: Math.min(1, Math.max(0, linesT * 2.2 - i * 0.22)) * (r.pit ? 0.55 + 0.45 * circleT : 1),
            }}
          />
        ))}

        <div style={{ position: "absolute", left: 30, top: 428, fontFamily: MONO_STACK, fontSize: 25, color: INK, letterSpacing: 1 }}>
          ## 验收
        </div>
        {[476, 522].map((y, i) => (
          <div
            key={y}
            style={{
              position: "absolute", left: 30, top: y, height: 10, borderRadius: 5,
              width: 360 + rand(seed + i * 17) * 90,
              background: "rgba(23,20,16,0.26)",
              opacity: Math.min(1, Math.max(0, linesT * 2.2 - 0.9 - i * 0.2)),
            }}
          />
        ))}

        {/* 光圈：中心不变、四边压暗，读作“台灯照亮” */}
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: 6, pointerEvents: "none",
            background:
              "radial-gradient(ellipse 64% 54% at 46% 52%, rgba(0,0,0,0) 42%, rgba(23,20,16,0.11) 100%)",
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: 6, pointerEvents: "none",
            background:
              "radial-gradient(ellipse 38% 32% at 46% 52%, rgba(255,246,206,0.5) 0%, rgba(255,246,206,0) 72%)",
            opacity: lampDim,
          }}
        />
      </div>

      {/* 红笔圈住的「坑」 */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: circFade }}>
        <Draw
          d={wobbleEllipse(PX + 222, PY + 273, 208, 38, seed + 31, 3.2)}
          draw={circleT}
          color={accent}
          width={4}
        />
      </svg>
      <div
        style={{
          position: "absolute", left: PX + 452, top: PY + 258, color: accent,
          fontSize: 26, fontWeight: 900, letterSpacing: 2,
          opacity: circleT * circFade,
          transform: `rotate(-6deg) scale(${0.8 + 0.2 * circleT})`,
        }}
      >
        坑
      </div>

      {/* 页边铅笔批注 */}
      <div
        style={{
          position: "absolute", left: 800, top: 686, width: 220,
          opacity: noteT * (1 - closeT),
          transform: `rotate(1.6deg) translateY(${(1 - easeOut(noteT)) * 12}px)`,
        }}
      >
        <div style={{ fontSize: 22, color: PENCIL, lineHeight: 1.45, letterSpacing: 1 }}>
          这行会把你的稿
          <br />
          整段盖掉
        </div>
      </div>
      <svg
        width={1080} height={1920} viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: noteT * (1 - closeT) }}
      >
        <Draw d={wobbleLine(796, 742, 762, 738, seed + 41, 1.2, 4)} draw={noteT} color={PENCIL} width={2.4} />
        <Draw d={"M762,738 L772,730"} draw={noteT} color={PENCIL} width={2.4} />
        <Draw d={"M762,738 L772,746"} draw={noteT} color={PENCIL} width={2.4} />
      </svg>

      <div
        style={{
          position: "absolute", left: 806, top: 528,
          fontSize: 22, color: PENCIL, letterSpacing: 1,
          opacity: noteT * 0.9 * (1 - closeT),
          transform: `rotate(2deg)`,
        }}
      >
        先备份一份
      </div>

      {/* 合上后的下一步：盖章 */}
      <Stamp text="按你的规矩干" t={stampT} color={accent} size={34} rotate={-8} x={520} y={880} />
    </AbsoluteFill>
  );
};

export default Scene09;
