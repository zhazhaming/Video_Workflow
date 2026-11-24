// Scene09 · 免费的边界：左边价格牌 ¥0（软件免费），右边 token 计量罐持续走表（模型要钱）
// 对应 s04：软件免费，可 AI 跑起来照样要钱；白嫖的只是软件，不是 token。
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand, mixHex } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW, Bar } from "./ui";

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const leftIn = easeOut(clamp01(p / 0.16));
  const rightIn = easeOut(clamp01((p - 0.1) / 0.18));
  const fill = clamp01((p - 0.15) / 0.72);
  const needle = easeOut(clamp01((p - 0.2) / 0.5));
  const dots = useMemo(
    () =>
      Array.from({ length: 7 }, (_, k) => ({
        h: 36 + rand(seed + k * 5 + 1) * 96,
        dly: 0.28 + k * 0.04,
      })),
    [seed],
  );
  const slate = mixHex(c2, INK, 0.46);
  const inkSoft = mixHex(INK, c1, 0.22);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 左：价格牌 ¥0 */}
        <div
          style={{
            position: "absolute",
            left: 132,
            top: 626,
            width: 360,
            height: 470,
            borderRadius: 26,
            background: PAPER,
            boxShadow: SHADOW,
            border: `1px solid ${LINE}`,
            opacity: leftIn,
            transform: `translateY(${(1 - leftIn) * 46}px) rotate(-3deg)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            paddingTop: 6,
          }}
        >
          {/* 吊牌孔 + 绳 */}
          <div style={{ position: "absolute", top: 22, left: 160, width: 40, height: 40, borderRadius: "50%", border: `3px dashed ${LINE}` }} />
          <span style={{ fontSize: 108, fontWeight: 900, color: accent, lineHeight: 1, letterSpacing: 2 }}>¥0</span>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 40, fontWeight: 800, color: inkSoft }}>软件免费</span>
            <Bar w={150} h={14} />
          </div>
        </div>

        {/* 中缝：≠ 徽章 */}
        <div
          style={{
            position: "absolute",
            left: 540 - 47,
            top: 826,
            width: 94,
            height: 94,
            borderRadius: "50%",
            background: accent,
            boxShadow: SHADOW,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: easeOut(clamp01((p - 0.18) / 0.18)),
          }}
        >
          <span style={{ fontSize: 58, fontWeight: 900, color: "#FFF7EE", lineHeight: 1 }}>≠</span>
        </div>

        {/* 右：token 计量罐 */}
        <div
          style={{
            position: "absolute",
            left: 590,
            top: 560,
            width: 372,
            height: 640,
            borderRadius: 26,
            background: PAPER,
            boxShadow: SHADOW,
            border: `1px solid ${LINE}`,
            padding: "38px 32px",
            opacity: rightIn,
            transform: `translateY(${(1 - rightIn) * 46}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 26 }}>
            <div style={{ width: 18, height: 18, borderRadius: 5, background: accent }} />
            <span style={{ fontSize: 32, fontWeight: 800, color: inkSoft, letterSpacing: 1 }}>token</span>
          </div>

          {/* 竖罐 */}
          <div
            style={{
              position: "relative",
              width: 122,
              height: 372,
              borderRadius: 61,
              background: "rgba(20,17,15,0.05)",
              border: `2px solid ${LINE}`,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                width: "100%",
                height: fill * 368,
                background: `linear-gradient(180deg, ${mixHex(accent, "#ffffff", 0.28)}, ${accent})`,
                opacity: 0.92,
              }}
            />
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{ position: "absolute", right: 8, bottom: 34 + i * 84, width: 26, height: 3, background: "rgba(255,255,255,0.7)" }}
              />
            ))}
          </div>

          {/* 煤气表/表盘 */}
          <div style={{ position: "absolute", right: 30, top: 210, width: 132, height: 132, borderRadius: "50%", border: `7px solid ${LINE}` }}>
            <div
              style={{
                position: "absolute",
                left: 60,
                top: 14,
                width: 8,
                height: 52,
                borderRadius: 4,
                background: accent,
                transformOrigin: "50% 52px",
                transform: `rotate(${-118 + needle * 236}deg)`,
              }}
            />
            <div style={{ position: "absolute", left: 57, top: 57, width: 12, height: 12, borderRadius: "50%", background: INK }} />
          </div>

          {/* 迷你上涨柱 */}
          <div style={{ position: "absolute", right: 30, bottom: 40, display: "flex", alignItems: "flex-end", gap: 12 }}>
            {dots.map((d, i) => {
              const inn = easeOut(clamp01((p - d.dly) / 0.16));
              return (
                <div
                  key={i}
                  style={{
                    width: 16,
                    height: d.h * inn,
                    borderRadius: 5,
                    background: i % 2 ? slate : accent,
                    opacity: 0.85,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* 地面投影 */}
        <div style={{ position: "absolute", left: 540 - 380, top: 1236, width: 760, height: 42, borderRadius: "50%", background: LINE, opacity: 0.45 }} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene09;
