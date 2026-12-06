import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { PopIn } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const STEPS: [string, string][] = [
  ["先给资料", "别让它空手猜"],
  ["原文贴进上下文", "只根据这一段回答"],
  ["这段里没有", "就直接说找不到"],
];

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 250, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>让它少编</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>先给资料，再回答</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 470, width: 710 }}>
        {STEPS.map(([t, s], i) => (
          <PopIn key={t} p={p} delay={0.12 + i * 0.1} y={8}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "18px 0", borderBottom: i < STEPS.length - 1 ? `1px dashed ${INK}18` : "none" }}>
              <span style={{ width: 38, height: 38, borderRadius: 10, border: `2px solid ${accent}`, color: accent, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 22 }}>{i + 1}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 28, fontWeight: 900, color: INK }}>{t}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: `${INK}66`, marginTop: 3 }}>{s}</div>
              </div>
            </div>
          </PopIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
