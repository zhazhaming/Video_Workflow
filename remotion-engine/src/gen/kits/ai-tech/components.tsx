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

/** Token 网格：把一句话的真实 token 切片逐块点亮；空格显示为 ␣。
 *  用法：TokenGrid({p, accent, ink, tokens: ["人工","智能","正在",...]}) */
export const TokenGrid: React.FC<{
  p: number;
  accent: string;
  ink: string;
  tokens: string[];
  label?: string;
  showCount?: boolean;
  fontSize?: number;
}> = ({ p, accent, ink, tokens, label, showCount = true, fontSize = 30 }) => {
  const shown = Math.max(1, Math.round(ease((p - 0.05) / 0.75) * tokens.length));
  const vis = (t: string) => (t === "" ? "␣" : t.replace(/ /g, "␣"));
  return (
    <div style={{ fontFamily: FONT }}>
      {label ? (
        <div style={{ fontSize: 22, fontWeight: 800, color: `${ink}8C`, marginBottom: 12 }}>{label}</div>
      ) : null}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, maxWidth: 820 }}>
        {tokens.slice(0, shown).map((t, i) => {
          const active = i === shown - 1;
          return (
            <PopIn key={i} p={p} delay={i * 0.04} y={6} scaleFrom={0.9}>
              <span
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: active ? `${accent}24` : `${ink}0A`,
                  border: `2px solid ${active ? accent : `${ink}18`}`,
                  fontFamily: MONO,
                  fontSize,
                  lineHeight: 1.2,
                  color: ink,
                  opacity: active ? 1 : 0.9,
                  transform: active ? "translateY(-3px)" : "none",
                  display: "inline-block",
                }}
              >
                {vis(t)}
              </span>
            </PopIn>
          );
        })}
      </div>
      {showCount ? (
        <div style={{ marginTop: 14, fontSize: 24, fontWeight: 800, color: accent }}>
          <CountUp p={p} to={shown} suffix={shown === 1 ? " token" : " tokens"} color={accent} />
        </div>
      ) : null}
    </div>
  );
};

