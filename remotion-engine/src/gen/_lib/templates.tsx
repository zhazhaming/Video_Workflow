// _lib/templates.tsx —— 模板化场景库（gen_scenes_auto.py 的渲染端）。
// 为什么需要它：手写场景是单片「高级定制」，规模上必须把「按台词特征选画面」沉淀成
// 参数化模板：生成器只判断 + 填参数，渲染逻辑全部在这里，生成出来的 SceneNN 极薄。
//
// 设计约束（与手写场景同一套视觉语言）：
//   - 全部 p 驱动、确定性（禁 Math.random / Date / 网络）
//   - 单场元素 ≤120，只用 transform/opacity
//   - 颜色只吃 c1/c2/accent（纸感浅底 + 深墨 + 单一强调色）
//   - 文字一律短词（生成器截断到 ≤6 字），长句交给字幕层
//   - 主体落在 y 300~1020（避开下方数据卡 1056 与字幕带 1400+）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex } from "../../dv/atmosphere";
import { Cards2Body } from "../../dv/cards2";
import type { Card2Kind } from "../../dv/cards2";
import type { VisualSpec } from "../../dv/types";
import { CARD_PAPER, INK as TOKEN_INK, RADIUS as TOKEN_RADIUS, SPACE as TOKEN_SPACE, SUB as TOKEN_SUB } from "../../dv/tokens";
import { CountUp, FlowSteps, StaggerList } from "../kits/ai-tech";

const INK = "#1B1B22";
const L = 185; // 左边界（安全区）
const W = 710; // 安全区宽度

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};
const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 纸感底 + 字体：所有模板共用，保证 15 镜是同一套底。 */
const Paper: React.FC<{ c1: string; c2: string; children: React.ReactNode }> = ({ c1, c2, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
    {children}
  </AbsoluteFill>
);

/** 左上角小标签（英文大写/短术语，不与字幕抢字）。 */
const Label: React.FC<{ text: string; color?: string }> = ({ text, color }) =>
  text ? (
    <div
      style={{
        position: "absolute",
        left: L,
        top: 372,
        fontSize: 22,
        fontWeight: 900,
        letterSpacing: 6,
        color: color ?? `${INK}73`,
      }}
    >
      {text}
    </div>
  ) : null;

// ---------- 1. 数字对比（台词里 ≥2 个数字）----------

export type BarsSpec = {
  bars: { value: number; display: string; label?: string }[];
  note?: string;
  caption?: string;
};

const BASE_Y = 985;
const MAX_H = 415;

export const TemplateBars: React.FC<GenSceneProps & { spec: BarsSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const bars = spec.bars.slice(0, 3);
  const n = Math.max(1, bars.length);
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.value)));
  const bw = n === 2 ? 168 : n === 3 ? 132 : 150;
  const gap = n === 2 ? 132 : 84;
  const totalW = n * bw + (n - 1) * gap;
  const startX = L + Math.max(0, (W - totalW) / 2);

  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? ""} />
      {[580, 700, 830].map((y) => (
        <div key={y} style={{ position: "absolute", left: L, top: y, width: W, borderTop: `1px dashed ${INK}1F` }} />
      ))}
      <div style={{ position: "absolute", left: L, top: BASE_Y, width: W, borderTop: `2px solid ${INK}59` }} />
      {bars.map((b, i) => {
        const e = easeOut((q - 0.06 - i * 0.14) / 0.42);
        const h = Math.max(6, (Math.abs(b.value) / max) * MAX_H) * e;
        const x = startX + i * (bw + gap);
        const isMax = Math.abs(b.value) === max;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: BASE_Y - h,
                width: bw,
                height: h,
                borderRadius: "10px 10px 0 0",
                background: isMax
                  ? `linear-gradient(180deg, ${mixHex(accent, "#ffffff", 0.16)}, ${accent})`
                  : `linear-gradient(180deg, ${INK}40, ${INK}73)`,
                boxShadow: `0 10px 24px ${INK}1F`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: x - 30,
                width: bw + 60,
                top: BASE_Y - h - 68,
                textAlign: "center",
                fontFamily: MONO_STACK,
                fontSize: isMax ? 58 : 44,
                fontWeight: 900,
                color: isMax ? accent : `${INK}A6`,
                fontVariantNumeric: "tabular-nums",
                opacity: e,
              }}
            >
              {b.display}
            </div>
            <div
              style={{
                position: "absolute",
                left: x - 30,
                width: bw + 60,
                top: BASE_Y + 18,
                textAlign: "center",
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: 2,
                color: `${INK}80`,
                opacity: e,
              }}
            >
              {b.label ?? ""}
            </div>
          </React.Fragment>
        );
      })}
      {spec.note ? (
        <div style={{ position: "absolute", left: L, top: 1016, fontSize: 24, fontWeight: 700, letterSpacing: 1, color: `${INK}73` }}>
          {spec.note}
        </div>
      ) : null}
    </Paper>
  );
};

