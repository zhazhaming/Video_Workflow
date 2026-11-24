// 商业公司包（kit:business）：公司大赏 栏目的科普动效组件库。
// 设计语法：档案纸质感（米白+浅灰纹）+ 深墨正文 + 红棕强调；数字一律 tabular-nums；
// 卡片带 1.5px 墨色描边与纸感投影；禁止霓虹/深底（AI 味禁令）。
// 素材呈现语法：
//   - 公告/年报截图：白纸框 + 顶部红色档案条（写「公告 · 日期」）+ 右下出处角标
//   - 引语：印刷体 + 落款右对齐（红头文件式）+ 出处角标
//   - 数据：大数字 + 单位小字 + 一行口径说明（数字必须有口径，不许裸奔）
import React from "react";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const MONO = '"JetBrains Mono","Cascadia Code",Consolas,monospace';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** 收入柱状图：逐柱升起 + 数值标牌（compare/数据台阶专用）。bars: [{label, value, unit?}] */
export const LedgerBars: React.FC<{
  p: number;
  accent: string;
  ink: string;
  bars: { label: string; value: number; display: string }[];
  width?: number;
}> = ({ p, accent, ink, bars, width = 760 }) => {
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.value)));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 26, width, height: 380, fontFamily: FONT }}>
      {bars.map((b, i) => {
        const grow = ease((p - 0.12 - i * 0.12) / 0.4);
        const h = Math.max(8, (Math.abs(b.value) / max) * 300) * grow;
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: 26, fontWeight: 900, color: i === 0 ? accent : `${ink}B3`,
                fontVariantNumeric: "tabular-nums", opacity: grow,
              }}
            >
              {b.display}
            </span>
            <div
              style={{
                width: "100%", height: h, borderRadius: "10px 10px 4px 4px",
                background: i === 0 ? accent : `${ink}2E`,
                border: `1.5px solid ${ink}33`, borderBottomWidth: 3,
              }}
            />
            <span style={{ fontSize: 22, fontWeight: 800, color: `${ink}B3` }}>{b.label}</span>
          </div>
        );
      })}
    </div>
  );
};

/** 时间轴推演：横轴年份节点依次落子，事件卡片随节点弹出。events: [{year, text}] */
export const TimelineRail: React.FC<{
  p: number;
  accent: string;
  ink: string;
  events: { year: string; text: string }[];
}> = ({ p, accent, ink, events }) => {
  const n = events.length;
  return (
    <div style={{ width: 820, fontFamily: FONT, position: "relative", height: 300 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 3, background: `${ink}2E` }} />
      <div
        style={{
          position: "absolute", left: 0, top: 96, height: 3, background: accent,
          width: `${ease((p - 0.05) / 0.75) * 100}%`,
        }}
      />
      {events.map((e, i) => {
        const x = (i + 0.5) / n;
        const on = ease((p - 0.15 - i * 0.14) * 3.4);
        return (
          <div key={i} style={{ position: "absolute", left: `${x * 100}%`, top: 0, transform: "translateX(-50%)", width: 230 }}>
            <div
              style={{
                padding: "12px 16px", borderRadius: 12, background: "#FFFDF8",
                border: `1.5px solid ${on >= 1 ? accent : `${ink}2E`}`, opacity: 0.25 + on * 0.75,
                transform: `translateY(${(1 - on) * 12}px)`,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 900, color: i === n - 1 ? accent : ink, fontVariantNumeric: "tabular-nums" }}>
                {e.year}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: `${ink}B3`, lineHeight: 1.4 }}>{e.text}</div>
            </div>
            <div style={{ width: 16, height: 16, borderRadius: 999, background: on >= 1 ? accent : `${ink}40`, margin: "10px auto", border: `2px solid #FFFDF8` }} />
          </div>
        );
      })}
    </div>
  );
};

/** 资金流向：两实体 + 流动点（「钱从哪来/去哪」的机制表达）。 */
export const MoneyFlow: React.FC<{
  p: number;
  accent: string;
  ink: string;
  from: string;
  to: string;
  label?: string;
}> = ({ p, accent, ink, from, to, label }) => {
  const appear = ease((p - 0.08) / 0.35);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26, fontFamily: FONT }}>
      <div
        style={{
          padding: "22px 34px", borderRadius: 14, background: "#FFFDF8",
          border: `2px solid ${ink}33`, opacity: appear, fontSize: 32, fontWeight: 900, color: ink,
        }}
      >
        {from}
      </div>
      <div style={{ position: "relative", width: 260, height: 40, opacity: appear }}>
        <div style={{ position: "absolute", top: 18, left: 0, right: 0, height: 4, background: `${ink}2E`, borderRadius: 4 }} />
        <div style={{ position: "absolute", top: 14, right: -4, width: 0, height: 0, borderLeft: `16px solid ${accent}`, borderTop: "8px solid transparent", borderBottom: "8px solid transparent" }} />
        <div style={{ position: "absolute", top: 12, left: (p * 2.2) % 1 * 240, width: 14, height: 14, borderRadius: 999, background: accent }} />
        {label ? (
          <div style={{ position: "absolute", top: -30, width: "100%", textAlign: "center", fontSize: 22, fontWeight: 800, color: `${ink}99` }}>
            {label}
          </div>
        ) : null}
      </div>
      <div
        style={{
          padding: "22px 34px", borderRadius: 14, background: accent, opacity: appear,
          border: `2px solid ${accent}`, fontSize: 32, fontWeight: 900, color: "#14141c",
          transform: `scale(${0.92 + appear * 0.08})`,
        }}
      >
        {to}
      </div>
    </div>
  );
};

/** 档案纸卡：公告/文件质感（红头条 + 落款），承载真实截图或引语。 */
export const ArchiveCard: React.FC<{
  p: number;
  accent: string;
  ink: string;
  head: string;
  body: string;
  sign?: string;
  source?: string;
  width?: number;
}> = ({ p, accent, ink, head, body, sign, source, width = 700 }) => {
  const e = ease((p - 0.1) / 0.4);
  return (
    <div
      style={{
        width, background: "#FFFDF8", border: `1.5px solid ${ink}33`, borderRadius: 14,
        overflow: "hidden", fontFamily: FONT, boxShadow: "0 14px 30px rgba(27,24,21,0.16)",
        opacity: e, transform: `translateY(${(1 - e) * 18}px)`,
      }}
    >
      <div style={{ background: accent, color: "#FFFDF8", padding: "8px 18px", fontSize: 20, fontWeight: 900, letterSpacing: 2 }}>
        {head}
      </div>
      <div style={{ padding: "20px 24px", fontSize: 30, fontWeight: 800, color: ink, lineHeight: 1.6 }}>
        {body}
      </div>
      {sign ? (
        <div style={{ textAlign: "right", padding: "0 24px 6px", fontSize: 22, fontWeight: 800, color: `${ink}99` }}>
          —— {sign}
        </div>
      ) : null}
      {source ? (
        <div style={{ textAlign: "right", padding: "0 24px 14px", fontSize: 16, fontWeight: 600, color: `${ink}8C` }}>
          {source}
        </div>
      ) : null}
    </div>
  );
};
