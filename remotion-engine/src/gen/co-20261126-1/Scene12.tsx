// Scene12 · 利润回投：成本下降 → 利润 → 再投研发 的飞轮，箭头闭环
// 三态：成本柱下降 → 利润区亮 → 飞轮开始转
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Cap, FAINT, FONT_STACK, GREEN, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, eo, seg } from "./ui";

const TAU = Math.PI * 2;
const CX = 540;
const CY = 640;
const R = 170;

const Scene12: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.08));
  const flywheel = seg(p, 0.12, 0.66);
  const profitOn = eo(seg(p, 0.44, 0.66));
  const noteOn = eo(seg(p, 0.7, 0.88));

  // 飞轮上的三个节点 + 一个流动点
  const nodes = [
    { label: "成本低", a: -Math.PI / 2 },
    { label: "利润高", a: -Math.PI / 2 + (TAU / 3) },
    { label: "再投研发", a: -Math.PI / 2 + (TAU * 2) / 3 },
  ];
  const dotA = -Math.PI / 2 + flywheel * TAU * 0.86;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="FLYWHEEL · COST → PROFIT → R&D" x={188} y={296} />
      <Cap text="UNIT 循环" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        成本低了，才有钱继续投研发
      </div>

      {/* 飞轮外环（虚线，随进度绘制） */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <circle
          cx={CX} cy={CY} r={R}
          fill="none" stroke={GREEN} strokeWidth={2.4} strokeDasharray="10 9"
          opacity={0.34 * Math.min(1, flywheel * 2)}
        />
        {/* 行进箭头 */}
        <circle
          cx={CX + Math.cos(dotA) * R}
          cy={CY + Math.sin(dotA) * R}
          r={11}
          fill={RED}
          opacity={flywheel > 0.03 ? 0.95 : 0}
        />
      </svg>

      {/* 三个节点 */}
      {nodes.map((n, i) => {
        const on = eo(seg(p, 0.16 + i * 0.11, 0.36 + i * 0.11));
        const x = CX + Math.cos(n.a) * R;
        const y = CY + Math.sin(n.a) * R;
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: x - 88, top: y - 40, width: 176, height: 80, borderRadius: 12,
              background: "rgba(253,250,244,0.96)", border: `2px solid ${on > 0.85 ? GREEN : `${INK}33`}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: FONT_STACK, fontSize: 23, fontWeight: 900,
              color: on > 0.85 ? GREEN : INK, opacity: 0.3 + on * 0.7,
              transform: `scale(${0.88 + on * 0.12})`, boxShadow: `0 14px 30px ${INK}14`,
            }}
          >
            {n.label}
          </div>
        );
      })}

      {/* 中心：利润读数 */}
      <div
        style={{
          position: "absolute", left: CX - 108, top: CY - 58, width: 216, height: 116, borderRadius: 14,
          background: "rgba(62,102,83,0.07)", border: `1.6px solid ${GREEN}44`,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          opacity: profitOn, transform: `scale(${0.9 + profitOn * 0.1})`,
        }}
      >
        <div style={{ fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2.4, color: FAINT }}>MARGIN</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 40, fontWeight: 900, color: GREEN, lineHeight: 1.1 }}>
          {Math.round(profitOn * 100)}%
        </div>
        <div style={{ fontFamily: FONT_STACK, fontSize: 14, color: INK_SOFT }}> reinvested</div>
      </div>

      <Hair x={188} y={880} w={704} color={GREEN} thickness={1.4} progress={noteOn} opacity={0.28} />
      <div style={{ position: "absolute", left: 190, top: 900, opacity: noteOn, transform: `translateY(${(1 - noteOn) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 27, fontWeight: 900, color: INK }}>
          这一圈转起来，<span style={{ color: RED }}>后来者更难追</span>
        </div>
        <div style={{ marginTop: 10, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, lineHeight: 1.5 }}>
          规模 → 成本 → 利润 → 研发，每一轮都把差距拉开一点
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1030, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: noteOn }}>
        SOURCE: DRONE INDUSTRY INSIGHTS · 规模效应
      </div>
    </AbsoluteFill>
  );
};

export default Scene12;
