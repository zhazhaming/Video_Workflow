import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BillingPanel, FileTree } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 380, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>100 页文档</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>没读完就忘，钱照收</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 500, width: 710 }}>
        <FileTree
          p={Math.min(1, 0.15 + p * 0.85)}
          accent={accent}
          ink={INK}
          files={["合同.pdf", "附件 A", "附件 B", "扫描件 01-80"]}
          badge="100 页"
          width={710}
        />
      </div>

      <div style={{ position: "absolute", left: 185, top: 780, width: 710 }}>
        <BillingPanel
          p={Math.min(1, 0.1 + p * 0.9)}
          accent={accent}
          ink={INK}
          inputK={48}
          outputK={2.4}
          cost={0.08}
          note="示例：一天问 50 次 ≈ ¥4"
          width={710}
        />
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
