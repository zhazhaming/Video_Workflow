import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { HighlightSweep, TempSlider } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 250, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>下一条</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>
          同一个问题，为什么<HighlightSweep p={p} text="每次答案不同" color={`${accent}33`} fontSize={42} ink={INK} />
        </div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 500, width: 710 }}>
        <TempSlider
          p={Math.min(1, 0.1 + p * 0.9)}
          accent={accent}
          ink={INK}
          value={1}
          answers={[
            { temp: "0.2", text: "北京今天晴，18 度。" },
            { temp: "1.0", text: "北京今天晴，微风，适合出门。" },
            { temp: "2.0", text: "北京今天像一块刚烤好的面包。" },
          ]}
          width={710}
        />
      </div>

      <div style={{ position: "absolute", left: 185, top: 860, width: 710, fontSize: 28, fontWeight: 900, color: INK }}>
        它不是数据库，是概率模型。
      </div>
    </AbsoluteFill>
  );
};

export default Scene07;
