// 4:3 横屏场景组：阿里巴巴八幕数据叙事，统一纸面编辑视觉（仿腾讯期版式）
// 数据来自 FY2026 年报与 2026-09 止季度官方业绩公告（见 research.json）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../../types";
import {
  BLUE,
  Cap43,
  Card43,
  FAINT,
  FONT_STACK,
  GREEN,
  Hair43,
  HArrow43,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper43,
  Pill43,
  RED,
  SERIF_STACK,
  Stamp43,
  clamp01,
  eo,
  eoq,
  fmt,
  seg,
} from "./ui43";

type Marks = GenSceneProps["marks"];

/** 按台词时间窗披露：第 i 句开始后的 0.12~0.16 个镜长内完成。 */
const lineReveal = (p: number, marks: Marks, i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

const SceneShell: React.FC<{ c1: string; c2: string; accent: string; children: React.ReactNode }> = ({
  c1,
  c2,
  accent,
  children,
}) => (
  <AbsoluteFill>
    <Paper43 c1={c1} c2={c2} accent={accent} />
    {children}
  </AbsoluteFill>
);

const Source43: React.FC<{ text: string; x?: number; y?: number }> = ({ text, x = 90, y = 812 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT, opacity: 0.85 }}>
    {text}
  </div>
);

/** 员工点阵：1 点 = 1000 人；194 点（2024 年底）→ 128 点（2025 年底）。 */
const HeadDots: React.FC<{ cols: number; pitch: number; r?: number; on?: boolean[]; p: number; x: number; y: number }> = ({
  cols,
  pitch,
  r = 9,
  on,
  p,
  x,
  y,
}) => (
  <div style={{ position: "absolute", left: x, top: y }}>
    {Array.from({ length: 194 }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const gone = i >= 128;
      const born = eo(seg(p, 0.004 + i * 0.0006, 0.05 + i * 0.0006));
      const fade = gone ? eoq(seg(p, 0.62 + (i - 128) * 0.0012, 0.74 + (i - 128) * 0.0012)) : 0;
      const isOn = on ? on[i] : false;
      const color = gone ? RED : isOn ? RED : BLUE;
      const opacity = (0.16 + born * 0.66) * (1 - fade);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: col * pitch,
            top: row * pitch,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            background: color,
            opacity,
            transform: `scale(${(0.5 + born * 0.5) * (gone ? 1 - fade * 0.35 : 1)})`,
          }}
        />
      );
    })}
  </div>
);

/** 折线（SVG），points 归一化 0~1，progress 控制生长。 */
const Poly: React.FC<{
  points: [number, number][];
  x: number;
  y: number;
  w: number;
  h: number;
  progress?: number;
  color?: string;
  width?: number;
  opacity?: number;
  fill?: string;
}> = ({ points, x, y, w, h, progress = 1, color = INK, width = 3.5, opacity = 1, fill }) => {
  const n = Math.max(2, Math.round(points.length * clampP(progress)));
  const shown = points.slice(0, n);
  const d = shown.map(([px, py], i) => `${i === 0 ? "M" : "L"} ${px * w} ${py * h}`).join(" ");
  const area = fill && shown.length > 1 ? `${d} L ${shown[shown.length - 1][0] * w} ${h} L ${shown[0][0] * w} ${h} Z` : "";
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      {area ? <path d={area} fill={fill} opacity={0.16} /> : null}
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />
    </svg>
  );
};
const clampP = (v: number) => Math.min(1, Math.max(0.02, v));

