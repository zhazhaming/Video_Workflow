// gen:ergo-trainium3sr-3a05c3:04 —— 猜下一个字：4 个候选字 + 概率条，最后才落「×5」。
// 对应 s03_0「这就是 AI 的推理：你问一句，它猜下一个字」+ s03_1「快 5 倍」。
// 只做图形：候选字是 4 个单字（不是正文），条形是唯一的数据载体。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex } from "../../dv/atmosphere";

const INK = "#1B1B22";
const LEFT = 185;
const RIGHT = 895;
const TRACK_X = 300;
const TRACK_W = 400;
const ROWS_Y = [588, 678, 768, 858];
const CANDS = [
  { ch: "的", prob: 0.62 },
  { ch: "了", prob: 0.18 },
  { ch: "是", prob: 0.12 },
  { ch: "在", prob: 0.08 },
];
const CHOSEN = 0;

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed }) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const intro = easeOut(q / 0.16);
  const pill = easeOut((q - 0.7) / 0.14); // 「快 5 倍」这句才落 ×5
  // 已经写出去的字（用色块表示，不写真文案）；光标停在末尾等下一个字
  const written = Math.round(clamp((q - 0.02) / 0.34, 0, 1) * 5);
  const caretOn = Math.sin(q * Math.PI * 14) > -0.2;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
      {/* 左上标题 + 右上 ×5（×5 跟「快 5 倍」那句同步落） */}
      <div style={{ position: "absolute", left: LEFT, top: 368, fontSize: 22, fontWeight: 900, letterSpacing: 6, color: `${INK}73` }}>
        猜下一个字
      </div>
      <div
        style={{
          position: "absolute",
          left: RIGHT - 96,
          top: 358,
          width: 96,
          height: 56,
          borderRadius: 28,
          background: accent,
          color: "#FFF9F0",
          fontFamily: MONO_STACK,
          fontSize: 32,
          fontWeight: 900,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: pill,
          transform: `scale(${0.7 + 0.3 * pill})`,
          boxShadow: `0 8px 20px ${accent}59`,
        }}
      >
        ×5
      </div>

      {/* 已经吐出的字 + 等待中的光标 */}
      <div style={{ position: "absolute", left: LEFT, top: 430, display: "flex", alignItems: "center", gap: 10, opacity: intro }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const on = i < written;
          return (
            <div
              key={i}
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                background: on ? `${INK}1A` : "transparent",
                border: `1.5px ${on ? "solid" : "dashed"} ${INK}${on ? "26" : "1F"}`,
              }}
            />
          );
        })}
        <div
          style={{
            width: 5,
            height: 42,
            borderRadius: 2,
            background: accent,
            opacity: caretOn ? 1 : 0.15,
            marginLeft: 2,
          }}
        />
      </div>

      {/* 候选字 + 概率条 */}
      {CANDS.map((c, i) => {
        const e = easeOut((q - 0.08 - i * 0.04) / 0.18); // 进场（透明度/位移）
        const g = easeOut((q - 0.12 - i * 0.05) / 0.45); // 概率条与百分比（跟 e 解耦，条形不会因淡入显得没长）
        const on = i === CHOSEN;
        const y = ROWS_Y[i];
        return (
          <React.Fragment key={c.ch}>
            {on ? (
              <div
                style={{
                  position: "absolute",
                  left: LEFT - 16,
                  top: y - 14,
                  width: RIGHT - LEFT + 32,
                  height: 92,
                  borderRadius: 18,
                  background: `${accent}12`,
                  border: `1.5px solid ${accent}33`,
                  opacity: e,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: LEFT,
                top: y,
                width: 72,
                height: 64,
                borderRadius: 12,
                background: on ? accent : "#FFFDF8",
                border: `2px solid ${on ? accent : `${INK}1F`}`,
                color: on ? "#FFF9F0" : `${INK}CC`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 38,
                fontWeight: 900,
                opacity: e,
                transform: `scale(${0.9 + 0.1 * e})`,
                boxShadow: on ? `0 10px 22px ${accent}40` : `0 6px 14px ${INK}12`,
              }}
            >
              {c.ch}
            </div>
            <div
              style={{
                position: "absolute",
                left: TRACK_X,
                top: y + 18,
                width: TRACK_W,
                height: on ? 28 : 20,
                borderRadius: 999,
                background: `${INK}12`,
                overflow: "hidden",
                opacity: e,
              }}
            >
              <div
                style={{
                  width: `${TRACK_W * c.prob * g}px`,
                  height: "100%",
                  borderRadius: 999,
                  background: on
                    ? `linear-gradient(90deg, ${mixHex(accent, "#ffffff", 0.28)}, ${accent})`
                    : `${INK}52`,
                }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                left: RIGHT - 84,
                width: 84,
                top: y + 10,
                textAlign: "right",
                fontFamily: MONO_STACK,
                fontSize: 28,
                fontWeight: 900,
                color: on ? accent : `${INK}73`,
                fontVariantNumeric: "tabular-nums",
                opacity: e,
              }}
            >
              {Math.round(c.prob * 100 * g)}%
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

export default Scene04;
