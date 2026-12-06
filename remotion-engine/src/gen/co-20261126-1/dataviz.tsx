// co-20261126-1 · 数据动效组件：把「数值」演出来而不是写出来
// 全部由 p（镜内进度 0~1）驱动，确定性；只用 transform/opacity/stroke-dash。
import React from "react";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";

const RED = "#B2382A";
const INK = "#16181D";
const INK_SOFT = "#454B57";
const FAINT = "#8A8F9B";
const BLUE = "#2C5578";
const GREEN = "#3E6653";
const SERIF = '"Songti SC","SimSun","STSong","Noto Serif SC",serif';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(1e-6, b - a));
const eo = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const eoq = (t: number) => 1 - Math.pow(1 - clamp01(t), 4);
const eio = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 平滑折线：把点集转成 Catmull-Rom 贝塞尔路径（曲线而不是折角） */
function smoothPath(pts: { x: number; y: number }[], tension = 0.32): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/** 生长曲线：折线按 progress 从左往右「长」出来，带面积渐变 + 尾部辉光点
 *  baselineY：面积闭合到的基线（缺省取点集最低 y），不传 height 以免铺满整块画布。
 */
export const GrowthCurve: React.FC<{
  points: { x: number; y: number; label?: string }[];
  progress: number;
  color?: string;
  fill?: string;
  width?: number;
  height?: number;
  baselineY?: number;
  area?: boolean;
  dot?: boolean;
  id: string;
}> = ({ points, progress, color = RED, fill = RED, width = 900, height = 700, baselineY, area = true, dot = true, id }) => {
  const t = clamp01(progress);
  if (points.length < 2) return null;
  const path = smoothPath(points);
  const tail = points[Math.min(points.length - 1, Math.floor(t * (points.length - 1)))];
  const last = points[points.length - 1];
  const base = baselineY ?? Math.max(...points.map((q) => q.y));

  return (
    <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id={`gc-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity={0.22} />
          <stop offset="70%" stopColor={fill} stopOpacity={0.05} />
          <stop offset="100%" stopColor={fill} stopOpacity={0} />
        </linearGradient>
        <clipPath id={`clip-${id}`}>
          <rect x={0} y={0} width={width * t} height={height} />
        </clipPath>
      </defs>
      {/* 面积：闭合到基线（不是画布底部） */}
      {area ? (
        <path
          d={`${path} L ${last.x} ${base} L ${points[0].x} ${base} Z`}
          fill={`url(#gc-${id})`}
          clipPath={`url(#clip-${id})`}
        />
      ) : null}
      {/* 曲线本体（用 clip 从左往右生长） */}
      <path d={path} fill="none" stroke={color} strokeWidth={4.2} strokeLinecap="round" clipPath={`url(#clip-${id})`} />
      {/* 已走过部分的粗描（发光感，不滤镜） */}
      <path d={path} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" opacity={0.1} clipPath={`url(#clip-${id})`} />
      {/* 尾部游标 */}
      {dot && t > 0.02 && t < 0.99 ? (
        <>
          <circle cx={tail.x} cy={tail.y} r={7.5} fill={color} />
          <circle cx={tail.x} cy={tail.y} r={15} fill="none" stroke={color} strokeWidth={1.6} opacity={0.42} />
        </>
      ) : null}
    </svg>
  );
};

/** 数值滚动：大数字从 0 数到 target，带缓出 + 可选小数点/前后缀 */
export const RollingNumber: React.FC<{
  target: number;
  progress: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  size?: number;
  color?: string;
  weight?: number;
  x?: number;
  y?: number;
  opacity?: number;
}> = ({ target, progress, decimals = 0, prefix = "", suffix = "", size = 96, color = INK, weight = 900, x = 0, y = 0, opacity = 1 }) => {
  const v = target * eoq(progress);
  const txt = decimals > 0 ? v.toFixed(decimals) : fmt(v);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, opacity,
        fontFamily: MONO_STACK, fontSize: size, fontWeight: weight, color,
        letterSpacing: -2, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap",
      }}
    >
      {prefix}
      {txt}
      {suffix}
    </div>
  );
};