/** 文件树/文档目录：100 页文档、分段目录。真实指涉物，不是抽象方块。 */
export const FileTree: React.FC<{
  p: number;
  accent: string;
  ink: string;
  title?: string;
  files: string[];
  badge?: string;
  width?: number;
  split?: number;
}> = ({ p, accent, ink, title = "100 页文档", files, badge = "100 页", width = 620, split = 0 }) => {
  const e = ease((p - 0.05) / 0.7);
  const shown = Math.max(1, Math.round(e * files.length));
  const segs = split > 0 ? Array.from({ length: split }, (_, i) => `第 ${i + 1} 段`) : [];
  return (
    <div
      style={{
        width,
        background: "#FFFDF8",
        border: `2px solid ${ink}22`,
        borderRadius: 14,
        overflow: "hidden",
        fontFamily: FONT,
        boxShadow: "0 14px 34px rgba(27,24,21,0.14)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", background: `${ink}0D`, borderBottom: `1.5px solid ${ink}1A` }}>
        {["#E5484D", "#F5B32C", "#46A758"].map((c) => (
          <span key={c} style={{ width: 11, height: 11, borderRadius: 999, background: c, opacity: 0.85 }} />
        ))}
        <span style={{ marginLeft: 8, fontSize: 16, fontFamily: MONO, color: `${ink}88` }}>{title}</span>
        <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 900, color: accent, border: `1px solid ${accent}55`, borderRadius: 999, padding: "2px 9px" }}>{badge}</span>
      </div>
      <div style={{ padding: "12px 16px 16px" }}>
        {files.slice(0, shown).map((f, i) => (
          <PopIn key={f} p={p} delay={i * 0.06} y={8} fromOpacity={0.25}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: i < shown - 1 ? `1px dashed ${ink}12` : "none" }}>
              <span style={{ width: 18, height: 14, border: `1.5px solid ${i === 0 ? accent : `${ink}66`}`, borderRadius: 3, display: "inline-block" }} />
              <span style={{ fontSize: 17, fontWeight: 650, color: ink }}>{f}</span>
            </div>
          </PopIn>
        ))}
        {segs.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(split, 5)}, 1fr)`, gap: 7, marginTop: 12 }}>
            {segs.map((s) => (
              <span key={s} style={{ fontSize: 13, fontWeight: 800, color: accent, background: `${accent}12`, border: `1px solid ${accent}33`, borderRadius: 6, padding: "5px 4px", textAlign: "center" }}>{s}</span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** 账单/用量面板：输入/输出 token 与费用。真实指涉物。 */
export const BillingPanel: React.FC<{
  p: number;
  accent: string;
  ink: string;
  inputK: number;
  outputK: number;
  cost: number;
  note?: string;
  title?: string;
  width?: number;
}> = ({ p, accent, ink, inputK, outputK, cost, note, title = "用量账单", width = 620 }) => {
  const e = ease((p - 0.05) / 0.7);
  const maxK = Math.max(inputK, outputK, 1);
  const rows = [
    { label: "输入", v: inputK, color: accent },
    { label: "输出", v: outputK, color: "#5B7DB1" },
  ];
  return (
    <div style={{ width, background: "#FFFDF8", border: `2px solid ${ink}22`, borderRadius: 14, padding: "16px 18px", fontFamily: FONT, boxShadow: "0 14px 34px rgba(27,24,21,0.14)" }}>
      <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: accent }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 900, color: ink, marginTop: 4 }}>本次用量</div>
      {rows.map((r) => (
        <div key={r.label} style={{ marginTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 800, color: `${ink}99` }}>
            <span>{r.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{r.v.toFixed(1)}K</span>
          </div>
          <div style={{ marginTop: 5 }}>
            <BarGrow p={p} progress={r.v / maxK} color={r.color} height={10} track={`${ink}0E`} />
          </div>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 14, borderTop: `1px solid ${ink}14`, paddingTop: 10 }}>
        <span style={{ fontSize: 18, fontWeight: 800, color: `${ink}88` }}>费用</span>
        <CountUp p={p} to={cost} decimals={2} prefix="¥" color={accent} fontSize={34} />
      </div>
      {note ? <div style={{ fontSize: 13, color: `${ink}77`, marginTop: 3, textAlign: "right" }}>{note}</div> : null}
    </div>
  );
};

/** 文档时间线：0-100 页，中间缺口，开头/结尾记得，中间丢。 */
export const DocTimeline: React.FC<{
  p: number;
  accent: string;
  ink: string;
  pages?: number;
  gapStart?: number;
  gapEnd?: number;
  width?: number;
}> = ({ p, accent, ink, pages = 100, gapStart = 35, gapEnd = 65, width = 720 }) => {
  const e = ease((p - 0.05) / 0.7);
  const gapW = ((gapEnd - gapStart) / pages) * 100;
  const mid = ((gapStart + gapEnd) / 2 / pages) * 100;
  return (
    <div style={{ width, fontFamily: FONT }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 800, color: `${ink}88` }}>
        <span>第 1 页</span>
        <span>第 50 页</span>
        <span>第 100 页</span>
      </div>
      <div style={{ position: "relative", height: 46, marginTop: 10, borderRadius: 10, background: `${ink}0E`, overflow: "visible" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${e * 100}%`, background: `linear-gradient(90deg, ${accent}CC, ${accent}55)`, borderRadius: 10 }} />
        <div style={{ position: "absolute", left: `${(gapStart / pages) * 100}%`, width: `${gapW}%`, top: 0, bottom: 0, background: `${ink}55` }} />
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
          <Playhead p={p} width={width} color={accent} height={46} />
        </div>
        <div style={{ position: "absolute", left: `${mid}%`, top: 52, transform: "translateX(-50%)", whiteSpace: "nowrap", fontSize: 13, fontWeight: 900, color: "#FFF", background: accent, borderRadius: 999, padding: "3px 8px" }}>
          第 50 页 · 没印象
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <LineDraw p={p} width={width} color={accent} height={6} strokeWidth={2} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, fontSize: 13, color: `${ink}66` }}>
        <span>开头：记得</span>
        <span>中间：丢</span>
        <span>结尾：记得</span>
      </div>
    </div>
  );
};

