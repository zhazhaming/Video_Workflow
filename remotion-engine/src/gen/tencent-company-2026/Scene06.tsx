// Scene06 · 代价：收入 +13.9%，人力成本 +15.8%，工资跑得更快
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
  eo,
  seg,
} from "./ui";

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const rise = eo(seg(p, 0.04, 0.2));
  const lines = eo(seg(p, 0.08, 0.3));
  const gap = seg(p, 0.3, 0.42);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="增速对比 · 2025 vs 2024" x={188} y={292} color={INK_SOFT} />
      <Cap text="PRESSURE" x={892} y={292} align="right" color={RED} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={rise} opacity={0.62} />

      <div style={{ position: "absolute", left: 186, top: 468, opacity: rise, transform: `translateY(${(1 - rise) * 12}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 58, fontWeight: 900, color: BLUE, lineHeight: 1 }}>+13.9%</div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>收入增速</div>
      </div>
      <div style={{ position: "absolute", left: 558, top: 458, opacity: rise, transform: `translateY(${(1 - rise) * 12}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 66, fontWeight: 900, color: RED, lineHeight: 1 }}>+15.8%</div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>人力成本增速</div>
      </div>

      {/* 两条增长线 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={200} y1={972} x2={880} y2={972} stroke={`${INK}22`} strokeWidth={1.5} />
        <line x1={200} y1={972} x2={200} y2={590} stroke={`${INK}22`} strokeWidth={1.5} />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={200} y1={972 - i * 92} x2={880} y2={972 - i * 92} stroke={`${INK}0D`} strokeWidth={1} />
        ))}
        <polygon
          points={`200,972 880,${972 - 172 * lines} 880,${972 - 242 * lines}`}
          fill={`${RED}14`}
          opacity={lines}
        />
        <path
          d={`M 200 972 L 880 ${972 - 172 * lines}`}
          fill="none"
          stroke={BLUE}
          strokeWidth={7}
          strokeLinecap="round"
          opacity={0.82}
        />
        <path
          d={`M 200 972 L 880 ${972 - 242 * lines}`}
          fill="none"
          stroke={RED}
          strokeWidth={7}
          strokeLinecap="round"
          opacity={0.9}
        />
        <line x1={880} y1={972 - 242 * lines} x2={880} y2={972 - 172 * lines} stroke={RED} strokeWidth={2} strokeDasharray="7 7" opacity={gap} />
      </svg>

      <div style={{ position: "absolute", left: 742, top: 646, opacity: gap, textAlign: "right" }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>GAP</div>
        <div style={{ fontFamily: FONT_STACK, fontSize: 27, fontWeight: 800, color: RED }}>1.9 个百分点</div>
      </div>

      <div style={{ position: "absolute", left: 190, top: 1006, width: 704, height: 1, background: `${BLUE}22` }} />
      <div style={{ position: "absolute", left: 190, top: 1030, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>
        收入还在涨，但工资涨得更快。
      </div>

      {/* 固定支出砝码 */}
      <div
        style={{
          position: "absolute",
          left: 190,
          top: 1080,
          width: 704,
          height: 78,
          borderRadius: 6,
          border: `2px solid ${RED}44`,
          background: `${RED}0A`,
          opacity: gap,
        }}
      >
        <div style={{ position: "absolute", left: 20, top: 14, width: 36, height: 36, borderRadius: 4, background: RED, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 72, top: 18, fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: INK }}>
          固定支出
        </div>
        <div style={{ position: "absolute", left: 72, top: 49, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.5, color: FAINT }}>
          FIXED COST · HARD TO CUT
        </div>
        <div style={{ position: "absolute", right: 24, top: 22, fontFamily: FONT_STACK, fontSize: 24, color: RED }}>↓ 利润空间</div>
      </div>

      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        SOURCE: TENCENT 2025 ANNUAL REPORT · EMPLOYEE BENEFITS EXPENSE
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
