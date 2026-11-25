// Scene07 · 步骤3 配钥匙：设置页双入口（登录账号 / 填 API Key），钥匙插进锁孔
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, StepBadge, INK, MUTED, PAPER, easeOut, win, wobbleCircle, wobbleLine, wobbleRect,
} from "./ui";

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const badgeT = win(p, 0.04, 0.18);
  const cardT = win(p, 0.08, 0.28);
  const optAT = win(p, 0.32, 0.44);
  const optBT = win(p, 0.4, 0.52);
  const keyT = win(p, 0.52, 0.72);
  const lockT = win(p, 0.7, 0.84);
  const keyX = 120 + easeOut(keyT) * 400;
  const keyY = 700 + Math.sin(easeOut(keyT) * Math.PI) * -70;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />
      <StepBadge n={3} label="配上钥匙" t={badgeT} accent={accent} />

      <Card x={84} y={560} w={680} h={620} rotate={-1} t={cardT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 32, top: 28, display: "flex", alignItems: "center", gap: 12 }}>
          <Glyph kind="gear" size={30} color={MUTED} />
          <span style={{ fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 2 }}>设置 · 模型接入</span>
        </div>

        {/* 入口① 登录账号 */}
        <div style={{ position: "absolute", left: 32, top: 120, width: 616, opacity: easeOut(optAT), transform: `translateY(${(1 - easeOut(optAT)) * 18}px)` }}>
          <div style={{ background: PAPER, border: "2px solid rgba(23,20,16,0.2)", borderRadius: 14, padding: "20px 24px", display: "flex", alignItems: "center", gap: 16 }}>
            <Glyph kind="user" size={40} color={INK} />
            <div>
              <div style={{ fontSize: 28, fontWeight: 900, color: INK }}>① 登录 DeepSeek 账号</div>
              <div style={{ fontSize: 21, color: MUTED, marginTop: 2 }}>有账号的，最省事</div>
            </div>
          </div>
        </div>

        {/* 入口② 填 API Key（锁孔卡） */}
        <div style={{ position: "absolute", left: 32, top: 268, width: 616, opacity: easeOut(optBT), transform: `translateY(${(1 - easeOut(optBT)) * 18}px)` }}>
          <div
            style={{
              background: PAPER, borderRadius: 14, padding: "20px 24px", display: "flex", alignItems: "center", gap: 16,
              border: `2.5px solid ${lockT > 0.5 ? accent : "rgba(23,20,16,0.2)"}`,
              boxShadow: lockT > 0.5 ? "0 10px 26px rgba(200,69,45,0.18)" : "none",
            }}
          >
            <svg width={64} height={64} viewBox="0 0 64 64">
              <path d={wobbleCircle(32, 32, 24, seed + 13)} fill="none" stroke={lockT > 0.5 ? accent : INK} strokeWidth={3} />
              <circle cx={32} cy={30} r={7} fill="none" stroke={lockT > 0.5 ? accent : INK} strokeWidth={3} />
              <Draw d="M32 37 L32 46" draw={lockT} color={lockT > 0.5 ? accent : INK} width={3} />
            </svg>
            <div>
              <div style={{ fontSize: 28, fontWeight: 900, color: INK }}>② 填 API Key</div>
              <div style={{ fontFamily: MONO_STACK, fontSize: 21, color: MUTED, marginTop: 2 }}>
                sk-••••••••••••••••
              </div>
            </div>
          </div>
        </div>

        {/* 底部提示 */}
        <div style={{ position: "absolute", left: 32, top: 430, fontSize: 23, color: MUTED, letterSpacing: 1, opacity: win(p, 0.8, 0.92) }}>
          打开跟着引导走，两条路都行
        </div>
      </Card>

      {/* 飞行的钥匙 */}
      <div style={{ position: "absolute", left: keyX, top: keyY, transform: `rotate(${Math.sin(p * 9) * 6}deg)`, opacity: keyT > 0 && keyT < 1 ? 1 : keyT >= 1 ? 0.0 : 0 }}>
        <Glyph kind="key" size={96} color={accent} width={2.6} />
      </div>
      {/* 钥匙轨迹虚线 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.5 }}>
        <Draw d="M170 720 C 320 600, 460 600, 560 716" draw={keyT} color={MUTED} width={2.5} />
      </svg>
    </AbsoluteFill>
  );
};

export default Scene07;
