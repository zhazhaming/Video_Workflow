// Scene02 · 2006 回到源头：飞控板 = 三轴姿态环，抖动 → 锁定（三态：乱→修正→稳）
// 机制镜三态：before（姿态乱晃）→ 过程（控制环收紧）→ after（锁定水平）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, BLUE_SOFT, Cap, FAINT, FONT_STACK, GREEN, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Ruler, clamp01, eo, seg } from "./ui";

const W = 260; // 板宽
const H = 200; // 板高

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headOn = eo(seg(p, 0.0, 0.06));
  const boardOn = eo(seg(p, 0.02, 0.14));
  const jitterPhase = seg(p, 0.1, 0.5); // 抖动最强在这段
  const lockPhase = seg(p, 0.5, 0.82); // 锁定进程
  const steady = eo(lockPhase);

  // 抖动幅度：先大后小（确定性正弦叠加）
  const wob = (1 - steady) * jitterPhase;
  const a1 = Math.sin(jitterPhase * 22) * 9 * wob + Math.sin(jitterPhase * 37 + 1.3) * 4.5 * wob;
  const a2 = Math.cos(jitterPhase * 26 + 0.7) * 7 * wob + Math.cos(jitterPhase * 41 + 2.1) * 3 * wob;
  const rot = a2 * 0.55;

  // 芯片落位（飞控板上的 MCU）
  const chipOn = eo(seg(p, 0.1, 0.24));
  const labelOn = eo(seg(p, 0.5, 0.68));
  const arrowOn = eo(seg(p, 0.3, 0.5));

  const boardX = 300;
  const boardY = 440;
  const cx = boardX + W / 2;
  const cy = boardY + H / 2;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="2006 · SHENZHEN · FLIGHT CONTROLLER" x={188} y={296} />
      <Cap text="UNIT 板 / 姿态" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        它做的是航模的飞控板
      </div>

      {/* 水平基准线 */}
      <div style={{ position: "absolute", left: 150, top: cy - 1, width: 640, height: 2, background: GREEN, opacity: 0.28 * steady }} />
      <div style={{ position: "absolute", left: 150, top: cy - 8, width: 1.6, height: 18, background: GREEN, opacity: 0.5 * steady }} />
      <div style={{ position: "absolute", left: 786, top: cy - 8, width: 1.6, height: 18, background: GREEN, opacity: 0.5 * steady }} />

      {/* 飞控板本体（含姿态抖动） */}
      <div
        style={{
          position: "absolute",
          left: cx - W / 2 + a1,
          top: cy - H / 2 + a2 * 0.6,
          width: W,
          height: H,
          borderRadius: 8,
          background: "rgba(253,250,244,0.95)",
          border: `2px solid ${INK}44`,
          boxShadow: `0 20px 44px ${INK}18, inset 0 0 0 1px rgba(255,255,255,0.7)`,
          transform: `rotate(${rot}deg)`,
          opacity: boardOn,
          overflow: "hidden",
        }}
      >
        {/* PCB 走线 */}
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: 0.5 }}>
          {Array.from({ length: 9 }, (_, i) => {
            const y = 22 + i * 19;
            const on = eo(seg(p, 0.04 + i * 0.008, 0.14 + i * 0.008));
            return (
              <line
                key={i} x1={18} y1={y} x2={18 + (W - 36) * on} y2={y}
                stroke={BLUE} strokeWidth={1.1} opacity={0.42}
              />
            );
          })}
          {Array.from({ length: 5 }, (_, i) => (
            <circle key={i} cx={34 + i * 48} cy={H - 26} r={3.4} fill="none" stroke={BLUE} strokeWidth={1.1} opacity={0.4} />
          ))}
        </svg>

        {/* MCU 芯片 */}
        <div
          style={{
            position: "absolute", left: W / 2 - 44, top: H / 2 - 34, width: 88, height: 68,
            borderRadius: 4, background: INK, border: `1.4px solid ${INK}`,
            opacity: chipOn, transform: `scale(${0.7 + chipOn * 0.3})`,
          }}
        >
          {Array.from({ length: 7 }, (_, i) => (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: -7, top: 6 + i * 8.6, width: 7, height: 2.2, background: INK_SOFT }} />
              <div style={{ position: "absolute", right: -7, top: 6 + i * 8.6, width: 7, height: 2.2, background: INK_SOFT }} />
            </React.Fragment>
          ))}
          <div
            style={{
              position: "absolute", left: 0, right: 0, top: 26, textAlign: "center",
              fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: "#FBF6EC", opacity: 0.85,
            }}
          >
            IMU
          </div>
        </div>

        {/* 锁定后的绿色描边 */}
        <div
          style={{
            position: "absolute", inset: -1, borderRadius: 8, border: `2.4px solid ${GREEN}`,
            opacity: steady * 0.82, boxShadow: `0 0 0 4px ${GREEN}18`,
          }}
        />
      </div>

      {/* 姿态角标注 */}
      <div
        style={{
          position: "absolute", left: boardX - 132, top: cy - 16, fontFamily: MONO_STACK, fontSize: 15,
          letterSpacing: 1.6, color: wob > 0.25 ? RED : GREEN, opacity: boardOn,
        }}
      >
        {wob > 0.25 ? "PITCH ±" + (Math.abs(a1) * 3.2).toFixed(0) + "°" : "LOCKED 0.0°"}
      </div>
      <div style={{ position: "absolute", left: boardX - 132, top: cy + 10, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.6, color: FAINT, opacity: boardOn }}>
        {wob > 0.25 ? "ROLL ±" + (Math.abs(a2) * 2.6).toFixed(0) + "°" : "ROLL 0.0°"}
      </div>

      {/* 左：竖向刻度尺 */}
      <Ruler x={168} y={430} h={300} ticks={20} progress={boardOn} color={BLUE} label="ATTITUDE" />

      {/* 下方结论区 */}
      <Hair x={188} y={1010} w={704} color={BLUE} thickness={1.4} progress={labelOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 1030, opacity: labelOn, transform: `translateY(${(1 - labelOn) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 27, fontWeight: 900, color: INK }}>
          飞起来不难，
          <span style={{ color: RED }}>飞得稳才难</span>
        </div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
          板子要在气流里把姿态一直按回水平
        </div>
      </div>

      {/* 右下：三个传感器读数点，随 p 依次亮 */}
      {Array.from({ length: 3 }, (_, i) => {
        const on = eo(seg(p, 0.2 + i * 0.1, 0.34 + i * 0.1));
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: 742 + i * 52, top: 700, width: 38, height: 38, borderRadius: 999,
              border: `1.6px solid ${on > 0.6 ? GREEN : BLUE_SOFT}`, opacity: 0.3 + on * 0.7,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: MONO_STACK, fontSize: 12, color: on > 0.6 ? GREEN : BLUE_SOFT,
            }}
          >
            {["G", "A", "M"][i]}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 742, top: 754, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: arrowOn }}>
        陀螺 / 加速度 / 磁力
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
