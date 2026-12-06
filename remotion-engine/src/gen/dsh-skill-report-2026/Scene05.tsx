// Scene05 · No.4 文档四件套：4 张真实页面 → PDF 抽表 / 大纲出 PPT。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, CARD, CARD_INK, CARD_SUB, Hud, Shot, Source, Take, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const FILES = [
  ["sk-docx.png", "docx", "Word", "22.9 万"],
  ["sk-xlsx.png", "xlsx", "Excel", "20.9 万"],
  ["sk-pptx.png", "pptx", "PPT", "26.7 万"],
  ["sk-pdf.png", "pdf", "PDF", "24.1 万"],
];

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const demoA = T(5);
  const demoB = T(9);
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <Hud no={4} total={5} name="文档四件套" t={win(p, 0, 0.08)} />

      <div style={{ position: "absolute", left: 72, top: 228, fontFamily: MONO_STACK, fontSize: 19, letterSpacing: 4, color: "rgba(21,18,14,0.5)", fontWeight: 800, opacity: easeOut(T(0)) }}>
        4 类文件 · 一个入口
      </div>

      {/* 四张真实页面卡：整组先铺满，数字随台词点亮 */}
      {FILES.map(([img, tag, name, num], i) => {
        const k = easeOut(clamp01((T(0) - i * 0.12) * 2.2));
        const hl = easeOut(T(i + 1));
        const x = 72 + (i % 2) * 476;
        const y = 262 + Math.floor(i / 2) * 274;
        return (
          <div key={tag} style={{ position: "absolute", left: x, top: y, width: 460 }}>
            <Shot src={`pic/projects/dsh-skill-report-2026/${img}`} t={clamp01((T(0) - i * 0.12) * 2.2)} x={0} y={0} w={460} h={220} radius={12} bar={false} pos="50% 0%" zoom={0.03} />
            <div style={{ position: "absolute", left: 2, top: 230, display: "flex", alignItems: "baseline", gap: 10, opacity: k, transform: `translateY(${(1 - k) * 10}px)` }}>
              <span style={{ fontFamily: MONO_STACK, fontSize: 13, fontWeight: 900, color: hl > 0.5 ? "#C8452D" : "rgba(21,18,14,0.35)", letterSpacing: 1 }}>{tag}</span>
              <span style={{ fontFamily: MONO_STACK, fontSize: 28, fontWeight: 900, color: hl > 0.5 ? "#C8452D" : CARD_INK }}>{num}</span>
              <span style={{ fontSize: 14, color: CARD_SUB }}>{name}</span>
              <span style={{ width: 4 + 46 * hl, height: 4, background: YELLOW, borderRadius: 2, marginLeft: 2 }} />
            </div>
          </div>
        );
      })}

      {/* 演示 A：PDF → 表格 */}
      <div style={{ position: "absolute", left: 72, top: 812, width: 936, height: 270, opacity: easeOut(demoA) * (1 - 0.55 * easeOut(demoB)), transform: `translateY(${(1 - easeOut(demoA)) * 16}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 30, width: 280, height: 186, background: CARD, border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 12, boxShadow: "0 18px 50px rgba(21,18,14,0.12)" }}>
          <div style={{ position: "absolute", left: 20, top: 16, fontFamily: MONO_STACK, fontSize: 14, fontWeight: 900, color: "#C8452D" }}>PDF 财报</div>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ position: "absolute", left: 20, right: 26 - i * 16, top: 50 + i * 24, height: 9, borderRadius: 3, background: "rgba(21,18,14,0.14)" }} />)}
        </div>
        <div style={{ position: "absolute", left: 300, top: 120, width: 70, height: 3, background: YELLOW, opacity: easeOut(demoA) }} />
        <div style={{ position: "absolute", left: 364, top: 104, fontSize: 30, color: YELLOW, opacity: easeOut(demoA) }}>▶</div>
        <div style={{ position: "absolute", left: 410, top: 30, width: 526, height: 186, background: "#FFFFFF", border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 10, padding: 14 }}>
          {[0, 1, 2, 3].map((r) => (
            <div key={r} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              {[0, 1, 2].map((c) => {
                const k2 = clamp01((demoA - 0.2 - (r * 3 + c) * 0.04) * 3);
                return <div key={c} style={{ flex: 1, height: 30, borderRadius: 5, background: r === 0 ? "rgba(200,69,45,0.85)" : `rgba(21,18,14,${0.06 + 0.08 * k2})`, opacity: k2 }} />;
              })}
            </div>
          ))}
          <div style={{ position: "absolute", right: 12, bottom: 8, fontFamily: MONO_STACK, fontSize: 13, color: "rgba(21,18,14,0.45)" }}>xlsx</div>
        </div>
      </div>

      {/* 演示 B：大纲 → PPT */}
      <div style={{ position: "absolute", left: 72, top: 812, width: 936, height: 270, opacity: easeOut(demoB) }}>
        <div style={{ position: "absolute", left: 0, top: 30, width: 260, height: 186, background: CARD, border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 12, boxShadow: "0 18px 50px rgba(21,18,14,0.12)", padding: "16px 20px" }}>
          <div style={{ fontFamily: MONO_STACK, fontSize: 14, fontWeight: 900, color: "#C8452D" }}>大纲</div>
          {["背景", "问题", "方案", "数据"].map((s, i) => <div key={s} style={{ marginTop: 9, fontSize: 19, fontWeight: 700, color: CARD_INK, opacity: clamp01((demoB - i * 0.12) * 2.4) }}>— {s}</div>)}
        </div>
        <div style={{ position: "absolute", left: 284, top: 120, width: 64, height: 3, background: YELLOW, opacity: easeOut(demoB) }} />
        <div style={{ position: "absolute", left: 346, top: 104, fontSize: 30, color: YELLOW, opacity: easeOut(demoB) }}>▶</div>
        <div style={{ position: "absolute", left: 392, top: 30, width: 544, height: 186, background: CARD, border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 10, padding: "16px 20px", boxShadow: "0 20px 60px rgba(21,18,14,0.12)" }}>
          <div style={{ fontFamily: MONO_STACK, fontSize: 13, fontWeight: 900, color: CARD_SUB }}>PPT · 1 / 8</div>
          {[0, 1, 2, 3].map((i) => {
            const k2 = clamp01((demoB - 0.25 - i * 0.1) * 2.6);
            return <div key={i} style={{ position: "absolute", left: 20 + (i % 2) * 254, top: 56 + Math.floor(i / 2) * 58, width: 226, height: 44, borderRadius: 6, background: i === 0 ? "rgba(200,69,45,0.14)" : "rgba(21,18,14,0.06)", border: "1px solid rgba(21,18,14,0.08)", opacity: k2 }} />;
          })}
        </div>
      </div>

      <Take text="数不用重敲，原文件在它手上" t={T(11)} y={1092} />
      <Source text="来源：skills.sh · 2026-12-06 / anthropics/skills" t={p} />
    </AbsoluteFill>
  );
};

export default Scene05;
