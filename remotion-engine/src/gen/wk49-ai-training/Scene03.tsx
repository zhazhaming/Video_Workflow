import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { CountUp, HighlightSweep, PopIn, TokenGrid } from "../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = "#1B1B22";

const PAIRS = [
  ["天气", "好"],
  ["谢谢", "你"],
  ["因为", "所以"],
  ["首先", "其次"],
];

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const appear = Math.min(1, 0.72 + p * 2);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 185, top: 250, width: 710, opacity: appear }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: accent }}>凭什么猜得顺</div>
        <div style={{ fontSize: 42, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.25 }}>
          它见过 <HighlightSweep p={p} text="15.6 万亿" color={`${accent}33`} fontSize={42} ink={INK} /> 个 token
        </div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 430, width: 710 }}>
        <CountUp p={Math.min(1, 0.08 + p * 0.9)} to={15.6} decimals={1} suffix=" 万亿 token" color={accent} fontSize={64} />
        <div style={{ fontSize: 18, fontWeight: 800, color: `${INK}77`, marginTop: 2 }}>公开数据 · Llama 3 405B</div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 640, width: 710 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {PAIRS.map(([a, b], i) => (
            <PopIn key={`${a}-${b}`} p={p} delay={0.18 + i * 0.08} y={8} scaleFrom={0.95}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "#FFFDF8", border: `1.5px solid ${INK}18`, borderRadius: 10, padding: "10px 12px", fontSize: 20, fontWeight: 850, color: INK }}>
                <span>{a}</span><span style={{ color: accent }}>→</span><span>{b}</span>
              </div>
            </PopIn>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", left: 185, top: 880, width: 710 }}>
        <TokenGrid
          p={Math.min(1, 0.2 + p * 0.8)}
          accent={accent}
          ink={INK}
          tokens={["它", "存", "的", "不是", "原文", "，", "是", "词", "的", "搭配"]}
          label="token 就是词块"
          fontSize={26}
          showCount={false}
        />
      </div>

      <div style={{ position: "absolute", left: 185, top: 1160, width: 710, fontSize: 24, fontWeight: 800, color: `${INK}99`, lineHeight: 1.5 }}>
        所以它像懂，其实在配模式。
      </div>
    </AbsoluteFill>
  );
};

export default Scene03;
