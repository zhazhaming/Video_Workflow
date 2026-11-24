// Scene10 · 应用生态：中心枢纽 + 四周应用方块沿辐条插入（对应 s07 五百多应用随插随用）
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand, mixHex, lerp } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW } from "./ui";

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const hubIn = easeOut(clamp01(p / 0.16));
  const spin = p * 40;
  const slate = mixHex(c2, INK, 0.44);

  const tiles = useMemo(
    () =>
      Array.from({ length: 10 }, (_, k) => {
        const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const inner = k % 2 === 0;
        return {
          ang,
          ring: inner ? 286 : 356,
          size: inner ? 100 : 84,
          r: 26,
          dly: 0.12 + k * 0.045,
          hot: rand(seed + k * 5 + 3) > 0.62,
        };
      }),
    [seed],
  );

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 旋转虚线外环 */}
        <div
          style={{
            position: "absolute",
            left: 540 - 372,
            top: 960 - 372,
            width: 744,
            height: 744,
            borderRadius: "50%",
            border: `2px dashed ${LINE}`,
            transform: `rotate(${spin}deg)`,
            opacity: hubIn,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 540 - 300,
            top: 960 - 300,
            width: 600,
            height: 600,
            borderRadius: "50%",
            border: `2px dashed ${LINE}`,
            transform: `rotate(${-spin * 1.3}deg)`,
            opacity: hubIn * 0.7,
          }}
        />

        {/* 辐条连线 */}
        {tiles.map((t, k) => {
          const inn = easeOut(clamp01((p - t.dly + 0.06) / 0.4));
          const len = t.ring - 60;
          return (
            <div
              key={`line${k}`}
              style={{
                position: "absolute",
                left: 540,
                top: 960,
                width: len * inn,
                height: 3,
                borderRadius: 2,
                background: t.hot ? accent : mixHex(INK, c1, 0.62),
                opacity: 0.5 * inn,
                transformOrigin: "0 50%",
                transform: `rotate(${(t.ang * 180) / Math.PI}deg)`,
              }}
            />
          );
        })}

        {/* 应用方块：从外向内插入 */}
        {tiles.map((t, k) => {
          const inn = easeOut(clamp01((p - t.dly) / 0.42));
          const radius = lerp(t.ring + 190, t.ring, inn);
          const cx = 540 + Math.cos(t.ang) * radius;
          const cy = 960 + Math.sin(t.ang) * radius;
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                left: cx - t.size / 2,
                top: cy - t.size / 2,
                width: t.size,
                height: t.size,
                borderRadius: t.r,
                background: t.hot ? accent : mixHex(c2, INK, 0.16 + (k % 3) * 0.05),
                boxShadow: SHADOW,
                opacity: inn,
                transform: `scale(${0.55 + inn * 0.45}) rotate(${Math.sin(p * Math.PI * 2 + k) * 5}deg)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ width: t.size * 0.36, height: t.size * 0.36, borderRadius: "50%", background: t.hot ? "#FFF7EE" : "rgba(253,251,245,0.82)" }} />
            </div>
          );
        })}

        {/* 中心枢纽 */}
        <div
          style={{
            position: "absolute",
            left: 540 - 118,
            top: 960 - 118,
            width: 236,
            height: 236,
            borderRadius: "50%",
            background: PAPER,
            boxShadow: SHADOW,
            border: `6px solid ${accent}`,
            opacity: hubIn,
            transform: `scale(${0.7 + hubIn * 0.3})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ width: 96, height: 96, borderRadius: "50%", background: accent, opacity: 0.9 }} />
          <div style={{ position: "absolute", width: 40, height: 40, borderRadius: "50%", background: PAPER }} />
        </div>

        {/* 沿辐条飞出的接入点 */}
        {tiles.slice(0, 6).map((t, k) => {
          const ph = ((p * 1.4 + k * 0.17) % 1);
          const radius = 60 + ph * (t.ring - 60);
          return (
            <span
              key={`dot${k}`}
              style={{
                position: "absolute",
                left: 540 + Math.cos(t.ang) * radius - 6,
                top: 960 + Math.sin(t.ang) * radius - 6,
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: accent,
                opacity: (1 - ph) * 0.75,
              }}
            />
          );
        })}

        {/* 背景微粒 */}
        {Array.from({ length: 12 }, (_, k) => (
          <span
            key={`p${k}`}
            style={{
              position: "absolute",
              left: 60 + rand(seed + k * 7 + 90) * 960,
              top: 380 + rand(seed + k * 7 + 91) * 1180,
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: k % 3 === 0 ? accent : slate,
              opacity: 0.16 + 0.16 * Math.sin(p * Math.PI * 2 + k),
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export default Scene10;
