import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { ChatStream, HighlightSweep } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 380, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>AI 的回答</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>
          写了 <HighlightSweep p={p} text="100 个字" color={`${accent}33`} fontSize={42} ink={INK} />，猜了上百次
        </div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 560, width: 710 }}>
        <ChatStream
          p={Math.min(1, 0.12 + p * 0.88)}
          accent={accent}
          ink={INK}
          question="帮我写一句天气文案"
          tokens={["今天", "天气", "真好", "，", "适合", "出门", "走走", "。"]}
          note="每吐一个字，都是一次「下一个是谁」的选择"
          width={710}
        />
      </div>

    </AbsoluteFill>
  );
};

export default Scene01;