/** 任务清单：三步，勾选推进。真实指涉物。 */
export const TaskList: React.FC<{
  p: number;
  accent: string;
  ink: string;
  steps: string[];
  width?: number;
}> = ({ p, accent, ink, steps, width = 660 }) => {
  const e = ease((p - 0.05) / 0.75);
  const done = Math.min(steps.length, Math.floor(e * steps.length));
  return (
    <div style={{ width, background: "#FFFDF8", border: `2px solid ${ink}22`, borderRadius: 14, padding: "16px 18px", fontFamily: FONT, boxShadow: "0 14px 34px rgba(27,24,21,0.14)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: accent }}>怎么喂</div>
        <div style={{ fontSize: 15, fontWeight: 900, color: `${ink}77`, fontVariantNumeric: "tabular-nums" }}>{done}/{steps.length}</div>
      </div>
      {steps.map((s, i) => {
        const checked = i < done;
        return (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < steps.length - 1 ? `1px dashed ${ink}12` : "none" }}>
            <span style={{ width: 26, height: 26, borderRadius: 7, border: `2px solid ${checked ? accent : `${ink}33`}`, background: checked ? `${accent}18` : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 900, color: accent }}>{checked ? "✓" : ""}</span>
            <span style={{ fontSize: 19, fontWeight: 750, color: checked ? ink : `${ink}88` }}>{s}</span>
          </div>
        );
      })}
    </div>
  );
};

/** 答案网格：10 段答案卡，每张带页码出处。真实指涉物。 */
export const AnswerGrid: React.FC<{
  p: number;
  accent: string;
  ink: string;
  answers: { page: string; text: string }[];
  width?: number;
}> = ({ p, accent, ink, answers, width = 720 }) => {
  const e = ease((p - 0.05) / 0.7);
  const shown = Math.max(1, Math.round(e * answers.length));
  return (
    <div style={{ width, fontFamily: FONT }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {answers.slice(0, shown).map((a, i) => (
          <PopIn key={`${a.page}-${i}`} p={p} delay={i * 0.06} y={10} scaleFrom={0.94}>
            <div style={{ background: "#FFFDF8", border: `1.5px solid ${ink}1E`, borderRadius: 12, padding: "10px 12px", boxShadow: "0 8px 20px rgba(27,24,21,0.10)" }}>
              <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 1 }}>
                <HighlightSweep p={p} text={a.page} color={`${accent}33`} fontSize={12} ink={accent} delay={0.2 + i * 0.05} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 650, color: ink, marginTop: 3, lineHeight: 1.35 }}>{a.text}</div>
            </div>
          </PopIn>
        ))}
      </div>
    </div>
  );
};

