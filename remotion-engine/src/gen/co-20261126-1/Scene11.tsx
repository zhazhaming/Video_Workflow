// Scene11 · 四件必须一起调：四个齿轮咬合，缺一个就停转
// 三态：单转 → 咬合联动 → 抽掉一个（红叉）全停
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, clamp01, eo, seg } from "./ui";

const GEARS = [
  { name: "飞控", x: 430, y: 600, r: 82 },
  { name: "云台", x: 650, y: 600, r: 82 },
  { name: "图传", x: 540, y: 780, r: 82 },
  { name: "相机", x: 540, y: 470, r: 62 },
];

/** 齿轮：外圈齿 + 内圈辐条，rotation 由 phase 驱动 */
const Gear: React.FC<{ cx: number; cy: number; r: number; rot: number; color: string; opacity: number; teeth: number }> = ({
  cx, cy, r, rot, color, opacity, teeth,
}) => (
  <svg
    width={r * 2.6}
    height={r * 2.6}
    style={{ position: "absolute", left: cx - r * 1.3, top: cy - r * 1.3, opacity, transform: `rotate(${rot}deg)`, transformOrigin: "50% 50%" }}
  >
    <g stroke={color} fill="none" strokeWidth={4}>
      <circle cx={r * 1.3} cy={r * 1.3} r={r * 0.78} />
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2;
        const x1 = r * 1.3 + Math.cos(a) * r * 0.78;
        const y1 = r * 1.3 + Math.sin(a) * r * 0.78;
        const x2 = r * 1.3 + Math.cos(a) * r * 0.96;
        const y2 = r * 1.3 + Math.sin(a) * r * 0.96;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={7} strokeLinecap="round" />;
      })}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={r * 1.3} y1={r * 1.3}
            x2={r * 1.3 + Math.cos(a) * r * 0.6} y2={r * 1.3 + Math.sin(a) * r * 0.6}
            strokeWidth={3} opacity={0.5}
          />
        );
      })}
      <circle cx={r * 1.3} cy={r * 1.3} r={r * 0.16} fill={color} stroke="none" />
    </g>
  </svg>
);

const Scene11: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.08));
  const spin = seg(p, 0.1, 0.62);
  const breakOn = seg(p, 0.64, 0.84);
  const stop = 1 - eo(breakOn);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="FOUR MODULES · MESHED" x={188} y={296} />
      <Cap text="UNIT 件" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        这四个，得一起调
      </div>

      {/* 四个齿轮：相邻反向旋转（咬合） */}
      {GEARS.map((g, i) => {
        const on = eo(seg(p, 0.06 + i * 0.05, 0.24 + i * 0.05));
        const dir = i % 2 === 0 ? 1 : -1;
        const rot = dir * spin * 320 * stop;
        const isBroken = i === 3 && breakOn > 0.4;
        return (
          <React.Fragment key={i}>
            <Gear
              cx={g.x} cy={g.y} r={g.r}
              rot={rot}
              color={isBroken ? `${RED}66` : i === 3 ? "#8A6A2C" : RED}
              opacity={on * (isBroken ? 0.42 : 0.9)}
              teeth={Math.round(g.r / 7)}
            />
            <div
              style={{
                position: "absolute", left: g.x - 38, top: g.y - 19, width: 76, height: 38,
                display: "flex", alignItems: "center", justifyContent: "center",
                borderRadius: 999, background: "rgba(253,250,244,0.97)",
                border: `1.4px solid ${isBroken ? `${RED}55` : `${INK}22`}`,
                fontFamily: FONT_STACK, fontSize: 19, fontWeight: 900,
                color: isBroken ? `${RED}99` : INK, opacity: on,
              }}
            >
              {g.name}
            </div>
          </React.Fragment>
        );
      })}

      {/* 抽掉一个：红叉 */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: breakOn }}>
        <line x1={508} y1={438} x2={572} y2={502} stroke={RED} strokeWidth={7} strokeLinecap="round" />
        <line x1={572} y1={438} x2={508} y2={502} stroke={RED} strokeWidth={7} strokeLinecap="round" />
      </svg>
      <div
        style={{
          position: "absolute", left: 190, top: 856, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 3,
          color: RED, opacity: breakOn,
        }}
      >
        ▲ 少一件，整机体验直接掉档
      </div>

      <Hair x={188} y={906} w={704} color={BLUE} thickness={1.4} progress={CtrlEo(p)} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 926, opacity: CtrlEo(p), transform: `translateY(${(1 - CtrlEo(p)) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 900, color: INK }}>
          所以这四个，得<span style={{ color: RED }}>一起调</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1000, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: CtrlEo(p) }}>
        SOURCE: DJI 官方 · 垂直整合
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 0.001 }}>{String(clamp01(stop)) + INK_SOFT}</div>
    </AbsoluteFill>
  );
};

function CtrlEo(p: number) {
  return eo(seg(p, 0.7, 0.88));
}

export default Scene11;
