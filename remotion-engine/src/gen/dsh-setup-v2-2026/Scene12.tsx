// Scene11 · 定闹钟打工：日历翻到周五 → 闹钟响 → 周报自动落盘盖章
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, Stamp, INK, MUTED, PAPER, easeOut, win, wobbleCircle, wobbleRect,
} from "./ui";

const Scene11: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const cardT = win(p, 0.06, 0.26);
  const flipT = win(p, 0.3, 0.52);
  const ringT = win(p, 0.54, 0.7);
  const dropT = win(p, 0.66, 0.84);
  const stampT = win(p, 0.84, 0.96);
  const shake = ringT > 0 && ringT < 1 ? Math.sin(p * 70) * 8 * (1 - ringT) : 0;
  const docY = 420 + easeOut(dropT) * 440;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <div style={{ position: "absolute", left: 76, top: 366, fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 3, opacity: win(p, 0.04, 0.18) }}>
        定个闹钟，到点自动交
      </div>

      {/* 日历 */}
      <Card x={140} y={520} w={520} h={560} rotate={-1.2} t={cardT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96, background: accent, borderTopLeftRadius: 16, borderTopRightRadius: 16, opacity: 0.9 }} />
        <div style={{ position: "absolute", left: 34, top: 22, fontSize: 34, fontWeight: 900, color: "#FFF6EC", letterSpacing: 6 }}>11 月</div>
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: 120 + i * 220, top: -18, width: 14, height: 40, borderRadius: 7, background: INK, opacity: 0.75 }} />
        ))}
        {/* 网格点 */}
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 60 + (i % 5) * 90, top: 150 + Math.floor(i / 5) * 90, width: 12, height: 12, borderRadius: 6, background: "rgba(23,20,16,0.12)" }} />
        ))}
        {/* 翻页揭示周五 */}
        <div style={{ position: "absolute", inset: 0, opacity: flipT > 0.4 ? 1 : 0 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center" }}>
            <div style={{ fontSize: 84, fontWeight: 900, color: INK, letterSpacing: 6, opacity: flipT }}>周五</div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: accent, marginTop: 4, opacity: flipT }}>17:00</div>
          </div>
        </div>
        {/* 翻页动作页 */}
        {flipT > 0 && flipT < 0.75 ? (
          <div style={{ position: "absolute", left: 8, right: 8, top: 96, height: 440, background: PAPER, borderRadius: 12, transform: `scaleY(${Math.max(0.04, 1 - flipT * 1.3)})`, transformOrigin: "top center", opacity: 0.9 }} />
        ) : null}
      </Card>

      {/* 闹钟 */}
      <div style={{ position: "absolute", left: 700, top: 560, transform: `rotate(${shake}deg)` }}>
        <Glyph kind="alarm" size={150} color={INK} width={2.2} />
        {ringT > 0 && ringT < 1 ? [0, 0.3].map((d) => {
          const t = Math.max(0, Math.min(1, ringT * 1.6 - d));
          return (
            <div key={d} style={{ position: "absolute", left: 31, top: 31, width: 88, height: 88, borderRadius: 999, border: `3px solid ${accent}`, opacity: (1 - t) * 0.7, transform: `scale(${0.6 + t * 1.8})` }} />
          );
        }) : null}
      </div>
      <div style={{ position: "absolute", left: 726, top: 736, fontSize: 24, fontWeight: 800, color: MUTED, opacity: ringT }}>
        到点自动开工
      </div>

      {/* 周报文档落盘 */}
      <div style={{ position: "absolute", left: 620, top: docY, transform: `rotate(${(1 - easeOut(dropT)) * -8}deg)`, opacity: dropT > 0 ? 1 : 0 }}>
        <div style={{ position: "relative", width: 330, height: 220, background: PAPER, borderRadius: 12, boxShadow: "0 16px 36px rgba(23,20,16,0.16)", border: "1.5px solid rgba(23,20,16,0.12)" }}>
          <div style={{ position: "absolute", left: 24, top: 22, display: "flex", alignItems: "center", gap: 10 }}>
            <Glyph kind="doc" size={30} color={INK} />
            <span style={{ fontFamily: MONO_STACK, fontSize: 22, color: MUTED }}>周报.docx</span>
          </div>
          <div style={{ position: "absolute", left: 24, top: 84, width: 240, height: 12, borderRadius: 6, background: "rgba(23,20,16,0.14)" }} />
          <div style={{ position: "absolute", left: 24, top: 112, width: 200, height: 12, borderRadius: 6, background: "rgba(23,20,16,0.14)" }} />
          <Stamp text="周报" t={stampT} x={190} y={120} size={34} rotate={-10} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene11;
