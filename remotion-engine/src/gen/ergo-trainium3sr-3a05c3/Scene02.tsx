// gen:ergo-trainium3sr-3a05c3:02 —— token 流：数据像流水线一样成片流过，1 秒一屏的量级。
// 对应 s01_2「这能帮你省下等待：每秒 2200 个 token」。
// 只做图形：方块阵列 + 扫描线 + 一个计数；不写字幕里已有的句子。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, clamp, mixHex, rand } from "../../dv/atmosphere";

const INK = "#1B1B22";
const LEFT = 185;
const WIDTH = 710;
const CHIP = 64;
const GAP = 16;
const COLS = 9;
const LANES = [600, 688, 776, 864];

const easeOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
};
const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, speed, seed }) => {
  const q = clamp(p * clamp(speed, 0.5, 2), 0, 1);
  const intro = easeOut(q / 0.18); // 阵列亮起
  const shown = Math.round(2200 * easeOut((q - 0.25) / 0.5)); // 一秒钟吐出来的量
  // 扫描线：让任意一帧都是“正在流”，而不是一张静态网格
  const sweepX = LEFT + ((q * 1.7) % 1) * (WIDTH - 90);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK }}>
      {/* 三条泳道底：让方块有“流水线”的载体 */}
      {LANES.map((y) => (
        <div
          key={y}
          style={{
            position: "absolute",
            left: LEFT,
            top: y - 12,
            width: WIDTH,
            height: CHIP + 24,
            borderRadius: 18,
            background: `${INK}07`,
            border: `1px solid ${INK}12`,
            opacity: intro,
          }}
        />
      ))}

      {/* token 方块：亮度按 (q, 下标) 确定性脉动，读起来就是“在流” */}
      {LANES.map((y, lane) =>
        Array.from({ length: COLS }, (_, i) => {
          const r = rand(seed + lane * 101 + i * 13);
          const warm = r > 0.74;
          const phase = q * 9 + i * 0.62 + lane * 1.35;
          const lit = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(phase * Math.PI));
          return (
            <div
              key={`${lane}-${i}`}
              style={{
                position: "absolute",
                left: LEFT + i * (CHIP + GAP),
                top: y,
                width: CHIP,
                height: CHIP,
                borderRadius: 14,
                background: warm
                  ? `linear-gradient(160deg, ${mixHex(accent, "#ffffff", 0.2)}, ${accent})`
                  : `linear-gradient(160deg, ${INK}E0, ${INK}A6)`,
                opacity: intro * (0.34 + 0.66 * lit),
                transform: `translateY(${(1 - lit) * 6}px) scale(${0.94 + 0.06 * lit})`,
                boxShadow: warm ? `0 8px 18px ${accent}40` : `0 6px 14px ${INK}1F`,
              }}
            />
          );
        }),
      )}

      {/* 扫描线：一束竖光扫过整条流水线 */}
      <div
        style={{
          position: "absolute",
          left: sweepX,
          top: LANES[0] - 26,
          width: 90,
          height: LANES[LANES.length - 1] + CHIP - LANES[0] + 52,
          background: `linear-gradient(90deg, transparent, ${accent}33, transparent)`,
          opacity: 0.9 * intro,
          filter: "blur(1px)",
        }}
      />

      {/* 1 秒的括号 + 这一秒吐出了多少 */}
      <div style={{ position: "absolute", left: LEFT, top: 985, width: WIDTH, borderTop: `1.5px solid ${INK}4D`, opacity: intro }} />
      <div style={{ position: "absolute", left: LEFT, top: 977, height: 16, borderLeft: `1.5px solid ${INK}4D`, opacity: intro }} />
      <div style={{ position: "absolute", left: LEFT + WIDTH, top: 977, height: 16, borderLeft: `1.5px solid ${INK}4D`, opacity: intro }} />
      <div style={{ position: "absolute", left: LEFT, top: 1000, fontSize: 26, fontWeight: 900, letterSpacing: 4, color: `${INK}73` }}>
        1 秒
      </div>
      <div
        style={{
          position: "absolute",
          left: LEFT + 92,
          right: 1080 - (LEFT + WIDTH),
          top: 990,
          textAlign: "right",
          fontFamily: MONO_STACK,
          fontSize: 36,
          fontWeight: 900,
          color: accent,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        ≈ {fmt(shown)} token
      </div>

      {/* 左上标题：说明这屏在量什么 */}
      <div style={{ position: "absolute", left: LEFT, top: 372, fontSize: 22, fontWeight: 900, letterSpacing: 6, color: `${INK}73` }}>
        TOKEN 流水线
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
