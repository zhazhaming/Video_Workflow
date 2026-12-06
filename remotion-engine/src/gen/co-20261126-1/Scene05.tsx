// Scene05 · 四个核心件全攥在手里：2×2 模块块，逐个点亮并连成闭环
// 三态：空位（虚线）→ 逐个装入（落位）→ 闭环（连线 + 中心「整机」）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bracket, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, clamp01, eo, seg } from "./ui";
import { RingGauge } from "./dataviz";

const MODS = [
  { name: "飞控", sub: "FLIGHT CTRL", x: 0, y: 0 },
  { name: "云台", sub: "GIMBAL", x: 1, y: 0 },
  { name: "图传", sub: "VIDEO LINK", x: 0, y: 1 },
  { name: "相机", sub: "CAMERA", x: 1, y: 1 },
];

const BW = 250;
const BH = 150;
const GAP = 34;

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const loopOn = eo(seg(p, 0.5, 0.68));
  const centerOn = eo(seg(p, 0.64, 0.8));
  const noteOn = eo(seg(p, 0.74, 0.9));

  const gw = BW * 2 + GAP;
  const gh = BH * 2 + GAP;
  const left = 540 - gw / 2;
  const top = 452;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="VERTICAL INTEGRATION · 4 MODULES" x={188} y={296} />
      <Cap text="UNIT 件" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        四件全在自己手里
      </div>

      {/* 闭环连线（四块之间） */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: loopOn * 0.72 }}>
        <polyline
          points={[
            `${left + BW / 2},${top + BH / 2}`,
            `${left + BW + GAP + BW / 2},${top + BH / 2}`,
            `${left + BW + GAP + BW / 2},${top + BH + GAP + BH / 2}`,
            `${left + BW / 2},${top + BH + GAP + BH / 2}`,
            `${left + BW / 2},${top + BH / 2}`,
          ].join(" ")}
          fill="none"
          stroke={RED}
          strokeWidth={2}
          strokeDasharray="9 8"
        />
      </svg>

      {/* 四个模块 */}
      {MODS.map((m, i) => {
        const inT = seg(p, 0.12 + i * 0.08, 0.3 + i * 0.08);
        const e = eo(inT);
        const x = left + m.x * (BW + GAP);
        const y = top + m.y * (BH + GAP);
        return (
          <div key={i}>
            {/* 虚线空位 */}
            <div
              style={{
                position: "absolute", left: x, top: y, width: BW, height: BH, borderRadius: 12,
                border: `1.6px dashed ${INK}30`, opacity: 1 - e,
              }}
            />
            {/* 装入的模块 */}
            <div
              style={{
                position: "absolute", left: x, top: y, width: BW, height: BH, borderRadius: 12,
                background: "rgba(253,250,244,0.95)", border: `2px solid ${RED}66`,
                boxShadow: `0 16px 34px ${INK}16`, opacity: e,
                transform: `translateY(${(1 - e) * 22}px) scale(${0.9 + e * 0.1})`,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <div style={{ fontFamily: FONT_STACK, fontSize: 34, fontWeight: 900, color: INK }}>{m.name}</div>
              <div style={{ fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2.4, color: FAINT }}>{m.sub}</div>
              <div style={{ position: "absolute", left: 0, top: 0, width: 4, height: BH, background: RED, opacity: 0.5, borderRadius: "12px 0 0 12px" }} />
            </div>
          </div>
        );
      })}

      {/* 中心」自研「标识 + 环形仪表 */}
      <div
        style={{
          position: "absolute", left: 540 - 46, top: top + BH + GAP / 2 - 46, width: 92, height: 92,
          borderRadius: 999, background: RED, display: "flex", alignItems: "center", justifyContent: "center",
          opacity: centerOn, transform: `scale(${0.6 + centerOn * 0.4})`,
          boxShadow: `0 10px 26px ${RED}44`,
        }}
      >
        <span style={{ fontFamily: FONT_STACK, fontSize: 22, fontWeight: 900, color: "#FBF6EC", letterSpacing: 2 }}>自研</span>
      </div>
      <RingGauge
        value={100}
        progress={seg(p, 0.5, 0.78)}
        x={812}
        y={top + gh / 2}
        r={54}
        stroke={12}
        color={RED}
      />
      <div
        style={{
          position: "absolute", left: 812 - 54, top: top + gh / 2 - 13, width: 108, textAlign: "center",
          fontFamily: MONO_STACK, fontSize: 26, fontWeight: 900, color: RED,
          opacity: eo(seg(p, 0.58, 0.78)),
        }}
      >
        {Math.round(4 * eo(seg(p, 0.56, 0.8)))}/4
      </div>
      <div
        style={{
          position: "absolute", left: 812 - 54, top: top + gh / 2 + 22, width: 108, textAlign: "center",
          fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.8, color: FAINT,
          opacity: eo(seg(p, 0.62, 0.82)),
        }}
      >
        核心件自研
      </div>
      <Bracket x={left - 16} y={top - 16} w={gw + 32} h={gh + 32} t={loopOn} color={RED} corner={26} />

      {/* 结论 */}
      <Hair x={188} y={892} w={704} color="#2C5578" thickness={1.4} progress={noteOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 912, opacity: noteOn, transform: `translateY(${(1 - noteOn) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 900, color: INK }}>
          自己研发，<span style={{ color: RED }}>自己造</span>
        </div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
          零件能买，四件的协同买不到
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1042, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: noteOn }}>
        SOURCE: DJI 官方 · 产品与业务
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
