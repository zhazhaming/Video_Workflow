// Scene03 · 7518 亿收入：一条收入长条 + 365 天刻度 + 免费聊天到变现
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  Hair,
  HArrow,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  eo,
  fmt,
  seg,
} from "./ui";

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const count = Math.round(7518 * eo(seg(p, 0.005, 0.05)));
  const bar = eo(seg(p, 0.03, 0.18));
  const daily = eo(seg(p, 0.1, 0.22));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="2025 · 总收入" x={188} y={292} color={INK_SOFT} />
      <Cap text="RMB 亿元" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={bar} opacity={0.65} />

      <div style={{ position: "absolute", left: 184, top: 386, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
        2025 年，腾讯收入
      </div>
      <div style={{ position: "absolute", left: 178, top: 418, display: "flex", alignItems: "baseline", gap: 14 }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 112, fontWeight: 800, color: INK, letterSpacing: -4, lineHeight: 1 }}>
          {fmt(count)}
        </div>
        <div style={{ fontFamily: FONT_STACK, fontSize: 34, fontWeight: 800, color: RED }}>亿</div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 548, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        TOTAL REVENUE · +13.9% YOY
      </div>

      {/* 收入长条 */}
      <div style={{ position: "absolute", left: 200, top: 646, width: 680, height: 94, background: `${INK}0C`, borderRadius: 6 }} />
      <div
        style={{
          position: "absolute",
          left: 200,
          top: 646,
          width: 680 * bar,
          height: 94,
          background: `linear-gradient(90deg, ${RED} 0%, ${RED}CC 100%)`,
          borderRadius: 6,
          opacity: 0.86,
        }}
      />
      <div style={{ position: "absolute", left: 220, top: 672, fontFamily: FONT_STACK, fontSize: 34, fontWeight: 900, color: "#FDF8EF", opacity: bar }}>
        7518 亿
      </div>
      <div style={{ position: "absolute", left: 220, top: 710, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: "rgba(253,248,239,0.8)", opacity: bar }}>
        GAMES · ADS · FINTECH & CLOUD
      </div>

      {/* 365 天刻度 */}
      <div
        style={{
          position: "absolute",
          left: 200,
          top: 774,
          width: 680,
          height: 18,
          backgroundImage: `repeating-linear-gradient(90deg, ${INK}66 0 1px, transparent 1px 9.32px)`,
          opacity: 0.58,
        }}
      />
      <div style={{ position: "absolute", left: 200, top: 808, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        365 天
      </div>
      <div style={{ position: "absolute", right: 200, top: 800, textAlign: "right", opacity: daily }}>
        <span style={{ fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>平均每天 </span>
        <span style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: RED }}>20.6 亿</span>
      </div>

      {/* 聊天免费 → 流量变现 */}
      <div
        style={{
          position: "absolute",
          left: 190,
          top: 960,
          width: 250,
          height: 104,
          borderRadius: 52,
          background: "rgba(253,250,244,0.94)",
          border: `2px solid ${BLUE}44`,
          boxShadow: `0 12px 26px ${INK}12`,
          opacity: daily,
          transform: `translateY(${(1 - daily) * 12}px)`,
        }}
      >
        <div style={{ position: "absolute", left: 30, top: 26, fontFamily: FONT_STACK, fontSize: 28, fontWeight: 800, color: INK }}>
          聊天不收费
        </div>
        <div style={{ position: "absolute", left: 31, top: 64, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.5, color: FAINT }}>
          FREE CHAT
        </div>
      </div>
      <HArrow x1={452} x2={626} y={1012} progress={daily} color={RED} opacity={0.7} thickness={2.4} />
      <div
        style={{
          position: "absolute",
          left: 650,
          top: 960,
          width: 226,
          height: 104,
          borderRadius: 8,
          background: `${RED}10`,
          border: `2px solid ${RED}66`,
          opacity: daily,
        }}
      >
        <div style={{ position: "absolute", left: 26, top: 22, fontFamily: FONT_STACK, fontSize: 27, fontWeight: 900, color: RED }}>
          流量变现
        </div>
        <div style={{ position: "absolute", left: 27, top: 61, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.5, color: INK_SOFT }}>
          游戏 / 广告 / 支付 / 云
        </div>
      </div>

      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        SOURCE: TENCENT 2025 ANNUAL REPORT
      </div>
    </AbsoluteFill>
  );
};

export default Scene03;
