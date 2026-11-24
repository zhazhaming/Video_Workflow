// kit:business 组合 demo：LedgerBars + MoneyFlow + ArchiveCard 同屏编排。
// 验证 kit 组件的真实渲染质量（批次四验收样张）。
import React from "react";
import type { GenSceneProps } from "../types";
import { rand } from "../../dv/atmosphere";
import { LedgerBars, MoneyFlow, ArchiveCard } from "../kits/business";

const DemoBizKit: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const dots = React.useMemo(() => {
    const out: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < 80; i++) {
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
      {/* 中景：柱状对比（上） */}
      <div style={{ position: "absolute", left: 160, top: 330 - (1 - e) * 40, opacity: e }}>
        <LedgerBars
          p={p}
          accent={accent}
          ink="#1B1B22"
          bars={[
            { label: "游戏", value: 2415, display: "2415亿" },
            { label: "金融云", value: 2294, display: "2294亿" },
            { label: "广告", value: 1450, display: "1450亿" },
          ]}
        />
      </div>
      {/* 中景：资金流向（中） */}
      <div style={{ position: "absolute", left: 90, top: 860, opacity: Math.min(1, Math.max(0, (p - 0.4) * 3)) }}>
        <MoneyFlow p={p} accent={accent} ink="#1B1B22" from="租金" to="AI 机房" label="资本开支 505 亿" />
      </div>
      {/* 前景：档案纸卡（下） */}
      <div style={{ position: "absolute", left: 190, top: 1120, opacity: Math.min(1, Math.max(0, (p - 0.55) * 3)) }}>
        <ArchiveCard
          p={p}
          accent={accent}
          ink="#1B1B22"
          head="公告 · 2026-08-20 财报电话会"
          body="“算力投入，可在三年内回本。”"
          sign="阿里巴巴 CEO 吴泳铭"
          source="来源：财联社"
          width={700}
        />
      </div>
    </div>
  );
};

export default DemoBizKit;
