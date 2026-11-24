// Scene08 · 判断：高薪能学，赚钱机器学不来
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
  Check,
  eo,
  pop,
  seg,
} from "./ui";

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const left = pop(seg(p, 0.03, 0.16));
  const right = pop(seg(p, 0.08, 0.2));
  const line = eo(seg(p, 0.01, 0.12));
  const stamp = seg(p, 0.2, 0.3);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="看一家公司" x={188} y={292} color={INK_SOFT} />
      <Cap text="FINAL TAKE" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={line} opacity={0.62} />

      <div style={{ position: "absolute", left: 540, top: 500, width: 1, height: 520, backgroundImage: `repeating-linear-gradient(180deg, ${BLUE}55 0 8px, transparent 8px 16px)` }} />

      {/* 左：高薪能学 */}
      <div style={{ position: "absolute", left: 196, top: 500, width: 300, opacity: left, transform: `translateY(${(1 - left) * 16}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 22, color: FAINT, letterSpacing: 2 }}>可以复制</div>
        <div style={{ marginTop: 16, fontFamily: FONT_STACK, fontSize: 82, fontWeight: 900, color: INK, lineHeight: 1 }}>高薪</div>
        <div style={{ marginTop: 10, fontFamily: FONT_STACK, fontSize: 38, fontWeight: 800, color: BLUE }}>能学</div>
        <div style={{ marginTop: 26, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, lineHeight: 1.7 }}>
          工资结构、股权、
          <br />
          奖金规则，都能抄。
        </div>
      </div>
      <Check x={390} y={820} r={30} t={left} color={BLUE} />

      {/* 右：赚钱机器学不来 */}
      <div style={{ position: "absolute", left: 584, top: 500, width: 300, opacity: right, transform: `translateY(${(1 - right) * 16}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 22, color: FAINT, letterSpacing: 2 }}>抄不走</div>
        <div style={{ marginTop: 16, fontFamily: FONT_STACK, fontSize: 60, fontWeight: 900, color: INK, lineHeight: 1.1 }}>赚钱机器</div>
        <div style={{ marginTop: 10, fontFamily: FONT_STACK, fontSize: 40, fontWeight: 900, color: RED }}>学不来</div>
        <div style={{ marginTop: 26, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, lineHeight: 1.7 }}>
          14.39 亿月活、
          <br />
          游戏广告支付云，缺一不可。
        </div>
      </div>
      <svg width={90} height={90} style={{ position: "absolute", left: 690, top: 782, opacity: right }}>
        <circle cx="45" cy="45" r="30" fill="none" stroke={RED} strokeWidth={4} />
        <path d="M 27 27 L 63 63 M 63 27 L 27 63" stroke={RED} strokeWidth={5} strokeLinecap="round" />
      </svg>

      <div style={{ position: "absolute", left: 190, top: 1048, width: 704, height: 1, background: `${BLUE}22` }} />
      <div style={{ position: "absolute", left: 190, top: 1090, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        REVENUE → PRODUCT → PEOPLE → PAY
      </div>

      <Stamp text="公司大赏" x={748} y={1200} size={38} rotate={-6} t={stamp} color={RED} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        TENCENT · 2025 ANNUAL REPORT / 2026 Q2
      </div>
    </AbsoluteFill>
  );
};

export default Scene08;
