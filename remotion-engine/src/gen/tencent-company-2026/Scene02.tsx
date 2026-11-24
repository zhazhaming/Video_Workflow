// Scene02 · 113 万是公司总成本：工资 / 股权 / 社保拆开，不等于到手工资
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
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
  seg,
} from "./ui";

const ROWS = [
  { label: "工资 · 奖金", note: "现金", color: RED },
  { label: "股权激励", note: "股份支付", color: BLUE },
  { label: "社保 · 福利", note: "长期保障", color: "#7A6A4F" },
];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const card = eo(seg(p, 0.01, 0.1));
  const eq = eo(seg(p, 0.04, 0.14));
  const stamp = seg(p, 0.12, 0.2);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="这笔钱怎么构成" x={188} y={292} color={INK_SOFT} />
      <Cap text="总成本 ≠ 到手工资" x={892} y={292} align="right" color={RED} size={15} />
      <Hair x={188} y={326} w={704} color={BLUE} thickness={2} progress={card} opacity={0.55} />

      <Card x={540} y={792} w={700} h={500} opacity={card} scale={0.96 + card * 0.04} accent={RED}>
        <div style={{ position: "absolute", left: 42, top: 28, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
          PAYROLL · 2025
        </div>
        <div style={{ position: "absolute", left: 42, top: 58, fontFamily: FONT_STACK, fontSize: 54, fontWeight: 900, color: INK, letterSpacing: -1 }}>
          1307 亿
        </div>
        <div style={{ position: "absolute", left: 44, top: 124, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>
          年度总人力成本
        </div>
        <div style={{ position: "absolute", right: 42, top: 66, fontFamily: MONO_STACK, fontSize: 14, color: FAINT, textAlign: "right", lineHeight: 1.8 }}>
          115,849 人
          <br />
          人均 113 万
        </div>
        {ROWS.map((r, i) => {
          const on = eo(seg(p, 0.05 + i * 0.025, 0.14 + i * 0.025));
          return (
            <React.Fragment key={r.label}>
              <div style={{ position: "absolute", left: 44, top: 172 + i * 92, width: 12, height: 34, background: r.color, opacity: 0.7 }} />
              <div style={{ position: "absolute", left: 70, top: 168 + i * 92, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 700, color: INK }}>
                {r.label}
              </div>
              <div style={{ position: "absolute", left: 70, top: 201 + i * 92, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
                {r.note}
              </div>
              <div style={{ position: "absolute", left: 360, top: 186 + i * 92, width: 288, height: 10, background: `${INK}10`, borderRadius: 5, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(0.58 + i * 0.12) * 100 * on}%`,
                    height: "100%",
                    background: r.color,
                    opacity: 0.55,
                  }}
                />
              </div>
            </React.Fragment>
          );
        })}
      </Card>

      <div style={{ position: "absolute", left: 188, top: 1074, opacity: eq, transform: `translateY(${(1 - eq) * 16}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 2, color: FAINT }}>PER PERSON</div>
        <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 82, fontWeight: 900, color: INK, letterSpacing: -2 }}>
          113 万
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 178,
          top: 1120,
          width: 250,
          height: 4,
          background: RED,
          transform: "rotate(19deg)",
          transformOrigin: "0 50%",
          opacity: eq * 0.9,
        }}
      />
      <div style={{ position: "absolute", left: 432, top: 1088, opacity: eq }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 24, fontWeight: 700, color: INK_SOFT }}>公司总成本</div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 34, fontWeight: 900, color: RED }}>≠ 到手工资</div>
        <div style={{ marginTop: 12, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, lineHeight: 1.65 }}>
          包含工资奖金、股权、
          <br />
          社保等全部支出
        </div>
      </div>
      <Stamp text="别误读" x={764} y={1212} size={38} rotate={-6} t={stamp} color={BLUE} />
      <div style={{ position: "absolute", left: 190, top: 1243, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
        NOTE: EMPLOYEE BENEFITS EXPENSE INCLUDES SHARE-BASED COMPENSATION
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
