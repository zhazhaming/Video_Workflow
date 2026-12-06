// Scene01 · 70% = 每十台七台：10 架无人机剪影，7 架点亮并打勾
// 首帧画面事件：10 格阵列在前 15% 内点亮 7 格，观众 2 秒内读出「十中七」的关系
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, clamp01, eo, seg } from "./ui";
import { RingGauge, RollingNumber } from "./dataviz";

const COLS = 5;
const ROWS = 2;
const CELL = 104;
const GAP = 16;

/** 简化无人机剪影：四旋翼 + 机身 */
const Drone: React.FC<{ size: number; color: string; opacity: number; scale: number }> = ({ size, color, opacity, scale }) => {
  const s = size;
  const arm = s * 0.36;
  return (
    <svg width={s} height={s} style={{ position: "absolute", opacity, transform: `scale(${scale})` }}>
      <g stroke={color} strokeWidth={s * 0.035} strokeLinecap="round" fill="none">
        <line x1={s * 0.5} y1={s * 0.5} x2={s * 0.5 - arm} y2={s * 0.5 - arm} />
        <line x1={s * 0.5} y1={s * 0.5} x2={s * 0.5 + arm} y2={s * 0.5 - arm} />
        <line x1={s * 0.5} y1={s * 0.5} x2={s * 0.5 - arm} y2={s * 0.5 + arm} />
        <line x1={s * 0.5} y1={s * 0.5} x2={s * 0.5 + arm} y2={s * 0.5 + arm} />
        {[
          [s * 0.5 - arm, s * 0.5 - arm],
          [s * 0.5 + arm, s * 0.5 - arm],
          [s * 0.5 - arm, s * 0.5 + arm],
          [s * 0.5 + arm, s * 0.5 + arm],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={s * 0.16} strokeWidth={s * 0.03} />
        ))}
      </g>
      <rect
        x={s * 0.5 - s * 0.12} y={s * 0.5 - s * 0.075} width={s * 0.24} height={s * 0.15}
        rx={s * 0.03} fill={color} opacity={0.9}
      />
    </svg>
  );
};

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const gridW = COLS * CELL + (COLS - 1) * GAP;
  const gridH = ROWS * CELL + (ROWS - 1) * GAP;
  const left = 188;
  const top = 404;

  const titleOn = eo(seg(p, 0.0, 0.06));
  const hairOn = eo(seg(p, 0.0, 0.07));
  const bigOn = eo(seg(p, 0.42, 0.56));
  const stampOn = seg(p, 0.6, 0.68);
  const noteOn = eo(seg(p, 0.48, 0.6));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="GLOBAL CONSUMER DRONE SHARE" x={188} y={296} color={FAINT} />
      <Cap text="UNIT 台 / 10" x={892} y={296} align="right" color={FAINT} size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={hairOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 344, fontFamily: FONT_STACK, fontSize: 30,
          fontWeight: 800, color: INK, opacity: titleOn, transform: `translateY(${(1 - titleOn) * 10}px)`,
        }}
      >
        全球消费级无人机，每十台：
      </div>

      {/* 10 格：前 7 格点亮（大疆） */}
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const isDji = i < 7;
        const t = seg(p, 0.02 + i * 0.012, 0.14 + i * 0.012);
        const e = eo(t);
        const on = clamp01(e);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: left + col * (CELL + GAP),
              top: top + row * (CELL + GAP),
              width: CELL,
              height: CELL,
              borderRadius: 10,
              background: isDji ? "rgba(178,56,42,0.055)" : "rgba(69,75,87,0.035)",
              border: isDji ? `2px solid ${RED}` : `1.4px solid ${INK}22`,
              boxShadow: isDji ? `0 12px 26px ${RED}22` : "none",
              opacity: 0.25 + on * 0.75,
              transform: `translateY(${(1 - e) * 16}px) scale(${0.9 + e * 0.1})`,
            }}
          >
            <div style={{ position: "absolute", left: CELL / 2 - 44, top: CELL / 2 - 46 }}>
              <Drone size={88} color={isDji ? RED : FAINT} opacity={isDji ? 0.92 : 0.34} scale={0.86 + on * 0.14} />
            </div>
            <div
              style={{
                position: "absolute", left: 0, right: 0, bottom: 10, textAlign: "center",
                fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2,
                color: isDji ? RED : FAINT, opacity: 0.55 + on * 0.4,
              }}
            >
              {isDji ? "DJI" : "—"}
            </div>
            {isDji ? (
              <div
                style={{
                  position: "absolute", right: 9, top: 9, width: 20, height: 20, borderRadius: 999,
                  background: RED, opacity: clamp01((t - 0.35) * 3),
                  transform: `scale(${0.5 + clamp01((t - 0.35) * 3) * 0.5})`,
                }}
              >
                <svg width={20} height={20} viewBox="0 0 20 20">
                  <path d="M5 10.5 L8.5 14 L15 6.5" fill="none" stroke="#FBF6EC" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            ) : null}
          </div>
        );
      })}

      {/* 右侧：环形仪表 + 滚动数值（点阵右侧空白区） */}
      <div style={{ position: "absolute", left: 716, top: 540, opacity: bigOn }}>
        <RingGauge
          value={70}
          progress={seg(p, 0.28, 0.6)}
          x={110}
          y={112}
          r={78}
          stroke={15}
          color={RED}
        />
        <div style={{ position: "absolute", left: 110 - 76 - 15, top: 112 - 32, width: (76 + 15) * 2, textAlign: "center" }}>
          <RollingNumber
            target={70}
            progress={seg(p, 0.28, 0.58)}
            suffix="%"
            size={62}
            color={RED}
            x={0}
            y={0}
          />
        </div>
        <div
          style={{
            position: "absolute", left: 110 - 76 - 15, top: 112 + 92, width: (76 + 15) * 2, textAlign: "center",
            fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2.4, color: FAINT,
          }}
        >
          GLOBAL SHARE
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 190, top: 700, width: 480, fontFamily: FONT_STACK, fontSize: 24,
          lineHeight: 1.55, color: INK_SOFT, opacity: noteOn, transform: `translateY(${(1 - noteOn) * 12}px)`,
        }}
      >
        十台里七台是大疆，第二名只能分剩下的三成。
      </div>
      <div style={{ position: "absolute", left: 190, top: 800, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT, opacity: noteOn }}>
        SOURCE: DRONE INDUSTRY INSIGHTS · 第三方估算
      </div>

      <Stamp text="七成" x={790} y={1000} size={44} rotate={-6} t={stampOn} color={RED} />
      <Hair x={188} y={1062} w={704} color={BLUE} thickness={1.4} progress={noteOn} opacity={0.28} />
    </AbsoluteFill>
  );
};

export default Scene01;