/** 大数字计数器。 */
const Counter43: React.FC<{ value: number; unit?: string; x: number; y: number; size?: number; t: number; color?: string; note?: string }> = ({
  value,
  unit = "亿",
  x,
  y,
  size = 104,
  t,
  color = INK,
  note,
}) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(t * 3), transform: `translateY(${(1 - eo(t)) * 14}px)` }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
      <span style={{ fontFamily: MONO_STACK, fontSize: size, fontWeight: 800, color, letterSpacing: -4, lineHeight: 1 }}>{fmt(value * t)}</span>
      <span style={{ fontFamily: FONT_STACK, fontSize: size * 0.32, fontWeight: 800, color: RED }}>{unit}</span>
    </div>
    {note ? (
      <div style={{ marginTop: 8, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>{note}</div>
    ) : null}
  </div>
);

/* ------------------------------ Scene 01 · 万亿 ÷ 365 与减员点阵 ------------------------------ */

const Opening43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const rev = eoq(seg(p, 0.62, 0.82)); // 减员爆点
  const shake = r3 > 0 && rev > 0 ? Math.sin(p * Math.PI * 6) * 2.2 * (1 - rev * 0.6) : 0;

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="2026 财年 · 阿里巴巴" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="REVENUE / HEADCOUNT" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 左：万亿换算 */}
      <div style={{ position: "absolute", left: 90, top: 232, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT, opacity: r1 }}>
        2026 财年总收入
      </div>
      <Counter43 value={10236} x={84} y={266} size={112} t={r2} note="RMB 10236.70 亿 · 首次破万亿" />
      {/* ÷365 天刻度尺 */}
      <div style={{ position: "absolute", left: 92, top: 448, width: 520, opacity: r2 }}>
        <div
          style={{
            width: 520,
            height: 16,
            backgroundImage: `repeating-linear-gradient(90deg, ${INK}55 0 1px, transparent 1px 2.86px)`,
            opacity: 0.6,
          }}
        />
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 18 }}>
          <span style={{ fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>÷ 365 天 =</span>
          <span style={{ fontFamily: MONO_STACK, fontSize: 46, fontWeight: 900, color: RED }}>28 亿/天</span>
        </div>
      </div>

      {/* 右：员工点阵 194 → 128 */}
      <div style={{ position: "absolute", left: 722, top: 232, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT, opacity: r1 }}>
        员工人数 · 1 点 = 1000 人
      </div>
      <div style={{ position: "absolute", left: 722, top: 274, transform: `translateX(${shake}px)` }}>
        <HeadDots cols={20} pitch={30} p={p} x={0} y={0} />
      </div>
      <div style={{ position: "absolute", left: 722, top: 610, display: "flex", alignItems: "baseline", gap: 14, opacity: r2 }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 30, color: INK_SOFT, textDecoration: "line-through" }}>194,320</span>
        <span style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: INK }}>128,197</span>
      </div>
      <div style={{ position: "absolute", left: 724, top: 664, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 1.5, color: RED, opacity: r3 }}>
        −66,123（约 −34%）
      </div>
      <Stamp43 text="少 6.6 万" x={1230} y={640} size={30} rotate={-7} t={r3 * 1.2} color={RED} />

      {/* 底部等式 */}
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 726,
          width: 1262,
          paddingTop: 14,
          borderTop: `1px solid ${BLUE}44`,
          fontFamily: FONT_STACK,
          fontSize: 21,
          color: INK_SOFT,
          opacity: r3,
        }}
      >
        钱在创新高，人在变少 —— 这家公司发生了什么？
      </div>
      <Source43 text="SOURCE: ALIBABA FY2026 & DEC-2025 QUARTER RESULTS" />
      <Stamp43 text="公司大赏" x={1280} y={762} size={34} rotate={-6} t={r1 * 0.9} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 02 · 口径校正 ------------------------------ */

