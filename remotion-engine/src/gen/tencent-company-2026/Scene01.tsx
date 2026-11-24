// Scene01 · 1307 亿 ÷ 11.6 万人 ≈ 113 万：员工点阵 × 钱摞 × 等式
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
  eo,
  eoq,
  fmt,
  seg,
} from "./ui";

const DOTS = Array.from({ length: 116 }, (_, i) => ({
  col: i % 10,
  row: Math.floor(i / 10),
  i,
}));

const BARS = Array.from({ length: 13 }, (_, i) => i);

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const eq = eo(seg(p, 0.0, 0.07));
  const money = eo(seg(p, 0.0, 0.055));
  const stamp = seg(p, 0.1, 0.18);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="2025 · 腾讯总人力成本" x={188} y={292} color={INK_SOFT} />
      <Cap text="UNIT 人 / 亿元" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={eq} opacity={0.7} />

      {/* 左：116 个点，1 点 = 1000 人 */}
      <div style={{ position: "absolute", left: 202, top: 470 }}>
        {DOTS.map((d) => {
          const on = eo(seg(p, 0.005 + d.i * 0.00075, 0.06 + d.i * 0.00075));
          return (
            <div
              key={d.i}
              style={{
                position: "absolute",
                left: d.col * 27,
                top: d.row * 27,
                width: 12,
                height: 12,
                borderRadius: 3,
                background: d.i % 10 === 0 ? RED : BLUE,
                opacity: 0.18 + on * 0.72,
                transform: `scale(${0.6 + on * 0.4})`,
              }}
            />
          );
        })}
      </div>
      <Cap text="1 点 = 1000 人" x={202} y={820} color={FAINT} size={15} />
      <div style={{ position: "absolute", left: 200, top: 852, fontFamily: FONT_STACK, fontSize: 42, fontWeight: 800, color: INK }}>
        115,849 人
      </div>
      <div style={{ position: "absolute", left: 202, top: 908, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>
        一年净增 5,291 人
      </div>

      {/* 右：13 摞钱，1 摞 = 100 亿 */}
      <div style={{ position: "absolute", left: 636, top: 402, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
        一年人力成本
      </div>
      <div
        style={{
          position: "absolute",
          left: 632,
          top: 438,
          fontFamily: MONO_STACK,
          fontSize: 64,
          fontWeight: 800,
          color: INK,
          letterSpacing: -1,
          opacity: money,
          transform: `translateY(${(1 - money) * 16}px)`,
        }}
      >
        1307 亿
      </div>
      <div style={{ position: "absolute", left: 636, top: 522, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        1 摞 = 100 亿
      </div>
      <div style={{ position: "absolute", left: 636, top: 564 }}>
        {BARS.map((i) => {
          const on = eo(seg(p, 0.01 + i * 0.006, 0.05 + i * 0.006));
          const h = 26;
          const y = 470 - i * 34;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top: y,
                width: 248 * on,
                height: h,
                borderRadius: 3,
                background: i % 4 === 0 ? RED : BLUE,
                opacity: 0.28 + on * 0.58,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.32)`,
              }}
            />
          );
        })}
      </div>

      {/* 等式 */}
      <div style={{ position: "absolute", left: 190, top: 1006, opacity: eq, transform: `translateY(${(1 - eq) * 18}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 26, letterSpacing: 2, color: INK_SOFT }}>
          1307 亿 ÷ 11.6 万人
        </div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 66, fontWeight: 900, color: RED, letterSpacing: -1 }}>
          ≈ 113 万 <span style={{ fontSize: 30, color: INK_SOFT, fontWeight: 700 }}>/ 人</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1132, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT, opacity: eq }}>
        人均数字来自总成本，不是到手工资
      </div>

      <Stamp text="人均" x={790} y={1122} size={42} rotate={-7} t={stamp} color={RED} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        SOURCE: TENCENT 2025 ANNUAL REPORT
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
