// Scene07 · 规模摊薄成本：单位成本曲线（平滑曲线 + 面积渐变 + 点位标注）→ 利润回投闭环
// 三态：小量（成本高）→ 放量（曲线下压、面积填满）→ 利润回投（闭环）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, GREEN, Hair, INK, INK_SOFT, MONO_STACK, PArrow, Paper, RED, eo, seg } from "./ui";
import { Callout, Grid, GrowthCurve } from "./dataviz";

const CX = 200;
const CY = 470;
const CW = 520;
const CH = 300;

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const draw = seg(p, 0.08, 0.52);
  const loopOn = eo(seg(p, 0.64, 0.88));

  // 单位成本曲线：量越大单价越低（1/x 形），采样后交给平滑曲线组件
  const N = 26;
  const points = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const cost = 0.94 / (0.34 + t * 1.62);
    return { x: CX + t * CW, y: CY + CH - Math.min(1, cost) * (CH - 24) };
  });

  const lowPoint = points[2];
  const midPoint = points[Math.round(N * 0.42)];

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="SCALE · UNIT COST CURVE" x={188} y={296} />
      <Cap text="UNIT 元 / 台" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        量上不去，就撑不住
      </div>

      <Grid x={CX} y={CY} w={CW} h={CH} cols={4} rows={4} progress={draw} color={BLUE} />
      <div style={{ position: "absolute", left: CX - 4, top: CY - 26, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
        单位成本
      </div>
      <div style={{ position: "absolute", left: CX + CW - 46, top: CY + CH + 12, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
        销量 →
      </div>

      <GrowthCurve id="cost7" points={points} progress={draw} color={RED} fill={RED} width={1080} height={1920} baselineY={CY + CH} />

      <Callout
        x1={lowPoint.x} y1={lowPoint.y}
        x2={lowPoint.x + 60} y2={lowPoint.y - 64}
        text="小量：单台贵"
        progress={seg(p, 0.32, 0.54)}
        color={RED}
      />
      <Callout
        x1={midPoint.x} y1={midPoint.y}
        x2={midPoint.x + 80} y2={midPoint.y + 54}
        text="放量：摊薄"
        progress={seg(p, 0.48, 0.7)}
        color={GREEN}
      />

      <div style={{ position: "absolute", left: 740, top: 470, opacity: loopOn, transform: `translateY(${(1 - loopOn) * 14}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>闭环</div>
        <div
          style={{
            marginTop: 10, width: 230, padding: "16px 18px", borderRadius: 10,
            background: "rgba(62,102,83,0.07)", border: `1.5px solid ${GREEN}55`,
          }}
        >
          <div style={{ fontFamily: FONT_STACK, fontSize: 22, fontWeight: 900, color: GREEN }}>成本低 → 利润高</div>
          <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT, lineHeight: 1.5 }}>
            利润再投研发，下一版更难追
          </div>
        </div>
      </div>
      <PArrow x1={856} y1={672} x2={856} y2={732} progress={loopOn} color={GREEN} opacity={0.8} />
      <div
        style={{
          position: "absolute", left: 740, top: 746, width: 230, padding: "14px 18px", borderRadius: 10,
          border: `1.5px dashed ${GREEN}77`, background: "rgba(253,250,244,0.72)", opacity: loopOn,
        }}
      >
        <div style={{ fontFamily: FONT_STACK, fontSize: 19, fontWeight: 800, color: INK }}>投回研发</div>
        <div style={{ marginTop: 3, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.4, color: FAINT }}>R&D → 更强 → 更好卖</div>
      </div>

      <Hair x={188} y={912} w={704} color={BLUE} thickness={1.4} progress={loopOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 932, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, opacity: loopOn }}>
        所以它只能把销量做大，用规模摊薄成本
      </div>
      <div style={{ position: "absolute", left: 190, top: 982, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: loopOn }}>
        SOURCE: DRONE INDUSTRY INSIGHTS · 规模效应
      </div>
    </AbsoluteFill>
  );
};

export default Scene07;
