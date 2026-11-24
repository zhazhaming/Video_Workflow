// Scene08 · 先算笔账：小票逐行累加 + 合计红章 + 落下的硬币（对应 s02 代价：跟风乱装多花钱）
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand, mixHex } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW, Bar } from "./ui";

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const cardIn = easeOut(clamp01(p / 0.16));
  const rows = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        w: 220 + rand(seed + i * 5 + 1) * 150,
        moneyW: 44 + rand(seed + i * 5 + 2) * 42,
        dly: 0.14 + i * 0.07,
      })),
    [seed],
  );
  const totalT = easeOut(clamp01((p - 0.6) / 0.2));
  const stamp = clamp01((p - 0.66) / 0.22);
  const coins = useMemo(
    () =>
      Array.from({ length: 9 }, (_, k) => ({
        x: 120 + rand(seed + k * 7 + 30) * 840,
        dly: rand(seed + k * 7 + 31) * 0.55,
        r: 16 + rand(seed + k * 7 + 32) * 16,
      })),
    [seed],
  );

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 落下的硬币 */}
        {coins.map((c, k) => {
          const t = clamp01((p - c.dly) / 0.7);
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                left: c.x,
                top: -100 + t * 340,
                width: c.r,
                height: c.r,
                borderRadius: "50%",
                border: `3px solid ${mixHex(accent, c1, 0.35)}`,
                opacity: 0.55 * (1 - t) + 0.12,
                transform: `rotate(${t * 180 + k * 14}deg)`,
              }}
            />
          );
        })}

        {/* 小票卡 */}
        <div
          style={{
            position: "absolute",
            left: 190,
            top: 600,
            width: 700,
            height: 680,
            borderRadius: 30,
            background: PAPER,
            boxShadow: SHADOW,
            border: `1px solid ${LINE}`,
            padding: "62px 56px",
            opacity: cardIn,
            transform: `translateY(${(1 - cardIn) * 52}px)`,
          }}
        >
          {/* 抬头 */}
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 42 }}>
            <div style={{ width: 54, height: 54, borderRadius: 14, background: accent, opacity: 0.9 }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Bar w={240} h={18} c={mixHex(INK, c1, 0.32)} />
              <Bar w={140} h={12} />
            </div>
          </div>

          {/* 逐行条目 */}
          {rows.map((r, i) => {
            const inn = easeOut(clamp01((p - r.dly) / 0.16));
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 26,
                  opacity: inn,
                  transform: `translateX(${(1 - inn) * 24}px)`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 14, height: 14, borderRadius: 4, background: i % 2 ? LINE : accent, opacity: 0.85 }} />
                  <Bar w={r.w} h={14} />
                </div>
                <Bar w={r.moneyW} h={14} c={mixHex(INK, c1, 0.4)} />
              </div>
            );
          })}

          {/* 虚线分隔 */}
          <div
            style={{
              height: 2,
              width: "100%",
              backgroundImage: `repeating-linear-gradient(90deg, ${LINE} 0 14px, transparent 14px 26px)`,
              margin: "24px 0 34px",
            }}
          />

          {/* 合计行 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: totalT,
              transform: `translateY(${(1 - totalT) * 18}px)`,
            }}
          >
            <Bar w={150} h={22} c={mixHex(INK, c1, 0.3)} />
            <div
              style={{
                width: 150 + totalT * 96,
                height: 34,
                borderRadius: 10,
                background: accent,
                transformOrigin: "right center",
                transform: `scaleX(${0.4 + totalT * 0.6})`,
              }}
            />
          </div>
        </div>

        {/* 红章：盖章脉冲 */}
        {stamp > 0 && stamp < 1 && (
          <div
            style={{
              position: "absolute",
              left: 596,
              top: 1108,
              width: 124 * (0.6 + stamp * 0.6),
              height: 124 * (0.6 + stamp * 0.6),
              borderRadius: "50%",
              border: `5px solid ${accent}`,
              opacity: (1 - stamp) * 0.72,
              transform: "rotate(-14deg)",
            }}
          />
        )}

        {/* 地面投影 */}
        <div style={{ position: "absolute", left: 540 - 360, top: 1288, width: 720, height: 40, borderRadius: "50%", background: LINE, opacity: 0.5 }} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene08;
