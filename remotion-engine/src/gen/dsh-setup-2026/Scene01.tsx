// Scene01 · 钩子：交付清单逐项打勾 + 62:00 时间码走动（首帧即画面事件）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Card, Draw, Glyph, Pop } from "./ui";
import {
  CHECK_PATH, INK, MUTED, easeInOut, easeOut, win, wobbleLine, wobbleRect,
} from "./ui";

const ITEMS = ["写稿", "配音", "渲染成片"];

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const cardT = win(p, 0.04, 0.22);
  const tcT = easeInOut(win(p, 0.12, 0.7));
  const totalMin = 62 * tcT;
  const mins = Math.floor(totalMin);
  const mm = String(mins).padStart(2, "0");
  const ss = String(Math.floor((totalMin - mins) * 60)).padStart(2, "0");
  const filmT = win(p, 0.76, 0.92);
  const arrowT = win(p, 0.68, 0.82);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      {/* 交付清单卡 */}
      <Card x={84} y={400} w={500} h={580} rotate={-1.2} t={cardT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 34, top: 30, fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 3 }}>交付清单</div>
        {ITEMS.map((label, i) => {
          const t0 = 0.18 + i * 0.15;
          const tick = win(p, t0, t0 + 0.12);
          const pop = win(p, t0 + 0.05, t0 + 0.16);
          return (
            <div key={label} style={{ position: "absolute", left: 34, top: 110 + i * 140, display: "flex", alignItems: "center", gap: 20 }}>
              <svg width={54} height={54} viewBox="0 0 54 54">
                <path d={wobbleRect(4, 4, 46, 46, seed + i * 11 + 2)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
                <Draw d={CHECK_PATH} draw={tick} color={accent} width={6} />
              </svg>
              <div style={{ fontSize: 32, fontWeight: 800, color: tick > 0.9 ? INK : MUTED, letterSpacing: 2, opacity: 0.25 + easeOut(pop) * 0.75 }}>
                {label}
              </div>
            </div>
          );
        })}
      </Card>

      {/* 大时间码 62:00 */}
      <div style={{ position: "absolute", right: 84, top: 470, textAlign: "right", opacity: cardT }}>
        <div style={{ fontSize: 24, color: MUTED, letterSpacing: 4 }}>独立跑完一条成片</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 64, fontWeight: 900, color: INK, letterSpacing: 2, marginTop: 8 }}>
          {mm}:{ss}
        </div>
        <svg width={300} height={16} style={{ marginTop: 10 }}>
          <Draw d={wobbleLine(2, 8, 298, 8, seed + 9)} draw={tcT} color={accent} width={4} />
        </svg>
      </div>

      {/* 成片卡 + 手绘箭头 */}
      <svg width={340} height={220} style={{ position: "absolute", right: 240, top: 640, overflow: "visible" }}>
        <Draw d={wobbleLine(310, 10, 40, 180, seed + 21, 3, 8)} draw={arrowT} color={MUTED} width={3} />
        <Draw d="M52 158 L38 182 L64 176" draw={arrowT > 0.8 ? 1 : (arrowT - 0.6) * 4} color={MUTED} width={3} />
      </svg>
      <Pop t={filmT} x={700} y={880}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#FFFCF4", border: `2.5px solid ${INK}`, borderRadius: 14, padding: "16px 22px", boxShadow: "0 14px 30px rgba(23,20,16,0.14)" }}>
          <Glyph kind="film" size={38} color={accent} />
          <div style={{ fontFamily: MONO_STACK, fontSize: 27, fontWeight: 800, color: INK }}>final.mp4</div>
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

export default Scene01;