/** 训练循环：数据 → token → 猜下一个 → 更新。下一集预告用。 */
export const TrainingLoop: React.FC<{
  p: number;
  accent: string;
  ink: string;
  steps: string[];
  width?: number;
}> = ({ p, accent, ink, steps, width = 460 }) => {
  const size = width;
  const cx = size / 2;
  const cy = 150;
  const r = 100;
  const angle = -Math.PI / 2 + ease(p) * Math.PI * 2;
  const dotX = cx + Math.cos(angle) * r;
  const dotY = cy + Math.sin(angle) * r;
  return (
    <div style={{ position: "relative", width: size, height: 300, fontFamily: FONT }}>
      <svg width={size} height={300} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={`${ink}44`}
          strokeWidth={2}
          strokeDasharray={2 * Math.PI * r}
          strokeDashoffset={2 * Math.PI * r * (1 - ease(p))}
          strokeLinecap="round"
        />
        <circle cx={dotX} cy={dotY} r={7} fill={accent} />
      </svg>
      {steps.map((s, i) => {
        const a = -Math.PI / 2 + (i / steps.length) * Math.PI * 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const ne = ease((p - i * 0.08) / 0.3);
        return (
          <div key={s} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * ne})`, opacity: 0.3 + 0.7 * ne, background: "#FFFDF8", border: `1.5px solid ${ink}22`, borderRadius: 999, padding: "7px 12px", fontSize: 14, fontWeight: 850, color: ink, whiteSpace: "nowrap" }}>{s}</div>
        );
      })}
      <div style={{ position: "absolute", left: cx, top: cy, transform: "translate(-50%, -50%)", textAlign: "center", fontSize: 15, fontWeight: 900, color: accent, lineHeight: 1.3 }}>
        重复<br />几万亿次
      </div>
    </div>
  );
};

/** 弹入：缩放 + 上移 + 透明度；micro-motion id: pop-in。 */
export const PopIn: React.FC<{
  p: number;
  delay?: number;
  duration?: number;
  y?: number;
  scaleFrom?: number;
  fromOpacity?: number;
  children: React.ReactNode;
}> = ({ p, delay = 0, duration = 0.35, y = 12, scaleFrom = 0.92, fromOpacity = 0, children }) => {
  const t = clamp01((p - delay) / Math.max(0.01, duration));
  const e = ease(t);
  const o = fromOpacity + (1 - fromOpacity) * e;
  return (
    <div style={{ opacity: o, transform: `translateY(${(1 - e) * y}px) scale(${scaleFrom + (1 - scaleFrom) * e})`, transformOrigin: "center" }}>
      {children}
    </div>
  );
};

/** 列表错峰：每项延迟一个 stagger；micro-motion id: stagger-list。 */
export const StaggerList: React.FC<{
  p: number;
  items: React.ReactNode[];
  stagger?: number;
  y?: number;
}> = ({ p, items, stagger = 0.08, y = 10 }) => (
  <>
    {items.map((item, i) => (
      <PopIn key={i} p={p} delay={i * stagger} y={y}>
        {item}
      </PopIn>
    ))}
  </>
);

/** 数字滚动：micro-motion id: count-up。 */
export const CountUp: React.FC<{
  p: number;
  to: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  color?: string;
  fontSize?: number;
}> = ({ p, to, from = 0, decimals = 0, prefix = "", suffix = "", color = "inherit", fontSize }) => {
  const e = ease((p - 0.05) / 0.7);
  const v = from + (to - from) * e;
  const text = decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US");
  return (
    <span style={{ color, fontSize, fontVariantNumeric: "tabular-nums", fontWeight: 900 }}>
      {prefix}{text}{suffix}
    </span>
  );
};

/** 条形生长：micro-motion id: bar-grow。 */
export const BarGrow: React.FC<{
  p: number;
  progress: number;
  color: string;
  height?: number;
  delay?: number;
  track?: string;
}> = ({ p, progress, color, height = 10, delay = 0, track = "rgba(27,27,34,0.08)" }) => {
  const e = ease((p - delay) / 0.6);
  const w = Math.max(2, e * Math.max(0, Math.min(1, progress)) * 100);
  return (
    <div style={{ height, borderRadius: 999, background: track, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${w}%`, background: color, borderRadius: 999 }} />
    </div>
  );
};

/** 线条绘制：micro-motion id: line-draw。 */
export const LineDraw: React.FC<{
  p: number;
  width: number;
  color: string;
  height?: number;
  strokeWidth?: number;
  d?: string;
  delay?: number;
}> = ({ p, width, color, height = 40, strokeWidth = 3, d, delay = 0 }) => {
  const e = ease((p - delay) / 0.8);
  const h = height;
  return (
    <svg width={width} height={h} style={{ display: "block", overflow: "visible" }}>
      <path
        d={d ?? `M 0 ${h / 2} H ${width}`}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - e}
      />
    </svg>
  );
};

/** 高亮扫过：micro-motion id: highlight-sweep。 */
export const HighlightSweep: React.FC<{
  p: number;
  text: string;
  color: string;
  fontSize?: number;
  ink?: string;
  delay?: number;
}> = ({ p, text, color, fontSize, ink = "inherit", delay = 0 }) => {
  const e = ease((p - delay) / 0.6);
  return (
    <span
      style={{
        fontSize,
        color: ink,
        backgroundImage: `linear-gradient(90deg, ${color} 0%, ${color} ${e * 100}%, transparent ${e * 100}%)`,
        backgroundRepeat: "no-repeat",
        backgroundSize: "100% 100%",
        padding: "0 4px",
        borderRadius: 4,
      }}
    >
      {text}
    </span>
  );
};

