import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { CountUp, FileTree, SplitMerge } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  const q = Math.min(1, 0.1 + p * 0.9);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 260, width: 710, opacity: appear }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>分段喂，别整本放</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 500, width: 710 }}>
        <FileTree
          p={Math.min(1, 0.1 + p * 0.9)}
          accent={accent}
          ink={INK}
          title="合同.pdf"
          files={["附件 A", "附件 B"]}
          badge="拆成 10 段"
          width={710}
        />
      </div>

      <div style={{ position: "absolute", left: 185, top: 760, width: 710, display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: `${INK}88` }}>100 页 →</span>
        <CountUp p={q} to={10} suffix=" 段" color={accent} fontSize={30} />
      </div>

      <div style={{ position: "absolute", left: 185, top: 820, width: 710 }}>
        <SplitMerge p={q} count={10} accent={accent} ink={INK} width={710} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene05;
