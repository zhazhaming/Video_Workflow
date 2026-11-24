// Scene07 · 高薪飞轮：人 → 产品 → 收入 → 高薪 → 人
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  Hair,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  eo,
  pop,
  seg,
} from "./ui";

const NODES = [
  { x: 540, y: 610, label: "人", sub: "做事的人", color: RED },
  { x: 752, y: 820, label: "游戏 · 广告", sub: "产品", color: BLUE },
  { x: 540, y: 1030, label: "收入", sub: "7518 亿", color: RED },
  { x: 328, y: 820, label: "高薪", sub: "抢人", color: BLUE },
];

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const ring = eo(seg(p, 0.02, 0.2));
  const center = pop(seg(p, 0.08, 0.22));
  const orbit = eo(seg(p, 0.22, 0.55));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="高薪飞轮" x={188} y={292} color={INK_SOFT} />
      <Cap text="THE FLYWHEEL" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={ring} opacity={0.62} />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <circle
          cx={540}
          cy={820}
          r={210}
          fill="none"
          stroke={`${BLUE}55`}
          strokeWidth={3}
          strokeDasharray="14 11"
          strokeDashoffset={1320 * (1 - ring)}
          opacity={0.8}
        />
        <circle cx={540} cy={820} r={146} fill="none" stroke={`${RED}22`} strokeWidth={1.5} />
        {/* 四段箭头：沿顺时针方向 */}
        {[0, 1, 2, 3].map((i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / 2 + Math.PI / 4;
          const x = 540 + Math.cos(a) * 210;
          const y = 820 + Math.sin(a) * 210;
          const rot = (a * 180) / Math.PI + 90;
          const on = eo(seg(p, 0.25 + i * 0.05, 0.4 + i * 0.05));
          return (
            <polygon
              key={i}
              points="-10,-8 12,0 -10,8"
              fill={RED}
              opacity={on * 0.72}
              transform={`translate(${x} ${y}) rotate(${rot})`}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: 540,
          top: 820,
          transform: `translate(-50%,-50%) scale(${0.8 + center * 0.2})`,
          width: 190,
          height: 190,
          borderRadius: 95,
          background: "rgba(253,250,244,0.96)",
          border: `3px solid ${RED}66`,
          boxShadow: `0 18px 46px ${INK}18`,
          opacity: center,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontFamily: FONT_STACK, fontSize: 38, fontWeight: 900, color: INK }}>飞轮</div>
        <div style={{ marginTop: 4, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>KEEP TURNING</div>
      </div>

      {NODES.map((n, i) => {
        const on = pop(seg(p, 0.06 + i * 0.04, 0.2 + i * 0.04));
        const isWide = i === 1;
        return (
          <div
            key={n.label}
            style={{
              position: "absolute",
              left: n.x,
              top: n.y,
              transform: `translate(-50%,-50%) scale(${0.72 + on * 0.28})`,
              width: isWide ? 196 : 132,
              height: 132,
              borderRadius: isWide ? 66 : 66,
              background: "rgba(253,250,244,0.95)",
              border: `2.5px solid ${n.color}77`,
              boxShadow: `0 10px 24px ${INK}10`,
              opacity: on,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ fontFamily: FONT_STACK, fontSize: isWide ? 24 : 34, fontWeight: 900, color: n.color }}>{n.label}</div>
            <div style={{ marginTop: 7, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.2, color: INK_SOFT }}>{n.sub}</div>
          </div>
        );
      })}

      {/* 轨道上的流向标签 */}
      <div style={{ position: "absolute", left: 640, top: 690, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: RED, opacity: orbit }}>
        人做出产品
      </div>
      <div style={{ position: "absolute", left: 646, top: 952, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: RED, opacity: orbit }}>
        收入再养人
      </div>

      <div style={{ position: "absolute", left: 190, top: 1088, width: 700, height: 1, background: `${BLUE}22` }} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        MECHANISM: PEOPLE → PRODUCT → REVENUE → PAY
      </div>
    </AbsoluteFill>
  );
};

export default Scene07;
