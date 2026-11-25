// Scene13 · 金句：教AI vs 让AI打工 天平对置，打工侧盖章，4步台阶收底
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Stamp, INK, MUTED, PAPER, easeInOut, easeOut, win, wobbleLine,
} from "./ui";

const STEPS = ["下载", "安装", "配Key", "派活"];

const Scene13: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const leftT = win(p, 0.08, 0.24);
  const rightT = win(p, 0.18, 0.34);
  const tiltT = easeInOut(win(p, 0.38, 0.58));
  const stampT = win(p, 0.6, 0.76);
  const rightDrop = easeInOut(tiltT) * 46;
  const leftRise = easeInOut(tiltT) * -26;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      {/* 支点与横杆 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: win(p, 0.05, 0.2) }}>
        <Draw d={wobbleLine(540, 560, 540, 1020, seed + 3)} draw={win(p, 0.05, 0.25)} color={MUTED} width={5} />
        <Draw d={wobbleLine(180, 700, 900, 700, seed + 9)} draw={win(p, 0.08, 0.28)} color={INK} width={5} />
        <circle cx={540} cy={700} r={14} fill={INK} opacity={win(p, 0.1, 0.3)} />
      </svg>

      {/* 左：教AI（翘起） */}
      <div style={{ position: "absolute", left: 110, top: 760 + leftRise, opacity: easeOut(leftT), transform: `rotate(${tiltT * -4}deg)` }}>
        <div style={{ position: "relative", width: 340, height: 210, background: PAPER, borderRadius: 16, boxShadow: "0 14px 32px rgba(23,20,16,0.14)", border: "1.5px solid rgba(23,20,16,0.12)" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 46, textAlign: "center", fontSize: 52, fontWeight: 900, color: MUTED, letterSpacing: 4 }}>教 AI</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", fontSize: 22, color: MUTED }}>一句一句地教</div>
        </div>
      </div>

      {/* 右：让AI打工（沉下+盖章） */}
      <div style={{ position: "absolute", left: 590, top: 760 + rightDrop, opacity: easeOut(rightT), transform: `rotate(${tiltT * 3}deg)` }}>
        <div style={{ position: "relative", width: 380, height: 210, background: PAPER, borderRadius: 16, boxShadow: "0 20px 44px rgba(200,69,45,0.2)", border: `2.5px solid ${accent}` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 46, textAlign: "center", fontSize: 52, fontWeight: 900, color: INK, letterSpacing: 4 }}>让 AI 打工</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", fontSize: 22, color: accent, fontWeight: 800 }}>它交活，你验收</div>
          <Stamp text="真香" t={stampT} x={250} y={120} size={30} rotate={-10} />
        </div>
      </div>

      {/* 差的就是这4步 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1120, textAlign: "center", fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 4, opacity: win(p, 0.66, 0.8) }}>
        差的就是这 4 步
      </div>

      {/* 4步台阶 */}
      <svg width={760} height={190} viewBox="0 0 760 190" style={{ position: "absolute", left: 160, top: 1200 }}>
        {STEPS.map((label, i) => {
          const t = win(p, 0.7 + i * 0.06, 0.82 + i * 0.06);
          const h = 40 + i * 34;
          const x = 20 + i * 185;
          return (
            <g key={label} opacity={easeOut(t)}>
              <rect x={x} y={180 - h} width={150} height={h} rx={10} fill={i === 3 ? accent : PAPER} stroke={i === 3 ? accent : INK} strokeWidth={2.5} opacity={i === 3 ? 0.92 : 0.95} />
              <text x={x + 75} y={180 - h + 34} textAnchor="middle" fontSize={26} fontWeight={900} fill={i === 3 ? "#FFF6EC" : INK} fontFamily="inherit">{label}</text>
              <text x={x + 75} y={180 - h - 10} textAnchor="middle" fontSize={20} fontWeight={800} fill={MUTED} fontFamily="inherit">{i + 1}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export default Scene13;
