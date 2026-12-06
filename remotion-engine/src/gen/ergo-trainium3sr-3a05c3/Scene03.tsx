// gen:ergo-trainium3sr-3a05c3:03 —— 一句话被切成词块：token 就是这个“块”。
// 对应 s02_0「token 相当于 AI 回你话时，吐的一个词块」。
// 只做图形：一条句子带 → 虚线切分 → 落成 4 个词块，配极短标签（不是正文）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex } from "../../dv/atmosphere";

const INK = "#1B1B22";
const LEFT = 185;
const WIDTH = 710;
const STRIP_Y = 600;
const STRIP_H = 92;
const CHIP_Y = 980;
const CHIP = 112;

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};

// 一个短句被切成 4 个词块的宽度（单位 px，总和 578）
const WORDS = [130, 168, 176, 104];

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed }) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const intro = easeOut(q / 0.18);
  const cut = easeOut((q - 0.2) / 0.28); // 切分线 + 词间空隙拉开
  const drop = easeOut((q - 0.34) / 0.26); // 词块落下
  const gapNow = 20 + 24 * cut;
  const totalNow = WORDS.reduce((a, b) => a + b, 0) + gapNow * (WORDS.length - 1);
  const startX = LEFT + (WIDTH - totalNow) / 2;

  let cursor = startX;
  const xs = WORDS.map((w) => {
    const x = cursor;
    cursor += w + gapNow;
    return x;
  });

  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
      {/* 一句话（用色块与两道“字行”暗示，不写真实文案） */}
      {WORDS.map((w, i) => (
        <div
          key={`w-${i}`}
          style={{
            position: "absolute",
            left: xs[i],
            top: STRIP_Y,
            width: w,
            height: STRIP_H,
            borderRadius: 14,
            background: `${INK}0F`,
            border: `1.5px solid ${INK}26`,
            opacity: intro,
            transform: `translateY(${(1 - intro) * 10}px)`,
          }}
        >
          <div style={{ position: "absolute", left: 16, top: 26, width: w - 32, height: 10, borderRadius: 4, background: `${INK}38` }} />
          <div style={{ position: "absolute", left: 16, top: 52, width: (w - 32) * 0.66, height: 8, borderRadius: 4, background: `${INK}26` }} />
        </div>
      ))}

      {/* 切分线：虚线从上穿到下，指出“块”的边界 */}
      {WORDS.slice(0, -1).map((w, i) => (
        <div
          key={`cut-${i}`}
          style={{
            position: "absolute",
            left: xs[i] + w + gapNow / 2,
            top: STRIP_Y - 22,
            height: STRIP_H + 44,
            borderLeft: `2px dashed ${accent}`,
            opacity: cut * 0.85,
            transform: `scaleY(${cut})`,
          }}
        />
      ))}

      {/* 词块：从句子带落下来，编号 #1~#4（token 的位置感） */}
      {WORDS.map((w, i) => {
        const e = easeOut((q - 0.3 - i * 0.05) / 0.22);
        const cx = xs[i] + w / 2;
        return (
          <React.Fragment key={`c-${i}`}>
            <div
              style={{
                position: "absolute",
                left: cx - 1,
                top: STRIP_Y + STRIP_H + 6,
                width: 2,
                height: (CHIP_Y - STRIP_Y - STRIP_H - 6) * Math.min(1, drop),
                borderLeft: `1.5px dashed ${INK}40`,
                opacity: 0.9,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: cx - CHIP / 2,
                top: CHIP_Y,
                width: CHIP,
                height: CHIP,
                borderRadius: 18,
                background: "#FFFDF8",
                border: `2px solid ${accent}66`,
                boxShadow: `0 12px 26px ${INK}14`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO_STACK,
                fontSize: 30,
                fontWeight: 900,
                color: accent,
                opacity: e,
                transform: `translateY(${(1 - e) * -22}px) scale(${0.86 + 0.14 * e})`,
              }}
            >
              #{i + 1}
            </div>
          </React.Fragment>
        );
      })}

      {/* 两行的短标签（英文大写，避免和字幕抢字） */}
      <div style={{ position: "absolute", left: LEFT, top: 548, fontSize: 22, fontWeight: 900, letterSpacing: 6, color: `${INK}73` }}>
        一句话
      </div>
      <div style={{ position: "absolute", left: LEFT, top: 922, fontSize: 22, fontWeight: 900, letterSpacing: 6, color: `${mixHex(accent, INK, 0.15)}` }}>
        词块 = TOKEN
      </div>
    </AbsoluteFill>
  );
};

export default Scene03;
