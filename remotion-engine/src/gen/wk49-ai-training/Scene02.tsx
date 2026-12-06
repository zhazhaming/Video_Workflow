import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { ProbabilityBars } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 250, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>下一个词</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>是一道选择题</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 420, width: 710 }}>
        <ProbabilityBars
          p={Math.min(1, 0.12 + p * 0.88)}
          accent={accent}
          ink={INK}
          prompt="今天天气真 ___"
          candidates={[
            { label: "好", prob: 0.62 },
            { label: "不错", prob: 0.21 },
            { label: "热", prob: 0.09 },
          ]}
          chosen={0}
          width={710}
        />
      </div>

    </AbsoluteFill>
  );
};

export default Scene02;
