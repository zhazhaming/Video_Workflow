// Scene10 · Phantom 整机：四个模块沿四向飞到中心，合成一台无人机剖面
// 单句长镜（约 5.4s）：合体是本镜唯一事件，前 15% 就开始动
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Bracket, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, eo, seg } from "./ui";

const PARTS = [
  { name: "相机", sub: "CAM", dx: 0, dy: 1 },
  { name: "云台", sub: "GIMBAL", dx: -1, dy: 0 },
  { name: "图传", sub: "LINK", dx: 1, dy: 0 },
  { name: "飞控", sub: "IMU", dx: 0, dy: -1 },
];

const CX = 540;
const CY = 668;

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.08));
  const fly = seg(p, 0.06, 0.52);
  const merge = eo(seg(p, 0.46, 0.66));
  const resultOn = eo(seg(p, 0.62, 0.82));

  const R0 = 270;
  const R1 = 104;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="PHANTOM · ALL-IN-ONE AIRFRAME" x={188} y={296} />
      <Cap text="UNIT 件 / 台" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        四件全塞进一台整机
      </div>

      {/* 合体环 */}
      <div
        style={{
          position: "absolute", left: CX - 210, top: CY - 210, width: 420, height: 420, borderRadius: "50%",
          border: `1.4px dashed ${RED}`, opacity: 0.2 * (1 - merge),
        }}
      />

      {/* 四个模块 */}
      {PARTS.map((part, i) => {
        const f = eo(seg(p, 0.06 + i * 0.035, 0.42 + i * 0.045));
        const r = R0 + (R1 - R0) * f;
        const x = CX + part.dx * r;
        const y = CY + part.dy * r;
        const settled = f > 0.95;
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: x - 70, top: y - 44, width: 140, height: 88,
              borderRadius: 10, background: "rgba(253,250,244,0.96)",
              border: `2px solid ${settled ? RED : `${INK}33`}`,
              boxShadow: `0 14px 30px ${INK}16`,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
              opacity: Math.min(1, (f - 0.02) * 8),
              transform: `scale(${1 - f * 0.16})`,
            }}
          >
            <div style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 900, color: settled ? RED : INK }}>{part.name}</div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>{part.sub}</div>
          </div>
        );
      })}

      {/* 合体机身 */}
      <div
        style={{
          position: "absolute", left: CX - 190, top: CY - 76, width: 380, height: 152, borderRadius: 14,
          border: `2.6px solid ${RED}`, background: "rgba(178,56,42,0.055)",
          opacity: merge, transform: `scale(${0.84 + merge * 0.16})`, boxShadow: `0 18px 40px ${RED}1E`,
        }}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: 58, textAlign: "center", fontFamily: MONO_STACK, fontSize: 22, letterSpacing: 5, color: RED, fontWeight: 800 }}>
          PHANTOM
        </div>
      </div>
      <Bracket x={CX - 202} y={CY - 88} w={404} h={176} t={merge} color={RED} />

      {/* 结果 */}
      <Hair x={188} y={900} w={704} color={BLUE} thickness={1.4} progress={resultOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 920, opacity: resultOn, transform: `translateY(${(1 - resultOn) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 27, fontWeight: 900, color: INK }}>
          用户不用再<span style={{ color: RED }}>自己组</span>
        </div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
          买回来就是成品，飞控和云台已经在里面调好了
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1044, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: resultOn }}>
        SOURCE: DJI PHANTOM 2 VISION · 官方参数页
      </div>
    </AbsoluteFill>
  );
};

export default Scene10;
