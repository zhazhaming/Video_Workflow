// Scene03 · 2013 Phantom：四个模块飞入合体成一台整机，团队 4 人 → 1 人
// 三态：散件（分离）→ 合体（组装动画）→ 一人开箱（门槛塌）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Bracket, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, PArrow, Paper, RED, clamp01, eo, seg } from "./ui";

const PARTS = [
  { name: "相机", angle: -90 },
  { name: "云台", angle: 0 },
  { name: "图传", angle: 90 },
  { name: "飞控", angle: 180 },
];

const WH = 380; // 机身占位

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const assemble = seg(p, 0.16, 0.52); // 合体进度
  const merged = eo(assemble);
  const teamOn = eo(seg(p, 0.58, 0.72));
  const resultOn = eo(seg(p, 0.76, 0.92));

  const cx = 540;
  const cy = 660;
  const r0 = 250; // 起始半径
  const r1 = 92; // 合体后半径

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="2013 · PHANTOM · INTEGRATION" x={188} y={296} />
      <Cap text="UNIT 件 / 人" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        四个模块，塞进一台整机
      </div>

      {/* 合体辅助环 */}
      <div
        style={{
          position: "absolute", left: cx - 200, top: cy - 200, width: 400, height: 400, borderRadius: "50%",
          border: `1.4px dashed ${BLUE}`, opacity: 0.18 * (1 - merged),
        }}
      />

      {/* 四个模块飞入 */}
      {PARTS.map((part, i) => {
        const rad = (part.angle * Math.PI) / 180;
        const fly = eo(seg(p, 0.1 + i * 0.05, 0.46 + i * 0.05));
        const r = r0 + (r1 - r0) * fly;
        const x = cx + Math.cos(rad) * r - 62;
        const y = cy + Math.sin(rad) * r - 30;
        const settled = fly > 0.96;
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: x, top: y, width: 124, height: 60,
              borderRadius: 8, background: "rgba(253,250,244,0.95)",
              border: `1.8px solid ${settled ? RED : INK}3A`,
              boxShadow: `0 12px 26px ${INK}14`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: settled ? RED : INK_SOFT,
              opacity: clamp01((fly - 0.02) * 6),
              transform: `scale(${1 - fly * 0.18})`,
            }}
          >
            {part.name}
          </div>
        );
      })}

      {/* 合体后的整机框 */}
      <div
        style={{
          position: "absolute", left: cx - WH / 2, top: cy - 78, width: WH, height: 156,
          borderRadius: 12, border: `2.4px solid ${RED}`, background: "rgba(178,56,42,0.05)",
          opacity: merged, transform: `scale(${0.86 + merged * 0.14})`,
          boxShadow: `0 18px 40px ${RED}1E`,
        }}
      >
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: 62, textAlign: "center",
            fontFamily: MONO_STACK, fontSize: 22, letterSpacing: 4, color: RED, fontWeight: 800,
          }}
        >
          PHANTOM
        </div>
      </div>
      <Bracket x={cx - WH / 2 - 12} y={cy - 90} w={WH + 24} h={180} t={merged} color={RED} />

      {/* 门槛：4 人 → 1 人 */}
      <Hair x={188} y={880} w={704} color={BLUE} thickness={1.4} progress={teamOn} opacity={0.28} />
      <div style={{ position: "absolute", left: 190, top: 900, opacity: teamOn, transform: `translateY(${(1 - teamOn) * 12}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>航拍门槛</div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 10 }}>
          <div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>以前</div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: INK }}>
              {Math.round(4 * teamOn)}
              <span style={{ fontSize: 20, fontWeight: 700, color: INK_SOFT }}> 人</span>
            </div>
          </div>
          <PArrow x1={368} y1={1000} x2={468} y2={1000} progress={teamOn} color={RED} opacity={0.75} />
          <div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>现在</div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: RED }}>
              {Math.max(1, Math.round(4 - 3 * teamOn))}
              <span style={{ fontSize: 20, fontWeight: 700, color: RED, opacity: 0.75 }}> 人</span>
            </div>
          </div>
          <div
            style={{
              marginLeft: 18, padding: "10px 18px", borderRadius: 8, background: "rgba(178,56,42,0.07)",
              border: `1.4px solid ${RED}33`, opacity: resultOn,
            }}
          >
            <div style={{ fontFamily: FONT_STACK, fontSize: 19, fontWeight: 800, color: RED }}>开箱就能飞</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1064, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, opacity: resultOn }}>
        一步到位，航拍不再是专业团队的活
      </div>
    </AbsoluteFill>
  );
};

export default Scene03;
