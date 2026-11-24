// Scene08 · 权限旋钮：四档权限，默认直接拧到 Full access
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  SERIF_STACK,
  Stamp,
  Stage,
  eio,
  eo,
  seg,
} from "./ui";

const C = { x: 540, y: 760 };
const R = 230;

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r };
};

const TICKS = Array.from({ length: 19 }, (_, i) => -135 + i * 10);
const MODES = [
  { label: "SUPERVISED", x: 320, y: 490, deg: -135 },
  { label: "AUTO-EDIT", x: 760, y: 490, deg: -45 },
  { label: "AUTO", x: 320, y: 1010, deg: 135 },
  { label: "FULL ACCESS", x: 760, y: 1010, deg: 45 },
];

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const sweep = eio(seg(p, 0.03, 0.38));
  const angle = -135 + 180 * sweep;
  const tip = polar(angle, 178);
  const active = angle > 20;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Cap text="PERMISSION MODES" x={150} y={272} color={INK_SOFT} />
        <Cap text="DEFAULT" x={930} y={272} align="right" color={FAINT} />

        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <circle cx={C.x} cy={C.y} r={R} fill="none" stroke={BLUE} strokeOpacity={0.2} strokeWidth={2} />
          <circle cx={C.x} cy={C.y} r={R - 26} fill="none" stroke={BLUE} strokeOpacity={0.1} strokeWidth={1.5} />
          {TICKS.map((d) => {
            const a = polar(d, R - 8);
            const b = polar(d, d % 30 === 0 ? R - 30 : R - 18);
            return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={BLUE} strokeOpacity={0.35} strokeWidth={d % 30 === 0 ? 3 : 1.5} />;
          })}
          <path
            d={`M ${polar(-135, R - 46).x} ${polar(-135, R - 46).y} A ${R - 46} ${R - 46} 0 ${angle + 135 > 180 ? 1 : 0} 1 ${polar(angle, R - 46).x} ${polar(angle, R - 46).y}`}
            fill="none"
            stroke={RED}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.75}
          />
          <line x1={C.x} y1={C.y} x2={tip.x} y2={tip.y} stroke={RED} strokeWidth={5} strokeLinecap="round" />
          <circle cx={C.x} cy={C.y} r={16} fill={RED} />
          <circle cx={C.x} cy={C.y} r={7} fill="#FBF6EC" />
        </svg>

        {MODES.map((m) => (
          <div
            key={m.label}
            style={{
              position: "absolute",
              left: m.x,
              top: m.y,
              transform: "translate(-50%,-50%)",
              padding: "10px 18px",
              borderRadius: 999,
              border: `1.5px solid ${active && m.deg === 45 ? RED : BLUE}${active && m.deg === 45 ? "" : "44"}`,
              background: active && m.deg === 45 ? RED : "rgba(252,249,243,0.9)",
              color: active && m.deg === 45 ? "#FBF6EC" : INK_SOFT,
              fontFamily: MONO_STACK,
              fontSize: 18,
              letterSpacing: 2,
              whiteSpace: "nowrap",
              opacity: eo(seg(p, 0.12, 0.3)),
            }}
          >
            {m.label}
          </div>
        ))}

        <div style={{ position: "absolute", left: 540, top: 1080, transform: "translateX(-50%)", textAlign: "center" }}>
          <div style={{ fontFamily: SERIF_STACK, fontSize: 54, fontWeight: 700, color: active ? RED : INK, letterSpacing: 3 }}>
            {active ? "全开" : "待机"}
          </div>
          <div style={{ marginTop: 8, fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: FAINT }}>
            NEW THREADS · NO APPROVAL PROMPTS
          </div>
        </div>

        <Stamp text="DEFAULT" x={810} y={1220} size={34} rotate={7} t={seg(p, 0.5, 0.66)} color={RED} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene08;