/** 拆分/合并：micro-motion id: split-merge。100 页 → 10 段、句 → 块。 */
export const SplitMerge: React.FC<{
  p: number;
  count: number;
  accent: string;
  ink: string;
  labels?: string[];
  width?: number;
  columns?: number;
}> = ({ p, count, accent, ink, labels, width = 710, columns = 5 }) => {
  const e = ease((p - 0.05) / 0.8);
  const gap = 8;
  const cellW = (width - (columns - 1) * gap) / columns;
  const rows = Math.ceil(count / columns);
  const cellH = 44;
  const startX = (width - cellW) / 2;
  const startY = (rows * (cellH + gap) - gap) / 2 - cellH / 2;
  return (
    <div style={{ position: "relative", width, height: rows * (cellH + gap) - gap }}>
      {Array.from({ length: count }, (_, i) => {
        const col = i % columns;
        const row = Math.floor(i / columns);
        const tx = col * (cellW + gap);
        const ty = row * (cellH + gap);
        const x = startX + (tx - startX) * e;
        const y = startY + (ty - startY) * e;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: cellW,
              height: cellH,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 8,
              border: `1px solid ${accent}55`,
              background: `${accent}12`,
              color: accent,
              fontSize: 14,
              fontWeight: 850,
              opacity: 0.3 + 0.7 * e,
              transform: `scale(${0.7 + 0.3 * e})`,
            }}
          >
            {labels?.[i] ?? `第 ${i + 1} 段`}
          </div>
        );
      })}
    </div>
  );
};

/** 播放头：micro-motion id: playhead-sweep。 */
export const Playhead: React.FC<{
  p: number;
  width: number;
  color: string;
  height?: number;
}> = ({ p, width, color, height = 46 }) => {
  const e = ease((p - 0.05) / 0.7);
  return (
    <div style={{ position: "relative", width, height }}>
      <div style={{ position: "absolute", left: `${e * 100}%`, top: -6, bottom: -6, width: 3, background: color, transform: "translateX(-50%)", borderRadius: 2 }} />
      <div style={{ position: "absolute", left: `${e * 100}%`, top: -10, width: 12, height: 12, borderRadius: 999, background: color, transform: "translateX(-50%)" }} />
    </div>
  );
};

/** 下一个词的概率：候选 + 概率条 + 选中态。micro-motion：bar-grow + pop-in。 */
export const ProbabilityBars: React.FC<{
  p: number;
  accent: string;
  ink: string;
  prompt: string;
  candidates: { label: string; prob: number }[];
  chosen?: number;
  width?: number;
}> = ({ p, accent, ink, prompt, candidates, chosen = 0, width = 710 }) => (
  <div style={{ width, fontFamily: FONT }}>
    <div style={{ fontSize: 30, fontWeight: 900, color: `${ink}99`, letterSpacing: 1 }}>{prompt}</div>
    <div style={{ marginTop: 18 }}>
      {candidates.map((c, i) => {
        const on = i === chosen;
        return (
          <PopIn key={c.label} p={p} delay={0.08 + i * 0.08} y={8} scaleFrom={0.96}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
              <span style={{ width: 74, fontSize: 26, fontWeight: 900, color: on ? accent : `${ink}88`, textAlign: "right" }}>{c.label}</span>
              <div style={{ flex: 1 }}>
                <BarGrow p={p} progress={c.prob} color={on ? accent : `${ink}55`} height={on ? 22 : 14} delay={0.12 + i * 0.08} track={`${ink}12`} />
              </div>
              <span style={{ width: 74, fontSize: 20, fontWeight: 800, color: on ? accent : `${ink}77`, fontVariantNumeric: "tabular-nums", textAlign: "right" }}>
                <CountUp p={p} to={c.prob * 100} suffix="%" color={on ? accent : `${ink}77`} fontSize={20} />
              </span>
            </div>
          </PopIn>
        );
      })}
    </div>
  </div>
);

