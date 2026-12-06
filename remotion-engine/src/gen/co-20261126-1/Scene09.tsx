// Scene09 · 2013 转折：时间轴推到 2013，一根游标钉在节点上
// 单句镜：年份落点 + 时代刻度，节奏短促
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, clamp01, eo, seg } from "./ui";
import { RollingNumber } from "./dataviz";

const YEARS = [2006, 2008, 2010, 2011, 2012, 2013, 2015, 2018, 2021, 2024];
const HIT = 2013;

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.08));
  const travel = eo(seg(p, 0.1, 0.62));
  const hitOn = seg(p, 0.55, 0.72);
  const stampOn = seg(p, 0.66, 0.8);

  const hitIdx = YEARS.indexOf(HIT);
  const axisX = 168;
  const axisW = 744;
  const axisY = 640;
  const cursorX = axisX + (axisW * (hitIdx / (YEARS.length - 1))) * travel;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="TIMELINE · PIVOT YEAR" x={188} y={296} />
      <Cap text="UNIT 年" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        做到 2013 年，转折来了
      </div>

      {/* 主时间轴 */}
      <div style={{ position: "absolute", left: axisX, top: axisY, width: axisW * travel, height: 2.4, background: RED, opacity: 0.42 }} />
      {YEARS.map((y, i) => {
        const x = axisX + (axisW * i) / (YEARS.length - 1);
        const on = eo(seg(p, 0.08 + i * 0.03, 0.2 + i * 0.03));
        const isHit = y === HIT;
        const active = isHit && hitOn > 0.4;
        return (
          <React.Fragment key={y}>
            <div
              style={{
                position: "absolute", left: x - 1, top: axisY - (isHit ? 22 : 11), width: isHit ? 3 : 1.6,
                height: isHit ? 44 : 22, background: active ? RED : `${INK}55`, opacity: on,
              }}
            />
            <div
              style={{
                position: "absolute", left: x - 40, top: axisY + (isHit ? 32 : 20), width: 80, textAlign: "center",
                fontFamily: MONO_STACK, fontSize: isHit ? 20 : 14, letterSpacing: 1.4,
                fontWeight: isHit ? 800 : 500, color: active ? RED : isHit ? INK : FAINT, opacity: on,
              }}
            >
              {y}
            </div>
          </React.Fragment>
        );
      })}

      {/* 游标 */}
      <div
        style={{
          position: "absolute", left: cursorX - 1, top: axisY - 120, width: 2, height: 120,
          background: RED, opacity: 0.5 * (1 - hitOn * 0.4),
        }}
      />
      <div
        style={{
          position: "absolute", left: cursorX - 7, top: axisY - 128, width: 14, height: 14,
          borderRadius: 999, background: RED, opacity: 0.9,
        }}
      />

      {/* 2013 大数字（滚动到位） */}
      <div style={{ position: "absolute", left: 188, top: 760, opacity: hitOn, transform: `translateY(${(1 - hitOn) * 18}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>PIVOT</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 6 }}>
          <RollingNumber
            target={2013}
            progress={seg(p, 0.5, 0.78)}
            size={104}
            color={RED}
            x={0}
            y={0}
          />
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 190, top: 906, width: 500, fontFamily: FONT_STACK, fontSize: 23,
          lineHeight: 1.55, color: INK_SOFT, opacity: hitOn, transform: `translateY(${(1 - hitOn) * 12}px)`,
        }}
      >
        飞控磨了七年，下一件事是把它装进能直接买到的整机。
      </div>
      <div style={{ position: "absolute", left: 190, top: 1004, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: hitOn }}>
        SOURCE: DJI PHANTOM 产品线 · 2013
      </div>

      <Stamp text="转折" x={800} y={836} size={42} rotate={-7} t={stampOn} color={RED} />
      <Hair x={188} y={1050} w={704} color={BLUE} thickness={1.4} progress={hitOn} opacity={0.24} />
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 0.001 }}>{String(clamp01(travel)) + INK_SOFT}</div>
    </AbsoluteFill>
  );
};

export default Scene09;
