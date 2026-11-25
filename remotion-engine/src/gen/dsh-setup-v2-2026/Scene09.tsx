// Scene09 · 步骤4 一句话派活：消息气泡 → 任务卡逐张翻成完成，状态灯转绿
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, StepBadge, INK, MUTED, PAPER, easeOut, win, wobbleCircle, wobbleRect,
} from "./ui";

const TASKS = ["读文件", "跑软件", "交活"];

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const badgeT = win(p, 0.04, 0.18);
  const inputT = win(p, 0.08, 0.24);
  const typed = Math.floor(9 * win(p, 0.14, 0.32));
  const chipT = win(p, 0.86, 0.97);
  const lightT = win(p, 0.78, 0.92);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />
      <StepBadge n={4} label="一句话派活" t={badgeT} accent={accent} />

      {/* 任务卡板 */}
      {TASKS.map((label, i) => {
        const cardT = win(p, 0.3 + i * 0.05, 0.44 + i * 0.05);
        const running = win(p, 0.44 + i * 0.13, 0.56 + i * 0.13);
        const done = win(p, 0.6 + i * 0.13, 0.72 + i * 0.13);
        const state = done > 0 ? "done" : running > 0 ? "run" : "todo";
        return (
          <Card key={label} x={110 + i * 300} y={560} w={260} h={330} rotate={(i - 1) * 1.4} t={cardT} seed={seed + i * 13 + 3}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 34, display: "flex", justifyContent: "center" }}>
              <div style={{ opacity: state === "done" ? 0.35 : 1 }}>
                <Glyph kind={i === 0 ? "doc" : i === 1 ? "gear" : "box"} size={78} color={state === "done" ? MUTED : INK} />
              </div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 140, textAlign: "center", fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 2 }}>
              {label}
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 216, display: "flex", justifyContent: "center" }}>
              {state === "todo" ? (
                <span style={{ fontSize: 23, fontWeight: 800, color: MUTED, border: "2px solid rgba(23,20,16,0.2)", borderRadius: 999, padding: "5px 16px" }}>待办</span>
              ) : null}
              {state === "run" ? (
                <span style={{ fontSize: 23, fontWeight: 800, color: "#B07A18", border: "2px solid #B07A18", borderRadius: 999, padding: "5px 16px" }}>进行中…</span>
              ) : null}
              {state === "done" ? (
                <svg width={64} height={54} viewBox="0 0 64 54">
                  <Draw d="M8 30 L24 46 L56 8" draw={done} color={accent} width={6} />
                </svg>
              ) : null}
            </div>
          </Card>
        );
      })}

      {/* 状态灯 */}
      <div style={{ position: "absolute", right: 96, top: 430, display: "flex", gap: 12, opacity: inputT }}>
        {[0, 1, 2].map((i) => {
          const on = win(p, lightT + i * 0.04, lightT + 0.08 + i * 0.04) > 0.5;
          return <div key={i} style={{ width: 20, height: 20, borderRadius: 11, background: on ? "#2E7D4F" : "rgba(23,20,16,0.14)" }} />;
        })}
      </div>

      {/* 消息输入条 */}
      <div style={{ position: "absolute", left: 110, top: 1120, width: 860, height: 120, opacity: easeOut(inputT) }}>
        <svg width={860} height={120} viewBox="0 0 860 120">
          <path d={wobbleRect(3, 3, 854, 114, seed + 7)} fill={PAPER} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </svg>
        <div style={{ position: "absolute", left: 34, top: 38, fontSize: 30, fontWeight: 700, color: INK, letterSpacing: 1 }}>
          {("帮我把报表补上同比").slice(0, typed)}
          {typed < 9 && ((p * 60) % 2 < 1) ? <span style={{ color: accent }}>▏</span> : null}
        </div>
        <div style={{ position: "absolute", right: 22, top: 30, width: 62, height: 62, borderRadius: 999, background: accent, display: "flex", alignItems: "center", justifyContent: "center", opacity: win(p, 0.32, 0.4), transform: `scale(${0.7 + win(p, 0.32, 0.4) * 0.3})` }}>
          <span style={{ color: "#FFF8EE", fontSize: 30, fontWeight: 900 }}>➤</span>
        </div>
      </div>

      <div
        style={{
          position: "absolute", left: 300, top: 1300, padding: "10px 28px",
          background: PAPER, border: `2.5px solid ${accent}`, borderRadius: 999,
          fontSize: 28, fontWeight: 900, color: accent, letterSpacing: 3,
          opacity: easeOut(chipT), transform: `rotate(-1deg) scale(${0.9 + easeOut(chipT) * 0.1})`,
          boxShadow: "0 10px 24px rgba(23,20,16,0.12)",
        }}
      >
        你只管验收
      </div>
    </AbsoluteFill>
  );
};

export default Scene09;
