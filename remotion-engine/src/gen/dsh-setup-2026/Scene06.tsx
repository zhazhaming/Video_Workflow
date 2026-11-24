// Scene06 · 步骤2 安装：双击安装包 → 下一步 → 进度条 → 完成；命令行画叉
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, StepBadge, INK, LINE, MUTED, PAPER, easeInOut, easeOut, win,
  wobbleCircle, wobbleLine, wobbleRect,
} from "./ui";

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const badgeT = win(p, 0.04, 0.18);
  const boxT = win(p, 0.1, 0.26);
  const rip1 = win(p, 0.28, 0.42);
  const rip2 = win(p, 0.34, 0.48);
  const wizardT = win(p, 0.34, 0.52);
  const progT = easeInOut(win(p, 0.54, 0.78));
  const press = [0.44, 0.5, 0.56].map((t0) => Math.max(0, 1 - Math.abs((p - t0) / 0.035)));
  const doneT = win(p, 0.8, 0.94);
  const termT = win(p, 0.36, 0.5);
  const termX = win(p, 0.5, 0.62);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />
      <StepBadge n={2} label="安装" t={badgeT} accent={accent} />

      {/* 安装包图标 + 双击涟漪 */}
      <div style={{ position: "absolute", left: 120, top: 620 }}>
        <svg width={190} height={200} viewBox="0 0 190 200">
          <path d={wobbleRect(30, 40, 130, 120, seed + 5)} fill={PAPER} stroke={INK} strokeWidth={3.5} strokeLinecap="round" opacity={easeOut(boxT)} />
          <path d={wobbleLine(30, 78, 160, 78, seed + 17)} fill="none" stroke={INK} strokeWidth={3} opacity={easeOut(boxT)} />
          <Draw d="M95 88 L95 132 M78 116 L95 134 L112 116" draw={boxT} color={accent} width={5} />
        </svg>
        <div style={{ position: "absolute", left: 44, top: 176, fontSize: 24, fontWeight: 800, color: MUTED, whiteSpace: "nowrap" }}>dsh 安装包.exe</div>
        {[rip1, rip2].map((t, i) =>
          t > 0 ? (
            <div
              key={i}
              style={{
                position: "absolute", left: 53, top: 48, width: 84, height: 84, borderRadius: 999,
                border: `3.5px solid ${accent}`, opacity: (1 - t) * 0.9, transform: `scale(${0.4 + t * 2.4})`,
              }}
            />
          ) : null,
        )}
        {/* 双击点 */}
        {rip1 > 0 && rip1 < 0.9 ? (
          <div style={{ position: "absolute", left: 88, top: 82, width: 14, height: 14, borderRadius: 8, background: accent, opacity: 1 - rip1 }} />
        ) : null}
      </div>

      {/* 命令行画叉（不用配环境） */}
      <div style={{ position: "absolute", left: 620, top: 470, opacity: easeOut(termT), transform: "rotate(1.8deg)" }}>
        <div style={{ position: "relative", width: 340, height: 190, background: PAPER, borderRadius: 12, boxShadow: "0 14px 30px rgba(23,20,16,0.14)", border: "1.5px solid rgba(23,20,16,0.12)" }}>
          <div style={{ position: "absolute", left: 18, top: 16, fontFamily: MONO_STACK, fontSize: 20, color: MUTED }}>C:\&gt; 配环境…</div>
          <div style={{ position: "absolute", left: 18, top: 52, width: 210, height: 10, borderRadius: 5, background: LINE }} />
          <div style={{ position: "absolute", left: 18, top: 74, width: 160, height: 10, borderRadius: 5, background: LINE }} />
          <svg width={340} height={190} style={{ position: "absolute", inset: 0 }}>
            <Draw d="M60 150 L280 52" draw={termX} color="#B8462C" width={7} />
            <Draw d="M280 150 L60 52" draw={Math.max(0, (termX - 0.5) * 2)} color="#B8462C" width={7} />
          </svg>
          <div style={{ position: "absolute", right: 14, bottom: 10, fontSize: 21, fontWeight: 900, color: "#B8462C" }}>不用命令行</div>
        </div>
      </div>

      {/* 安装向导卡 */}
      <Card x={330} y={800} w={560} h={420} rotate={-0.8} t={wizardT} seed={seed + 29}>
        <div style={{ position: "absolute", left: 32, top: 30, fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 2 }}>DSH 安装向导</div>
        {/* 进度条 */}
        <div style={{ position: "absolute", left: 32, top: 116, width: 496, height: 46 }}>
          <svg width={496} height={46} viewBox="0 0 496 46">
            <path d={wobbleRect(2, 2, 492, 42, seed + 41)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", left: 8, top: 8, height: 30, width: `${476 * progT}px`, borderRadius: 8, background: accent, opacity: 0.85 }} />
          <div style={{ position: "absolute", right: 14, top: 6, fontFamily: MONO_STACK, fontSize: 26, fontWeight: 900, color: INK }}>
            {Math.round(progT * 100)}%
          </div>
        </div>
        {/* 下一步按钮（连按） */}
        <div style={{ position: "absolute", right: 36, top: 200, opacity: win(p, 0.42, 0.52) }}>
          <div
            style={{
              padding: "12px 38px", borderRadius: 999, background: INK, color: "#F4F1E8",
              fontSize: 26, fontWeight: 800, letterSpacing: 3,
              transform: `scale(${1 - Math.max(...press) * 0.08})`,
            }}
          >
            下一步
          </div>
        </div>
        {/* 完成勾 + 印章 */}
        <div style={{ position: "absolute", left: 32, top: 196, opacity: easeOut(doneT) }}>
          <svg width={120} height={110} viewBox="0 0 120 110">
            <path d={wobbleCircle(52, 58, 42, seed + 61)} fill="none" stroke={accent} strokeWidth={4} opacity={easeOut(doneT)} />
            <Draw d="M30 60 L48 78 L82 38" draw={doneT} color={accent} width={7} />
          </svg>
          <div style={{ position: "absolute", left: 118, top: 26, fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 4 }}>
            装好了
          </div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

export default Scene06;
