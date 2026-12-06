// 画面卡扩容（C3）：progress / steps / versus / kpi / stack / ring。
// 与旧 13 种 visual.kind 并列 —— 在 visual.tsx 的 body 分支里挂一处，
// gen/_lib/templates.tsx 再各包一层模板，所以**同一套卡片**同时服务
// 「plan 里的 visual 卡」和「gen 场景的整屏模板」，不会两套实现漂移。
//
// 硬约束：纯渲染、由 p（0~1）驱动、禁 Math.random / Date / 网络；
// 颜色只吃 accent / ink / paper 与 tokens 的纸墨常量；间距/圆角/字号全部来自 tokens。
//
// 数据约定（plan.shots[].plan.visual 或 gen 模板的 spec）：
//   progress  value|to = 0~100；title/label = 名称；items 可选 = 两侧说明
//   steps     items = 3~5 个步骤名（当前步由 p 推进）
//   versus    items = 两项「名称|数值」（数值大的一侧胜出）
//   kpi       items = 最多 4 格「数值|口径」或「口径|数值」
//   stack     items = 3~4 层名（按 p 依次抽出）
//   ring      value 或 from→to = 0~100；unit = 单位；title/label = 名称
import React from "react";
import type { VisualSpec } from "./types";
import { mixHex } from "./atmosphere";
import {
  CARD_PAPER,
  FS,
  FONT,
  INK,
  MONO,
  RADIUS,
  SPACE,
  clamp01,
  easeOut,
  hairlineOf,
  inkOf,
  subOf,
  trackOf,
} from "./tokens";

export type Card2Kind = "progress" | "steps" | "versus" | "kpi" | "stack" | "ring";

export const CARD2_KINDS: ReadonlySet<string> = new Set<Card2Kind>([
  "progress",
  "steps",
  "versus",
  "kpi",
  "stack",
  "ring",
]);

export type Card2BodyProps = {
  spec: VisualSpec;
  /** 该卡自身的生长进度 0~1（进 visual 分支时是「出现后 72 帧」的归一） */
  p: number;
  /** 出现后的帧数（可选）：只给「需要持续流动」的组件用（进度条高光） */
  age?: number;
  accent: string;
  ink: string;
  sub: string;
  paper: boolean;
  /** 字号缩放（visual.style.fontScale 已经算进来） */
  fs: (n: number) => number;
};

type Pair = { label: string; value: number | null };

