// Scene04 · 门槛一降市场就炸：门槛曲线断崖（平滑生长曲线 + 标注）→ 需求柱状爆发
// 三态：高门槛平台 → 断崖下沉 → 需求柱窜升（对比条）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, eo, seg } from "./ui";
import { Callout, Grid, GrowthCurve, RiseBars } from "./dataviz";

const chartX = 188;
const chartY = 470;
const chartW = 470;
const chartH = 300;

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const draw = seg(p, 0.08, 0.5);
  const boom = seg(p, 0.42, 0.8);
  const askOn = eo(seg(p, 0.7, 0.88));

  // 门槛：先平台后断崖，采样成平滑点集
  const N = 30;
  const points = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const drop = 1 - Math.pow(Math.min(1, Math.max(0, (t - 0.5) / 0.3)), 1.5) * 0.84;
    return { x: chartX + t * chartW, y: chartY + chartH - drop * chartH * 0.9 };
  });
  const cliff = points[Math.round(N * 0.72)];

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="THRESHOLD COLLAPSE · MARKET" x={188} y={296} />
      <Cap text="UNIT 门槛 / 需求" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        门槛一降，市场就炸
      </div>

      <Grid x={chartX} y={chartY} w={chartW} h={chartH} cols={4} rows={4} progress={draw} color={BLUE} />
      <div style={{ position: "absolute", left: chartX - 4, top: chartY - 26, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
        操作门槛
      </div>
      <div style={{ position: "absolute", left: chartX + chartW - 30, top: chartY + chartH + 10, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
        时间
      </div>

      <GrowthCurve id="thr4" points={points} progress={draw} color={RED} fill={RED} width={1080} height={1920} area={false} />
      <Callout
        x1={cliff.x} y1={cliff.y}
        x2={cliff.x + 52} y2={cliff.y - 66}
        text="门槛塌了"
        progress={seg(p, 0.3, 0.5)}
        color={RED}
      />

      {/* 需求：柱状爆发（对比条语法） */}
      <div style={{ position: "absolute", left: 700, top: 470, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2.4, color: FAINT, opacity: eo(seg(p, 0.42, 0.56)) }}>
        需求 / 销量
      </div>
      <RiseBars
        x={700}
        y={504}
        width={240}
        height={250}
        progress={boom}
        accentIndex={3}
        bars={[
          { label: "13 前", value: 1, display: "1x" },
          { label: "14", value: 1.7, display: "1.7x" },
          { label: "15", value: 2.6, display: "2.6x" },
          { label: "16+", value: 4.1, display: "4x+" },
        ]}
      />

      <Hair x={188} y={880} w={704} color={BLUE} thickness={1.4} progress={askOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 900, opacity: askOn, transform: `translateY(${(1 - askOn) * 12}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 900, color: INK }}>门槛塌了，谁都想来分一块</div>
      </div>
      <div
        style={{
          position: "absolute", left: 190, top: 966, width: 700, padding: "18px 22px", borderRadius: 10,
          background: "rgba(44,85,120,0.055)", border: `1.5px dashed ${BLUE}66`, opacity: askOn,
        }}
      >
        <div style={{ fontFamily: FONT_STACK, fontSize: 23, fontWeight: 800, color: BLUE }}>可别人也能组装，为什么追不上？</div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 1058, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: askOn }}>
        NEXT · 四个核心件
      </div>
      <div style={{ position: "absolute", left: 700, top: 1044, width: 48, height: 48, borderRadius: 999, border: `2px solid ${RED}`, opacity: askOn * 0.75 }} />
      <div style={{ position: "absolute", left: 716, top: 1054, fontFamily: MONO_STACK, fontSize: 26, fontWeight: 900, color: RED, opacity: askOn }}>
        ?
      </div>
      <div style={{ position: "absolute", left: 190, top: 1120, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT, opacity: askOn }}>
        SOURCE: DJI PHANTOM 产品线 · 2013
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 0.001 }}>{INK_SOFT}</div>
    </AbsoluteFill>
  );
};

export default Scene04;
