// Scene06 · 六工位小工厂：一条水平传送带 + 6 个纸板工位（选题/写稿/打分/配音/分镜/渲染）。
// 三态：① 六个工位空转待命（窗口不亮、片子停在带子左端）→ ② 片子从左往右跑，工位逐个亮灯，
//       打分不过线的那道有虚线「打回」→ ③ 到最后一站盖「过线」朱红印章，进度点全亮。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, mixHex } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { INK, MUTED, PAPER, SHADOW, Stamp, backOut, easeInOut, win, wobbleLine } from "./ui";

const CX = [155, 309, 463, 617, 771, 925]; // 六个工位中心
const LABELS = ["选题", "写稿", "打分", "配音", "分镜", "渲染"];
const BELT_T = 800;
const BELT_B = 900;

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const frameT = win(p, 0.02, 0.12);
  const travel = easeInOut(win(p, 0.1, 0.62));
  const stampT = win(p, 0.6, 0.72);
  const loopT = win(p, 0.32, 0.46);
  const dotsT = win(p, 0.16, 0.3);

  const cardX = 52 + travel * 825;
  const cardCx = cardX + 48;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(156deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      <div style={{ position: "absolute", left: 76, top: 310, opacity: frameT }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>一条片子，六道工序</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>每个技能只干一段活</div>
      </div>

      {/* 工位牌 */}
      {CX.map((cx, i) => {
        const lit = cardCx > cx - 6;
        return (
          <div
            key={`lb-${i}`}
            style={{
              position: "absolute", left: cx - 76, top: 592, width: 152, textAlign: "center",
              opacity: frameT,
              transform: `translateY(${(1 - backOut(Math.min(1, Math.max(0, (frameT - i * 0.03) * 1.6)))) * 16}px)`,
            }}
          >
            <div style={{ fontSize: 27, fontWeight: 900, color: lit ? accent : INK, letterSpacing: 3 }}>
              {LABELS[i]}
            </div>
            <div
              style={{
                fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 2, marginTop: 4,
                color: lit ? accent : MUTED, opacity: 0.9,
              }}
            >
              {String(i + 1).padStart(2, "0")}
            </div>
          </div>
        );
      })}

      {/* 工位小屋 + 传送带 */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: frameT }}>
        {/* 带子底板 */}
        <rect x={64} y={BELT_T} width={952} height={BELT_B - BELT_T} fill="rgba(23,20,16,0.055)" />
        <path
          d={wobbleLine(64, BELT_T, 1016, BELT_T, seed + 3, 2)}
          fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.72}
        />
        <path
          d={wobbleLine(64, BELT_B, 1016, BELT_B, seed + 7, 2)}
          fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.72}
        />
        {/* 滚轮 */}
        {Array.from({ length: 10 }, (_, i) => {
          const x = 116 + i * 88;
          const a = (travel * 6 + i * 0.7) % (Math.PI * 2);
          return (
            <g key={`r-${i}`}>
              <circle cx={x} cy={850} r={15} fill={PAPER} stroke="rgba(23,20,16,0.5)" strokeWidth={2} />
              <line
                x1={x - Math.cos(a) * 10} y1={850 - Math.sin(a) * 10}
                x2={x + Math.cos(a) * 10} y2={850 + Math.sin(a) * 10}
                stroke="rgba(23,20,16,0.42)" strokeWidth={2} strokeLinecap="round"
              />
            </g>
          );
        })}
        {/* 六个纸板工位 */}
        {CX.map((cx, i) => {
          const lit = cardCx > cx - 6;
          return (
            <g key={`hut-${i}`}>
              <path
                d={`M${cx - 48},714 L${cx - 48},800 L${cx + 48},800 L${cx + 48},714 Z`}
                fill={PAPER} stroke="rgba(23,20,16,0.78)" strokeWidth={2.5} strokeLinejoin="round"
              />
              <path
                d={`M${cx - 60},716 L${cx},666 L${cx + 60},716 Z`}
                fill={mixHex(PAPER, c2, 0.3)} stroke="rgba(23,20,16,0.78)" strokeWidth={2.5} strokeLinejoin="round"
              />
              {/* 窗口：亮灯表示这一站干了活 */}
              <rect
                x={cx - 16} y={748} width={32} height={26} rx={4}
                fill={lit ? accent : "rgba(23,20,16,0.08)"}
                stroke={lit ? accent : "rgba(23,20,16,0.4)"}
                strokeWidth={2}
                opacity={lit ? 0.9 : 1}
              />
              {/* 门 */}
              <line x1={cx + 26} y1={800} x2={cx + 26} y2={768} stroke="rgba(23,20,16,0.4)" strokeWidth={2} strokeLinecap="round" />
            </g>
          );
        })}
        {/* 打分的「不过线就打回」虚线 */}
        <path
          d="M520,916 C470,948 380,948 332,916"
          fill="none" stroke={accent} strokeWidth={2.4} strokeLinecap="round"
          strokeDasharray="9 9" opacity={loopT * 0.85}
        />
        <path
          d="M332,916 L344,906 M332,916 L344,926"
          fill="none" stroke={accent} strokeWidth={2.4} strokeLinecap="round" opacity={loopT * 0.85}
        />
      </svg>

      <div
        style={{
          position: "absolute", left: 528, top: 928, fontSize: 19, letterSpacing: 1,
          color: accent, opacity: loopT,
        }}
      >
        不过线 · 打回上一步
      </div>

      {/* 传送带上的片子纸卡 */}
      <div
        style={{
          position: "absolute", left: cardX, top: BELT_T, width: 96, height: 84,
          background: PAPER, borderRadius: 5,
          border: "2.5px solid rgba(23,20,16,0.8)",
          boxShadow: SHADOW,
          opacity: frameT,
          zIndex: 5,
        }}
      >
        <div
          style={{
            position: "absolute", left: 6, top: 4, bottom: 4, width: 8,
            backgroundImage: "repeating-linear-gradient(180deg, rgba(23,20,16,0.4) 0 5px, rgba(0,0,0,0) 5px 12px)",
          }}
        />
        <div
          style={{
            position: "absolute", right: 6, top: 4, bottom: 4, width: 8,
            backgroundImage: "repeating-linear-gradient(180deg, rgba(23,20,16,0.4) 0 5px, rgba(0,0,0,0) 5px 12px)",
          }}
        />
        <svg width={96} height={84} viewBox="0 0 96 84" style={{ position: "absolute", inset: 0 }}>
          <path d="M40,32 L60,42 L40,52 Z" fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <path d={wobbleLine(28, 62, 68, 62, seed + 13, 1.2)} fill="none" stroke="rgba(23,20,16,0.3)" strokeWidth={2} />
        </svg>
      </div>

      {/* 最后一道：过线印章 */}
      <Stamp text="过线" t={stampT} color={accent} size={34} rotate={-10} x={812} y={648} />

      {/* 进度点 */}
      <div style={{ position: "absolute", left: 0, top: 984, width: 1080, opacity: dotsT }}>
        {CX.map((cx, i) => {
          const on = cardCx > cx - 6 ? 1 : 0;
          return (
            <div
              key={`d-${i}`}
              style={{
                position: "absolute", left: cx - 9, top: 0, width: 18, height: 18, borderRadius: 9,
                background: on ? accent : "transparent",
                border: `2.5px solid ${on ? accent : "rgba(23,20,16,0.35)"}`,
                transform: `scale(${on ? 1 : 0.82})`,
                opacity: on ? 1 : 0.75,
              }}
            />
          );
        })}
        <div
          style={{
            position: "absolute", left: 64, top: -4, fontFamily: MONO_STACK,
            fontSize: 20, color: MUTED, letterSpacing: 1,
          }}
        >
          {String(Math.max(1, Math.min(6, Math.round(travel * 6)))).padStart(2, "0")} / 06
        </div>
      </div>

      <div
        style={{
          position: "absolute", left: 0, top: 1046, width: 1080, textAlign: "center",
          fontSize: 25, color: MUTED, letterSpacing: 2, opacity: win(p, 0.4, 0.56),
        }}
      >
        一次只过一个工位，过线才算完
      </div>
    </AbsoluteFill>
  );
};

export default Scene06;
