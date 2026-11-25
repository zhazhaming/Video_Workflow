// P2 自定义数据卡示例：62 分钟交付卡。
// 契约：GenCardProps（spec/p/accent/paper/ink/sub/font/width/height）。
// 外壳（位置/尺寸/进出场）由 visual.style 控制；这里只画卡内内容。
import React from "react";
import type { GenCardProps } from "../types";
import { clamp } from "../../dv/atmosphere";

const Card01: React.FC<GenCardProps> = ({ spec, p, accent, ink, sub, font }) => {
  const from = Number(spec.from ?? 0);
  const to = Number(spec.to ?? 62);
  const t = clamp(p, 0, 1);
  const eased = t * t * (3 - 2 * t);
  const value = Math.round(from + (to - from) * eased);
  return (
    <div style={{ fontFamily: font, width: "100%" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 16, justifyContent: "center" }}>
        <span style={{ fontSize: 132, fontWeight: 900, color: accent, lineHeight: 1, letterSpacing: -4 }}>
          {value}
        </span>
        <span style={{ fontSize: 38, fontWeight: 800, color: sub }}>分钟</span>
      </div>
      <div style={{ height: 4, background: sub, opacity: 0.25, margin: "18px 40px 14px", borderRadius: 2 }}>
        <div style={{ width: `${eased * 100}%`, height: "100%", background: accent, borderRadius: 2 }} />
      </div>
      <div style={{ textAlign: "center", fontSize: 30, fontWeight: 800, color: ink, letterSpacing: 2 }}>
        {String(spec.title || "它自己交片")}
      </div>
      <div style={{ marginTop: 8, textAlign: "center", fontSize: 20, fontWeight: 600, color: sub, opacity: 0.8 }}>
        本机实测 · 2026-11-07
      </div>
    </div>
  );
};

export default Card01;