const digits = (s: string): number | null => {
  if (!/\d/.test(s)) return null;
  const n = Number(s.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
};

/** 「名|值」或「值|名」都吃（KPI 常见前者，对比卡常见后者）。 */
function pairs(items?: string[] | null): Pair[] {
  return (items ?? []).slice(0, 8).map((raw) => {
    const parts = String(raw).split("|").map((s) => s.trim());
    if (parts.length < 2) return { label: parts[0] ?? "", value: digits(parts[0] ?? "") };
    const [a, b] = parts;
    const nb = digits(b);
    if (nb != null) return { label: a, value: nb };
    const na = digits(a);
    if (na != null) return { label: b, value: na };
    return { label: `${a} ${b}`.trim(), value: null };
  });
}

/** 0~100 的百分比：优先 value，其次 from→to 按 p 插值。 */
function percentOf(spec: VisualSpec, p: number): number {
  if (spec.from != null && spec.to != null) {
    const from = Number(spec.from);
    const to = Number(spec.to);
    const at = from + (to - from) * clamp01(p);
    return clamp01(at > 1 ? at / 100 : at) * 100;
  }
  if (spec.value != null) return clamp01(Number(spec.value) / 100) * 100;
  if (spec.to != null) return clamp01(Number(spec.to) / 100) * 100;
  return 0;
}

const labelOf = (spec: VisualSpec): string => String(spec.title || spec.label || "");

// ---------- 1. progress：进度条卡（百分比 + 分段刻度 + 流动高光）----------

export const ProgressCard: React.FC<Card2BodyProps> = ({ spec, p, age, accent, ink, sub, paper, fs }) => {
  const pct = percentOf(spec, p);
  const shown = pct * easeOut(clamp01(p / 0.7));
  const segs = 10;
  const lit = Math.round((shown / 100) * segs);
  const track = trackOf(paper);
  // 流动高光：优先用「出现后帧数」做连续相位（p 会饱和，单靠 p 只扫一次）
  const flow = age != null ? (age % 72) / 72 : (p * 2) % 1;
  const shineLeft = (flow * shown) / 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACE.sm, fontFamily: FONT }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <span style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
          {labelOf(spec) || "进度"}
        </span>
        <span
          style={{
            fontSize: fs(FS.xl),
            fontWeight: 900,
            color: accent,
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1,
          }}
        >
          {Math.round(shown)}
          <span style={{ fontSize: fs(FS.sm), marginLeft: 2 }}>%</span>
        </span>
      </div>

      {/* 轨道 + 已走部分 + 流动高光（高光相位只由 age/p 决定） */}
      <div
        style={{
          position: "relative",
          height: SPACE.md,
          borderRadius: RADIUS.sm,
          background: track,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${shown}%`,
            height: "100%",
            borderRadius: RADIUS.sm,
            background: `linear-gradient(90deg, ${mixHex(accent, "#ffffff", 0.42)}, ${accent})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            width: 72,
            left: `${shineLeft * 100}%`,
            transform: "translateX(-36px)",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 100%)",
            opacity: shown > 2 ? 0.9 : 0,
          }}
        />
      </div>

      {/* 分段刻度：10 格，已过的格用强调色 */}
      <div style={{ display: "flex", gap: SPACE.xs, alignItems: "center" }}>
        {Array.from({ length: segs }, (_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: SPACE.xs,
              borderRadius: 2,
              background: i < lit ? accent : track,
              opacity: i < lit ? 0.9 : 0.6,
            }}
          />
        ))}
      </div>

      {(spec.items ?? []).length > 0 ? (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: fs(FS.xs), color: sub }}>
          {(spec.items ?? []).slice(0, 2).map((it, i) => (
            <span key={i}>{String(it)}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

// ---------- 2. steps：编号步骤条（当前步高亮 + 箭头推进）----------

export const StepsCard: React.FC<Card2BodyProps> = ({ spec, p, accent, ink, sub, paper, fs }) => {
  const steps = (spec.items ?? []).slice(0, 5).map((s) => String(s));
  const n = Math.max(1, steps.length);
  const active = Math.min(n - 1, Math.floor(easeOut(clamp01(p / 0.85)) * n));
  const hair = hairlineOf(paper);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACE.md, fontFamily: FONT }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
          {labelOf(spec) || "步骤"}
        </span>
        <span style={{ fontSize: fs(FS.xs), color: sub, fontVariantNumeric: "tabular-nums" }}>
          {active + 1} / {n}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: SPACE.xs }}>
        {steps.map((s, i) => {
          const done = i < active;
          const on = i === active;
          return (
            <React.Fragment key={i}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: SPACE.xs }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: MONO,
                    fontSize: fs(FS.xs),
                    fontWeight: 900,
                    color: done || on ? INK : ink,
                    background: done || on ? accent : "transparent",
                    border: `2px solid ${done || on ? accent : hair}`,
                    opacity: done || on ? 1 : 0.55,
                    transform: `scale(${on ? 1 : 0.94})`,
                    boxShadow: on ? `0 6px 16px ${mixHex(accent, "#000000", 0.55)}33` : "none",
                  }}
                >
                  {done ? "✓" : i + 1}
                </div>
                <div
                  style={{
                    fontSize: fs(FS.xs),
                    fontWeight: on ? 900 : 700,
                    color: on ? ink : sub,
                    textAlign: "center",
                    lineHeight: 1.3,
                    opacity: i <= active ? 1 : 0.6,
                  }}
                >
                  {s}
                </div>
              </div>
              {i < n - 1 ? (
                <div
                  style={{
                    marginTop: 12,
                    fontSize: fs(FS.sm),
                    fontWeight: 900,
                    color: i < active ? accent : hair,
                  }}
                >
                  →
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>

      {/* 进度轨：步与步之间的推进也画出来，避免只有圆点在跳 */}
      <div style={{ height: 4, borderRadius: 2, background: hair, overflow: "hidden" }}>
        <div style={{ width: `${((active + 1) / n) * 100}%`, height: "100%", background: accent }} />
      </div>
    </div>
  );
};

// ---------- 3. versus：左右对比（左灰右亮 + 胜出角标 + VS）----------
// 竖屏卡宽有限，两栏会挤到换行 —— 改成上下两行、中间一条 VS 分隔，
// 每行「名称 …… 数值 + 胜负标」，下面一条按比例生长的条。

export const VersusCard: React.FC<Card2BodyProps> = ({ spec, p, accent, ink, sub, paper, fs }) => {
  const rows = pairs(spec.items).slice(0, 2);
  const left: Pair = rows[0] ?? { label: "左", value: null };
  const right: Pair = rows[1] ?? { label: "右", value: null };
  const maxV = Math.max(1, Math.abs(left.value ?? 0), Math.abs(right.value ?? 0));
  const leftWins = (left.value ?? 0) > (right.value ?? 0);
  const track = trackOf(paper);
  const hair = hairlineOf(paper);
  const shown = easeOut(clamp01(p / 0.7));

  const row = (item: Pair, hot: boolean, at: number) => {
    const e = easeOut(clamp01((p - at) / 0.6));
    const w = ((Math.abs(item.value ?? 0) / maxV) * 100) * e;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: SPACE.xs }}>
        <div style={{ display: "flex", alignItems: "center", gap: SPACE.xs }}>
          <span style={{ fontSize: fs(FS.sm), fontWeight: 900, color: hot ? ink : sub }}>{item.label}</span>
          <span
            style={{
              marginLeft: "auto",
              fontFamily: MONO,
              fontSize: fs(FS.md),
              fontWeight: 900,
              color: hot ? accent : sub,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {item.value != null ? item.value : "—"}
          </span>
          <span
            style={{
              fontSize: fs(FS.xs),
              fontWeight: 900,
              color: hot ? accent : sub,
              opacity: hot ? 1 : 0.55,
              width: fs(FS.sm),
              textAlign: "center",
            }}
          >
            {hot ? "✓" : "×"}
          </span>
        </div>
        <div style={{ height: SPACE.sm, borderRadius: RADIUS.sm, background: track, overflow: "hidden" }}>
          <div
            style={{
              width: `${w}%`,
              height: "100%",
              borderRadius: RADIUS.sm,
              background: hot ? accent : `${ink}3D`,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACE.md, fontFamily: FONT }}>
      <div style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
        {labelOf(spec) || "对比"}
      </div>
      {row(left, leftWins, 0.05)}
      <div style={{ display: "flex", alignItems: "center", gap: SPACE.sm, opacity: shown }}>
        <span style={{ flex: 1, borderTop: `1px dashed ${hair}` }} />
        <span style={{ fontFamily: MONO, fontSize: fs(FS.xs), fontWeight: 900, color: sub, letterSpacing: 2 }}>
          VS
        </span>
        <span style={{ flex: 1, borderTop: `1px dashed ${hair}` }} />
      </div>
      {row(right, !leftWins, 0.15)}
    </div>
  );
};

// ---------- 4. kpi：2×2 指标宫格（逐个入场）----------

export const KpiCard: React.FC<Card2BodyProps> = ({ spec, p, accent, ink, sub, paper, fs }) => {
  const cells = pairs(spec.items).slice(0, 4);
  const hair = hairlineOf(paper);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACE.xs, fontFamily: FONT }}>
      <div style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
        {labelOf(spec) || "关键指标"}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: SPACE.sm }}>
        {cells.map((c, i) => {
          const e = easeOut(clamp01((p - i * 0.12) / 0.5));
          return (
            <div
              key={i}
              style={{
                width: `calc(50% - ${SPACE.sm / 2}px)`,
                boxSizing: "border-box",
                padding: `${SPACE.sm}px ${SPACE.md}px`,
                borderRadius: RADIUS.md,
                border: `1.5px solid ${i === 0 ? `${accent}66` : hair}`,
                background: i === 0 ? `${accent}14` : "transparent",
                opacity: e,
                transform: `translateY(${(1 - e) * 12}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: MONO,
                  fontSize: fs(FS.lg),
                  fontWeight: 900,
                  lineHeight: 1.1,
                  color: i === 0 ? accent : ink,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {c.value != null ? c.value : "—"}
              </div>
              <div style={{ marginTop: 2, fontSize: fs(FS.xs), color: sub, fontWeight: 700 }}>{c.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- 5. stack：层级堆叠卡（纵向错位叠放，按 p 依次抽出）----------
// 不用绝对定位（在窄卡里会压到标题）：纵向列 + 负 margin 造成「叠」，
// 每层向右错开 SPACE.md，顶层按 p 抽出并高亮强调边。

export const StackCard: React.FC<Card2BodyProps> = ({ spec, p, accent, ink, sub, paper, fs }) => {
  const layers = (spec.items ?? []).slice(0, 4).map((s) => String(s));
  const list = layers.length ? layers : ["表层", "中层", "底层"];
  const n = list.length;
  const hair = hairlineOf(paper);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACE.xs, fontFamily: FONT }}>
      <div style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
        {labelOf(spec) || "层级"}
      </div>
      <div style={{ marginTop: SPACE.xs }}>
        {list.map((name, i) => {
          const isTop = i === 0;
          const pull = clamp01((p - (isTop ? 0.05 : 0.2 + i * 0.1)) / 0.55);
          return (
            <div
              key={i}
              style={{
                position: "relative",
                zIndex: n - i,
                marginLeft: i * SPACE.md,
                marginTop: isTop ? 0 : -SPACE.xs,
                padding: `${SPACE.sm}px ${SPACE.md}px`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderRadius: RADIUS.md,
                background: isTop ? CARD_PAPER : mixHex(accent, "#ffffff", 0.9),
                border: `1.5px solid ${isTop ? accent : hair}`,
                boxShadow: paper ? "0 8px 20px rgba(27,24,21,0.10)" : "0 8px 20px rgba(0,0,0,0.35)",
                transform: `translate(${isTop ? -pull * 8 : 0}px, ${isTop ? -pull * 10 : 0}px)`,
                opacity: 0.7 + 0.3 * pull,
              }}
            >
              <span style={{ fontSize: fs(FS.sm), fontWeight: isTop ? 900 : 700, color: isTop ? ink : sub }}>
                {name}
              </span>
              <span style={{ fontFamily: MONO, fontSize: fs(FS.xs), color: sub }}>
                {i + 1} / {n}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- 6. ring：环形进度（圆环生长 + 中心大数字）----------

export const RingCard: React.FC<Card2BodyProps> = ({ spec, p, accent, ink, sub, paper, fs }) => {
  const pct = percentOf(spec, p);
  const shown = pct * easeOut(clamp01(p / 0.75));
  const size = 200;
  const stroke = SPACE.md;
  const r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const track = trackOf(paper);
  const unit = String(spec.unit || "");
  // 环心里不再重复标题：有非 % 单位就显示单位，否则给「占比」
  const kicker = unit && unit !== "%" ? unit : "占比";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: SPACE.xs, fontFamily: FONT }}>
      <div style={{ fontSize: fs(FS.sm), fontWeight: 800, color: sub, letterSpacing: 1 }}>
        {labelOf(spec) || "完成度"}
      </div>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C - (C * shown) / 100}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
            <span
              style={{
                fontFamily: MONO,
                fontSize: fs(FS.lg),
                fontWeight: 900,
                color: ink,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round(shown)}
            </span>
            <span style={{ fontSize: fs(FS.xs), fontWeight: 900, color: accent }}>%</span>
          </div>
          <div style={{ fontSize: fs(FS.xs), color: sub }}>{kicker}</div>
        </div>
      </div>
    </div>
  );
};

// ---------- 统一入口（visual.tsx 只认这一个）----------

export const Cards2Body: React.FC<Card2BodyProps & { kind: Card2Kind }> = ({ kind, ...rest }) => {
  switch (kind) {
    case "progress":
      return <ProgressCard {...rest} />;
    case "steps":
      return <StepsCard {...rest} />;
    case "versus":
      return <VersusCard {...rest} />;
    case "kpi":
      return <KpiCard {...rest} />;
    case "stack":
      return <StackCard {...rest} />;
    case "ring":
      return <RingCard {...rest} />;
    default:
      return null;
  }
};