// ---------- 2. 单一数字（只有 1 个数字）----------

export type NumberSpec = {
  value: number;
  decimals?: number;
  unit: string;
  note?: string;
  caption?: string;
};

export const TemplateNumber: React.FC<GenSceneProps & { spec: NumberSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const e = easeOut((q - 0.05) / 0.6);
  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? ""} />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 500,
          width: 840,
          height: 470,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${accent}1A, transparent 72%)`,
          opacity: e,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: L,
          right: 1080 - (L + W),
          top: 620,
          display: "flex",
          alignItems: "baseline",
          gap: 16,
          fontFamily: MONO_STACK,
          opacity: clamp(e * 1.6, 0, 1),
        }}
      >
        <CountUp
          p={clamp((q - 0.05) / 0.6, 0, 1)}
          to={spec.value}
          decimals={spec.decimals ?? 0}
          color={INK}
          fontSize={176}
        />
        <span style={{ fontSize: 66, fontWeight: 900, color: accent }}>{spec.unit}</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: L,
          top: 870,
          width: 620 * e,
          height: 4,
          borderRadius: 2,
          background: accent,
          opacity: 0.9,
        }}
      />
      {spec.note ? (
        <div style={{ position: "absolute", left: L, top: 900, fontSize: 28, fontWeight: 700, letterSpacing: 1, color: `${INK}80` }}>
          {spec.note}
        </div>
      ) : null}
    </Paper>
  );
};

// ---------- 3. 流程 / 步骤（含 先/再/然后/第一步）----------

export type FlowSpec = { steps: string[]; caption?: string };

export const TemplateFlow: React.FC<GenSceneProps & { spec: FlowSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const steps = spec.steps.slice(0, 3);
  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? "步骤"} />
      <div style={{ position: "absolute", left: L, top: 600, width: W }}>
        <div style={{ position: "absolute", left: 0, top: 62, width: W, borderTop: `2px dashed ${INK}26` }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 62,
            width: W * easeOut((q - 0.08) / 0.72),
            borderTop: `3px solid ${accent}`,
          }}
        />
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FlowSteps p={q} accent={accent} ink={INK} steps={steps} />
        </div>
      </div>
      <div style={{ position: "absolute", left: L, top: 760, fontSize: 24, fontWeight: 700, letterSpacing: 2, color: `${INK}66` }}>
        按讲解顺序点亮
      </div>
    </Paper>
  );
};

// ---------- 4. 对比 / 二分（≠ / vs / 要么…要么 / 不是…而是）----------

export type CompareSpec = {
  left: string;
  right: string;
  leftBullets?: string[];
  rightBullets?: string[];
  mark?: string;
  caption?: string;
};

export const TemplateCompare: React.FC<GenSceneProps & { spec: CompareSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const mark = spec.mark ?? "≠";
  const col = (title: string, bullets: string[] | undefined, x: number, hot: boolean, at: number) => {
    const e = easeOut((q - at) / 0.24);
    return (
      <React.Fragment>
        <div
          style={{
            position: "absolute",
            left: x,
            top: 620,
            width: 320,
            height: 260,
            padding: "28px 26px",
            boxSizing: "border-box",
            borderRadius: 20,
            background: "#FFFDF8",
            border: `1.5px solid ${hot ? `${accent}80` : `${INK}26`}`,
            boxShadow: `0 18px 38px ${INK}1F`,
            opacity: e,
            transform: `translateY(${(1 - e) * 18}px)`,
          }}
        >
          <div
            style={{
              width: 56,
              height: 6,
              borderRadius: 3,
              background: hot ? accent : `${INK}33`,
              marginBottom: 18,
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 24,
              top: 22,
              fontFamily: MONO_STACK,
              fontSize: 24,
              fontWeight: 900,
              color: `${INK}2E`,
              letterSpacing: 2,
            }}
          >
            {hot ? "02" : "01"}
          </div>
          <div style={{ fontSize: 48, fontWeight: 900, lineHeight: 1.15, letterSpacing: 1, color: hot ? INK : `${INK}8C` }}>
            {title}
          </div>
          {(bullets ?? []).slice(0, 3).map((b, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 22 }}>
              <div style={{ width: 16, height: 16, borderRadius: 5, background: hot ? accent : `${INK}3D`, opacity: 0.85 }} />
              <span style={{ fontSize: 30, fontWeight: 700, color: `${INK}B3` }}>{b}</span>
            </div>
          ))}
        </div>
      </React.Fragment>
    );
  };

  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? ""} />
      {col(spec.left, spec.leftBullets, 175, false, 0.02)}
      {col(spec.right, spec.rightBullets, 585, true, 0.1)}
      <div
        style={{
          position: "absolute",
          left: 490,
          top: 700,
          width: 100,
          textAlign: "center",
          fontFamily: MONO_STACK,
          fontSize: 88,
          fontWeight: 900,
          lineHeight: 1,
          color: accent,
          opacity: easeOut((q - 0.12) / 0.18),
          transform: `scale(${0.7 + 0.3 * easeOut((q - 0.12) / 0.18)})`,
        }}
      >
        {mark}
      </div>
    </Paper>
  );
};

// ---------- 5. 清单 / 枚举（三件事 / 几个 / 多段并列）----------

export type ListSpec = { items: string[]; caption?: string };

export const TemplateList: React.FC<GenSceneProps & { spec: ListSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const items = spec.items.slice(0, 4);
  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? "要点"} />
      <div style={{ position: "absolute", left: L, top: 430, width: W }}>
        <StaggerList
          p={q}
          stagger={0.09}
          y={12}
          items={items.map((it, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "20px 0",
                borderBottom: i === items.length - 1 ? "none" : `1px solid ${INK}14`,
              }}
            >
              <span
                style={{
                  fontFamily: MONO_STACK,
                  fontSize: 30,
                  fontWeight: 900,
                  color: i === 0 ? accent : `${INK}40`,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span style={{ fontSize: 42, fontWeight: 900, color: i === 0 ? INK : `${INK}B3`, letterSpacing: 1 }}>
                {it}
              </span>
            </div>
          ))}
        />
      </div>
      <div style={{ position: "absolute", left: L, top: 900, width: W * easeOut((q - 0.2) / 0.6), height: 3, background: `${accent}59` }} />
    </Paper>
  );
};

// ---------- 6. 兜底：关键词大字 + 细进度线（绝不空底）----------

export type KeywordSpec = { title: string; note?: string; caption?: string };

export const TemplateKeyword: React.FC<GenSceneProps & { spec: KeywordSpec }> = ({
  p,
  c1,
  c2,
  accent,
  speed,
  seed,
  spec,
}) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const e = easeOut((q - 0.04) / 0.4);
  const ch = Array.from(spec.title).slice(0, 6);
  const dots = Array.from({ length: 14 }, (_, i) => i);
  return (
    <Paper c1={c1} c2={c2}>
      <Label text={spec.caption ?? ""} />
      {/* 细点阵：给大字一个“版面”而不是漂浮在空白里 */}
      {dots.map((i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: L + col * 118,
              top: 470 + row * 190,
              width: 6,
              height: 6,
              borderRadius: 3,
              background: `${INK}26`,
              opacity: e * (0.8 + ((seed + i) % 5) * 0.12),
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: L,
          right: 1080 - (L + W),
          top: 600,
          textAlign: "center",
          fontSize: ch.length >= 5 ? 92 : 118,
          fontWeight: 900,
          letterSpacing: 4,
          color: INK,
          opacity: e,
          transform: `translateY(${(1 - e) * 14}px)`,
        }}
      >
        {ch.map((c, i) => (
          <span key={i} style={{ opacity: easeOut((q - 0.06 - i * 0.04) / 0.22) }}>
            {c}
          </span>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: L + W / 2 - 150,
          top: 760,
          width: 300 * easeOut((q - 0.2) / 0.5),
          height: 4,
          borderRadius: 2,
          background: accent,
        }}
      />
      {spec.note ? (
        <div style={{ position: "absolute", left: L, right: 1080 - (L + W), top: 800, textAlign: "center", fontSize: 28, fontWeight: 700, letterSpacing: 1, color: `${INK}80` }}>
          {spec.note}
        </div>
      ) : null}
    </Paper>
  );
};


// ======================================================================
// C3：六张扩容卡的模板包装（与 dv/cards2.tsx 共用同一套 body）
// 生成器只传数据：卡片布局/动效全在 cards2.tsx，这里只负责「整屏舞台」。
// ======================================================================

/** 免疫重复实现的卡壳：纸面卡 + 左侧强调条，与 DVVisual 的卡壳同一套令牌。 */
const Card2Shell: React.FC<{ accent: string; children: React.ReactNode }> = ({ accent, children }) => (
  <div
    style={{
      position: "absolute",
      left: 155,
      top: 520,
      width: 770,
      boxSizing: "border-box",
      padding: `${TOKEN_SPACE.lg}px ${TOKEN_SPACE.lg}px`,
      background: CARD_PAPER,
      border: "1.5px solid rgba(27,24,21,0.16)",
      borderLeft: `8px solid ${accent}`,
      borderRadius: TOKEN_RADIUS.lg,
      boxShadow: "0 16px 40px rgba(27,24,21,0.16)",
      fontFamily: FONT_STACK,
    }}
  >
    {children}
  </div>
);

const Card2Stage: React.FC<{
  kind: Card2Kind;
  spec: VisualSpec;
  accent: string;
  p: number;
  tag: string;
  c1: string;
  c2: string;
}> = ({ kind, spec, accent, p, tag, c1, c2 }) => (
  <Paper c1={c1} c2={c2}>
    <Label text={tag} />
    <Card2Shell accent={accent}>
      <Cards2Body p={p} accent={accent} ink={TOKEN_INK} sub={TOKEN_SUB} paper fs={(n) => n} kind={kind} spec={spec} />
    </Card2Shell>
  </Paper>
);

export type ProgressSpec = { percent: number; label?: string; note?: string };

export const TemplateProgress: React.FC<GenSceneProps & { spec: ProgressSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="progress"
    tag="进度"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{ kind: "progress", title: spec.label ?? "完成度", value: spec.percent, unit: "%", items: spec.note ? [spec.note] : [] }}
  />
);

export type StepsSpec = { steps: string[]; label?: string };

export const TemplateSteps: React.FC<GenSceneProps & { spec: StepsSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="steps"
    tag="步骤"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{ kind: "steps", title: spec.label ?? "按顺序推进", items: spec.steps }}
  />
);

export type VersusSpec = {
  left: { label: string; value: number };
  right: { label: string; value: number };
  label?: string;
};

export const TemplateVersus: React.FC<GenSceneProps & { spec: VersusSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="versus"
    tag="对比"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{
      kind: "versus",
      title: spec.label ?? "谁更划算",
      items: [`${spec.left.label}|${spec.left.value}`, `${spec.right.label}|${spec.right.value}`],
    }}
  />
);

export type KpiSpec = { cells: { value: string; label: string }[]; label?: string };

export const TemplateKpi: React.FC<GenSceneProps & { spec: KpiSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="kpi"
    tag="指标"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{ kind: "kpi", title: spec.label ?? "关键指标", items: spec.cells.map((c) => `${c.value}|${c.label}`) }}
  />
);

export type StackSpec = { layers: string[]; label?: string };

export const TemplateStack: React.FC<GenSceneProps & { spec: StackSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="stack"
    tag="层级"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{ kind: "stack", title: spec.label ?? "一层套一层", items: spec.layers }}
  />
);

export type RingSpec = { percent: number; unit?: string; label?: string };

export const TemplateRing: React.FC<GenSceneProps & { spec: RingSpec }> = ({ p, c1, c2, accent, speed, spec }) => (
  <Card2Stage
    kind="ring"
    tag="占比"
    p={clamp(p * clamp(speed, 0.5, 2), 0, 1)}
    accent={accent}
    c1={c1}
    c2={c2}
    spec={{ kind: "ring", title: spec.label ?? "完成度", value: spec.percent, unit: spec.unit }}
  />
);
