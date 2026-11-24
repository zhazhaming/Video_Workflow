// Scene01 · 9 个月 60875 星：GitHub 档案 + 星形图纸 + 时间轴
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
  Stamp,
  Stage,
  eo,
  eoq,
  seg,
} from "./ui";

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 === 0 ? 272 : 116;
  return `${560 + Math.cos(a) * r},${700 + Math.sin(a) * r}`;
}).join(" ");

const MONTHS = ["FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV"];

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const count = Math.round(60875 * eoq(seg(p, 0.03, 0.55)));
  const draw = eo(seg(p, 0.02, 0.3));
  const travel = eo(seg(p, 0.2, 0.78));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="OPEN SOURCE DOSSIER" x={150} y={272} color={INK_SOFT} />
      <Cap text="2026.11" x={930} y={272} align="right" color={FAINT} />
      <Hair x={150} y={306} w={260} color={RED} thickness={2} progress={draw} opacity={0.7} />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <polygon
          points={STAR}
          fill="none"
          stroke={BLUE}
          strokeOpacity={0.2}
          strokeWidth={3}
          strokeDasharray={1500}
          strokeDashoffset={1500 * (1 - draw)}
        />
        <circle cx={560} cy={700} r={300} fill="none" stroke={BLUE} strokeOpacity={0.08} strokeWidth={1.5} />
      </svg>

      <div style={{ position: "absolute", left: 160, right: 160, top: 538, textAlign: "center", opacity: eo(seg(p, 0.05, 0.2)) }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 20, letterSpacing: 8, color: FAINT }}>GITHUB STARS</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: 574,
          textAlign: "center",
          fontFamily: MONO_STACK,
          fontSize: 132,
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: -3,
          color: INK,
          fontVariantNumeric: "tabular-nums",
          transform: `scale(${0.96 + 0.04 * eo(seg(p, 0.05, 0.3))})`,
        }}
      >
        {fmt(count)}
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 752, textAlign: "center", opacity: eo(seg(p, 0.2, 0.36)) }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 23, letterSpacing: 3, color: INK_SOFT }}>pingdotgg / t3code</div>
        <div style={{ marginTop: 18, display: "flex", justifyContent: "center", gap: 12 }}>
          {["MIT", "TYPESCRIPT", "OPEN SOURCE"].map((t) => (
            <div
              key={t}
              style={{
                padding: "8px 16px",
                border: `1.2px solid ${BLUE}44`,
                borderRadius: 999,
                fontFamily: MONO_STACK,
                fontSize: 16,
                letterSpacing: 2,
                color: INK_SOFT,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>

      {/* 9 个月时间轴 */}
      <div style={{ position: "absolute", left: 200, top: 1000, width: 680, height: 2, background: `${INK}22` }} />
      <div style={{ position: "absolute", left: 200, top: 1000, width: 680 * travel, height: 2, background: RED, opacity: 0.75 }} />
      {MONTHS.map((m, i) => {
        const x = 200 + (680 / (MONTHS.length - 1)) * i;
        const on = i / (MONTHS.length - 1) <= travel + 0.001;
        return (
          <React.Fragment key={m}>
            <div style={{ position: "absolute", left: x - 1, top: 992, width: 2, height: 18, background: on ? RED : `${INK}33` }} />
            {i % 3 === 0 || i === MONTHS.length - 1 ? (
              <div
                style={{
                  position: "absolute",
                  left: x,
                  top: 1030,
                  transform: "translateX(-50%)",
                  fontFamily: MONO_STACK,
                  fontSize: 15,
                  letterSpacing: 2,
                  color: on ? INK_SOFT : `${INK}55`,
                }}
              >
                {m}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 200 + 680 * travel,
          top: 1001,
          width: 16,
          height: 16,
          marginLeft: -8,
          marginTop: -8,
          borderRadius: 9,
          background: RED,
          boxShadow: `0 0 0 5px ${RED}22`,
          opacity: eo(seg(p, 0.2, 0.3)),
        }}
      />

      <div style={{ position: "absolute", left: 150, top: 1120, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: FAINT }}>
        CREATED 2026.02.08
      </div>
      <div style={{ position: "absolute", left: 150, top: 1160, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
        不到一年，冲进 6 万星
      </div>

      <Stamp text="9 MONTHS" x={760} y={1110} size={40} rotate={-7} t={seg(p, 0.58, 0.72)} color={RED} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene01;