/** 对话流：问题 + 逐词吐出的回答。micro-motion：pop-in / stagger-list。 */
export const ChatStream: React.FC<{
  p: number;
  accent: string;
  ink: string;
  question: string;
  tokens: string[];
  note?: string;
  width?: number;
}> = ({ p, accent, ink, question, tokens, note, width = 710 }) => {
  const shown = Math.max(1, Math.round(ease((p - 0.1) / 0.7) * tokens.length));
  return (
    <div style={{ width, background: "#FFFDF8", border: `2px solid ${ink}22`, borderRadius: 16, padding: "14px 16px", fontFamily: FONT, boxShadow: "0 14px 34px rgba(27,24,21,0.14)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 10, borderBottom: `1px solid ${ink}12` }}>
        <span style={{ width: 10, height: 10, borderRadius: 999, background: accent }} />
        <span style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: `${ink}77` }}>CHAT</span>
        <span style={{ marginLeft: "auto", fontSize: 13, fontFamily: MONO, color: `${ink}55` }}>正在生成</span>
      </div>
      <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end" }}>
        <div style={{ maxWidth: "82%", background: `${ink}0D`, borderRadius: "12px 12px 3px 12px", padding: "9px 13px", fontSize: 19, fontWeight: 700, color: ink }}>{question}</div>
      </div>
      <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 7 }}>
        {tokens.slice(0, shown).map((t, i) => (
          <PopIn key={`${t}-${i}`} p={p} delay={0.12 + i * 0.05} y={5} scaleFrom={0.92}>
            <span style={{ display: "inline-block", padding: "7px 10px", borderRadius: 8, background: i === shown - 1 ? `${accent}22` : `${ink}0A`, border: `1.5px solid ${i === shown - 1 ? accent : `${ink}18`}`, fontSize: 20, fontWeight: 800, color: ink }}>
              {t}
            </span>
          </PopIn>
        ))}
      </div>
      {note ? <div style={{ marginTop: 10, fontSize: 14, color: `${ink}66` }}>{note}</div> : null}
    </div>
  );
};

/** 上下文窗口：文档分段 + 当前段高亮 + 提问。micro-motion：stagger-list + highlight-sweep。 */
export const ContextWindow: React.FC<{
  p: number;
  accent: string;
  ink: string;
  chunks: string[];
  active: number;
  prompt: string;
  width?: number;
}> = ({ p, accent, ink, chunks, active, prompt, width = 710 }) => (
  <div style={{ width, fontFamily: FONT }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 800, color: `${ink}66` }}>
      <span>上下文窗口</span><span>128K token</span>
    </div>
    <div style={{ marginTop: 8, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 7 }}>
      {chunks.map((c, i) => (
        <PopIn key={c} p={p} delay={0.05 + i * 0.04} y={6} scaleFrom={0.95}>
          <div style={{ padding: "9px 6px", borderRadius: 8, textAlign: "center", fontSize: 14, fontWeight: 850, background: i === active ? `${accent}20` : `${ink}07`, border: `1.5px solid ${i === active ? accent : `${ink}14`}`, color: i === active ? accent : `${ink}77` }}>{c}</div>
        </PopIn>
      ))}
    </div>
    <div style={{ marginTop: 12, background: "#FFFDF8", border: `1.5px solid ${ink}1A`, borderRadius: 10, padding: "10px 13px", fontSize: 18, fontWeight: 750, color: ink }}>
      <span style={{ color: accent, fontWeight: 900 }}>问题：</span>{prompt}
    </div>
  </div>
);

/** 温度滑杆 + 三种输出。micro-motion：bar-grow + pop-in。 */
export const TempSlider: React.FC<{
  p: number;
  accent: string;
  ink: string;
  value: number;
  answers: { temp: string; text: string }[];
  width?: number;
}> = ({ p, accent, ink, value, answers, width = 710 }) => {
  const e = ease((p - 0.08) / 0.7);
  const left = 10 + (Math.max(0, Math.min(2, value)) / 2) * 80;
  return (
    <div style={{ width, fontFamily: FONT }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 800, color: `${ink}66` }}>
        <span>temperature 0</span><span>2</span>
      </div>
      <div style={{ position: "relative", height: 28, marginTop: 6, borderRadius: 999, background: `${ink}12` }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${left}%`, background: `${accent}AA`, borderRadius: 999 }} />
        <div style={{ position: "absolute", left: `${left}%`, top: "50%", width: 30, height: 30, borderRadius: 999, background: "#FFFDF8", border: `4px solid ${accent}`, transform: "translate(-50%, -50%)" }} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        {answers.map((a, i) => (
          <PopIn key={a.temp} p={p} delay={0.14 + i * 0.08} y={8} scaleFrom={0.95}>
            <div style={{ flex: 1, background: "#FFFDF8", border: `1.5px solid ${i === 1 ? accent : `${ink}18`}`, borderRadius: 10, padding: "8px 10px", minHeight: 92 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: i === 1 ? accent : `${ink}66` }}>{a.temp}</div>
              <div style={{ marginTop: 5, fontSize: 15, fontWeight: 700, color: ink, lineHeight: 1.35 }}>{a.text}</div>
            </div>
          </PopIn>
        ))}
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: `${ink}55` }}>同一个问题，采样不同，答案就不同（示意）</div>
    </div>
  );
};
