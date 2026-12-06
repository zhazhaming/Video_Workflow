import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { AnswerGrid, PopIn } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const ANSWERS = [
  { page: "P.3", text: "违约金 3.7%" },
  { page: "P.12", text: "付款周期 30 天" },
  { page: "P.41", text: "验收标准 5 条" },
  { page: "P.58", text: "保密期 3 年" },
];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 240, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>对比</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>裸问 vs 给资料</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 430, width: 710, display: "flex", gap: 12 }}>
        <PopIn p={p} delay={0.12} y={10}>
          <div style={{ flex: 1, background: "#FFFDF8", border: `2px solid #E23A2E66`, borderRadius: 12, padding: "12px 14px", minHeight: 180 }}>
            <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: "#E23A2E" }}>裸问</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: INK, marginTop: 8 }}>一段顺口的话</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: `${INK}77`, marginTop: 8, lineHeight: 1.5 }}>听起来都对，<br />但指不出出处。</div>
            <div style={{ marginTop: 10, fontSize: 15, fontWeight: 900, color: "#E23A2E" }}>可能编</div>
          </div>
        </PopIn>
        <PopIn p={p} delay={0.24} y={10}>
          <div style={{ flex: 1, background: "#FFFDF8", border: `2px solid ${accent}`, borderRadius: 12, padding: "12px 14px", minHeight: 180 }}>
            <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: accent }}>给资料</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: INK, marginTop: 8 }}>指回原文</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: `${INK}77`, marginTop: 8, lineHeight: 1.5 }}>答案后面带页码，<br />能回去核对。</div>
            <div style={{ marginTop: 10, fontSize: 15, fontWeight: 900, color: accent }}>P.3</div>
          </div>
        </PopIn>
      </div>

      <div style={{ position: "absolute", left: 185, top: 730, width: 710 }}>
        <AnswerGrid p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} answers={ANSWERS} width={710} />
      </div>

      <div style={{ position: "absolute", left: 185, top: 1040, width: 710, fontSize: 24, fontWeight: 850, color: `${INK}99`, lineHeight: 1.5 }}>
        先贴资料，再要出处——今天就能试。
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
