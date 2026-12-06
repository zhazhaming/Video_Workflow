import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { HighlightSweep, TokenGrid } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";
const TOKENS = ["人工", "智能", "正在", "改变", "我们的", "工作", "方式"];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 205, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>按块</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>AI <HighlightSweep p={p} text="按块收费" color={`${accent}33`} fontSize={42} ink={INK} />，不按字数</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 450, width: 710 }}>
        <TokenGrid
          p={Math.min(1, 0.2 + p * 0.8)}
          accent={accent}
          ink={INK}
          tokens={TOKENS}
          label="这句话 15 个字 → 7 块"
          fontSize={34}
        />
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
