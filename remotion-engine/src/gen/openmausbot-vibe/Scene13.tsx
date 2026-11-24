// Scene13 · 审批放行：一张审批卡，命令条目 + 允许/拒绝两键，点同意才执行（对应 s06 安全/放权）
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand, mixHex } from "../../dv/atmosphere";
import { easeOut, clamp01, exitFade, INK, LINE, PAPER, SHADOW, Bar } from "./ui";

const Scene13: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const cardIn = easeOut(clamp01(p / 0.18));
  const allowIn = easeOut(clamp01((p - 0.34) / 0.16));
  const tap = clamp01((p - 0.5) / 0.45);
  const checkT = easeOut(clamp01((p - 0.62) / 0.18));
  const rows = useMemo(
    () =>
      Array.from({ length: 3 }, (_, i) => ({
        w: 150 + rand(seed + i * 5 + 1) * 180,
        w2: 60 + rand(seed + i * 5 + 2) * 120,
        dly: 0.16 + i * 0.09,
      })),
    [seed],
  );
  const inkSoft = mixHex(INK, c1, 0.45);
  const slate = mixHex(c2, INK, 0.4);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: exitFade(p) }}>
        {/* 审批卡 */}
        <div
          style={{
            position: "absolute",
            left: 168,
            top: 600,
            width: 744,
            height: 640,
            borderRadius: 30,
            background: PAPER,
            boxShadow: SHADOW,
            border: `1px solid ${LINE}`,
            opacity: cardIn,
            transform: `translateY(${(1 - cardIn) * 50}px)`,
          }}
        >
          {/* 抬头：盾牌 + 名条 */}
          <div style={{ position: "absolute", left: 46, top: 46, display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 62, height: 62, borderRadius: 16, background: accent, position: "relative" }}>
              <div style={{ position: "absolute", left: 23, top: 14, width: 16, height: 22, borderRadius: "4px 4px 10px 10px", border: "4px solid #FFF7EE", borderTop: "none" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Bar w={240} h={18} c={mixHex(INK, c1, 0.28)} />
              <Bar w={150} h={12} />
            </div>
          </div>

          {/* 待批命令条目 */}
          {rows.map((r, i) => {
            const inn = easeOut(clamp01((p - r.dly) / 0.16));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 46,
                  top: 160 + i * 84,
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: inn,
                  transform: `translateX(${(1 - inn) * 24}px)`,
                }}
              >
                <span style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: accent }}>$</span>
                <Bar w={r.w} h={15} c={mixHex(INK, c1, 0.5)} />
                <Bar w={r.w2} h={15} />
              </div>
            );
          })}

          {/* 虚线 */}
          <div
            style={{
              position: "absolute",
              left: 46,
              top: 396,
              width: 652,
              height: 2,
              backgroundImage: `repeating-linear-gradient(90deg, ${LINE} 0 14px, transparent 14px 26px)`,
            }}
          />

          {/* 提示 */}
          <div style={{ position: "absolute", left: 46, top: 418, fontSize: 30, fontWeight: 700, color: inkSoft }}>需要你批准</div>

          {/* 拒绝键 */}
          <div
            style={{
              position: "absolute",
              left: 46,
              top: 484,
              width: 250,
              height: 96,
              borderRadius: 22,
              border: `2px solid ${LINE}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
              opacity: allowIn,
            }}
          >
            <div style={{ width: 42, height: 42, borderRadius: "50%", border: `3px solid ${LINE}`, position: "relative" }}>
              <div style={{ position: "absolute", left: 9, top: 18, width: 22, height: 5, borderRadius: 3, background: slate, transform: "rotate(45deg)" }} />
              <div style={{ position: "absolute", left: 9, top: 18, width: 22, height: 5, borderRadius: 3, background: slate, transform: "rotate(-45deg)" }} />
            </div>
            <span style={{ fontSize: 36, fontWeight: 800, color: inkSoft }}>拒绝</span>
          </div>

          {/* 允许键（主） */}
          <div
            style={{
              position: "absolute",
              left: 314,
              top: 484,
              width: 384,
              height: 96,
              borderRadius: 22,
              background: accent,
              boxShadow: SHADOW,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              opacity: allowIn,
              transform: `scale(${0.94 + allowIn * 0.06})`,
            }}
          >
            <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#FFF7EE", position: "relative" }}>
              <div style={{ position: "absolute", left: 11, top: 21, width: 10, height: 16, borderRadius: 4, background: accent, transform: "rotate(-45deg)", opacity: checkT }} />
              <div style={{ position: "absolute", left: 18, top: 12, width: 10, height: 26, borderRadius: 4, background: accent, transform: "rotate(38deg)", opacity: checkT }} />
            </div>
            <span style={{ fontSize: 40, fontWeight: 900, color: "#FFF7EE" }}>允许</span>
          </div>

          {/* 点击涟漪（落在允许键上） */}
          {tap > 0 && tap < 1 && (
            <div
              style={{
                position: "absolute",
                left: 506 - (60 + tap * 90),
                top: 532 - (60 + tap * 90),
                width: (60 + tap * 90) * 2,
                height: (60 + tap * 90) * 2,
                borderRadius: "50%",
                border: `4px solid ${accent}`,
                opacity: (1 - tap) * 0.5,
              }}
            />
          )}
        </div>

        {/* 地面投影 */}
        <div style={{ position: "absolute", left: 540 - 340, top: 1256, width: 680, height: 42, borderRadius: "50%", background: LINE, opacity: 0.45 }} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene13;
