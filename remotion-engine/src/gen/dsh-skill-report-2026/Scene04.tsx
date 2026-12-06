// Scene04 · No.3 frontend-design：真实页面 + 三版方向卡，配色随台词点亮。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, Big, Hud, Shot, Source, Sticker, Take, WHITE, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const VARIANTS = [
  { name: "A", bg: "#F7F3EA", ink: "#14110F", accent: "#C8452D", font: "衬线标题", pad: 22 },
  { name: "B", bg: "#0F1A2B", ink: "#F5F1E8", accent: "#7FA8FF", font: "无衬线大字", pad: 24 },
  { name: "C", bg: "#F2E8D5", ink: "#1B2A20", accent: "#4C7A4A", font: "窄体 + 留白", pad: 28 },
];

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const shotT = win(p, 0.015, 0.1);
  const askT = T(5);
  const vT = T(6);
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <Hud no={3} total={5} name="frontend-design" t={win(p, 0, 0.08)} />
      <Big value={1200000} label="次安装" p={p} size={96} y={228} />

      <div style={{ position: "absolute", left: 72, top: 402, opacity: easeOut(T(2)), transform: `translateX(${(1 - easeOut(T(2))) * -14}px)`, fontSize: 30, fontWeight: 900, color: "#15120E" }}>
        审美方向，不是新功能
      </div>

      <Shot src="pic/projects/dsh-skill-report-2026/sk-frontend.png" t={shotT} y={452} h={330} w={936} url="skills.sh / anthropics / skills / frontend-design" pos="50% 0%" />

      <Sticker text="不是加功能，是管审美" t={shotT + 0.2} x={560} y={672} rotate={-3} size={28} />

      {/* 它先问 */}
      <div style={{ position: "absolute", left: 72, top: 806, display: "flex", gap: 12, opacity: easeOut(askT), transform: `translateY(${(1 - easeOut(askT)) * 16}px)` }}>
        <div style={{ padding: "9px 18px", background: YELLOW, color: "#FFF9F2", borderRadius: 8, fontSize: 23, fontWeight: 900 }}>它先问</div>
        <div style={{ padding: "9px 18px", border: "1.5px solid rgba(21,18,14,0.28)", borderRadius: 8, color: WHITE, fontSize: 23, fontWeight: 700 }}>给谁看？什么调性？</div>
      </div>

      {/* 三版方向 */}
      {VARIANTS.map((v, i) => {
        const e = easeOut(clamp01((vT - i * 0.18) * 2.2));
        const x = 72 + i * 302;
        return (
          <div key={v.name} style={{ position: "absolute", left: x, top: 870, width: 280, height: 236, background: v.bg, borderRadius: 14, opacity: e, transform: `translateY(${(1 - e) * 26}px) rotate(${(i - 1) * 1.1}deg)`, boxShadow: "0 26px 70px rgba(0,0,0,0.28)", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: v.pad, top: 20, fontFamily: MONO_STACK, fontSize: 12, fontWeight: 900, color: v.accent, letterSpacing: 2 }}>方向 {v.name}</div>
            <div style={{ position: "absolute", left: v.pad, top: 46, width: 180, fontFamily: v.name === "A" ? "Georgia, serif" : "inherit", fontSize: v.name === "B" ? 34 : 28, fontWeight: 900, color: v.ink, lineHeight: 1.15 }}>
              {v.name === "A" ? "好咖啡" : v.name === "B" ? "ONE BEAN" : "一杯就好"}
            </div>
            <div style={{ position: "absolute", left: v.pad, top: 140, width: 110, height: 6, background: v.accent, borderRadius: 3 }} />
            <div style={{ position: "absolute", left: v.pad, right: v.pad, top: 164, height: 9, background: `${v.ink}22`, borderRadius: 3 }} />
            <div style={{ position: "absolute", left: v.pad, right: v.pad + 44, top: 182, height: 9, background: `${v.ink}18`, borderRadius: 3 }} />
            <div style={{ position: "absolute", left: v.pad, bottom: 22, padding: "5px 11px", borderRadius: 6, background: v.accent, color: v.bg, fontSize: 14, fontWeight: 900 }}>{v.font}</div>
          </div>
        );
      })}

      {/* 三个词 */}
      <div style={{ position: "absolute", left: 72, top: 1132, display: "flex", gap: 12 }}>
        {["字体", "留白", "配色"].map((s, i) => {
          const k = easeOut(clamp01((T(7) - i * 0.2) * 2.4));
          return <div key={s} style={{ padding: "7px 18px", border: `2px solid ${YELLOW}`, borderRadius: 9, color: YELLOW, fontSize: 23, fontWeight: 900, opacity: k, transform: `scale(${0.9 + 0.1 * k})` }}>{s}</div>;
        })}
        <div style={{ marginLeft: "auto", fontSize: 21, color: "rgba(21,18,14,0.55)", fontWeight: 700, alignSelf: "center", opacity: easeOut(T(6)) }}>专治一眼假的模板味</div>
      </div>

      <Take text="不会写代码，也能用" t={T(6)} y={1196} />
      <Source text="来源：skills.sh · 2026-12-06 / anthropics/skills" t={p} />
    </AbsoluteFill>
  );
};

export default Scene04;