const Scope43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const out = eo(seg(p, 0.58, 0.78)); // 出表滑出

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="口径校正 · 人去哪了" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="DECONSOLIDATION + SLIM" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={BLUE} thickness={2} progress={r1} opacity={0.6} />

      {/* 左卡：卖掉出表 */}
      <Card43 x={392} y={400} w={560} h={330} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 30, top: 24, fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: INK }}>
          一部分，是卖公司卖掉的
        </div>
        <div style={{ position: "absolute", left: 30, top: 62, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
          高鑫零售 · 银泰 出表
        </div>
        {/* 资产块滑出 */}
        <div style={{ position: "absolute", left: 36, top: 110, width: 480, height: 180 }}>
          {["高鑫零售", "银泰"].map((name, i) => (
            <div
              key={name}
              style={{
                position: "absolute",
                left: 10,
                top: 14 + i * 74,
                width: 300,
                height: 56,
                borderRadius: 8,
                background: `${BLUE}14`,
                border: `1.5px solid ${BLUE}66`,
                display: "flex",
                alignItems: "center",
                paddingLeft: 18,
                fontFamily: FONT_STACK,
                fontSize: 22,
                fontWeight: 700,
                color: INK,
                opacity: 1 - out * 0.9,
                transform: `translateX(${out * (300 + i * 60)}px) rotate(${out * 2.5}deg)`,
              }}
            >
              {name}
            </div>
          ))}
          <div style={{ position: "absolute", left: 330, top: 60, fontFamily: MONO_STACK, fontSize: 14, color: FAINT, opacity: out }}>
            → 不再并表，人跟着走
          </div>
        </div>
      </Card43>

      {/* 右卡：留下的阿里 */}
      <Card43 x={1042} y={400} w={520} h={330} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: INK }}>
          剩下的，才是瘦身后的阿里
        </div>
        <div style={{ position: "absolute", left: 30, top: 70 }}>
          {Array.from({ length: 128 }, (_, i) => {
            const col = i % 16;
            const row = Math.floor(i / 16);
            const born = eo(seg(p, 0.06 + i * 0.0008, 0.14 + i * 0.0008));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: col * 25,
                  top: row * 25,
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: BLUE,
                  opacity: 0.16 + born * 0.6,
                }}
              />
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: 276, fontFamily: MONO_STACK, fontSize: 30, fontWeight: 900, color: INK }}>
          128,197 人
        </div>
        <Stamp43 text="真减员" x={430} y={112} size={26} rotate={-8} t={r3} />
      </Card43>

      {/* 底部换算条 */}
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 636,
          width: 1262,
          height: 118,
          borderRadius: 12,
          background: "rgba(253,250,244,0.9)",
          border: `1px solid ${BLUE}33`,
          boxShadow: `0 14px 30px ${INK}10`,
          opacity: r2,
          transform: `translateY(${(1 - r2) * 14}px)`,
        }}
      >
        <div style={{ position: "absolute", left: 36, top: 24, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
          一年少 <span style={{ fontFamily: MONO_STACK, fontWeight: 800, color: RED, fontSize: 30 }}>66,123</span> 人 ≈
        </div>
        <div style={{ position: "absolute", left: 36, top: 68, display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 44, fontWeight: 900, color: RED }}>181 人/天</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 20, color: FAINT }}>（66123 ÷ 365）</span>
        </div>
        <div style={{ position: "absolute", right: 40, top: 36, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
          PER DAY · 66123 ÷ 365
        </div>
      </div>
      <Source43 text="SOURCE: ALIBABA DEC-2025 QUARTER RESULTS · EMPLOYEES 128197" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 03 · 电商收租 ------------------------------ */

const Rent43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const dip = eo(seg(p, 0.52, 0.72));
  const shake = r3 > 0 ? Math.sin(p * Math.PI * 7) * 2.6 * dip : 0;
  // 客户管理收入相对走势（示意）：稳步小涨 → 最近一季回落
  const pts: [number, number][] = [
    [0.0, 0.62],
    [0.14, 0.58],
    [0.28, 0.54],
    [0.42, 0.5],
    [0.56, 0.47],
    [0.7, 0.44],
    [0.84, 0.46],
    [1.0, 0.66],
  ];

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="万亿从哪来 · 电商收租" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="TAOBAO & TMALL · CMR" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={BLUE} thickness={2} progress={r1} opacity={0.6} />

      {/* 左：租约簿 */}
      <Card43 x={352} y={420} w={480} h={380} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: INK }}>
          淘宝天猫 · 收租簿
        </div>
        <div style={{ position: "absolute", left: 29, top: 62, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>
          佣金 + 广告 = 客户管理收入
        </div>
        <div style={{ position: "absolute", left: 30, top: 104, width: 400 }}>
          {[0, 1, 2, 3].map((i) => {
            const row = eo(seg(p, 0.06 + i * 0.02, 0.14 + i * 0.02));
            return (
              <div key={i} style={{ position: "relative", height: 40, marginTop: 6 }}>
                <div style={{ position: "absolute", left: 0, top: 14, width: 210, height: 10, background: `${INK}14`, borderRadius: 4, opacity: row }} />
                <div
                  style={{
                    position: "absolute",
                    left: 236,
                    top: 2,
                    width: 92,
                    height: 32,
                    borderRadius: 6,
                    background: `${RED}12`,
                    border: `1.5px solid ${RED}55`,
                    opacity: row,
                    transform: `scale(${0.7 + row * 0.3})`,
                  }}
                />
                <div style={{ position: "absolute", left: 348, top: 8, fontFamily: MONO_STACK, fontSize: 16, color: INK_SOFT, opacity: row }}>
                  租 #{i + 1}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: 322, fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT, opacity: r1 }}>
          商家开店，平台按成交收佣、按曝光收广告费
        </div>
      </Card43>

      {/* 右：CMR 曲线 */}
      <div style={{ position: "absolute", left: 690, top: 226, transform: `translateX(${shake}px)`, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT, marginBottom: 4 }}>租金走势（示意）</div>
        <div style={{ position: "relative", width: 600, height: 380 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 600, height: 380, background: "rgba(253,250,244,0.9)", border: `1px solid ${BLUE}33`, borderRadius: 12 }} />
          <Poly points={pts} x={30} y={40} w={540} h={280} progress={r2} color={BLUE} width={4} fill={BLUE} />
          {/* 涨/掉标注 */}
          <div style={{ position: "absolute", left: 300, top: 84, opacity: r2 }}>
            <Pill43 text="全年 +5%" x={0} y={0} color={GREEN} bg={`${GREEN}14`} size={20} />
          </div>
          <div style={{ position: "absolute", left: 424, top: 248, opacity: dip }}>
            <Pill43 text="本季 −5%" x={0} y={0} color={RED} bg={`${RED}14`} size={20} />
          </div>
          {/* 回落圈 */}
          <div
            style={{
              position: "absolute",
              left: 528,
              top: 186,
              width: 62,
              height: 62,
              borderRadius: "50%",
              border: `3px solid ${RED}`,
              opacity: dip * 0.85,
              transform: `scale(${0.6 + dip * 0.4})`,
            }}
          />
          <div style={{ position: "absolute", left: 30, top: 330, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
            FY2025 → FY2027Q2 · 最近一季同口径 +1%
          </div>
        </div>
      </div>
      <Stamp43 text="租金开始晃" x={1210} y={700} size={30} rotate={-6} t={r3 * 1.15} color={RED} />
      <Source43 text="SOURCE: ALIBABA FY2026 & SEP-2026 QUARTER RESULTS（CMR 全年 +5% / 本季 −5%）" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 04 · AI 云接棒 ------------------------------ */

const Cloud43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const bar1 = eo(seg(p, 0.06, 0.2));
  const bar2 = eo(seg(p, 0.42, 0.6));
  const streak = eo(seg(p, 0.6, 0.9));

  const Bar: React.FC<{ x: number; label: string; display: number; frac: number; growth: string; t: number; color: string; top: number }> = ({ x, label, display, frac, growth, t, color, top }) => (
    <div style={{ position: "absolute", left: x, top: top, width: 250, opacity: Math.min(1, t * 3) }}>
      <div style={{ position: "absolute", left: 0, top: 316 - 316 * frac * t, width: 250, height: 316 * frac * t, background: color, borderRadius: "8px 8px 0 0", opacity: 0.88 }} />
      <div style={{ position: "absolute", left: 14, top: 316 - 316 * frac * t + 14, fontFamily: MONO_STACK, fontSize: 30, fontWeight: 900, color: "#FDF8EF" }}>
        {fmt(display * t)} 亿
      </div>
      <div style={{ position: "absolute", left: 0, top: 326, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>{label}</div>
      <div style={{ position: "absolute", left: 0, top: 356, fontFamily: MONO_STACK, fontSize: 22, fontWeight: 800, color: RED }}>{growth}</div>
    </div>
  );

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="租金不涨 · 增长去云上" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="AI CLOUD & COMPUTE" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 左：两级柱 */}
      <div style={{ position: "absolute", left: 90, top: 216 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT, marginBottom: 4, opacity: r1 }}>AI 云与算力服务 · 单季收入</div>
        <div style={{ position: "relative", width: 620, height: 400 }}>
          {/* 600 亿阈值线（600/609 的高度处） */}
          <div style={{ position: "absolute", left: 0, top: 316 - 316 * (600 / 609), width: 620, borderTop: `2px dashed ${RED}88`, opacity: r2 }}>
            <div style={{ position: "absolute", left: 2, top: 10, fontFamily: MONO_STACK, fontSize: 14, color: RED, letterSpacing: 1 }}>首破 600 亿</div>
          </div>
          <Bar x={30} label="2026 年 1-3 月" display={416} frac={416 / 609} growth="+38%" t={bar1} color={BLUE} top={0} />
          <Bar x={340} label="2026 年 7-9 月" display={609} frac={1} growth="+53%" t={bar2} color={RED} top={0} />
        </div>
      </div>

      {/* 右：11 个季度三位数 */}
      <Card43 x={1120} y={420} w={480} h={360} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>
          AI 相关产品收入
        </div>
        <div style={{ position: "absolute", left: 29, top: 62, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
          连续 11 个季度 · 三位数同比增长
        </div>
        <div style={{ position: "absolute", left: 30, top: 104, width: 420 }}>
          {Array.from({ length: 11 }, (_, i) => {
            const on = eo(seg(p, 0.62 + i * 0.016, 0.7 + i * 0.016));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: (i % 6) * 72,
                  top: Math.floor(i / 6) * 76,
                  width: 58,
                  height: 58,
                  borderRadius: 8,
                  background: `${RED}${Math.round(0x14 + on * 0x22).toString(16).padStart(2, "0")}`,
                  border: `2px solid ${RED}${on > 0.4 ? "cc" : "44"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: MONO_STACK,
                  fontSize: 20,
                  fontWeight: 800,
                  color: RED,
                  opacity: 0.3 + on * 0.7,
                  transform: `scale(${0.6 + on * 0.4})`,
                }}
              >
                3×
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: 268, display: "flex", gap: 12 }}>
          <Pill43 text="外部客户收入 +64%" x={130} y={0} color={INK} size={18} />
        </div>
        <div style={{ position: "absolute", left: 30, top: 306, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT, opacity: streak }}>
          AI 已占云对外收入约 30%
        </div>
      </Card43>

      <Stamp43 text="新租约开张" x={330} y={702} size={30} rotate={-6} t={r2 * 1.1} color={RED} />
      <Source43 text="SOURCE: ALIBABA SEP-2026 QUARTER（609.73 亿 +53%）· FY2026 Q4（416.26 亿 +38%）" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 05 · 押进机房 ------------------------------ */

const Capex43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const flip = eo(seg(p, 0.5, 0.72));
  const water = 0.62 - flip * 0.3; // 水位随流出下降

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="利润去哪了 · 押进机房" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="CAPEX → AI COMPUTE" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 左：机柜 */}
      <Card43 x={360} y={400} w={520} h={380} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 22, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>
          资本开支 → 服务器与算力
        </div>
        <div style={{ position: "absolute", left: 30, top: 66, width: 452, height: 216 }}>
          {[0, 1, 2].map((rack) => (
            <div
              key={rack}
              style={{
                position: "absolute",
                left: rack * 158,
                top: 0,
                width: 138,
                height: 216,
                borderRadius: 8,
                background: `${INK}10`,
                border: `1.5px solid ${BLUE}44`,
                opacity: r1,
              }}
            >
              {Array.from({ length: 8 }, (_, u) => {
                const on = eo(seg(p, 0.06 + rack * 0.03 + u * 0.012, 0.12 + rack * 0.03 + u * 0.012));
                const blink = 0.5 + 0.5 * Math.sin(p * Math.PI * 2 * (1.4 + u * 0.3) + rack);
                return (
                  <div
                    key={u}
                    style={{
                      position: "absolute",
                      left: 14,
                      top: 10 + u * 25,
                      width: 110,
                      height: 16,
                      borderRadius: 3,
                      background: `${INK}18`,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 6,
                        top: 5,
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        background: RED,
                        opacity: on * (0.45 + blink * 0.55),
                      }}
                    />
                    <div style={{ position: "absolute", left: 20, top: 3, width: 70, height: 3, borderRadius: 2, background: `${BLUE}66`, opacity: on * 0.8 }} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 30, top: 288, display: "flex", alignItems: "baseline", gap: 12, opacity: r2 }}>
          <span style={{ fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>单季资本开支</span>
          <span style={{ fontFamily: MONO_STACK, fontSize: 46, fontWeight: 900, color: RED }}>505 亿</span>
          <span style={{ fontFamily: MONO_STACK, fontSize: 22, fontWeight: 800, color: INK }}>+60%</span>
        </div>
        <div style={{ position: "absolute", left: 31, top: 352, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT, opacity: r2 }}>
          2026-07~09 · CAPEX 504.77 亿（同期 315.01 亿）
        </div>
      </Card43>

      {/* 右：现金池流向反转 */}
      <div style={{ position: "absolute", left: 700, top: 216, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT, marginBottom: 4 }}>自由现金流 · 蓄水池（全年口径）</div>
        <div style={{ position: "relative", width: 600, height: 400 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 600, height: 400, background: "rgba(253,250,244,0.9)", border: `1px solid ${BLUE}33`, borderRadius: 12 }} />
          {/* 池体 */}
          <div style={{ position: "absolute", left: 130, top: 90, width: 340, height: 220, border: `2px solid ${BLUE}66`, borderRadius: 10, overflow: "hidden", background: `${INK}08` }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                width: 340,
                height: 220 * water,
                background: `linear-gradient(180deg, ${BLUE}55, ${BLUE}88)`,
                transition: "none",
              }}
            />
            <div style={{ position: "absolute", left: 130, top: 300 - 220 * water - 14, width: 80, height: 2, background: RED, opacity: 0.85 }} />
          </div>
          {/* 流入管（上财年 +739） */}
          <div style={{ position: "absolute", left: 6, top: 150, opacity: (1 - flip) * r1 }}>
            <HArrow43 x1={0} x2={118} y={0} progress={1} color={BLUE} thickness={5} />
            <div style={{ fontFamily: MONO_STACK, fontSize: 17, fontWeight: 800, color: BLUE, marginTop: 6 }}>流入 739 亿</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 13, color: FAINT }}>上一财年</div>
          </div>
          {/* 流出管（本财年 -466） */}
          <div style={{ position: "absolute", left: 482, top: 150, opacity: flip }}>
            <div style={{ transform: "scaleX(-1)", display: "inline-block" }}>
              <HArrow43 x1={0} x2={112} y={0} progress={1} color={RED} thickness={5} />
            </div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 17, fontWeight: 800, color: RED, marginTop: 6 }}>流出 466 亿</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 13, color: FAINT }}>2026 财年</div>
          </div>
          <div style={{ position: "absolute", left: 40, top: 340, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, opacity: r3 }}>
            {flip > 0.5 ? "钱没有留在账上，变成了机房里的算力。" : "上一财年：净流入。"}
          </div>
        </div>
      </div>
      <Stamp43 text="押进机房" x={1246} y={700} size={30} rotate={-7} t={r3 * 1.15} color={RED} />
      <Source43 text="SOURCE: ALIBABA FY2026 RESULTS（FCF −466.09 亿）· SEP-2026 QUARTER（CAPEX +60%）" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 06 · 代价与回本 ------------------------------ */

const Cost43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const pts: [number, number][] = [
    [0.05, 0.2],
    [0.95, 0.86],
  ];

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="代价 · 盖楼期最难看" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="OPERATING PROFIT −64%" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 左：利润断崖 */}
      <div style={{ position: "absolute", left: 90, top: 216, opacity: r1 }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>经营利润（亿元/年）</div>
        <div style={{ position: "relative", width: 560, height: 300 }}>
          <Poly points={pts} x={40} y={20} w={480} h={220} progress={r1} color={RED} width={5} />
          <div style={{ position: "absolute", left: 0, top: 30, textAlign: "left" }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 30, fontWeight: 900, color: INK }}>1,409</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 15, color: FAINT }}>2025 财年</div>
          </div>
          <div style={{ position: "absolute", left: 420, top: 216, opacity: r1 }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, fontWeight: 900, color: RED }}>501</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 15, color: FAINT }}>2026 财年</div>
          </div>
        </div>
        <Stamp43 text="掉了 64%" x={420} y={96} size={32} rotate={-7} t={r1 * 1.3} color={RED} />
        <div style={{ fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT, opacity: r2, marginTop: 2 }}>
          利润先换成算力，才轮得到回报。
        </div>
      </div>

      {/* 右：三年回本时间轴 */}
      <Card43 x={1090} y={420} w={540} h={360} opacity={r2} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>
          管理层口径：3 年内回本
        </div>
        <div style={{ position: "absolute", left: 29, top: 62, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
          CEO 吴泳铭 · 2026-08 财报电话会
        </div>
        {/* 时间轴 */}
        <div style={{ position: "absolute", left: 36, top: 150, width: 452 }}>
          <Hair43 x={0} y={0} w={452} color={INK} thickness={2.5} progress={r3} opacity={0.5} />
          {["2026", "2027", "2028", "2029 回本"].map((yr, i) => {
            const on = eo(seg(p, 0.46 + i * 0.05, 0.54 + i * 0.05));
            const last = i === 3;
            return (
              <div key={yr} style={{ position: "absolute", left: i * 150 - (last ? 52 : 0), top: -10, textAlign: "center", opacity: on }}>
                <div
                  style={{
                    width: last ? 30 : 14,
                    height: last ? 30 : 14,
                    borderRadius: last ? 8 : 8,
                    background: last ? RED : INK,
                    margin: "0 auto",
                    transform: `translateY(${last ? 0 : 8}px) scale(${0.6 + on * 0.4})`,
                    opacity: 0.25 + on * 0.75,
                  }}
                />
                <div style={{ marginTop: last ? 26 : 20, fontFamily: MONO_STACK, fontSize: last ? 18 : 15, fontWeight: last ? 800 : 500, color: last ? RED : INK_SOFT }}>
                  {yr}
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 0, top: 66, fontFamily: FONT_STACK, fontSize: 17, color: INK_SOFT, opacity: r3 }}>
            毛利率再涨、自研芯片上量，回收周期有望缩至 2.5 年
          </div>
        </div>
        <div style={{ position: "absolute", left: 30, top: 288, fontFamily: FONT_STACK, fontSize: 20, color: INK, opacity: r3 }}>
          「AI 算力 Capex，投入可在三年内回本。」
        </div>
      </Card43>
      <Source43 text="SOURCE: CLS · CEO WU YONGMING, FY2027Q1 EARNINGS CALL (2026-08-20)" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 07 · 类比：地主收租盖商场 ------------------------------ */

const Analogy43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const floors = Math.round(5 * eo(seg(p, 0.5, 0.82)));

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="机制类比 · 收租的地主" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="OLD RENT FUNDS THE NEW MALL" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 左：旧铺面收租 */}
      <Card43 x={330} y={400} w={460} h={360} opacity={r1} accent={BLUE}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>
          旧铺面 · 电商收租
        </div>
        {/* 铺面 */}
        <div style={{ position: "absolute", left: 60, top: 96, width: 150, height: 150, background: `${BLUE}12`, border: `2px solid ${BLUE}66`, borderRadius: 6 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 150, height: 34, background: `${BLUE}44`, borderRadius: "4px 4px 0 0" }} />
          <div style={{ position: "absolute", left: 52, top: 92, width: 46, height: 58, background: `${INK}22`, borderRadius: "4px 4px 0 0" }} />
        </div>
        {/* 金币 */}
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 236,
              top: 210 - i * 22,
              width: 40,
              height: 16,
              borderRadius: 8,
              background: RED,
              opacity: r1 * (0.9 - i * 0.2),
              transform: `translateY(${Math.sin(p * Math.PI * 2 + i) * 3}px)`,
            }}
          />
        ))}
        <div style={{ position: "absolute", left: 60, top: 268, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>
          租金刚够养家 —— 但铺面老了，租不涨了
        </div>
        <div style={{ position: "absolute", left: 61, top: 300, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.5, color: FAINT }}>
          CMR +5% / YR → −5% LAST QTR
        </div>
      </Card43>

      {/* 中箭头 */}
      <div style={{ position: "absolute", left: 590, top: 380, opacity: r2 }}>
        <HArrow43 x1={0} x2={220} y={30} progress={r2} color={RED} thickness={6} />
        <div style={{ marginTop: 16, fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: RED, textAlign: "center" }}>把租金押去</div>
      </div>

      {/* 右：新商场盖起来 */}
      <Card43 x={1042} y={400} w={520} h={360} opacity={r1} accent={RED}>
        <div style={{ position: "absolute", left: 28, top: 24, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>
          新商场 · AI 算力
        </div>
        <div style={{ position: "absolute", left: 110, top: 60 }}>
          {/* 地基 */}
          <div style={{ position: "absolute", left: -30, top: 210, width: 260, height: 12, background: `${INK}33`, borderRadius: 3 }} />
          {/* 楼层：随 p 逐层盖 */}
          {Array.from({ length: 5 }, (_, i) => {
            const on = eo(seg(p, 0.52 + i * 0.055, 0.6 + i * 0.055));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 210 - (i + 1) * 40,
                  width: 200,
                  height: 34,
                  background: `${RED}${Math.round(0x30 + on * 0x50).toString(16).padStart(2, "0")}`,
                  border: `2px solid ${RED}77`,
                  borderRadius: 3,
                  opacity: 0.25 + on * 0.75,
                  transform: `scaleY(${0.4 + on * 0.6})`,
                  transformOrigin: "50% 100%",
                }}
              />
            );
          })}
          {/* 塔吊 */}
          <div style={{ position: "absolute", left: 216, top: 30, width: 4, height: 180, background: `${INK}55`, opacity: r1 }} />
          <div style={{ position: "absolute", left: 216, top: 30, width: 120 * r3, height: 4, background: `${INK}55` }} />
          <div style={{ position: "absolute", left: 216 + 120 * r3 - 2, top: 34, width: 2, height: 30 * r3, background: `${INK}55` }} />
          <div style={{ position: "absolute", left: 216 + 120 * r3 - 6, top: 60 * r3 + 30, width: 12, height: 12, background: RED, borderRadius: 2, opacity: r3 }} />
        </div>
        <div style={{ position: "absolute", left: 28, top: 296, fontFamily: FONT_STACK, fontSize: 21, fontWeight: 800, color: INK, opacity: r2 }}>
          旧租约养新楼：已盖 {floors}/5 层
        </div>
        <div style={{ position: "absolute", left: 29, top: 330, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 1, color: INK_SOFT, opacity: r2 }}>
          新租约翻倍 = 回本 · 盖楼期利润最难看
        </div>
      </Card43>
      <Stamp43 text="阿里在盖楼" x={1236} y={688} size={30} rotate={-6} t={r3 * 1.15} color={RED} />
      <Source43 text="ANALOGY · 机制类比，非公司披露口径" y={800} />
    </SceneShell>
  );
};

/* ------------------------------ Scene 08 · 换仓判断 ------------------------------ */

const Verdict43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const r1 = lineReveal(p, marks, 0);
  const r2 = lineReveal(p, marks, 1);
  const r3 = lineReveal(p, marks, 2);
  const tilt = -4 + eo(seg(p, 0.3, 0.6)) * 7; // 天平逐渐倾向算力一侧

  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="判断 · 换仓" x={90} y={148} color={INK_SOFT} />
      <Cap43 text="WHAT PROFITS BECOME" x={1352} y={148} align="right" color={FAINT} size={14} />
      <Hair43 x={90} y={182} w={1262} color={RED} thickness={2} progress={r1} opacity={0.7} />

      {/* 天平 */}
      <div style={{ position: "absolute", left: 700, top: 250, transform: `rotate(${tilt}deg)`, opacity: r1 }}>
        {/* 横梁 */}
        <div style={{ position: "absolute", left: -330, top: 0, width: 660, height: 8, background: INK, borderRadius: 4 }} />
        {/* 左盘：万亿 · 现在 */}
        <div style={{ position: "absolute", left: -330, top: 8, transform: "translateX(-50%)", opacity: r2 }}>
          <div style={{ width: 2, height: 60, background: `${INK}88`, margin: "0 auto" }} />
          <div
            style={{
              width: 260,
              height: 120,
              marginTop: 0,
              background: "rgba(253,250,244,0.94)",
              border: `2px solid ${BLUE}55`,
              borderRadius: 10,
              boxShadow: `0 14px 30px ${INK}12`,
              textAlign: "center",
              paddingTop: 22,
            }}
          >
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, fontWeight: 900, color: INK }}>10236 亿</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, marginTop: 6 }}>万亿 · 保的是现在</div>
          </div>
        </div>
        {/* 右盘：算力 · 十年后 */}
        <div style={{ position: "absolute", left: 330, top: 8, transform: "translateX(-50%)", opacity: r2 }}>
          <div style={{ width: 2, height: 60, background: `${INK}88`, margin: "0 auto" }} />
          <div
            style={{
              width: 260,
              height: 120,
              background: `${RED}0F`,
              border: `2px solid ${RED}66`,
              borderRadius: 10,
              textAlign: "center",
              paddingTop: 22,
            }}
          >
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, fontWeight: 900, color: RED }}>算力</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, marginTop: 6 }}>赌的是十年后</div>
          </div>
          <div style={{ position: "absolute", left: 96, top: -30, width: 66, height: 40, background: RED, borderRadius: 6, opacity: r2, transform: `translateY(${Math.sin(p * Math.PI * 2 + 1) * 3}px)` }} />
        </div>
        {/* 支点 */}
        <div
          style={{
            position: "absolute",
            left: -26,
            top: 10,
            width: 0,
            height: 0,
            borderLeft: "26px solid transparent",
            borderRight: "26px solid transparent",
            borderTop: `84px solid ${INK}`,
            opacity: 0.85,
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 644, top: 346, width: 112, height: 12, background: `${INK}55`, borderRadius: 4, opacity: r1 }} />
      <Stamp43 text="换仓" x={1090} y={252} size={54} rotate={-8} t={r1 * 1.2} color={RED} />

      {/* 判断句 */}
      <div style={{ position: "absolute", left: 90, top: 640, width: 1120, opacity: r3 }}>
        <div style={{ fontFamily: SERIF_STACK, fontSize: 40, fontWeight: 800, color: INK, lineHeight: 1.5 }}>
          万亿保的是现在，<span style={{ color: RED }}>算力赌的是十年后。</span>
        </div>
        <div style={{ marginTop: 18, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
          看公司别只看挣多少，要看它敢把利润换成什么。
        </div>
        <Hair43 x={0} y={130} w={620} color={RED} thickness={2.5} progress={r3} opacity={0.6} />
      </div>
      <Source43 text="ALIBABA COMPANY STORY · 公司大赏 2026" y={800} />
      <Stamp43 text="公司大赏" x={1280} y={762} size={34} rotate={-6} t={r3 * 0.9} />
    </SceneShell>
  );
};

export const SCENE43_MAP: Record<string, React.FC<GenSceneProps>> = {
  "gen:alibaba-company-2026:01": Opening43,
  "gen:alibaba-company-2026:02": Scope43,
  "gen:alibaba-company-2026:03": Rent43,
  "gen:alibaba-company-2026:04": Cloud43,
  "gen:alibaba-company-2026:05": Capex43,
  "gen:alibaba-company-2026:06": Cost43,
  "gen:alibaba-company-2026:07": Analogy43,
  "gen:alibaba-company-2026:08": Verdict43,
};
