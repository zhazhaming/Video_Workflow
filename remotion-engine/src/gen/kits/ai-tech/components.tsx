// AI 技术包（kit:ai-tech）：ai干活 栏目的科普动效组件库。
// 设计语法（各组件共用）：浅色纸感底 + 深墨主色 + 单一强调色；线条 2px；
// 圆角 10~14；入场 12~16 帧 ease-out；不发光、不霓虹（AI 味禁令）。
// 素材呈现语法：
//   - 截图：白底浏览器框（3 圆点 + 地址条）+ 2px 墨色描边 + 右下 16px 出处角标
//   - 引语：等宽字体 + 左侧 6px 强调色竖线 + 说话人右对齐
//   - 数据：等宽数字 tabular-nums，强调色只给「当前讲到的那一个」
// 组件全部接收 GenSceneProps 的 p/c1/c2/accent，与场景调色自动咬合。
import React from "react";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const MONO = '"JetBrains Mono","Cascadia Code",Consolas,monospace';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** 终端窗口：标题条 + 逐行打字输出。lines: ["$ npm i firecrawl", "✓ 50 pages scraped"] */
export const TerminalWindow: React.FC<{
  p: number; // 0~1 场景进度
  accent: string;
  ink: string;
  title?: string;
  lines: string[];
  width?: number;
}> = ({ p, accent, ink, title = "terminal", lines, width = 720 }) => {
  const shown = Math.max(1, Math.round(ease((p - 0.08) / 0.62) * lines.length));
  return (
    <div
      style={{
        width,
        background: "#FFFDF8",
        border: `2px solid ${ink}26`,
        borderRadius: 14,
        overflow: "hidden",
        fontFamily: FONT,
        boxShadow: "0 14px 34px rgba(27,24,21,0.14)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 16px",
          background: `${ink}0D`,
          borderBottom: `1.5px solid ${ink}1A`,
        }}
      >
        {["#E5484D", "#F5B32C", "#46A758"].map((c) => (
          <span key={c} style={{ width: 12, height: 12, borderRadius: 999, background: c, opacity: 0.85 }} />
        ))}
        <span style={{ marginLeft: 10, fontSize: 18, fontFamily: MONO, color: `${ink}99` }}>{title}</span>
        <span style={{ marginLeft: "auto", width: 10, height: 10, borderRadius: 999, background: accent }} />
      </div>
      <div style={{ padding: "18px 22px 22px", fontFamily: MONO, fontSize: 22, lineHeight: 1.7 }}>
        {lines.slice(0, shown).map((l, i) => (
          <div key={i} style={{ color: i === shown - 1 ? accent : `${ink}CC`, opacity: i === shown - 1 ? ease((p - 0.08 - i * 0.1) * 6) : 1 }}>
            {l}
          </div>
        ))}
        <span style={{ display: "inline-block", width: 12, height: 24, background: accent, opacity: p % 0.2 > 0.1 ? 0.9 : 0.2, verticalAlign: "middle" }} />
      </div>
    </div>
  );
};

/** 流程箭头：三步卡片依次点亮（before → 过程 → after 的机制表达）。steps: ["抓取", "清洗", "喂料"] */
export const FlowSteps: React.FC<{
  p: number;
  accent: string;
  ink: string;
  steps: string[];
  y?: number;
}> = ({ p, accent, ink, steps, y = 0 }) => {
  const n = steps.length;
  const active = ease((p - 0.1) / 0.7) * n;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, transform: `translateY(${y}px)`, fontFamily: FONT }}>
      {steps.map((s, i) => {
        const lit = clamp01(active - i);
        const isOn = lit >= 1;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                padding: "18px 30px",
                borderRadius: 12,
                background: isOn ? accent : `${ink}0A`,
                color: isOn ? "#14141c" : `${ink}99`,
                border: `2px solid ${isOn ? accent : `${ink}1F`}`,
                fontSize: 30,
                fontWeight: 900,
                transform: `translateY(${(1 - lit) * 10}px)`,
                transition: "none",
              }}
            >
              {s}
            </div>
            {i < n - 1 ? (
              <span style={{ fontSize: 34, fontWeight: 900, color: lit > 0.5 ? accent : `${ink}40` }}>→</span>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** 节点拓扑：中心节点 + 环绕节点连线脉冲（讲「抓取整站/连接应用」类机制）。 */
export const NodeGraph: React.FC<{
  p: number;
  accent: string;
  ink: string;
  center: string;
  nodes: string[];
  size?: number;
}> = ({ p, accent, ink, center, nodes, size = 620 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.36;
  const appear = ease((p - 0.05) / 0.45);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ fontFamily: FONT }}>
      {nodes.map((label, i) => {
        const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(a) * R;
        const y = cy + Math.sin(a) * R;
        const on = ease((p - 0.25 - i * 0.07) * 4);
        return (
          <g key={i} opacity={appear}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={on > 0.3 ? accent : `${ink}2E`} strokeWidth={2.5} strokeDasharray={on > 0.3 && on < 1 ? "8 6" : undefined} />
            <circle cx={x} cy={y} r={44} fill="#FFFDF8" stroke={`${ink}33`} strokeWidth={2} />
            <text x={x} y={y + 8} textAnchor="middle" fontSize={20} fontWeight={800} fill={`${ink}CC`}>
              {label}
            </text>
            {on > 0.3 ? (
              <circle r={5} fill={accent}>
                <animateMotion dur={`${1.4 + i * 0.2}s`} repeatCount="indefinite" path={`M${cx},${cy} L${x},${y}`} />
              </circle>
            ) : null}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={64} fill={accent} opacity={appear} />
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize={24} fontWeight={900} fill="#14141c" opacity={appear}>
        {center}
      </text>
    </svg>
  );
};

/** 数据卡条：等宽数字 + 一行注释（kit 统一的数据表达，替代各场景手搓）。 */
export const StatLine: React.FC<{
  p: number;
  accent: string;
  ink: string;
  value: string;
  unit?: string;
  note?: string;
}> = ({ p, accent, ink, value, unit, note }) => {
  const e = ease((p - 0.1) / 0.4);
  return (
    <div style={{ fontFamily: FONT, transform: `translateY(${(1 - e) * 16}px)`, opacity: e }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontSize: 96, fontWeight: 900, color: ink, fontVariantNumeric: "tabular-nums", letterSpacing: -2 }}>
          {value}
        </span>
        {unit ? <span style={{ fontSize: 40, fontWeight: 800, color: accent }}>{unit}</span> : null}
      </div>
      {note ? <div style={{ fontSize: 22, fontWeight: 700, color: `${ink}8C`, marginTop: 6 }}>{note}</div> : null}
    </div>
  );
};
