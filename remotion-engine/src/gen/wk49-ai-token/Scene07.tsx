import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { TrainingLoop } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 220, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>下一条</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>大模型怎么训练</div>
      </div>

      <div style={{ position: "absolute", left: 250, top: 520, width: 580 }}>
        <TrainingLoop p={p} accent={accent} ink={INK} steps={["数据", "token", "猜下一个", "更新"]} width={460} />
      </div>

      <div style={{ position: "absolute", left: 185, top: 900, width: 710, opacity: appear }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: `${INK}99`, lineHeight: 1.5 }}>
          它只学一件事：<br />猜下一个 token。
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene07;
