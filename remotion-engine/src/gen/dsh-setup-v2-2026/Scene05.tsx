// Scene05 · 步骤1 官网下载：浏览器搜 Harness，官网徽章亮起，防仿版
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, StepBadge, INK, LINE, MUTED, PAPER, easeOut, win, wobbleCircle, wobbleRect,
} from "./ui";

const QUERY = "DeepSeek Harness";

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const badgeT = win(p, 0.04, 0.18);
  const browserT = win(p, 0.08, 0.3);
  const nChar = Math.floor(QUERY.length * win(p, 0.22, 0.5));
  const siteT = win(p, 0.52, 0.68);
  const btnT = win(p, 0.58, 0.74);
  const rippleT = win(p, 0.74, 0.88);
  const fakeT = win(p, 0.78, 0.92);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />
      <StepBadge n={1} label="官网下载" t={badgeT} accent={accent} />

      <Card x={84} y={520} w={660} h={560} rotate={-1} t={browserT} seed={seed + 5}>
        {/* 标题栏三点 */}
        <div style={{ position: "absolute", left: 30, top: 26, display: "flex", gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: 8, background: LINE }} />
          ))}
        </div>
        {/* 搜索框 */}
        <div style={{ position: "absolute", left: 30, top: 74, right: 30, height: 78 }}>
          <svg width="100%" height="78" viewBox="0 0 600 78">
            <path d={wobbleRect(2, 2, 596, 74, seed + 7)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", left: 24, top: 20, display: "flex", alignItems: "center", gap: 14 }}>
            <Glyph kind="search" size={30} color={MUTED} />
            <span style={{ fontFamily: MONO_STACK, fontSize: 30, fontWeight: 700, color: INK, letterSpacing: 1 }}>
              {QUERY.slice(0, nChar)}
            </span>
            {nChar < QUERY.length && ((p * 60) % 2 < 1) ? (
              <span style={{ color: accent, fontSize: 30 }}>▏</span>
            ) : null}
          </div>
        </div>
        {/* 结果行：官网徽章 */}
        <div style={{ position: "absolute", left: 30, top: 196, right: 30, opacity: easeOut(siteT), transform: `translateY(${(1 - easeOut(siteT)) * 16}px)` }}>
          <div style={{ background: PAPER, border: `2.5px solid ${accent}`, borderRadius: 14, padding: "18px 22px", display: "flex", alignItems: "center", gap: 14, boxShadow: "0 8px 20px rgba(23,20,16,0.08)" }}>
            <Glyph kind="download" size={34} color={accent} />
            <div>
              <div style={{ fontSize: 27, fontWeight: 900, color: INK }}>DeepSeek Harness 桌面端</div>
              <div style={{ fontFamily: MONO_STACK, fontSize: 20, color: MUTED, marginTop: 2 }}>deepseek.com · 官网</div>
            </div>
          </div>
        </div>
        {/* 下载按钮 + 涟漪 */}
        <div style={{ position: "absolute", left: 170, top: 356, width: 260, height: 84 }}>
          <div
            style={{
              position: "absolute", inset: 0, borderRadius: 999, background: accent,
              display: "flex", alignItems: "center", justifyContent: "center",
              opacity: easeOut(btnT), transform: `scale(${0.85 + easeOut(btnT) * 0.15})`,
              boxShadow: "0 12px 26px rgba(200,69,45,0.32)",
            }}
          >
            <span style={{ color: "#FFF8EE", fontSize: 30, fontWeight: 900, letterSpacing: 4 }}>下载</span>
          </div>
          {rippleT > 0 ? [0, 0.25].map((d) => {
            const t = Math.max(0, Math.min(1, rippleT * 1.5 - d));
            return (
              <div
                key={d}
                style={{
                  position: "absolute", left: 108, top: 20, width: 44, height: 44, borderRadius: 999,
                  border: `3px solid ${accent}`, opacity: (1 - t) * 0.8,
                  transform: `scale(${0.5 + t * 3})`,
                }}
              />
            );
          }) : null}
        </div>
      </Card>

      {/* 防仿版小卡 */}
      <div style={{ position: "absolute", left: 660, top: 1000, opacity: easeOut(fakeT), transform: `rotate(2deg) scale(${0.9 + easeOut(fakeT) * 0.1})` }}>
        <div style={{ position: "relative", width: 300, height: 170, background: PAPER, borderRadius: 14, boxShadow: "0 14px 30px rgba(23,20,16,0.14)", border: "1.5px solid rgba(23,20,16,0.1)" }}>
          <div style={{ position: "absolute", left: 24, top: 22, fontSize: 24, fontWeight: 800, color: MUTED }}>xx-harness.cc</div>
          <div style={{ position: "absolute", left: 24, top: 62, width: 200, height: 12, borderRadius: 6, background: LINE }} />
          <div style={{ position: "absolute", left: 24, top: 88, width: 150, height: 12, borderRadius: 6, background: LINE }} />
          <svg width={300} height={170} style={{ position: "absolute", inset: 0 }}>
            <Draw d={`M40 130 L250 40`} draw={win(p, 0.82, 0.92)} color="#B8462C" width={7} />
            <Draw d={`M250 130 L40 40`} draw={win(p, 0.86, 0.96)} color="#B8462C" width={7} />
          </svg>
          <div style={{ position: "absolute", right: 14, bottom: 12, fontSize: 22, fontWeight: 900, color: "#B8462C" }}>认准官网，防仿版</div>
        </div>
      </div>

      {/* 手绘光标 */}
      {rippleT > 0.05 && rippleT < 0.6 ? (
        <div style={{ position: "absolute", left: 296, top: 470 + 10 * easeOut(rippleT * 2), fontSize: 40 }}>➤</div>
      ) : null}
      <svg width={80} height={80} style={{ position: "absolute", left: 270, top: 440, opacity: 0 }}>
        <path d={wobbleCircle(40, 40, 30, seed)} />
      </svg>
    </AbsoluteFill>
  );
};

export default Scene05;
