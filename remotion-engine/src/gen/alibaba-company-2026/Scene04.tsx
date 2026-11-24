// Scene04 · 增长去云上：AI 云单季 609 亿 +53%，AI 收入 11 个季度三位数（竖屏）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, Card, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, Chip, eo, fmt, seg } from "./ui";

const lineReveal = (p: number, marks: GenSceneProps["marks"], i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const bar1 = eo(seg(p, 0.06, 0.2));
  const bar2 = eo(seg(p, 0.42, 0.6));
  const H = 300;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="租金不涨 · 增长去云上" x={188} y={292} color={INK_SOFT} />
      <Cap text="AI CLOUD" x={892} y={292} align="right" color={FAINT} size={15} />
      <Hair x={188} y={326} w={704} color={RED} thickness={2} progress={r1} opacity={0.7} />

      <div style={{ position: "absolute", left: 188, top: 366, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT, opacity: r1 }}>
        AI 云与算力服务 · 单季收入
      </div>

      {/* 双柱 */}
      <div style={{ position: "absolute", left: 210, top: 410, width: 660, height: 380 }}>
        {/* 600 亿阈值 */}
        <div style={{ position: "absolute", left: 0, top: 380 - H * 0.88 - 14, width: 660, borderTop: `2px dashed ${RED}88`, opacity: r2 }}>
          <div style={{ position: "absolute", left: 0, top: -26, fontFamily: MONO_STACK, fontSize: 14, color: RED }}>首破 600 亿</div>
        </div>
        {/* 柱 1 */}
        <div style={{ position: "absolute", left: 40, top: 380 - H * bar1 * 0.68, width: 240, opacity: Math.min(1, bar1 * 3) }}>
          <div style={{ width: 240, height: H * bar1 * 0.68, background: BLUE, borderRadius: "8px 8px 0 0", opacity: 0.88 }} />
        </div>
        <div style={{ position: "absolute", left: 62, top: 380 - H * bar1 * 0.68 + 16, fontFamily: MONO_STACK, fontSize: 28, fontWeight: 900, color: "#FDF8EF", opacity: bar1 }}>
          {fmt(416 * bar1)} 亿
        </div>
        {/* 柱 2 */}
        <div style={{ position: "absolute", left: 360, top: 380 - H * bar2, width: 240, opacity: Math.min(1, bar2 * 3) }}>
          <div style={{ width: 240, height: H * bar2, background: RED, borderRadius: "8px 8px 0 0", opacity: 0.9 }} />
        </div>
        <div style={{ position: "absolute", left: 380, top: 380 - H * bar2 + 16, fontFamily: MONO_STACK, fontSize: 28, fontWeight: 900, color: "#FDF8EF", opacity: bar2 }}>
          609 亿
        </div>
        {/* 轴标 */}
        <div style={{ position: "absolute", left: 40, top: 392, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT }}>1-3 月 · +38%</div>
        <div style={{ position: "absolute", left: 360, top: 392, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT }}>7-9 月 · <span style={{ color: RED, fontWeight: 800 }}>+53%</span></div>
      </div>

      {/* 11 个季度三位数 */}
      <Card x={540} y={960} w={640} h={280} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 20, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK }}>
          AI 相关产品收入 · 三位数增长
        </div>
        <div style={{ position: "absolute", left: 29, top: 56, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
          连续 11 个季度
        </div>
        <div style={{ position: "absolute", left: 30, top: 92, width: 580 }}>
          {Array.from({ length: 11 }, (_, i) => {
            const on = eo(seg(p, 0.62 + i * 0.016, 0.7 + i * 0.016));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: (i % 6) * 94,
                  top: Math.floor(i / 6) * 76,
                  width: 74,
                  height: 58,
                  borderRadius: 8,
                  background: `${RED}36`,
                  border: `2px solid ${RED}${on > 0.4 ? "cc" : "44"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: MONO_STACK,
                  fontSize: 21,
                  fontWeight: 800,
                  color: RED,
                  opacity: 0.3 + on * 0.7,
                  transform: `scale(${0.6 + on * 0.4})`,
                }}
              >
                3×
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 424, top: 168, opacity: r3 }}>
          <Chip text="外部客户收入 +64%" x={0} y={0} color={INK} size={18} />
        </div>
      </Card>
      <Stamp text="新租约开张" x={760} y={1196} size={30} rotate={-6} t={r2 * 1.1} color={RED} />
      <div style={{ position: "absolute", left: 188, top: 1252, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>
        SOURCE: ALIBABA SEP-2026 QUARTER（609.73 亿 +53%）
      </div>
    </AbsoluteFill>
  );
};

export default Scene04;
