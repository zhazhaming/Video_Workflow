// Scene02 · 42 个搜索引擎标签从四周飞入排成网格，再一起向中下方聚成一团，中间长出一个搜索框。
// 三态：① 计数 0→42，标签逐个落位 → ② 网格向搜索框聚拢（不全消失，围成一团）→ ③ 框里输入、下方出三条结果。
// 确定性：网格坐标与落位顺序都是公式；随机只用 rand(seed+k) 决定飞入方向与抖动。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Glyph, INK, MUTED, PAPER, SHADOW, easeOut, win, wobbleRect } from "./ui";

const ENGINES = [
  "bing", "ddg", "ddg-lite", "searxng", "degoog", "anysearch",
  "exa", "tavily", "keenable", "firecrawl", "parallel", "brave",
  "zhipu", "perplexity", "serpbase", "serper", "serply", "outcrawl",
  "google", "agy", "deepseek", "you", "baidu", "kimi",
  "aliyun", "doubao", "tinyfish", "jina", "zhihu", "metaso",
  "yandex", "yuanbao", "specstream", "openai", "gemini", "claude",
  "sogou", "360", "wechat", "toutiao", "baidu-html", "so360",
];
const N = ENGINES.length;
const COLS = 6;
const CW = 96;
const CH = 58;
const GX = 104;
const GY = 66;
const X0 = 176;
const Y0 = 462;
const BAR_CX = 540;
const BAR_CY = 1058;

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headT = win(p, 0, 0.08);
  const gather = win(p, 0.48, 0.7);
  const barT = win(p, 0.54, 0.74);
  const rowsT = win(p, 0.78, 0.94);
  const typed = win(p, 0.66, 0.84);
  const gm = easeOut(gather) * 0.84;
  let lit = 0;
  for (let i = 0; i < N; i++) {
    const a = 0.02 + i * 0.007;
    if (win(p, a, a + 0.1) > 0.55) lit++;
  }
  const caret = Math.floor(p * 30) % 2 === 0;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 搜索" light />

      <div style={{ position: "absolute", left: 76, top: 300, opacity: headT }}>
        <div style={{ fontSize: 28, letterSpacing: 5, color: MUTED }}>一个插件</div>
        <div style={{ fontSize: 52, fontWeight: 900, color: INK, marginTop: 8, letterSpacing: 2 }}>接进 42 个引擎</div>
      </div>
      <div style={{ position: "absolute", right: 86, top: 292, textAlign: "right", opacity: headT }}>
        <div style={{ fontSize: 22, letterSpacing: 4, color: MUTED }}>引擎</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 108, fontWeight: 900, lineHeight: 1, color: lit >= N ? accent : INK }}>{lit}</div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 22, color: MUTED }}>/ {N}</div>
      </div>

      {/* 42 个引擎标签 */}
      {ENGINES.map((name, i) => {
        const a = 0.02 + i * 0.007;
        const t = win(p, a, a + 0.1);
        if (t <= 0) return null;
        const e = easeOut(t);
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const bx = X0 + col * GX;
        const by = Y0 + row * GY;
        const dir = rand(seed + i * 17) > 0.5 ? 1 : -1;
        const flyX = (1 - e) * dir * (480 + rand(seed + i * 5) * 560);
        const flyY = (1 - e) * (rand(seed + i * 3) - 0.5) * 300;
        const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
        const tx = BAR_CX + Math.cos(ang) * 466;
        const ty = BAR_CY + Math.sin(ang) * 246;
        const dx = (tx - (bx + CW / 2)) * gm;
        const dy = (ty - (by + CH / 2)) * gm;
        const sc = 1 - 0.38 * gm;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left: bx + flyX + dx,
              top: by + flyY + dy,
              width: CW,
              height: CH,
              opacity: e * (1 - gm * 0.1),
              transform: `scale(${sc}) rotate(${(1 - e) * dir * 7}deg)`,
              background: PAPER,
              borderRadius: 12,
              boxShadow: "0 8px 20px rgba(23,20,16,0.10)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: MONO_STACK,
              fontSize: name.length > 9 ? 17 : name.length > 6 ? 19 : 22,
              fontWeight: 800,
              color: INK,
              letterSpacing: 0.4,
            }}
          >
            {name}
          </div>
        );
      })}

      {/* 搜索框 */}
      {barT > 0 && (
        <div style={{ position: "absolute", left: 162, top: 998, width: 756 * (0.45 + 0.55 * easeOut(barT)), height: 120, opacity: easeOut(barT), background: PAPER, borderRadius: 20, boxShadow: SHADOW, zIndex: 3 }}>
          <svg width="100%" height="100%" viewBox="0 0 756 120" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
            <path d={wobbleRect(6, 6, 744, 108, seed + 41)} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" opacity={0.9} />
          </svg>
          <div style={{ position: "absolute", left: 30, top: 36 }}>
            <Glyph kind="search" size={48} color={accent} />
          </div>
          <div style={{ position: "absolute", left: 94, top: 38, fontSize: 38, fontWeight: 800, color: INK, letterSpacing: 2 }}>
            竞品 资料
            {typed > 0.3 && <span style={{ color: accent, opacity: caret ? 1 : 0 }}>|</span>}
          </div>
        </div>
      )}

      {/* 结果行 */}
      {rowsT > 0 &&
        [0, 1, 2].map((k) => {
          const t = win(p, 0.8 + k * 0.045, 0.88 + k * 0.045);
          return (
            <div key={k} style={{ position: "absolute", left: 180 + k * 12, top: 1156 + k * 58, width: 720 - k * 60, height: 14, borderRadius: 7, background: k === 0 ? "rgba(200,69,45,0.30)" : "rgba(23,20,16,0.13)", opacity: easeOut(t), transform: `translateY(${(1 - easeOut(t)) * 14}px)` }} />
          );
        })}

      <div style={{ position: "absolute", left: 180, top: 1330, opacity: win(p, 0.86, 0.96), fontSize: 28, fontWeight: 800, color: MUTED, letterSpacing: 2 }}>
        一次搜完，原文自己抓回来
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
