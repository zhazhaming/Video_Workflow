// Scene05 · 第三步：顺着链接爬整站，50 页变成本地文件
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Chip,
  FAINT,
  FileCard,
  INK,
  INK_SOFT,
  Label,
  Paper,
  Rule,
  Stage,
  clamp01,
  eo,
  seg,
} from "./ui";

const CMD = "$ firecrawl crawl --limit 50";

const NODES = [
  { x: 210, y: 560 },
  { x: 330, y: 510 },
  { x: 300, y: 660 },
  { x: 430, y: 590 },
  { x: 400, y: 740 },
  { x: 520, y: 520 },
  { x: 540, y: 680 },
  { x: 190, y: 760 },
  { x: 260, y: 860 },
  { x: 430, y: 860 },
  { x: 540, y: 820 },
  { x: 360, y: 470 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [3, 6],
  [4, 6],
  [0, 7],
  [7, 8],
  [4, 8],
  [8, 9],
  [6, 10],
  [9, 10],
  [1, 11],
];

const ORDER = [0, 1, 3, 5, 11, 2, 4, 6, 10, 7, 8, 9];

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.1));
  const type = eo(seg(p, 0.02, 0.26));
  const crawl = eo(seg(p, 0.24, 0.86));
  const files = eo(seg(p, 0.3, 0.9));

  const typed = CMD.slice(0, Math.max(1, Math.round(CMD.length * type)));
  const pos = crawl * (ORDER.length - 1);
  const idx = Math.min(ORDER.length - 2, Math.floor(pos));
  const f = clamp01(pos - idx);
  const a = NODES[ORDER[idx]];
  const b = NODES[ORDER[idx + 1]];
  const cx = a.x + (b.x - a.x) * f;
  const cy = a.y + (b.y - a.y) * f;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="STEP 03 · CRAWL" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="ONE COMMAND, ONE SITE" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={270} color={accent} progress={enter} opacity={0.7} />

        {/* 命令行 */}
        <div
          style={{
            position: "absolute",
            left: 140,
            top: 356,
            width: 800,
            height: 66,
            borderRadius: 10,
            background: "#1E232B",
            border: `1.5px solid ${INK}33`,
            boxShadow: `0 16px 34px ${INK}22`,
            display: "flex",
            alignItems: "center",
            padding: "0 22px",
            boxSizing: "border-box",
            opacity: enter,
            transform: `translateY(${(1 - enter) * 12}px)`,
          }}
        >
          <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 19, color: "#FFFFFFCC", letterSpacing: 0.6, whiteSpace: "nowrap" }}>
            {typed}
            <span style={{ opacity: type < 1 ? 0.9 : 0, color: accent }}>▍</span>
          </div>
        </div>

        {/* 站点图 */}
        <div style={{ position: "absolute", left: 130, top: 450, width: 480, height: 520, opacity: enter }}>
          <svg width={480} height={520} style={{ position: "absolute", inset: 0 }}>
            {EDGES.map(([i, j], k) => {
              const on = clamp01(crawl * 1.35 - k * 0.045);
              return (
                <line
                  key={k}
                  x1={NODES[i].x - 130}
                  y1={NODES[i].y - 450}
                  x2={NODES[j].x - 130}
                  y2={NODES[j].y - 450}
                  stroke={on > 0.15 ? accent : INK}
                  strokeOpacity={on > 0.15 ? 0.4 : 0.13}
                  strokeWidth={on > 0.15 ? 2.2 : 1.2}
                  strokeDasharray={on > 0.15 ? undefined : "4 6"}
                />
              );
            })}
          </svg>
          {NODES.map((n, i) => {
            const visitedAt = ORDER.indexOf(i) / ORDER.length;
            const on = crawl > visitedAt;
            return (
              <div key={i} style={{ position: "absolute", left: n.x - 130, top: n.y - 450 }}>
                <div
                  style={{
                    width: on ? 18 : 12,
                    height: on ? 18 : 12,
                    marginLeft: on ? -9 : -6,
                    marginTop: on ? -9 : -6,
                    borderRadius: i === 0 ? 4 : 50,
                    background: on ? accent : "#FFFDF8",
                    border: `2px solid ${on ? accent : INK}${on ? "" : "55"}`,
                    boxShadow: on ? `0 0 0 6px ${accent}16` : undefined,
                    transition: "none",
                  }}
                />
                {on ? (
                  <div style={{ position: "absolute", left: 14, top: -7, fontFamily: '"JetBrains Mono",monospace', fontSize: 10, color: accent, opacity: 0.8, whiteSpace: "nowrap" }}>
                    {String(ORDER.indexOf(i) + 1).padStart(2, "0")}
                  </div>
                ) : null}
              </div>
            );
          })}
          <div style={{ position: "absolute", left: cx - 130 - 9, top: cy - 450 - 9, width: 18, height: 18, borderRadius: 50, border: `2.5px solid ${accent}`, opacity: crawl > 0 ? 1 : 0, boxShadow: `0 0 0 7px ${accent}1A` }} />
          <div style={{ position: "absolute", left: 6, top: 486, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: FAINT, letterSpacing: 2 }}>顺着站内链接，一页一页走</div>
        </div>

        {/* 文件夹 */}
        <div style={{ position: "absolute", left: 686, top: 470, width: 268, height: 438, opacity: enter }}>
          <div style={{ position: "absolute", left: 4, top: 0, width: 126, height: 34, borderRadius: "10px 10px 0 0", background: `${accent}22`, border: `1.4px solid ${accent}55`, borderBottom: "none" }} />
          <div style={{ position: "absolute", left: 0, top: 30, width: 268, height: 400, borderRadius: 10, background: "#FFFDF8", border: `1.5px solid ${INK}2A`, boxShadow: `0 18px 38px ${INK}16` }} />
          <div style={{ position: "absolute", left: 18, top: 48, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 700, color: INK_SOFT, letterSpacing: 2 }}>pages/</div>
          {Array.from({ length: 8 }, (_, i) => {
            const t = eo(seg(p, 0.34 + i * 0.055, 0.5 + i * 0.055));
            return <FileCard key={i} x={26 + (i % 2) * 8} y={120 + i * 30} i={i} text={`page-${String(i + 1).padStart(2, "0")}.md`} t={t * files} />;
          })}
          <div style={{ position: "absolute", left: 26, bottom: 18, fontFamily: '"JetBrains Mono",monospace', fontSize: 13, color: accent, letterSpacing: 1 }}>50 files</div>
        </div>

        <div style={{ position: "absolute", left: 140, top: 1000, display: "flex", gap: 10, opacity: crawl }}>
          <Chip text="1 个入口" x={0} y={0} size={13} color={INK_SOFT} bg={`${INK}08`} t={1} />
          <Chip text="整站链接" x={106} y={0} size={13} color="#FFFDF8" bg={accent} t={1} />
          <Chip text="本地 Markdown" x={212} y={0} size={13} color={INK_SOFT} bg={`${INK}08`} t={1} />
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene05;
