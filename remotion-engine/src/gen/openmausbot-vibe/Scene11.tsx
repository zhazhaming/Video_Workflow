// Scene11 · 怎么选：一架天平，左盘（省钱/复用）vs 右盘（省心/随叫随到）来回权衡
// 对应 s10：想少花钱选 Maus，想省心选龙虾。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, mixHex } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW, Bar } from "./ui";

const Scene11: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const standIn = easeOut(clamp01(p / 0.14));
  const tilt = Math.sin(p * Math.PI * 2 * 0.55) * 0.085;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const slate = mixHex(c2, INK, 0.46);

  const cx = 540;
  const cy = 806;
  const arm = 288;
  const lx = cx - arm * cos;
  const ly = cy - arm * sin;
  const rx = cx + arm * cos;
  const ry = cy + arm * sin;

  const pan = (x: number, y: number, fill: string, dark: boolean, delay: number) => {
    const inn = easeOut(clamp01((p - delay) / 0.2));
    return (
      <>
        {/* 吊线 */}
        <div style={{ position: "absolute", left: x - 1, top: y, width: 3, height: 120, background: mixHex(INK, c1, 0.55), opacity: inn }} />
        <div
          style={{
            position: "absolute",
            left: x - 150,
            top: y + 116,
            width: 300,
            height: 188,
            borderRadius: 26,
            background: PAPER,
            boxShadow: SHADOW,
            border: `2px solid ${dark ? LINE : fill}`,
            opacity: inn,
            transform: `translateY(${(1 - inn) * 26}px)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
          }}
        >
          <div style={{ width: 76, height: 76, borderRadius: "50%", background: fill, opacity: 0.92 }} />
          <Bar w={150} h={16} c={dark ? LINE : fill} />
          <Bar w={96} h={11} />
        </div>
      </>
    );
  };

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 立柱 */}
        <div style={{ position: "absolute", left: cx - 8, top: cy, width: 16, height: (1266 - cy) * standIn, borderRadius: 8, background: mixHex(INK, c1, 0.5) }} />
        {/* 底座 */}
        <div style={{ position: "absolute", left: cx - 140, top: 1252, width: 280, height: 26, borderRadius: 13, background: mixHex(INK, c1, 0.5), opacity: standIn }} />
        <div style={{ position: "absolute", left: cx - 210, top: 1272, width: 420, height: 34, borderRadius: "50%", background: LINE, opacity: 0.5 }} />

        {/* 横梁 */}
        <div
          style={{
            position: "absolute",
            left: cx - arm,
            top: cy - 6,
            width: arm * 2,
            height: 12,
            borderRadius: 6,
            background: mixHex(INK, c1, 0.35),
            transformOrigin: "50% 50%",
            transform: `rotate(${(tilt * 180) / Math.PI}deg)`,
            opacity: standIn,
          }}
        />
        {/* 轴心 */}
        <div style={{ position: "absolute", left: cx - 18, top: cy - 18, width: 36, height: 36, borderRadius: "50%", background: accent, opacity: standIn }} />

        {/* 两盘 */}
        {pan(lx, ly, accent, false, 0.18)}
        {pan(rx, ry, slate, true, 0.24)}

        {/* 中间问号徽章：抉择 */}
        <div
          style={{
            position: "absolute",
            left: cx - 36,
            top: cy + 230,
            width: 72,
            height: 72,
            borderRadius: 18,
            background: PAPER,
            boxShadow: SHADOW,
            border: `2px solid ${LINE}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: easeOut(clamp01((p - 0.4) / 0.2)),
          }}
        >
          <span style={{ fontSize: 40, fontWeight: 900, color: accent, lineHeight: 1 }}>?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene11;
