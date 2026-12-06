// Scene05 · 12 个阶段站牌沿蛇形路线逐个亮起；第 6 站红闪「退回改」再复亮；末段计数 0→58。
// 三态：① 空线 + 12 个灰站牌 → ② 逐个亮起、连线推进 → ③ 红闪退回后复亮，右下计数 58。
// 确定性：站点坐标是公式；红闪/计数只由 p 的窗口函数驱动。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { INK, MUTED, PAPER, clamp01, easeOut, win, wobbleCircle } from "./ui";

const STAGES = ["调研", "写稿", "分镜", "切镜", "配音", "句长", "文案", "打分", "时间轴", "施工单", "预混", "渲染"];
const COLS = 4;
const PX = [238, 438, 638, 838];
const PY = [618, 858, 1098];
const R = 44;

const CENTERS = STAGES.map((_, i) => {
  const row = Math.floor(i / COLS);
  const idx = i % COLS;
  const col = row % 2 === 0 ? idx : COLS - 1 - idx;
  return { x: PX[col], y: PY[row] };
});

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headT = win(p, 0, 0.08);
  const redo = win(p, 0.64, 0.72);
  const healed = win(p, 0.74, 0.8);
  const count = Math.round(58 * easeOut(win(p, 0.78, 0.95)));
  const finalT = win(p, 0.9, 1);

  let lit = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (win(p, 0.05 + i * 0.05, 0.11 + i * 0.05) > 0.55) lit++;
  }

  const linePts = CENTERS.map((c) => `${c.x},${c.y}`).join(" L");

  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 出片" light />

      <div style={{ position: "absolute", left: 76, top: 300, opacity: headT }}>
        <div style={{ fontSize: 28, letterSpacing: 5, color: MUTED }}>7 个技能 · 12 个阶段</div>
        <div style={{ fontSize: 50, fontWeight: 900, color: INK, marginTop: 8, letterSpacing: 2 }}>一条片要过的关</div>
      </div>

      {/* 连线 */}
      <svg width={1080} height={1400} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={`M ${linePts}`} fill="none" stroke="rgba(23,20,16,0.15)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        {CENTERS.slice(0, -1).map((c, i) => {
          const t = win(p, 0.09 + i * 0.05, 0.15 + i * 0.05);
          if (t <= 0) return null;
          const n = CENTERS[i + 1];
          return (
            <line key={i} x1={c.x} y1={c.y} x2={n.x} y2={n.y} stroke={accent} strokeWidth={7} strokeLinecap="round" opacity={0.88 * easeOut(t)} strokeDasharray={1} pathLength={1} strokeDashoffset={1 - easeOut(t)} />
          );
        })}
      </svg>

      {/* 12 个站牌 */}
      {CENTERS.map((c, i) => {
        const t = win(p, 0.05 + i * 0.05, 0.11 + i * 0.05);
        const isRedo = i === 5 && redo > 0 && healed < 0.6;
        const col = isRedo ? "#C0392B" : t > 0.5 ? accent : "rgba(23,20,16,0.32)";
        const pulse = isRedo ? 1 + 0.1 * Math.sin(p * 90) : 1;
        return (
          <div key={i} style={{ position: "absolute", left: c.x - R - 8, top: c.y - R - 8, width: (R + 8) * 2, height: (R + 8) * 2, opacity: clamp01(0.35 + t * 0.8) }}>
            <svg width={(R + 8) * 2} height={(R + 8) * 2} viewBox={`0 0 ${(R + 8) * 2} ${(R + 8) * 2}`}>
              <path d={wobbleCircle(R + 8, R + 8, R * pulse, seed + i * 19)} fill={t > 0.5 ? "rgba(255,252,244,0.95)" : "rgba(255,252,244,0.42)"} stroke={col} strokeWidth={4} strokeLinecap="round" />
              {t > 0.5 ? (
                <path d={`M${R - 6} ${R + 6} L${R + 4} ${R + 16} L${R + 26} ${R - 12}`} fill="none" stroke={col} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <text x={R + 8} y={R + 20} textAnchor="middle" fontSize={38} fontWeight={900} fill="rgba(23,20,16,0.5)" fontFamily="inherit">{i + 1}</text>
              )}
            </svg>
            <div style={{ position: "absolute", left: -30, top: (R + 8) * 2 - 6, width: (R + 8) * 2 + 60, textAlign: "center", fontSize: 31, fontWeight: 800, color: t > 0.5 ? INK : "rgba(23,20,16,0.42)", letterSpacing: 1 }}>
              {STAGES[i]}
            </div>
            {i === 5 && redo > 0 && (
              <div style={{ position: "absolute", left: 70, top: -18, padding: "2px 12px", border: `3px solid #C0392B`, borderRadius: 9, background: PAPER, color: "#C0392B", fontSize: 25, fontWeight: 900, letterSpacing: 1, transform: `scale(${0.8 + 0.3 * easeOut(redo)}) rotate(-8deg)`, opacity: clamp01(redo * 1.4) }}>
                退回改
              </div>
            )}
          </div>
        );
      })}

      {/* 左：亮起的关 */}
      <div style={{ position: "absolute", left: 86, top: 1224, opacity: win(p, 0.45, 0.58) }}>
        <div style={{ fontSize: 23, letterSpacing: 3, color: MUTED }}>亮起的关</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 66, fontWeight: 900, color: INK, lineHeight: 1.12 }}>
          {lit}
          <span style={{ fontSize: 28, color: MUTED }}> / 12</span>
        </div>
      </div>

      {/* 右：58 计数 */}
      <div style={{ position: "absolute", right: 86, top: 1206, textAlign: "right", opacity: win(p, 0.76, 0.86) }}>
        <div style={{ fontSize: 23, letterSpacing: 3, color: MUTED }}>跑完的成片</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 112, fontWeight: 900, lineHeight: 1.02, color: finalT > 0.2 ? accent : INK }}>{count}</div>
        <div style={{ fontSize: 22, color: MUTED, marginTop: 2 }}>条 · 攒下一套流程</div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
