// Scene12 · 灵魂一问：桌面上一台亮着的电脑 + 一把空椅子 + 浮起的问号
// 对应 s11：你的电脑，会交给谁打工？
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand, mixHex } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW } from "./ui";

const Scene12: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const deskIn = easeOut(clamp01(p / 0.16));
  const screenIn = easeOut(clamp01((p - 0.08) / 0.2));
  const chairIn = easeOut(clamp01((p - 0.18) / 0.22));
  const qIn = easeOut(clamp01((p - 0.3) / 0.3));
  const bob = Math.sin(p * Math.PI * 2 * 1.1) * 10;
  const blink = Math.sin(p * Math.PI * 2 * 2.4) > -0.1 ? 1 : 0.2;
  const inkSoft = mixHex(INK, c1, 0.5);
  const slate = mixHex(c2, INK, 0.4);

  const dust = useMemo(
    () =>
      Array.from({ length: 14 }, (_, k) => ({
        x: 70 + rand(seed + k * 7 + 20) * 940,
        y0: 360 + rand(seed + k * 7 + 21) * 1150,
        r: 3 + rand(seed + k * 7 + 22) * 4,
        v: 40 + rand(seed + k * 7 + 23) * 70,
      })),
    [seed],
  );

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 桌面聚光 */}
        <div
          style={{
            position: "absolute",
            left: 540 - 430,
            top: 900 - 430,
            width: 860,
            height: 860,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${mixHex(accent, "#ffffff", 0.55)} 0%, transparent 68%)`,
            opacity: 0.16,
          }}
        />

        {/* 浮尘 */}
        {dust.map((d, k) => (
          <span
            key={k}
            style={{
              position: "absolute",
              left: d.x,
              top: d.y0 - ((p * d.v) % 900),
              width: d.r * 2,
              height: d.r * 2,
              borderRadius: "50%",
              background: k % 3 === 0 ? accent : inkSoft,
              opacity: 0.2 + 0.16 * Math.sin(p * Math.PI * 2 + k),
            }}
          />
        ))}

        {/* 问号 */}
        <div
          style={{
            position: "absolute",
            left: 806,
            top: 452 + bob,
            opacity: qIn,
            transform: `scale(${0.7 + qIn * 0.3}) rotate(${-6 + bob * 0.3}deg)`,
          }}
        >
          <span style={{ fontSize: 168, fontWeight: 900, color: accent, lineHeight: 1, textShadow: SHADOW }}>?</span>
        </div>

        {/* 空椅子（右） */}
        <div style={{ position: "absolute", left: 748, top: 900, opacity: chairIn, transform: `translateY(${(1 - chairIn) * 30}px)` }}>
          {/* 靠背 */}
          <div style={{ width: 156, height: 170, borderRadius: "26px 26px 10px 10px", background: slate, opacity: 0.9 }} />
          {/* 座面 */}
          <div style={{ marginTop: 14, width: 176, height: 30, borderRadius: 12, background: mixHex(slate, INK, 0.2) }} />
          {/* 腿 */}
          <div style={{ position: "absolute", left: 24, top: 198, width: 10, height: 96, borderRadius: 5, background: inkSoft }} />
          <div style={{ position: "absolute", left: 138, top: 198, width: 10, height: 96, borderRadius: 5, background: inkSoft }} />
        </div>

        {/* 电脑显示器 */}
        <div style={{ position: "absolute", left: 322, top: 838, opacity: screenIn, transform: `translateY(${(1 - screenIn) * 34}px)` }}>
          {/* 屏 */}
          <div
            style={{
              width: 388,
              height: 258,
              borderRadius: 22,
              background: PAPER,
              border: `3px solid ${LINE}`,
              boxShadow: SHADOW,
              overflow: "hidden",
              padding: "30px 30px",
            }}
          >
            <div style={{ width: 92, height: 14, borderRadius: 7, background: accent, marginBottom: 22 }} />
            <div style={{ width: 300, height: 11, borderRadius: 6, background: mixHex(INK, c1, 0.66), marginBottom: 14 }} />
            <div style={{ width: 224, height: 11, borderRadius: 6, background: mixHex(INK, c1, 0.66), marginBottom: 26 }} />
            {/* 命令行 + 光标 */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, width: 260, height: 44, borderRadius: 12, background: "rgba(20,17,15,0.06)", paddingLeft: 16 }}>
              <div style={{ width: 96, height: 12, borderRadius: 6, background: accent, opacity: blink }} />
              <div style={{ width: 5, height: 22, borderRadius: 2, background: accent, opacity: blink }} />
            </div>
          </div>
          {/* 支架 */}
          <div style={{ width: 18, height: 42, background: mixHex(INK, c1, 0.55), margin: "0 auto" }} />
          <div style={{ width: 150, height: 14, borderRadius: 7, background: mixHex(INK, c1, 0.55), margin: "0 auto" }} />
        </div>

        {/* 桌面 */}
        <div
          style={{
            position: "absolute",
            left: 130,
            top: 1216,
            width: 820,
            height: 34,
            borderRadius: 14,
            background: PAPER,
            boxShadow: SHADOW,
            border: `1px solid ${LINE}`,
            opacity: deskIn,
            transform: `scaleX(${0.86 + deskIn * 0.14})`,
          }}
        />
        {/* 桌腿 */}
        <div style={{ position: "absolute", left: 250, top: 1248, width: 14, height: 120, borderRadius: 6, background: inkSoft, opacity: deskIn }} />
        <div style={{ position: "absolute", left: 820, top: 1248, width: 14, height: 120, borderRadius: 6, background: inkSoft, opacity: deskIn }} />
        <div style={{ position: "absolute", left: 540 - 380, top: 1368, width: 760, height: 40, borderRadius: "50%", background: LINE, opacity: 0.45 }} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene12;
