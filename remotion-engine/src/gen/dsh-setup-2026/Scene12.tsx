// Scene12 · 不止这些活：能力矩阵点亮 + 长期工牌盖章
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, Stamp, INK, MUTED, PAPER, easeOut, win, wobbleCircle,
} from "./ui";

const SKILLS: Array<{ icon: "search" | "terminal" | "doc" | "sheet"; label: string }> = [
  { icon: "search", label: "查资料" },
  { icon: "terminal", label: "跑脚本" },
  { icon: "doc", label: "写文档" },
  { icon: "sheet", label: "做表格" },
];

const Scene12: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const headT = win(p, 0.04, 0.18);
  const badgeT = win(p, 0.7, 0.88);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <div style={{ position: "absolute", left: 76, top: 366, fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 3, opacity: easeOut(headT) }}>
        一次配置，长期打工
      </div>

      {SKILLS.map((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const t = win(p, 0.14 + i * 0.11, 0.3 + i * 0.11);
        const checkT = win(p, 0.24 + i * 0.11, 0.36 + i * 0.11);
        return (
          <Card key={s.label} x={92 + col * 462} y={520 + row * 330} w={420} h={290} rotate={col === 0 ? -1 : 1.2} t={t} seed={seed + i * 17 + 3}>
            <div style={{ position: "absolute", left: 34, top: 56, display: "flex", alignItems: "center", gap: 18 }}>
              <Glyph kind={s.icon} size={72} color={INK} width={2.2} />
              <div>
                <div style={{ fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 2 }}>{s.label}</div>
                <div style={{ fontSize: 21, color: MUTED, marginTop: 4 }}>都能派给它</div>
              </div>
            </div>
            <svg width={64} height={54} viewBox="0 0 64 54" style={{ position: "absolute", right: 22, top: 22 }}>
              <Draw d="M8 30 L24 46 L56 8" draw={checkT} color={accent} width={6} />
            </svg>
          </Card>
        );
      })}

      {/* 长期工牌 */}
      <div style={{ position: "absolute", left: 330, top: 1150, opacity: easeOut(badgeT), transform: `rotate(-2deg) scale(${0.88 + easeOut(badgeT) * 0.12})` }}>
        <div style={{ position: "relative", width: 420, height: 210, background: PAPER, borderRadius: 16, boxShadow: "0 16px 36px rgba(23,20,16,0.16)", border: "1.5px solid rgba(23,20,16,0.12)" }}>
          {/* 挂绳 */}
          <svg width={420} height={60} style={{ position: "absolute", left: 0, top: -50 }}>
            <path d="M150 10 L200 58 M270 10 L220 58" stroke={MUTED} strokeWidth={4} fill="none" strokeLinecap="round" />
          </svg>
          <svg width={90} height={90} viewBox="0 0 90 90" style={{ position: "absolute", left: 24, top: 60 }}>
            <path d={wobbleCircle(45, 45, 34, seed + 61)} fill="none" stroke={accent} strokeWidth={3.5} />
          </svg>
          <div style={{ position: "absolute", left: 130, top: 62, fontSize: 40, fontWeight: 900, color: INK, letterSpacing: 4 }}>长期打工</div>
          <div style={{ position: "absolute", left: 132, top: 122, fontSize: 22, color: MUTED }}>活儿随叫随到</div>
          <Stamp text="AI干活" t={badgeT} x={280} y={120} size={26} rotate={-9} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene12;
