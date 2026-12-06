// 原语 1/6：CountUp —— 数字逐位滚动 + 口径后缀。
// 治的 PPT 病：数字"整块蹦出来"，观众来不及看清量级。
import React from "react";
import { ease, type EaseName } from "../ease";
import { FONT, MONO, clamp01, groupThousands } from "./_shared";

export const CountUp: React.FC<{
  p: number; // 0~1 进度
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string; // 口径后缀，如 "亿" / "次猜测" / " 万"
  decimals?: number; // 小数位，默认 0
  easeName?: EaseName;
  color?: string;
  size?: number; // 字号
  mono?: boolean; // 数字用等宽（对齐更稳）
  align?: "left" | "center" | "right";
  /** 滚动结束后是否给一个极轻的落位（1~1.015 倍） */
  settle?: boolean;
}> = ({
  p,
  from = 0,
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
  easeName = "softOut",
  color = "#1B1B22",
  size = 160,
  mono = true,
  align = "center",
  settle = true,
}) => {
  const t = clamp01(p);
  // 数字必须夹在 0~1：overshoot / anticipate 这类曲线会超过 1，
  // 直接拿去插值会显示"比真实值更大的数字"——对科普片是事实错误，必须夹住。
  const prog = clamp01(ease(easeName, t));
  const raw = from + (to - from) * prog;
  const shown =
    decimals > 0
      ? raw.toFixed(decimals)
      : groupThousands(Math.round(raw));
  // 数字先滚，后缀在 75% 之后淡入，避免"后缀跟着数字抖"
  const suffixT = clamp01((t - 0.75) / 0.25);
  const scale = settle ? 1 + 0.015 * (1 - Math.min(1, Math.abs(t - 0.86) / 0.14)) : 1;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center",
        gap: Math.max(4, size * 0.06),
        fontFamily: mono ? MONO : FONT,
        transform: `scale(${scale})`,
        transformOrigin: "center",
        whiteSpace: "nowrap",
      }}
    >
      {prefix ? <span style={{ fontSize: size * 0.5, color, opacity: 0.7 }}>{prefix}</span> : null}
      <span
        style={{
          fontSize: size,
          fontWeight: 800,
          color,
          letterSpacing: "-0.02em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {shown}
      </span>
      {suffix ? (
        <span style={{ fontSize: size * 0.42, color, opacity: 0.78 * suffixT, transform: `translateY(${(1 - suffixT) * 10}px)` }}>
          {suffix}
        </span>
      ) : null}
    </div>
  );
};
