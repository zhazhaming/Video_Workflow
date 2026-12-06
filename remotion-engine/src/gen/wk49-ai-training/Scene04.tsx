import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { HighlightSweep } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#F4EFE6";

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 250, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>它为什么会编</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>
          只选<HighlightSweep p={p} text="最顺" color={`${accent}44`} fontSize={42} ink={INK} />的，不选最真的
        </div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 470, width: 710 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: `${INK}CC` }}>2024 年 · 一家航司</div>
        <div style={{ fontSize: 44, fontWeight: 900, color: accent, marginTop: 8 }}>赔了 812 加元</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: `${INK}88`, marginTop: 8 }}>它没有「不知道」这个选项，只有「下一个最顺的词」。</div>
        <div style={{ marginTop: 18, display: "inline-block", border: `3px solid ${accent}`, color: accent, borderRadius: 8, padding: "4px 12px", fontSize: 22, fontWeight: 900, letterSpacing: 2, transform: "rotate(-6deg)" }}>编的</div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene04;
