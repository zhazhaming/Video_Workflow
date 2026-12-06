// Scene01 · 四个浏览器窗口并排摊开，向中心收拢，压成一个搜索输入框。
// 三态：① 4 个窗口依次弹入（同一份资料的残页）→ ② 窗口向中心收缩、淡出，计数 4→1
//       → ③ 输入框落在画面中部，下面排出三条结果。
// 确定性：位置固定、只用 win/easeOut 驱动；随机只用 rand(seed+k) 做轻微抖动。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Draw, Glyph, INK, LINE, MUTED, PAPER, SHADOW, easeOut, win, wobbleRect } from "./ui";

const W = 360;
const H = 244;
const WIN = [
  { x: 150, y: 452, rot: -1.6 },
  { x: 570, y: 436, rot: 1.2 },
  { x: 158, y: 726, rot: -0.8 },
  { x: 578, y: 742, rot: 1.6 },
];
const CX = 540;
const CY = 620;

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headT = win(p, 0, 0.1);
  const merge = win(p, 0.36, 0.66);
  const boxT = win(p, 0.5, 0.74);
  const typeT = win(p, 0.72, 0.9);
  const rowsT = win(p, 0.8, 0.94);
  const tagT = win(p, 0.86, 0.98);
  const count = Math.max(1, Math.round(4 - 3 * merge));
  const caret = Math.floor(p * 34) % 2 === 0;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 插件" light />

      <div style={{ position: "absolute", left: 76, top: 300, opacity: headT }}>
        <div style={{ fontSize: 28, letterSpacing: 5, color: MUTED }}>找一份资料</div>
        <div style={{ fontSize: 52, fontWeight: 900, color: INK, marginTop: 8, letterSpacing: 2 }}>开了几个窗口</div>
      </div>
      <div style={{ position: "absolute", right: 86, top: 292, textAlign: "right", opacity: headT }}>
        <div style={{ fontSize: 22, letterSpacing: 4, color: MUTED }}>窗口</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 112, fontWeight: 900, lineHeight: 1, color: merge > 0.5 ? accent : INK }}>{count}</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 22, color: MUTED }}>/ 4</div>
      </div>

      {/* 四个浏览器窗口（并排） */}
      {WIN.map((w, i) => {
        const t = 1;
        if (t <= 0) return null;
        const e = easeOut(t);
        const m = easeOut(merge);
        const cx = w.x + W / 2;
        const cy = w.y + H / 2;
        const dx = (CX - cx) * m;
        const dy = (CY - cy) * m;
        const s = 1 - 0.35 * m;
        const rot = w.rot * (1 - m);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: w.x + dx,
              top: w.y + dy,
              width: W,
              height: H,
              opacity: e * (1 - m * 0.98),
              transform: `rotate(${rot}deg) scale(${s})`,
              background: PAPER,
              borderRadius: 14,
              boxShadow: SHADOW,
            }}
          >
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              <path d={wobbleRect(5, 5, W - 10, H - 10, seed + i * 31)} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" opacity={0.82} />
            </svg>
            <div style={{ position: "absolute", left: 12, top: 10, right: 12, height: 20, borderBottom: `2px solid ${LINE}` }}>
              {[0, 1, 2].map((d) => (
                <div key={d} style={{ position: "absolute", left: 1 + d * 16, top: 5, width: 8, height: 8, borderRadius: 8, background: d === 0 ? accent : "rgba(23,20,16,0.26)" }} />
              ))}
              <div style={{ position: "absolute", left: 58, top: 3, right: 0, height: 10, borderRadius: 5, background: "rgba(23,20,16,0.06)" }} />
            </div>
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                style={{
                  position: "absolute", left: 14, top: 62 + k * 34, height: 13, borderRadius: 4,
                  width: [286, 236, 306, 204][k],
                  background: k === 0 ? "rgba(200,69,45,0.24)" : "rgba(23,20,16,0.13)",
                }}
              />
            ))}
          </div>
        );
      })}

      {/* 收拢后的输入框 */}
      {boxT > 0 && (
        <div
          style={{
            position: "absolute", left: 140, top: 1004, width: 420 + 380 * easeOut(boxT), height: 128,
            opacity: easeOut(boxT),
            transform: `scale(${0.92 + 0.08 * easeOut(boxT)})`,
            background: PAPER, borderRadius: 20, boxShadow: SHADOW,
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 800 132" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
            <path d={wobbleRect(6, 6, 788, 120, seed + 77)} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" opacity={0.9} />
          </svg>
          <div style={{ position: "absolute", left: 30, top: 40 }}>
            <Glyph kind="search" size={52} color={accent} />
          </div>
          <div style={{ position: "absolute", left: 100, top: 42, fontSize: 42, fontWeight: 800, color: INK, letterSpacing: 2 }}>
            竞品 资料
            {typeT > 0.2 && <span style={{ color: accent, opacity: caret ? 1 : 0 }}>|</span>}
          </div>
        </div>
      )}

      {/* 三条结果 */}
      {rowsT > 0 &&
        [0, 1, 2].map((k) => {
          const t = win(p, 0.82 + k * 0.04, 0.9 + k * 0.04);
          return (
            <div key={k} style={{ position: "absolute", left: 160 + k * 12, top: 1226 + k * 52, width: 740 - k * 60, height: 14, borderRadius: 7, background: k === 0 ? "rgba(200,69,45,0.30)" : "rgba(23,20,16,0.13)", opacity: easeOut(t), transform: `translateY(${(1 - easeOut(t)) * 14}px)` }} />
          );
        })}

      <div style={{ position: "absolute", left: 160, top: 1160, opacity: tagT, display: "flex", alignItems: "center", gap: 12 }}>
        <svg width={40} height={36} viewBox="0 0 50 40">
          <Draw d="M8 24 L20 36 L42 10" draw={win(p, 0.88, 0.96)} color={accent} width={5} />
        </svg>
        <span style={{ fontSize: 30, fontWeight: 800, color: MUTED, letterSpacing: 2 }}>一次搜完，再读原文</span>
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
