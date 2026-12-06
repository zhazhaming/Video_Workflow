// 原语 4/6：WordCascade —— 逐词排版：位移 + 模糊 + 字重渐变。
// 治的 PPT 病：关键词"整句一起出现"，没有"一个词一个词砸下来"的力度。
import React from "react";
import { stagger, type EaseName } from "../ease";
import { FONT, clamp01 } from "./_shared";

export const WordCascade: React.FC<{
  p: number;
  words: string[];
  color?: string;
  accent?: string;
  /** 第几个词开始用强调色（-1 = 全部用主色） */
  accentFrom?: number;
  size?: number;
  weightFrom?: number;
  weightTo?: number;
  staggerSec?: number;
  easeName?: EaseName;
  /** 是否保留行内空格（中文传 false） */
  spaced?: boolean;
  align?: "left" | "center";
}> = ({
  p,
  words,
  color = "#1B1B22",
  accent = "#C8452D",
  accentFrom = -1,
  size = 84,
  weightFrom = 500,
  weightTo = 800,
  staggerSec = 0.045,
  easeName = "softOut",
  spaced = false,
  align = "left",
}) => {
  const t = clamp01(p);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: spaced ? size * 0.28 : size * 0.06,
        rowGap: size * 0.1,
        fontFamily: FONT,
        lineHeight: 1.16,
      }}
    >
      {words.map((w, i) => {
        const wt = stagger(t, i, { start: 0.02, stagger: staggerSec, dur: 0.24, easeName });
        const isAccent = accentFrom >= 0 && i >= accentFrom;
        return (
          <span
            key={`${i}-${w}`}
            style={{
              display: "inline-block",
              fontSize: size,
              fontWeight: Math.round(weightFrom + (weightTo - weightFrom) * wt),
              color: isAccent ? accent : color,
              opacity: 0.15 + 0.85 * wt,
              transform: `translateY(${(1 - wt) * size * 0.22}px) scale(${0.985 + 0.015 * wt})`,
              filter: wt > 0.985 ? undefined : `blur(${(1 - wt) * 5}px)`,
              willChange: "transform, opacity, filter",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};
