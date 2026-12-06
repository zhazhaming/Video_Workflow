// 原语 3/6：MaskReveal —— 标题 / 段落按行（或按词）遮罩揭示。
// 治的 PPT 病：整块标题"淡入"，没有"逐行落版"的阅读节奏。
import React from "react";
import { ease, stagger, type EaseName } from "../ease";
import { FONT, clamp01 } from "./_shared";

export const MaskReveal: React.FC<{
  p: number;
  /** 多行文本：数组里每一项是一行（推荐），或传一整段用 \n 分行 */
  lines: string[];
  /** 行内再按词揭示（中文按字/短语切，效果更像"压印"） */
  splitWords?: boolean;
  color?: string;
  accent?: string;
  size?: number;
  weight?: number;
  lineHeight?: number;
  easeName?: EaseName;
  staggerSec?: number; // 行间错峰（按 0~1 归一）
  align?: "left" | "center";
  serif?: boolean;
}> = ({
  p,
  lines,
  splitWords = false,
  color = "#1B1B22",
  accent,
  size = 96,
  weight = 800,
  lineHeight = 1.16,
  easeName = "softOut",
  staggerSec = 0.09,
  align = "left",
  serif = false,
}) => {
  const t = clamp01(p);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        fontFamily: serif ? '"Noto Serif SC","Songti SC",Georgia,serif' : FONT,
        lineHeight,
      }}
    >
      {lines.map((line, i) => {
        const lt = stagger(t, i, { start: 0.02, stagger: staggerSec, dur: 0.3, easeName });
        const wipe = `${(1 - lt) * 100}%`;
        const words = splitWords ? Array.from(line) : [line];
        return (
          <div
            key={`${i}-${line.slice(0, 6)}`}
            style={{
              clipPath: splitWords ? undefined : `inset(0 ${wipe} 0 0)`,
              transform: splitWords ? undefined : `translateY(${(1 - lt) * size * 0.08}px)`,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: align === "center" ? "center" : "flex-start",
              fontSize: size,
              fontWeight: weight,
              color,
              letterSpacing: "-0.01em",
            }}
          >
            {words.map((w, j) => {
              const wt = splitWords
                ? stagger(t, i * 8 + j, { start: 0.02, stagger: 0.018, dur: 0.22, easeName })
                : 1;
              return (
                <span
                  key={`${j}-${w}`}
                  style={{
                    display: "inline-block",
                    opacity: splitWords ? wt : 1,
                    transform: splitWords ? `translateY(${(1 - wt) * size * 0.16}px)` : undefined,
                    color: accent && j === 0 && splitWords ? accent : color,
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
