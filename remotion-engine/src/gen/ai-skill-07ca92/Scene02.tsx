// Scene02 · 纸文件夹打开，一张 SKILL.md 文件卡从夹页里升起。
// 三态：① 合着的文件夹（只露封面）→ ② 封口打开、文件卡升起 → ③ 顶部两行（name / description）
//      被朱红下划线标出，其余正文行灰掉（说明：AI 先读这两行，正文用到才翻开）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, mixHex, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Draw, Glyph, INK, LINE, MUTED, PAPER, SHADOW, easeOut, win, wobbleLine } from "./ui";

// 文件夹与文件卡的骨架尺寸（1080×1920 画布坐标）
const FX = 196; // 文件夹左
const FY = 978; // 夹页上沿
const FW = 688; // 文件夹宽
const FB = 1238; // 文件夹底
const CX = 280; // 文件卡左
const CY = 420; // 文件卡落位后的顶
const CW = 520;
const CH = 580;
const FOLD = 998; // 封口线
const LIFT = 34; // 打开时封口下移量

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const backT = win(p, 0.02, 0.14);
  const open = easeOut(win(p, 0.14, 0.34));
  const rise = easeOut(win(p, 0.26, 0.6));
  const u1 = win(p, 0.55, 0.7);
  const u2 = win(p, 0.6, 0.75);
  const body = win(p, 0.64, 0.88);
  const foot = win(p, 0.8, 0.9);

  const flapY = open * LIFT;
  const wrapH = CH - 2 + LIFT * open; // 卡片的裁剪口跟着封口线走，不会留一道悬空硬边

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(158deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      <div style={{ position: "absolute", left: 76, top: 314, opacity: win(p, 0.02, 0.12) }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>文件夹 + 一份说明书</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>
          说明书叫 <span style={{ fontFamily: MONO_STACK, color: INK }}>SKILL.md</span>
        </div>
      </div>

      {/* 夹页（文件夹背板） */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: backT }}>
        <path
          d={`M${FX},${FY} L${FX + 160},${FY} L${FX + 196},${FY + 34} L${FX + FW},${FY + 34} L${FX + FW},${FB} L${FX},${FB} Z`}
          fill={mixHex(PAPER, c2, 0.34)}
          opacity={0.95}
        />
        <path
          d={[
            wobbleLine(FX, FB, FX, FY, seed + 3),
            wobbleLine(FX, FY, FX + 160, FY, seed + 5),
            wobbleLine(FX + 160, FY, FX + 196, FY + 34, seed + 7),
            wobbleLine(FX + 196, FY + 34, FX + FW, FY + 34, seed + 9),
            wobbleLine(FX + FW, FY + 34, FX + FW, FB, seed + 11),
            wobbleLine(FX + FW, FB, FX, FB, seed + 13),
          ].join(" ")}
          fill="none"
          stroke={INK}
          strokeWidth={3.2}
          strokeLinecap="round"
          opacity={0.82}
        />
        {/* 夹页里的内衬线，暗示“里面有东西” */}
        <path
          d={wobbleLine(FX + 22, FY + 62, FX + FW - 22, FY + 62, seed + 17, 1.6)}
          fill="none"
          stroke={LINE}
          strokeWidth={2}
          opacity={win(p, 0.16, 0.3)}
        />
      </svg>

      {/* 文件卡：从夹页里升起（外层负责裁剪，内层负责位移） */}
      <div
        style={{
          position: "absolute",
          left: CX,
          top: CY,
          width: CW,
          height: wrapH,
          overflow: "hidden",
          zIndex: 3,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: (1 - rise) * (CH - 2),
            width: CW,
            height: CH,
            background: PAPER,
            borderRadius: 12,
            border: "2.5px solid rgba(23,20,16,0.8)",
            boxShadow: SHADOW,
            opacity: Math.min(1, rise * 3 + 0.25),
            transform: `rotate(${(1 - rise) * -2.2}deg)`,
          }}
        >
          <div style={{ position: "absolute", left: 24, top: 20 }}>
            <Glyph kind="file" size={24} color={MUTED} width={2} />
          </div>
          <div
            style={{
              position: "absolute", left: 58, top: 19, fontFamily: MONO_STACK,
              fontSize: 22, color: MUTED, letterSpacing: 1,
            }}
          >
            SKILL.md
          </div>

          <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: "absolute", inset: 0 }}>
            <Draw d={wobbleLine(24, 62, 496, 62, seed + 21, 1.4)} draw={1} color={LINE} width={2} />
            <Draw d={wobbleLine(24, 150, 330, 150, seed + 25, 1.6)} draw={u1} color={accent} width={4.5} />
            <Draw d={wobbleLine(24, 238, 480, 238, seed + 29, 1.6)} draw={u2} color={accent} width={4.5} />
          </svg>

          {/* 第 1 行 frontmatter */}
          <div style={{ position: "absolute", left: 24, top: 82, fontFamily: MONO_STACK, fontSize: 20, color: MUTED }}>
            name
          </div>
          <div style={{ position: "absolute", left: 24, top: 104, fontSize: 34, fontWeight: 900, color: INK, letterSpacing: 1 }}>
            选题卡
          </div>

          {/* 第 2 行 frontmatter */}
          <div style={{ position: "absolute", left: 24, top: 176, fontFamily: MONO_STACK, fontSize: 20, color: MUTED }}>
            description
          </div>
          <div style={{ position: "absolute", left: 24, top: 198, fontSize: 26, color: INK, letterSpacing: 0.5 }}>
            写一条今天能拍的选题
          </div>

          {/* 正文：灰行，只有真要用才读 */}
          {[286, 328, 370, 412, 454, 496].map((y, i) => (
            <div
              key={y}
              style={{
                position: "absolute",
                left: 24,
                top: y,
                height: 10,
                borderRadius: 5,
                width: 180 + rand(seed + i * 9) * 280,
                background: "rgba(23,20,16,0.24)",
                opacity: Math.min(1, Math.max(0, body * 1.9 - i * 0.16)),
              }}
            />
          ))}

          <div
            style={{
              position: "absolute", left: 24, bottom: 26, fontFamily: MONO_STACK,
              fontSize: 19, color: MUTED, letterSpacing: 1, opacity: foot,
            }}
          >
            正文：步骤 + 验收标准
          </div>
        </div>
      </div>

      {/* 封口（前景）：打开时整体下移，露出卡片 */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, zIndex: 5, transform: `translateY(${flapY}px)`, opacity: backT }}
      >
        <path d={`M${FX + 12},${FOLD} L${FX + FW - 12},${FOLD} L${FX + FW + 10},${FB} L${FX - 10},${FB} Z`} fill={PAPER} />
        <path
          d={[
            wobbleLine(FX + 12, FOLD, FX + FW - 12, FOLD, seed + 41),
            wobbleLine(FX + FW - 12, FOLD, FX + FW + 10, FB, seed + 43),
            wobbleLine(FX + FW + 10, FB, FX - 10, FB, seed + 45),
            wobbleLine(FX - 10, FB, FX + 12, FOLD, seed + 47),
          ].join(" ")}
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.8}
        />
        {/* 封口上的折线（手绘一撇，暗示是纸折过来的） */}
        <path
          d={wobbleLine(FX + 40, FOLD + 8, FX + 40, FB - 8, seed + 51, 1.4)}
          fill="none"
          stroke={LINE}
          strokeWidth={2}
        />
      </svg>

      {/* 封口上的说明文字（跟着封口一起移动） */}
      <div
        style={{
          position: "absolute",
          left: FX,
          top: FOLD + 66,
          width: FW,
          textAlign: "center",
          transform: `translateY(${flapY}px)`,
          opacity: win(p, 0.34, 0.46),
          zIndex: 6,
        }}
      >
        <div style={{ fontSize: 27, fontWeight: 900, color: INK, letterSpacing: 2 }}>
          开头两行 = 名字 + 什么时候用
        </div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 21, color: MUTED, marginTop: 10, letterSpacing: 1 }}>
          ai-skill-07ca92 / SKILL.md
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene02;
