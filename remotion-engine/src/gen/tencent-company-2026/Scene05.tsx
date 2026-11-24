// Scene05 · 广告 1450 亿 + 支付理财云 2294 亿：两张收入卡 + 14.39 亿月活
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  FAINT,
  FONT_STACK,
  Hair,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  eo,
  seg,
} from "./ui";

const QR = Array.from({ length: 49 }, (_, i) => ({
  x: i % 7,
  y: Math.floor(i / 7),
  on: [0, 1, 2, 5, 6, 7, 8, 12, 14, 16, 18, 21, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48].includes(i),
}));

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const left = eo(seg(p, 0.01, 0.12));
  const right = eo(seg(p, 0.06, 0.18));
  const bubbles = eo(seg(p, 0.12, 0.26));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="另外两块收入" x={188} y={292} color={INK_SOFT} />
      <Cap text="2025" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={BLUE} thickness={2} progress={left} opacity={0.55} />

      <Card x={352} y={790} w={320} h={430} opacity={left} scale={0.96 + left * 0.04} accent={RED}>
        <div style={{ position: "absolute", left: 24, top: 24, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
          MARKETING
        </div>
        <div style={{ position: "absolute", left: 24, top: 48, fontFamily: FONT_STACK, fontSize: 27, fontWeight: 800, color: INK }}>
          广告
        </div>
        <div style={{ position: "absolute", left: 22, top: 86, display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 54, fontWeight: 900, color: INK }}>1450</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: RED }}>亿</span>
        </div>
        <div style={{ position: "absolute", left: 24, top: 158, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT }}>
          商家买的是注意力
        </div>

        {/* 微信聊天气泡 */}
        <div style={{ position: "absolute", left: 24, top: 206, width: 72, height: 72, borderRadius: 20, background: `${BLUE}12`, border: `2px solid ${BLUE}55` }}>
          <div style={{ position: "absolute", left: 14, top: 18, width: 34, height: 24, borderRadius: 12, background: BLUE, opacity: 0.8 }} />
          <div style={{ position: "absolute", left: 16, top: 44, width: 6, height: 6, borderRadius: 3, background: BLUE }} />
        </div>
        <div style={{ position: "absolute", left: 112, top: 210, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT }}>
          微信月活
        </div>
        <div style={{ position: "absolute", left: 110, top: 236, fontFamily: MONO_STACK, fontSize: 38, fontWeight: 900, color: RED }}>
          14.39 亿
        </div>
        <div style={{ position: "absolute", left: 24, top: 312, width: 270, height: 70 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * 12,
                top: i * 17,
                width: 150 - i * 16,
                height: 26,
                borderRadius: 13,
                background: i === 0 ? RED : `${BLUE}22`,
                opacity: bubbles * (0.9 - i * 0.18),
              }}
            />
          ))}
        </div>
        <div style={{ position: "absolute", left: 24, top: 392, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.2, color: FAINT }}>
          ATTENTION → AD INVENTORY
        </div>
      </Card>

      <Card x={728} y={790} w={320} h={430} opacity={right} scale={0.96 + right * 0.04} accent={BLUE}>
        <div style={{ position: "absolute", left: 24, top: 24, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
          FINTECH & BUSINESS
        </div>
        <div style={{ position: "absolute", left: 24, top: 48, fontFamily: FONT_STACK, fontSize: 23, fontWeight: 800, color: INK }}>
          支付 · 理财 · 云
        </div>
        <div style={{ position: "absolute", left: 22, top: 84, display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 54, fontWeight: 900, color: INK }}>2294</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: BLUE }}>亿</span>
        </div>
        <div style={{ position: "absolute", left: 24, top: 156, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT }}>
          交易、理财和算力服务
        </div>

        {/* QR */}
        <div style={{ position: "absolute", left: 26, top: 208, width: 154, height: 154, background: "rgba(253,250,244,0.9)", border: `2px solid ${INK}25`, padding: 10 }}>
          {QR.map((q, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 10 + q.x * 19,
                top: 10 + q.y * 19,
                width: 17,
                height: 17,
                background: q.on ? INK : "transparent",
                opacity: q.on ? 0.78 : 0,
              }}
            />
          ))}
        </div>
        {/* 云 */}
        <svg width={142} height={110} viewBox="0 0 142 110" style={{ position: "absolute", left: 164, top: 228, opacity: right }}>
          <path
            d="M 38 78 C 16 78, 8 64, 14 52 C 8 36, 26 24, 40 30 C 48 10, 80 8, 90 30 C 112 26, 128 42, 122 58 C 136 64, 132 84, 112 84 L 38 84 Z"
            fill={`${BLUE}16`}
            stroke={BLUE}
            strokeWidth={3}
          />
          <path d="M 48 98 L 94 98" stroke={BLUE} strokeWidth={3} strokeLinecap="round" opacity={0.45} />
        </svg>
        <div style={{ position: "absolute", left: 24, top: 392, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.2, color: FAINT }}>
          PAYMENT · WEALTH · CLOUD
        </div>
      </Card>

      <div style={{ position: "absolute", left: 190, top: 1078, width: 700, height: 1, background: `${BLUE}22` }} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        SOURCE: TENCENT 2025 ANNUAL REPORT · 2026 Q2 RESULTS
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
