// kit:ai-tech 组合 demo：TerminalWindow + FlowSteps + NodeGraph 同屏编排。
// 验证 kit 组件的真实渲染质量（批次四验收样张）。
import React from "react";
import type { GenSceneProps } from "../types";
import { rand } from "../../dv/atmosphere";
import { TerminalWindow, FlowSteps, NodeGraph } from "../kits/ai-tech";

const DemoAiKit: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  // 背景氛围层：纸感网点（确定性）
  const dots = React.useMemo(() => {
    const out: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < 90; i++) {
      out.push({ x: rand(seed + i) * 1080, y: rand(seed + i + 100) * 1920, r: 2 + rand(seed + i + 200) * 3 });
    }
    return out;
  }, [seed]);
  const e = Math.max(0, Math.min(1, (p - 0.04) / 0.2));

  return (
    <div style={{ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: `linear-gradient(160deg, ${c1}, ${c2})` }}>
      {dots.map((d, i) => (
        <span key={i} style={{ position: "absolute", left: d.x, top: d.y, width: d.r, height: d.r, borderRadius: 999, background: "#1B1B22", opacity: 0.05 + (i % 3) * 0.02 }} />
      ))}
      {/* 中景：终端打字（上） */}
      <div style={{ position: "absolute", left: 120, top: 420 - (1 - e) * 40, opacity: e }}>
        <TerminalWindow
          p={p}
          accent={accent}
          ink="#1B1B22"
          title="firecrawl — scrape"
          lines={["$ npx firecrawl scrape docs.site", "→ rendering with real browser…", "✓ 50 pages → markdown", "✓ cleaned: nav/ads removed"]}
        />
      </div>
      {/* 中景：三步机制（中） */}
      <div style={{ position: "absolute", left: 90, top: 960 }}>
        <FlowSteps p={p} accent={accent} ink="#1B1B22" steps={["抓取", "清洗", "喂料"]} />
      </div>
      {/* 前景：连接拓扑（下） */}
      <div style={{ position: "absolute", left: (1080 - 560) / 2, top: 1180, opacity: Math.min(1, Math.max(0, (p - 0.45) * 3)) }}>
        <NodeGraph p={p} accent={accent} ink="#1B1B22" center="AI" nodes={["文档", "官网", "PDF", "Wiki"]} size={560} />
      </div>
    </div>
  );
};

export default DemoAiKit;
