// 原语 2/6：PathGrow —— 连线 / 路径逐段生长 + 头部光点。
// 治的 PPT 病：机制图、拓扑、流程图"整张图一起出现"，看不见因果顺序。
import React from "react";
import { ease, type EaseName } from "../ease";
import { clamp01 } from "./_shared";

type Pt = [number, number];

const dist = (a: Pt, b: Pt): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** 按目标长度截断折线，返回已画出的点列 + 头部坐标。 */
function partial(points: Pt[], target: number): { pts: Pt[]; head: Pt; done: number } {
  const out: Pt[] = [points[0]];
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i]);
    if (walked + seg >= target) {
      const r = seg === 0 ? 0 : (target - walked) / seg;
      const head: Pt = [
        points[i - 1][0] + (points[i][0] - points[i - 1][0]) * r,
        points[i - 1][1] + (points[i][1] - points[i - 1][1]) * r,
      ];
      out.push(head);
      return { pts: out, head, done: target };
    }
    walked += seg;
    out.push(points[i]);
  }
  const last = points[points.length - 1];
  return { pts: out, head: last, done: walked };
}

export const PathGrow: React.FC<{
  p: number;
  points: Pt[];
  width: number;
  height: number;
  color?: string;
  headColor?: string;
  strokeWidth?: number;
  easeName?: EaseName;
  /** 头部光点大小（0 = 不显示） */
  headSize?: number;
  dashed?: boolean;
}> = ({
  p,
  points,
  width,
  height,
  color = "#C8452D",
  headColor = "#C8452D",
  strokeWidth = 3,
  easeName = "softOut",
  headSize = 8,
  dashed = false,
}) => {
  if (points.length < 2) return null;
  const total = points.slice(1).reduce((acc, pt, i) => acc + dist(points[i], pt), 0);
  const t = ease(easeName, clamp01(p));
  const { pts, head } = partial(points, total * t);
  const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(2)} ${pt[1].toFixed(2)}`).join(" ");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible" }}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashed ? `${strokeWidth * 3} ${strokeWidth * 2.4}` : undefined}
      />
      {headSize > 0 ? (
        <>
          <circle cx={head[0]} cy={head[1]} r={headSize * 1.9} fill={headColor} opacity={0.18} />
          <circle cx={head[0]} cy={head[1]} r={headSize} fill={headColor} />
        </>
      ) : null}
      {/* 起点小圆，让"从哪开始"可读 */}
      <circle cx={points[0][0]} cy={points[0][1]} r={strokeWidth * 1.4} fill={color} opacity={0.5} />
    </svg>
  );
};
