// Scene07 · 收尾：逐行清单落位 → 共同点 → 安全提醒 → CTA。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, Source, Take, WHITE, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const ROWS = [
  ["01", "find-skills", "能力"],
  ["02", "HyperFrames", "能力"],
  ["03", "frontend-design", "能力"],
  ["04", "文档四件套", "日常"],
  ["05", "Caveman", "日常"],
];

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const listT = T(0);
  const insightT = T(2);
  const riskT = T(3);
  const ctaT = T(4);
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <div style={{ position: "absolute", left: 72, top: 180, display: "flex", alignItems: "center", gap: 18, opacity: easeOut(listT) }}>
        <div style={{ background: YELLOW, color: "#FFF9F2", fontWeight: 900, fontSize: 30, padding: "4px 14px", borderRadius: 8 }}>清单</div>
        <div style={{ fontSize: 40, fontWeight: 900, color: WHITE, letterSpacing: 2 }}>5 个 Skill</div>
        <div style={{ display: "flex", gap: 7, marginLeft: 8 }}>
          {[0,1,2,3,4].map(i => <div key={i} style={{ width: 22, height: 12, borderRadius: 3, background: YELLOW, transform: `scaleX(${easeOut(win(listT, i * 0.12, 0.24 + i * 0.12))})`, transformOrigin: "left" }} />)}
        </div>
      </div>
      {ROWS.map(([no, name, tag], i) => {
        const k = easeOut(clamp01((listT - 0.1 - i * 0.12) * 2.5));
        return (
          <div key={name} style={{ position: "absolute", left: 72, top: 300 + i * 96, width: 936, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, color: YELLOW, fontWeight: 900, width: 70, display: "inline-block" }}>{no}</div>
            <div style={{ fontSize: 40, fontWeight: 800, color: WHITE, display: "inline-block" }}>{name}</div>
            <div style={{ float: "right", marginTop: 6, fontSize: 26, fontWeight: 800, color: tag === "能力" ? YELLOW : "rgba(21,18,14,0.6)", border: `2px solid ${tag === "能力" ? YELLOW : "rgba(21,18,14,0.35)"}`, borderRadius: 8, padding: "2px 12px" }}>{tag}</div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: -10, height: 2, background: "rgba(21,18,14,0.12)", transform: `scaleX(${k})`, transformOrigin: "left" }} />
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 72, top: 840, opacity: easeOut(insightT), transform: `translateY(${(1 - easeOut(insightT)) * 20}px)` }}>
        <div style={{ fontSize: 26, letterSpacing: 4, color: "rgba(21,18,14,0.5)" }}>共同点</div>
        <div style={{ fontSize: 58, fontWeight: 900, color: WHITE, marginTop: 6 }}>
          不是<span style={{ color: "rgba(21,18,14,0.5)" }}>变聪明</span>，是<span style={{ color: YELLOW }}>装流程</span>
        </div>
        <div style={{ width: 210, height: 6, background: YELLOW, marginTop: 14, transform: `scaleX(${easeOut(insightT)})`, transformOrigin: "left" }} />
      </div>
      <div style={{ position: "absolute", left: 72, top: 1030, opacity: easeOut(riskT), transform: `translateX(${(1 - easeOut(riskT)) * -20}px)` }}>
        <div style={{ fontSize: 34, fontWeight: 800, color: WHITE }}>装之前，先读 SKILL.md</div>
        <div style={{ fontSize: 28, color: "rgba(21,18,14,0.55)", marginTop: 10 }}>先看它按什么步骤干、什么算做完</div>
      </div>
      <div style={{ position: "absolute", left: 72, top: 1130, opacity: easeOut(ctaT), transform: `scale(${0.9 + 0.1 * easeOut(ctaT)})`, transformOrigin: "left" }}>
        <div style={{ padding: "16px 28px", border: `3px solid ${YELLOW}`, borderRadius: 12, color: YELLOW, fontSize: 36, fontWeight: 900, background: "rgba(200,69,45,0.06)" }}>评论区扣「清单」</div>

      </div>
      <Source text="来源：skills.sh / GitHub / OneClickSkills · 2026-12" t={p} />
    </AbsoluteFill>
  );
};

export default Scene07;

