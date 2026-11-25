// Scene10 · 它真能干活：左=报表自动补同比列（条形示意，不编数），右=PPT 逐页生成
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, INK, LINE, MUTED, PAPER, easeInOut, easeOut, win, wobbleRect,
} from "./ui";

const BARS = [0.55, 0.8, 0.4, 0.65];

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const leftT = win(p, 0.06, 0.26);
  const colT = easeInOut(win(p, 0.32, 0.48));
  const fillT = win(p, 0.46, 0.74);
  const rightT = win(p, 0.18, 0.38);
  const pagesT = [0.44, 0.58, 0.72].map((t0) => easeOut(win(p, t0, t0 + 0.16)));
  const counter = 1 + pagesT.filter((v) => v > 0.5).length;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      {/* 左卡：销售表补同比 */}
      <Card x={70} y={560} w={470} h={540} rotate={-1.2} t={leftT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 28, top: 24, fontSize: 27, fontWeight: 900, color: INK, letterSpacing: 2 }}>销售表 · 补同比</div>
        <svg width={410} height={330} viewBox="0 0 410 330" style={{ position: "absolute", left: 28, top: 92 }}>
          {/* 网格线 */}
          {[0, 1, 2, 3].map((r) => (
            <path key={r} d={wobbleRect(2, 2 + r * 82, 300, 80, seed + r * 7)} fill="none" stroke={LINE} strokeWidth={2} opacity={easeOut(leftT)} />
          ))}
          {/* 同比新列（从右侧长出） */}
          <g opacity={colT > 0 ? 1 : 0}>
            <rect x={306} y={2} width={100 * colT} height={326} fill={accent} opacity={0.14} />
            <path d={wobbleRect(306, 2, 100, 326, seed + 41)} fill="none" stroke={accent} strokeWidth={2.5} opacity={colT} />
          </g>
          {/* 行内条形（示意波动，不编具体数值） */}
          {BARS.map((v, i) => (
            <rect key={i} x={310} y={26 + i * 82} width={78 * v * win(p, 0.5 + i * 0.06, 0.62 + i * 0.06)} height={26} rx={6} fill={accent} opacity={0.75} />
          ))}
          {/* 列头 */}
          <text x={318} y={-12} fontSize={24} fontWeight={900} fill={accent} fontFamily="inherit" opacity={colT}>同比</text>
        </svg>
        <div style={{ position: "absolute", left: 28, top: 452, display: "flex", alignItems: "center", gap: 10, opacity: win(p, 0.78, 0.9) }}>
          <svg width={40} height={34} viewBox="0 0 40 34">
            <Draw d="M5 19 L14 28 L34 6" draw={win(p, 0.78, 0.9)} color={accent} width={5} />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 800, color: INK }}>新列自动补好</span>
        </div>
      </Card>

      {/* 右卡：PPT 逐页生成 */}
      <Card x={566} y={560} w={450} h={540} rotate={1.3} t={rightT} seed={seed + 23}>
        <div style={{ position: "absolute", left: 28, top: 24, fontSize: 27, fontWeight: 900, color: INK, letterSpacing: 2 }}>说做 PPT</div>
        {[0, 1, 2].map((i) => {
          const t = pagesT[i];
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: 58 + i * 34, top: 100 - i * 14, width: 300, height: 220,
                background: PAPER, borderRadius: 12,
                border: "2px solid rgba(23,20,16,0.16)",
                boxShadow: "0 12px 26px rgba(23,20,16,0.12)",
                opacity: t, transform: `rotate(${-8 + i * 5}deg) translateY(${(1 - t) * 40}px)`,
              }}
            >
              <div style={{ position: "absolute", left: 20, top: 18, width: 150, height: 14, borderRadius: 7, background: i === 2 ? accent : "rgba(23,20,16,0.24)" }} />
              <div style={{ position: "absolute", left: 20, top: 52, width: 220, height: 10, borderRadius: 5, background: "rgba(23,20,16,0.12)" }} />
              <div style={{ position: "absolute", left: 20, top: 74, width: 180, height: 10, borderRadius: 5, background: "rgba(23,20,16,0.12)" }} />
              {i === 1 ? (
                <div style={{ position: "absolute", left: 20, top: 110, display: "flex", alignItems: "flex-end", gap: 10 }}>
                  {[34, 58, 44].map((h, k) => (
                    <div key={k} style={{ width: 34, height: h * win(p, 0.62 + k * 0.05, 0.76 + k * 0.05), background: accent, opacity: 0.7, borderRadius: 4 }} />
                  ))}
                </div>
              ) : null}
              <div style={{ position: "absolute", right: 14, bottom: 10, fontFamily: MONO_STACK, fontSize: 18, color: MUTED }}>{i + 1}/3</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 28, top: 452, fontFamily: MONO_STACK, fontSize: 26, fontWeight: 900, color: INK, opacity: win(p, 0.8, 0.92) }}>
          生成中… {counter}/3 页
        </div>
      </Card>
    </AbsoluteFill>
  );
};

export default Scene10;
