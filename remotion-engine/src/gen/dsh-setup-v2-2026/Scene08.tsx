// Scene08 · Key 这样领：开放平台注册 → 创建 → 复制 → 粘贴回 DSH 保存
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import {
  Card, Draw, Glyph, INK, MUTED, PAPER, easeInOut, easeOut, win, wobbleLine, wobbleRect,
} from "./ui";

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const leftT = win(p, 0.06, 0.26);
  const regT = win(p, 0.3, 0.42);
  const btnT = win(p, 0.4, 0.5);
  const pressT = win(p, 0.5, 0.56);
  const stripT = easeInOut(win(p, 0.54, 0.7));
  const copyT = win(p, 0.68, 0.76);
  const flyT = win(p, 0.72, 0.88);
  const pasteT = win(p, 0.84, 0.94);
  const rightT = win(p, 0.3, 0.5);

  const fx = 300 + easeInOut(flyT) * 420;
  const fy = 800 - Math.sin(easeInOut(flyT) * Math.PI) * 130 - easeInOut(flyT) * 60;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <Watermark text="ai干活 · 小白教程" light />

      <div style={{ position: "absolute", left: 76, top: 356, fontSize: 36, fontWeight: 900, color: INK, letterSpacing: 3, opacity: win(p, 0.04, 0.18) }}>
        没有账号？先去开放平台
      </div>

      {/* 左卡：开放平台 */}
      <Card x={84} y={500} w={470} h={580} rotate={-1.2} t={leftT} seed={seed + 5}>
        <div style={{ position: "absolute", left: 28, top: 26, fontSize: 29, fontWeight: 900, color: INK, letterSpacing: 2 }}>开放平台</div>
        <div style={{ fontFamily: MONO_STACK, position: "absolute", left: 28, top: 70, fontSize: 20, color: MUTED }}>platform.deepseek.com</div>

        <div style={{ position: "absolute", left: 28, top: 140, display: "flex", alignItems: "center", gap: 12, opacity: easeOut(regT) }}>
          <Glyph kind="user" size={34} color={INK} />
          <span style={{ fontSize: 26, fontWeight: 800, color: INK }}>注册账号</span>
          <svg width={44} height={36} viewBox="0 0 44 36">
            <Draw d="M6 20 L17 30 L38 8" draw={regT} color={accent} width={5} />
          </svg>
        </div>

        <div style={{ position: "absolute", left: 28, top: 226, opacity: easeOut(btnT), transform: `scale(${1 - easeOut(pressT) * 0.06})`, transformOrigin: "left center" }}>
          <div style={{ padding: "12px 26px", borderRadius: 999, background: accent, color: "#FFF8EE", fontSize: 25, fontWeight: 900, letterSpacing: 2, boxShadow: "0 10px 22px rgba(200,69,45,0.3)" }}>
            创建 API Key
          </div>
        </div>

        {/* Key 长条 */}
        <div style={{ position: "absolute", left: 28, top: 330, width: 414, height: 72 }}>
          <svg width={414} height={72} viewBox="0 0 414 72">
            <path d={wobbleRect(2, 2, 410, 68, seed + 17)} fill="none" stroke={INK} strokeWidth={2.5} />
          </svg>
          <div style={{ position: "absolute", left: 20, top: 20, fontFamily: MONO_STACK, fontSize: 26, fontWeight: 700, color: INK, overflow: "hidden", whiteSpace: "nowrap", width: `${370 * stripT}px` }}>
            sk-••••••••••••••••
          </div>
        </div>

        <div style={{ position: "absolute", left: 28, top: 448, display: "flex", alignItems: "center", gap: 12, opacity: easeOut(copyT) }}>
          <Glyph kind="copy" size={32} color={accent} />
          <span style={{ fontSize: 24, fontWeight: 800, color: accent }}>复制 Key</span>
        </div>
      </Card>

      {/* 右卡：粘贴回来 */}
      <Card x={590} y={540} w={400} h={460} rotate={1.4} t={rightT} seed={seed + 29}>
        <div style={{ position: "absolute", left: 26, top: 24, fontSize: 27, fontWeight: 900, color: INK, letterSpacing: 2 }}>粘贴回 DSH</div>
        <div style={{ position: "absolute", left: 26, top: 96, width: 348, height: 64 }}>
          <svg width={348} height={64} viewBox="0 0 348 64">
            <path d={wobbleRect(2, 2, 344, 60, seed + 33)} fill="none" stroke={INK} strokeWidth={2.5} />
          </svg>
          <div style={{ position: "absolute", left: 16, top: 16, display: "flex", gap: 7 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: INK, opacity: win(p, 0.84 + i * 0.008, 0.88 + i * 0.008) * 0.75 }} />
            ))}
          </div>
        </div>
        <div style={{ position: "absolute", left: 26, top: 210, opacity: easeOut(pasteT), display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ padding: "10px 26px", borderRadius: 999, background: INK, color: "#F4F1E8", fontSize: 24, fontWeight: 800, letterSpacing: 3 }}>保存</div>
          <svg width={44} height={36} viewBox="0 0 44 36">
            <Draw d="M6 20 L17 30 L38 8" draw={pasteT} color={accent} width={5} />
          </svg>
        </div>
        <div style={{ position: "absolute", left: 26, top: 320, fontSize: 22, color: MUTED, opacity: pasteT }}>
          回到设置页粘贴，保存生效
        </div>
      </Card>

      {/* 飞行动线（虚线 + 复制图标） */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <Draw d="M330 830 C 470 700, 560 660, 700 700" draw={flyT} color={MUTED} width={2.5} />
      </svg>
      <div style={{ position: "absolute", left: fx - 20, top: fy - 20, opacity: flyT > 0 && flyT < 1 ? 1 : 0 }}>
        <Glyph kind="copy" size={40} color={accent} />
      </div>
    </AbsoluteFill>
  );
};

export default Scene08;
