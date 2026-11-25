// Scene02 · 分屏对比：左=它自己跑流水线，右=人一句一句教AI
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  INK, LINE, MUTED, PAPER, SHADOW, easeOut, win, wobbleLine, wobbleRect,
} from "./ui";

const BOX_LABELS = ["读", "写", "渲"];
const BUBBLES = ["帮我改下标题", "语气再正式一点", "结尾加个例子"];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const dividerT = win(p, 0.06, 0.2);
  const leftChipT = win(p, 0.24, 0.36);
  const rightChipT = win(p, 0.42, 0.54);
  const beltY = 1120;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      {/* 中缝手绘虚线 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path
          d={wobbleLine(540, 400, 540, 1360, seed + 3, 2.5, 16)}
          fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round"
          strokeDasharray="16 14" opacity={dividerT * 0.55}
        />
      </svg>

      {/* 左半：自动流水线 */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 540, height: 1920, opacity: win(p, 0.05, 0.2) }}>
        <div style={{ position: "absolute", left: 60, top: 470, fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 2, opacity: easeOut(leftChipT) }}>
          它自己跑
        </div>
        <svg width={540} height={1920} style={{ position: "absolute", inset: 0 }}>
          <path d={wobbleLine(50, beltY, 490, beltY, seed + 7)} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" opacity={win(p, 0.15, 0.3)} />
          {[60, 62, 64, 66, 68].map((k) => (
            <circle key={k} cx={50 + ((k * 73) % 440)} cy={beltY + 16} r={3} fill={LINE} />
          ))}
        </svg>
        {BOX_LABELS.map((label, i) => {
          const cycle = ((p * 900 + i * 300) % 900) / 900;
          const x = 40 + cycle * 380;
          const edge = Math.min(1, Math.min(cycle, 1 - cycle) * 8);
          return (
            <div
              key={label}
              style={{
                position: "absolute", left: x, top: beltY - 108, width: 92, height: 92,
                opacity: edge * win(p, 0.15, 0.3),
                transform: `rotate(${(rand(seed + i) - 0.5) * 6}deg)`,
              }}
            >
              <svg width={92} height={92} viewBox="0 0 92 92">
                <path d={wobbleRect(8, 8, 76, 76, seed + i * 19 + 4)} fill={PAPER} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, fontWeight: 900, color: i === 2 ? accent : INK }}>
                {label}
              </div>
            </div>
          );
        })}
      </div>

      {/* 右半：一句一句教 */}
      <div style={{ position: "absolute", right: 0, top: 0, width: 540, height: 1920, opacity: win(p, 0.2, 0.35) }}>
        <div style={{ position: "absolute", right: 60, top: 470, fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 2, opacity: easeOut(rightChipT) }}>
          你一句一句教
        </div>
        {BUBBLES.map((text, i) => {
          const t0 = 0.36 + i * 0.16;
          const t = win(p, t0, t0 + 0.14);
          const shown = Math.max(2, Math.floor(text.length * win(p, t0 + 0.04, t0 + 0.3)));
          const caretOn = ((p * 60) % 2) < 1;
          return (
            <div
              key={text}
              style={{
                position: "absolute", right: 62 + (2 - i) * 8, top: 600 + i * 150,
                background: PAPER, borderRadius: "18px 18px 4px 18px", boxShadow: SHADOW,
                border: "1.5px solid rgba(23,20,16,0.1)",
                padding: "16px 22px", opacity: t,
                transform: `translateY(${(1 - easeOut(t)) * 20}px)`,
              }}
            >
              <div style={{ fontSize: 20, color: MUTED, marginBottom: 4 }}>你</div>
              <div style={{ fontSize: 25, fontWeight: 700, color: INK, letterSpacing: 1 }}>
                {text.slice(0, shown)}
                {i === 2 && shown < text.length && caretOn ? (
                  <span style={{ color: accent }}>▏</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
