// gen:ergo-trainium3sr-3a05c3:05 —— 开放权重 vs 开源：两个文件夹，左边只给参数，右边三样都给。
// 对应 s05_0「开放权重，就是模型参数给你、训练代码不给你」（全片最核心的认知纠正）。
// 只做图形：文件夹 + 文件条 + 虚线空位（缺的那两样）+ ✗/✓；文字只有术语与文件名（2~4 字）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex } from "../../dv/atmosphere";

const INK = "#1B1B22";
const TAB_H = 30;
const BODY_Y = 500;
const BODY_H = 400;
const COL_W = 320;
const ROW_H = 60;
const ROW_GAP = 16;

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};

type Col = {
  x: number;
  label: string;
  files: string[];
  /** 应该有、但没给的行数：画虚线空位，让“缺了什么”一眼可见 */
  ghosts: number;
  accentSide: boolean;
};

const COLS: Col[] = [
  { x: 190, label: "开放权重", files: ["参数"], ghosts: 2, accentSide: false },
  { x: 570, label: "开源", files: ["参数", "训练代码", "训练数据"], ghosts: 0, accentSide: true },
];

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed }) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const cardIn = (ci: number): number => easeOut((q - 0.02 - ci * 0.14) / 0.22);
  const markIn = easeOut((q - 0.66) / 0.16);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
      {COLS.map((col, ci) => {
        const e = cardIn(ci);
        const edge = col.accentSide ? `${accent}80` : `${INK}26`;
        const bodyBg = col.accentSide
          ? `linear-gradient(180deg, ${mixHex(accent, "#FFFDF8", 0.9)}, #FFFDF8)`
          : "#FFFDF8";
        const rowTop = (fi: number): number => BODY_Y + 36 + fi * (ROW_H + ROW_GAP);
        const rows = col.files.length + col.ghosts;
        return (
          <React.Fragment key={col.label}>
            {/* 术语标签 */}
            <div
              style={{
                position: "absolute",
                left: col.x,
                top: 428,
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: 2,
                color: col.accentSide ? INK : `${INK}8C`,
                opacity: e,
              }}
            >
              {col.label}
            </div>

            {/* 文件夹：页签 + 主体 */}
            <div
              style={{
                position: "absolute",
                left: col.x,
                top: BODY_Y - TAB_H,
                width: 124,
                height: TAB_H,
                borderRadius: "10px 10px 0 0",
                background: col.accentSide ? `${accent}59` : `${INK}1F`,
                opacity: e,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: col.x,
                top: BODY_Y,
                width: COL_W,
                height: BODY_H,
                borderRadius: "0 18px 18px 18px",
                background: bodyBg,
                border: `1.5px solid ${edge}`,
                boxShadow: `0 16px 34px ${INK}1A`,
                opacity: e,
                transform: `translateY(${(1 - e) * 14}px)`,
              }}
            />

            {/* 给出去的文件：一条一行，实线 = 有 */}
            {col.files.map((f, fi) => {
              const ef = easeOut((q - 0.22 - ci * 0.16 - fi * 0.1) / 0.22);
              return (
                <div
                  key={f}
                  style={{
                    position: "absolute",
                    left: col.x + 28,
                    top: rowTop(fi),
                    width: COL_W - 56,
                    height: ROW_H,
                    borderRadius: 12,
                    background: col.accentSide ? `${accent}10` : `${INK}07`,
                    border: `1.5px solid ${col.accentSide ? `${accent}40` : `${INK}1A`}`,
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    paddingLeft: 18,
                    boxSizing: "border-box",
                    opacity: ef,
                    transform: `translateX(${(1 - ef) * -16}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 20,
                      height: 26,
                      borderRadius: 4,
                      background: col.accentSide ? accent : `${INK}59`,
                      opacity: 0.85,
                    }}
                  />
                  <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: 1, color: col.accentSide ? INK : `${INK}B3` }}>
                    {f}
                  </span>
                </div>
              );
            })}

            {/* 没给的行：虚线空位（左栏那两格就是“不给你”的证明） */}
            {Array.from({ length: col.ghosts }, (_, gi) => {
              const eg = easeOut((q - 0.34 - ci * 0.16 - gi * 0.1) / 0.22);
              const fi = col.files.length + gi;
              return (
                <div
                  key={`ghost-${gi}`}
                  style={{
                    position: "absolute",
                    left: col.x + 28,
                    top: rowTop(fi),
                    width: COL_W - 56,
                    height: ROW_H,
                    borderRadius: 12,
                    border: `2px dashed ${INK}26`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: eg * 0.9,
                    boxSizing: "border-box",
                  }}
                >
                  <span style={{ fontFamily: MONO_STACK, fontSize: 24, fontWeight: 900, color: `${INK}33` }}>—</span>
                </div>
              );
            })}

            {/* 缺什么 / 有什么：✗ 与 ✓ */}
            <div
              style={{
                position: "absolute",
                left: col.x + COL_W / 2 - 40,
                top: rowTop(rows) + 20,
                width: 80,
                textAlign: "center",
                fontFamily: MONO_STACK,
                fontSize: 72,
                fontWeight: 900,
                lineHeight: 1,
                color: col.accentSide ? accent : `${INK}38`,
                opacity: markIn,
                transform: `scale(${0.7 + 0.3 * markIn})`,
              }}
            >
              {col.accentSide ? "✓" : "✗"}
            </div>
          </React.Fragment>
        );
      })}

      {/* 两个术语之间的不等号：这是全片最该记住的一笔 */}
      <div
        style={{
          position: "absolute",
          left: 418,
          top: 424,
          width: 84,
          textAlign: "center",
          fontFamily: MONO_STACK,
          fontSize: 46,
          fontWeight: 900,
          color: accent,
          opacity: easeOut((q - 0.1) / 0.2),
        }}
      >
        ≠
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
