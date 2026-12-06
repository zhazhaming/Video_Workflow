// Scene07 · 四个位置（搜/写/记/出片）依次补上，其中一个被圈成「每周三次」；底部灶台 + 菜谱收尾。
// 三态：① 四张空卡入场 → ② 四张卡依次打勾，「搜」被红圈圈住 → ③ 灶台/菜谱入场，盖章「先装一个」。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Draw, Glyph, INK, MUTED, PAPER, SHADOW, Stamp, easeOut, win, wobbleEllipse, wobbleRect } from "./ui";

const SLOTS = [
  { label: "搜", kind: "search" as const, sub: "一个搜索框", x: 120, y: 470 },
  { label: "写", kind: "doc" as const, sub: "四种文件", x: 540, y: 470 },
  { label: "记", kind: "chat" as const, sub: "翻回旧结论", x: 120, y: 722 },
  { label: "出片", kind: "film" as const, sub: "12 个阶段", x: 540, y: 722 },
];
const CW = 400;
const CH = 224;

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headT = win(p, 0, 0.08);
  const ringT = win(p, 0.52, 0.64);
  const kitchenT = win(p, 0.66, 0.8);
  const stampT = win(p, 0.84, 0.94);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 选型" light />

      <div style={{ position: "absolute", left: 76, top: 302, opacity: headT }}>
        <div style={{ fontSize: 28, letterSpacing: 5, color: MUTED }}>四个位置</div>
        <div style={{ fontSize: 50, fontWeight: 900, color: INK, marginTop: 8, letterSpacing: 2 }}>先补哪一个</div>
      </div>

      {SLOTS.map((s, i) => {
        const t = win(p, 0.02 + i * 0.05, 0.14 + i * 0.05);
        const fill = win(p, 0.26 + i * 0.05, 0.34 + i * 0.05);
        if (t <= 0) return null;
        const e = easeOut(t);
        const isTarget = i === 0;
        const ringS = isTarget ? easeOut(ringT) : 0;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute", left: s.x, top: s.y + (1 - e) * 40, width: CW, height: CH, opacity: e,
              transform: `scale(${0.94 + 0.06 * e})`, background: PAPER, borderRadius: 20, boxShadow: SHADOW,
            }}
          >
            <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: "absolute", inset: 0 }}>
              <path d={wobbleRect(7, 7, CW - 14, CH - 14, seed + i * 23)} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" opacity={0.85} />
              {ringS > 0 && (
                <path d={wobbleEllipse(CW / 2, CH / 2, CW / 2 - 8, CH / 2 - 10, seed + 99, 6)} fill="none" stroke={accent} strokeWidth={7} strokeLinecap="round" opacity={0.92} strokeDasharray={1} pathLength={1} strokeDashoffset={1 - ringS} />
              )}
            </svg>
            <div style={{ position: "absolute", left: 34, top: 60 }}>
              <Glyph kind={s.kind} size={66} color={INK} />
            </div>
            <div style={{ position: "absolute", left: 118, top: 58, fontSize: 52, fontWeight: 900, color: INK, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ position: "absolute", left: 120, top: 128, fontSize: 24, color: MUTED, letterSpacing: 1 }}>{s.sub}</div>
            {fill > 0.4 && (
              <svg width={52} height={46} viewBox="0 0 50 40" style={{ position: "absolute", right: 22, top: 20, opacity: easeOut(fill) }}>
                <Draw d="M8 24 L20 36 L42 10" draw={win(fill, 0.2, 1)} color={accent} width={5.6} />
              </svg>
            )}
            {isTarget && ringT > 0.5 && (
              <div style={{ position: "absolute", left: 30, top: -30, padding: "4px 16px", border: `3px solid ${accent}`, borderRadius: 11, background: PAPER, color: accent, fontSize: 26, fontWeight: 900, letterSpacing: 2, transform: "rotate(-5deg)", opacity: easeOut(ringT) }}>
                每周三次
              </div>
            )}
          </div>
        );
      })}

      {/* 厨房类比：灶台 + 菜谱 */}
      <div style={{ position: "absolute", left: 128, top: 1000, width: 820, opacity: kitchenT, transform: `translateY(${(1 - easeOut(kitchenT)) * 28}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 300, height: 180, background: PAPER, borderRadius: 16, boxShadow: SHADOW }}>
          <svg width={300} height={180} viewBox="0 0 300 180" style={{ position: "absolute", inset: 0 }}>
            <path d={wobbleRect(6, 6, 288, 168, seed + 7)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
            <circle cx={96} cy={74} r={38} fill="none" stroke={INK} strokeWidth={3} />
            <circle cx={202} cy={74} r={32} fill="none" stroke={INK} strokeWidth={3} />
            <path d="M62 142 L124 142" stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <path d="M180 142 L240 142" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: -44, textAlign: "center", fontSize: 28, fontWeight: 800, color: MUTED, letterSpacing: 3 }}>灶台</div>
        </div>
        <div style={{ position: "absolute", left: 400, top: 0, width: 260, height: 180, background: PAPER, borderRadius: 16, boxShadow: SHADOW, transform: "rotate(2.5deg)" }}>
          <svg width={260} height={180} viewBox="0 0 260 180" style={{ position: "absolute", inset: 0 }}>
            <path d={wobbleRect(6, 6, 248, 168, seed + 13)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
          </svg>
          {[0, 1, 2, 3].map((k) => (
            <div key={k} style={{ position: "absolute", left: 32, top: 42 + k * 32, height: 11, width: [190, 156, 176, 124][k], borderRadius: 5, background: k === 0 ? "rgba(200,69,45,0.30)" : "rgba(23,20,16,0.14)" }} />
          ))}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: -44, textAlign: "center", fontSize: 28, fontWeight: 800, color: MUTED, letterSpacing: 3 }}>菜谱</div>
        </div>
      </div>

      <Stamp text="先装一个" t={stampT} x={220} y={1230} size={36} rotate={-7} />
      <div style={{ position: "absolute", left: 420, top: 1256, opacity: win(p, 0.9, 1), fontSize: 28, fontWeight: 800, color: MUTED, letterSpacing: 2 }}>
        其余先卸掉
      </div>
    </AbsoluteFill>
  );
};

export default Scene07;
