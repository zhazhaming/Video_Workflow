// Scene10 · 瓶颈：代理很多，调度和审批只有一个口
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  GREEN,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const DOTS = Array.from({ length: 18 }, (_, i) => ({
  x: 210 + ((i * 71) % 640),
  y: 640 + (i % 4) * 30,
  d: (i % 6) * 0.04,
}));

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const flow = seg(p, 0.08, 0.66);
  const out = eo(seg(p, 0.3, 0.5));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Cap text="ORCHESTRATION / QUEUE" x={150} y={500} color={INK_SOFT} />
        <Cap text="ONE GATE" x={930} y={500} align="right" color={RED} />

        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <path d="M 180 620 L 900 620 L 646 1000 L 434 1000 Z" fill={`${BLUE}08`} stroke={`${BLUE}44`} strokeWidth={2} />
          <path d="M 540 1000 L 540 1080" fill="none" stroke={RED} strokeWidth={5} opacity={0.7} />
          <path d="M 540 1070 L 720 1160" fill="none" stroke={RED} strokeWidth={5} opacity={0.55 * out} strokeDasharray={260} strokeDashoffset={260 * (1 - out)} />
          <circle cx={540} cy={1000} r={10 + 4 * Math.sin(p * 20)} fill={RED} opacity={0.85} />
        </svg>

        {["CLAUDE", "CODEX", "CURSOR", "OPENCODE"].map((t, i) => (
          <div
            key={t}
            style={{
              position: "absolute",
              left: 210,
              top: 670 + i * 64,
              padding: "6px 12px",
              border: `1px solid ${BLUE}44`,
              borderRadius: 4,
              background: "rgba(252,249,243,0.92)",
              fontFamily: MONO_STACK,
              fontSize: 14,
              letterSpacing: 2,
              color: INK_SOFT,
              opacity: eo(seg(p, 0.06 + i * 0.04, 0.2 + i * 0.04)),
            }}
          >
            {t}
          </div>
        ))}

        {DOTS.map((d, i) => {
          const t = Math.max(0, Math.min(1, flow * 1.25 - d.d));
          const x = d.x + (540 - d.x) * t;
          const y = d.y + (975 - d.y) * t;
          return <div key={i} style={{ position: "absolute", left: x, top: y, width: 9, height: 9, borderRadius: 5, background: i % 3 === 0 ? RED : BLUE, opacity: 0.2 + 0.6 * (1 - t) * (t > 0 ? 1 : 0) }} />;
        })}

        <div style={{ position: "absolute", left: 540, top: 1028, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: RED }}>
          SCHEDULING
        </div>

        <div style={{ opacity: eo(seg(p, 0.18, 0.38)) }}>
          <div
            style={{
              position: "absolute",
              right: 130,
              top: 1150,
              width: 280,
              height: 150,
              background: "rgba(252,249,243,0.96)",
              border: `1.5px solid ${GREEN}66`,
              borderRadius: 8,
              boxShadow: `0 14px 30px ${INK}14`,
              opacity: out,
              transform: `translateY(${(1 - out) * 24}px)`,
            }}
          >
            <div style={{ position: "absolute", left: 16, top: 14, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>OUTPUT</div>
            <div style={{ position: "absolute", left: 16, top: 42, fontFamily: MONO_STACK, fontSize: 17, color: INK }}>reviewed diff</div>
            <div style={{ position: "absolute", left: 16, top: 72, fontFamily: MONO_STACK, fontSize: 17, color: INK }}>commit + PR</div>
            <div style={{ position: "absolute", left: 16, bottom: 14, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: GREEN }}>ONE AT A TIME</div>
          </div>
        </div>

        <div style={{ position: "absolute", left: 150, top: 1270, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT, opacity: eo(seg(p, 0.42, 0.62)) }}>
          代理越多，入口越窄
        </div>
        <Cap text="QUEUE · APPROVE · MERGE" x={930} y={1270} align="right" color={FAINT} size={14} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene10;
