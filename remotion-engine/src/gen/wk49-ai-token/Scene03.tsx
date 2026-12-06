import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { DocTimeline } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#F4EFE6";

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 230, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>三个位置</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>100 页塞进去，中间就丢</div>
      </div>

      <div style={{ position: "absolute", left: 175, top: 560, width: 730 }}>
        <DocTimeline
          p={Math.min(1, 0.2 + p * 0.8)}
          accent={accent}
          ink={INK}
          pages={100}
          gapStart={35}
          gapEnd={65}
          width={730}
        />
      </div>

    </AbsoluteFill>
  );
};

export default Scene03;