/** 对比条：两条横向条按比例生长，左侧标签 + 右侧数值，用于「以前 vs 现在」 */
export const CompareBars: React.FC<{
  rows: { label: string; value: number; display: string }[];
  progress: number;
  x?: number;
  y?: number;
  width?: number;
  barH?: number;
  accentIndex?: number;
}> = ({ rows, progress, x = 188, y = 0, width = 700, barH = 40, accentIndex = 0 }) => {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width }}>
      {rows.map((r, i) => {
        const t = eo(seg(progress, i * 0.16, i * 0.16 + 0.5));
        const w = (Math.abs(r.value) / max) * (width - 150) * t;
        const isAccent = i === accentIndex;
        return (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontFamily: FONT_STACK, fontSize: 22, fontWeight: 800, color: isAccent ? RED : INK_SOFT }}>{r.label}</span>
              <span style={{ fontFamily: MONO_STACK, fontSize: 26, fontWeight: 900, color: isAccent ? RED : INK, opacity: t }}>{r.display}</span>
            </div>
            <div style={{ width: width - 150, height: barH, background: "#16181D10", borderRadius: 6, overflow: "hidden" }}>
              <div
                style={{
                  width: w, height: "100%", borderRadius: 6,
                  background: isAccent
                    ? `linear-gradient(90deg, ${RED}, ${RED}C0)`
                    : `linear-gradient(90deg, ${BLUE}90, ${BLUE}55)`,
                  transformOrigin: "left center",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** 竖向柱状：逐柱升起 + 数值标牌，用于份额/量级对比 */
export const RiseBars: React.FC<{
  bars: { label: string; value: number; display: string }[];
  progress: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  accentIndex?: number;
}> = ({ bars, progress, x = 188, y = 0, width = 700, height = 300, accentIndex = 0 }) => {
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.value)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: height + 70, display: "flex", alignItems: "flex-end", gap: 22 }}>
      {bars.map((b, i) => {
        const on = eo(seg(progress, 0.06 + i * 0.12, 0.34 + i * 0.12));
        const h = Math.max(6, (Math.abs(b.value) / max) * height) * on;
        const isAccent = i === accentIndex;
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: MONO_STACK, fontSize: 22, fontWeight: 900, color: isAccent ? RED : `${INK}B3`, opacity: on }}>
              {b.display}
            </span>
            <div
              style={{
                width: "100%", height: h,
                borderRadius: "8px 8px 3px 3px",
                background: isAccent ? RED : `${BLUE}3A`,
                border: `1.4px solid ${isAccent ? RED : `${INK}22`}`,
                borderBottomWidth: 3,
              }}
            />
            <span style={{ fontFamily: FONT_STACK, fontSize: 19, fontWeight: 700, color: INK_SOFT, opacity: 0.5 + on * 0.5 }}>{b.label}</span>
          </div>
        );
      })}
    </div>
  );
};

/** 环形进度：弧线生长 + 中心数字，用于份额/占比 */
export const RingGauge: React.FC<{
  value: number;
  progress: number;
  x: number;
  y: number;
  r?: number;
  stroke?: number;
  color?: string;
  label?: string;
}> = ({ value, progress, x, y, r = 120, stroke = 22, color = RED, label }) => {
  const t = eo(progress);
  const circ = 2 * Math.PI * r;
  const dash = circ * (clamp01(value / 100) * t);
  return (
    <svg width={(r + stroke) * 2} height={(r + stroke) * 2} style={{ position: "absolute", left: x - r - stroke, top: y - r - stroke }}>
      <circle cx={r + stroke} cy={r + stroke} r={r} fill="none" stroke="#16181D12" strokeWidth={stroke} />
      <circle
        cx={r + stroke} cy={r + stroke} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${r + stroke} ${r + stroke})`}
      />
      {label ? (
        <text
          x={r + stroke} y={r + stroke + 10} textAnchor="middle"
          fontFamily={MONO_STACK} fontSize={38} fontWeight={900} fill={INK}
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
};

/** 虚线引线 + 注释，用于在曲线上标注某个点位 */
export const Callout: React.FC<{
  x1: number; y1: number; x2: number; y2: number;
  text: string; progress: number; color?: string; align?: "left" | "right";
}> = ({ x1, y1, x2, y2, text, progress, color = RED, align = "left" }) => {
  const t = eo(progress);
  const len = Math.hypot(x2 - x1, y2 - y1) * t;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ex = x1 + Math.cos(ang) * len;
  const ey = y1 + Math.sin(ang) * len;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: 0.8 }}>
        <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={1.8} strokeDasharray="6 5" />
        <circle cx={x1} cy={y1} r={4.5} fill={color} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: align === "left" ? x2 : undefined,
          right: align === "right" ? 1080 - x2 : undefined,
          top: y2 - 14,
          opacity: eo(seg(progress, 0.6, 1)),
          transform: `translateY(${(1 - eo(seg(progress, 0.6, 1))) * 8}px)`,
          fontFamily: FONT_STACK, fontSize: 20, fontWeight: 800, color,
          background: "rgba(253,250,244,0.94)", padding: "5px 10px", borderRadius: 6,
          border: `1px solid ${color}44`, whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </>
  );
};

/** 网格辅助线：工程图语气，配合曲线使用 */
export const Grid: React.FC<{
  x: number; y: number; w: number; h: number;
  cols?: number; rows?: number; progress?: number; color?: string;
}> = ({ x, y, w, h, cols = 4, rows = 4, progress = 1, color = BLUE }) => {
  const t = clamp01(progress);
  return (
    <>
      {Array.from({ length: rows + 1 }, (_, i) => (
        <div
          key={`r${i}`}
          style={{
            position: "absolute", left: x, top: y + (h / rows) * i, width: w * t, height: 1,
            background: color, opacity: i === 0 || i === rows ? 0.24 : 0.1,
          }}
        />
      ))}
      {Array.from({ length: cols + 1 }, (_, i) => (
        <div
          key={`c${i}`}
          style={{
            position: "absolute", left: x + (w / cols) * i, top: y, width: 1, height: h * t,
            background: color, opacity: i === 0 || i === cols ? 0.24 : 0.1,
          }}
        />
      ))}
    </>
  );
};

export { RED, INK, INK_SOFT, FAINT, BLUE, GREEN, SERIF, FONT_STACK, MONO_STACK, clamp01, seg, eo, eoq, eio, fmt };
