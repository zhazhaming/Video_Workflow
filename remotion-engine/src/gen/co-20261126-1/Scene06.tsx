// Scene06 · 难在一手托四样：重量/功耗/成本三根拉力线互相拉扯，试错与库存的代价
// 三态：四件平衡 → 动一个全线乱（拉扯）→ 代价（烧钱/压货）
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Cap, FAINT, FONT_STACK, GREEN, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, clamp01, eo, seg } from "./ui";

const NODES = [
  { label: "重量", x: 300, y: 560, color: "#2C5578" },
  { label: "功耗", x: 540, y: 500, color: "#3E6653" },
  { label: "成本", x: 780, y: 560, color: "#B2382A" },
  { label: "画质", x: 540, y: 700, color: "#8A6A2C" },
];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.07));
  const tangle = seg(p, 0.14, 0.6); // 拉扯强度
  const costOn = eo(seg(p, 0.62, 0.82));

  // 拉扯：节点围绕自身位置小幅摆动，相位不同
  const wob = (i: number) => {
    const ph = tangle * Math.PI * 3.2 + i * 1.7;
    return { dx: Math.sin(ph) * 16 * tangle, dy: Math.cos(ph * 1.3) * 13 * tangle };
  };

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="TRADE-OFF · WEIGHT / POWER / COST" x={188} y={296} />
      <Cap text="UNIT 约束" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />
      <div
        style={{
          position: "absolute", left: 188, top: 346, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800,
          color: INK, opacity: headOn, transform: `translateY(${(1 - headOn) * 10}px)`,
        }}
      >
        这四个，得一起调
      </div>

      {/* 拉扯连线 */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: 0.62 }}>
        {NODES.map((a, i) =>
          NODES.slice(i + 1).map((b, j) => {
            const wa = wob(i);
            const wb = wob(i + j + 1);
            const on = eo(seg(p, 0.12 + (i + j) * 0.04, 0.3 + (i + j) * 0.04));
            return (
              <line
                key={`${i}-${j}`}
                x1={a.x + wa.dx} y1={a.y + wa.dy} x2={b.x + wb.dx} y2={b.y + wb.dy}
                stroke={tangle > 0.35 ? RED : BLUE} strokeWidth={1.8} strokeDasharray="7 6" opacity={0.34 * on}
              />
            );
          }),
        )}
      </svg>

      {/* 节点 */}
      {NODES.map((n, i) => {
        const w = wob(i);
        const on = eo(seg(p, 0.05 + i * 0.05, 0.2 + i * 0.05));
        const stress = clamp01(tangle * (i % 2 === 0 ? 1 : 0.8));
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: n.x + w.dx - 66, top: n.y + w.dy - 66, width: 132, height: 132,
              borderRadius: 999, background: "rgba(253,250,244,0.96)",
              border: `2.4px solid ${stress > 0.5 ? RED : n.color}${stress > 0.5 ? "" : "8A"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: FONT_STACK, fontSize: 27, fontWeight: 900,
              color: stress > 0.5 ? RED : INK, opacity: on,
              transform: `scale(${(0.86 + on * 0.14) * (1 + stress * 0.04)})`,
              boxShadow: `0 16px 34px ${INK}16`,
            }}
          >
            {n.label}
          </div>
        );
      })}

      {/* 中心：互相拉扯 */}
      <div
        style={{
          position: "absolute", left: 540 - 78, top: 630 - 30, width: 156, textAlign: "center",
          fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2.4, color: tangle > 0.5 ? RED : FAINT, opacity: 0.4 + tangle * 0.6,
        }}
      >
        ↔ 互相迁就
      </div>

      {/* 代价 */}
      <Hair x={188} y={880} w={704} color={BLUE} thickness={1.4} progress={costOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 900, opacity: costOn, transform: `translateY(${(1 - costOn) * 12}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>代价</div>
      </div>
      {[
        { label: "试错烧钱", sub: "改一版，全套模具与验证重来", x: 190 },
        { label: "库存压货", sub: "四个件都要备料，卖不动就压死", x: 558 },
      ].map((c, i) => {
        const on = eo(seg(p, 0.66 + i * 0.1, 0.8 + i * 0.1));
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: c.x, top: 936, width: 330, padding: "18px 20px", borderRadius: 10,
              background: "rgba(178,56,42,0.055)", border: `1.5px solid ${RED}33`,
              opacity: on, transform: `translateY(${(1 - on) * 14}px)`,
            }}
          >
            <div style={{ fontFamily: FONT_STACK, fontSize: 25, fontWeight: 900, color: RED }}>{c.label}</div>
            <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT, lineHeight: 1.5 }}>{c.sub}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 190, top: 1062, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, opacity: costOn }}>
        所以这道题，小厂算不过来
      </div>
      <div style={{ position: "absolute", left: 190, top: 1108, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: costOn }}>
        SOURCE: DJI / DRONE INDUSTRY INSIGHTS · 成本结构推断
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
