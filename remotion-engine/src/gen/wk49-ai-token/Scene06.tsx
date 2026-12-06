import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { AnswerGrid, CountUp } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";
const ANSWERS = [
  { page: "P.12", text: "付款周期 30 天" },
  { page: "P.27", text: "违约金 3.7%" },
  { page: "P.41", text: "验收标准 5 条" },
  { page: "P.58", text: "保密期 3 年" },
  { page: "P.73", text: "续约提前 60 天" },
  { page: "P.91", text: "争议管辖" },
];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 205, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>答案网格</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>答案能指回第几页</div>
      </div>

      <div style={{ position: "absolute", left: 160, top: 960, width: 760 }}>
        <AnswerGrid p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} answers={ANSWERS} width={760} />
      </div>

      <div style={{ position: "absolute", left: 185, top: 1260, width: 710 }}>
        <CountUp p={Math.min(1, 0.2 + p * 0.8)} to={10} suffix=" 段答案" color={accent} fontSize={28} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
