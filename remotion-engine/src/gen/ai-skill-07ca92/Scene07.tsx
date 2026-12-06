// Scene07 · 文件树安装：等宽路径窗口，技能文件夹从左侧拖进 skills 目录。
// 三态：① 文件树只到 skills（空落位槽）→ ② 技能文件夹被拖进来，落位瞬间亮框 → ③ 对勾出现、
//       下方三步（第一步/第二步/第三步）逐个点亮。路径等宽字体，正文落 y<1400。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { CHECK_PATH, Draw, Glyph, INK, MUTED, PAPER, SHADOW, backOut, easeInOut, easeOut, win, wobbleRect } from "./ui";

const WIN = { x: 80, y: 396, w: 920, h: 624 };
const ROW_Y = 486;
const ROW_H = 64;
const SLOT_Y = ROW_Y + 4 * ROW_H; // 742
const CHIP_W = 300;
const CHIP_H = 48;
const CHIP_DX = 272; // 落位后的左边缘

const ROWS = [
  { t: "C:\\", x: 124, depth: 0 },
  { t: "Users\\你\\", x: 160, depth: 1 },
  { t: ".agents\\", x: 196, depth: 2 },
  { t: "skills\\", x: 232, depth: 3 },
];

const STEPS = [
  { n: 1, label: "第一步", detail: "找到 SKILL.md" },
  { n: 2, label: "第二步", detail: "整个文件夹放进 skills" },
  { n: 3, label: "第三步", detail: "回会话，说用哪个" },
];

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const winT = win(p, 0.02, 0.1);
  const treeT = win(p, 0.06, 0.2);
  const drag = easeInOut(win(p, 0.2, 0.52));
  const land = win(p, 0.52, 0.64);
  const chipT = win(p, 0.14, 0.24);
  const stepsT = win(p, 0.6, 0.86);

  const chipX = -330 + drag * (CHIP_DX + 330);
  const chipY = 650 + drag * 96 - 26 * Math.sin(drag * Math.PI);
  const chipRot = (1 - drag) * -4;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(158deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      <div style={{ position: "absolute", left: 76, top: 306, opacity: win(p, 0.02, 0.1) }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>装：拖进去就行</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>不用软件，不用重启</div>
      </div>

      {/* 窗口 */}
      <div
        style={{
          position: "absolute", left: WIN.x, top: WIN.y + (1 - easeOut(winT)) * 30, width: WIN.w, height: WIN.h,
          background: PAPER, borderRadius: 14, boxShadow: SHADOW,
          border: "2.5px solid rgba(23,20,16,0.82)",
          opacity: winT,
        }}
      >
        {/* 标题栏：路径等宽显示 */}
        <div
          style={{
            position: "absolute", left: 0, top: 0, width: WIN.w, height: 66,
            borderBottom: "2.5px solid rgba(23,20,16,0.5)",
            background: "rgba(23,20,16,0.035)",
            borderTopLeftRadius: 12, borderTopRightRadius: 12,
          }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute", left: 24 + i * 30, top: 27, width: 15, height: 15, borderRadius: 8,
                border: "2px solid rgba(23,20,16,0.45)",
              }}
            />
          ))}
          <div
            style={{
              position: "absolute", left: 128, top: 20, fontFamily: MONO_STACK,
              fontSize: 23, color: INK, letterSpacing: 0.5,
            }}
          >
            {"C:\\Users\\你\\.agents\\skills"}
          </div>
        </div>

        {/* 树行 */}
        {ROWS.map((r, i) => (
          <div key={r.t} style={{ position: "absolute", left: r.x, top: ROW_Y + i * ROW_H - WIN.y, opacity: treeT }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Glyph
                kind="folder"
                size={26}
                color={i === 3 ? accent : "rgba(23,20,16,0.6)"}
                width={2.2}
              />
              <span
                style={{
                  fontFamily: MONO_STACK, fontSize: 25,
                  color: i === 3 ? accent : INK,
                  fontWeight: i === 3 ? 900 : 500,
                }}
              >
                {r.t}
              </span>
            </div>
          </div>
        ))}

        {/* 落位槽（skills 下一层） */}
        <div
          style={{
            position: "absolute", left: 192, top: SLOT_Y - WIN.y, width: 336, height: 56,
            borderRadius: 8,
            border: `2px ${land > 0.5 ? "solid" : "dashed"} ${land > 0.5 ? accent : "rgba(23,20,16,0.28)"}`,
            background: land > 0.5 ? "rgba(200,69,45,0.06)" : "transparent",
            opacity: Math.min(1, treeT * 1.3),
          }}
        />
        <div
          style={{
            position: "absolute", left: 210, top: SLOT_Y - WIN.y + 16, fontFamily: MONO_STACK,
            fontSize: 20, color: MUTED, opacity: treeT * (1 - Math.min(1, land * 2.2)),
          }}
        >
          （放这里）
        </div>

        {/* 状态栏 */}
        <div
          style={{
            position: "absolute", left: 0, bottom: 0, width: WIN.w, height: 56,
            borderTop: "2px dashed rgba(23,20,16,0.24)",
            borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
          }}
        >
          <div style={{ position: "absolute", left: 26, top: 17, fontSize: 21, color: MUTED, letterSpacing: 1 }}>
            skills 下面只认一层
          </div>
        </div>
      </div>

      {/* 被拖入的技能文件夹 */}
      <div
        style={{
          position: "absolute", left: chipX, top: chipY, width: CHIP_W, height: CHIP_H,
          background: PAPER, borderRadius: 9,
          border: `2.5px solid ${land > 0.2 ? accent : "rgba(23,20,16,0.78)"}`,
          boxShadow: SHADOW,
          opacity: chipT,
          transform: `rotate(${chipRot}deg) scale(${1 + 0.04 * land})`,
          zIndex: 8,
        }}
      >
        <div style={{ position: "absolute", left: 12, top: 11 }}>
          <Glyph kind="folder" size={26} color={accent} width={2.2} />
        </div>
        <div
          style={{
            position: "absolute", left: 48, top: 12, fontFamily: MONO_STACK,
            fontSize: 21, color: INK, letterSpacing: 0.5,
          }}
        >
          ai-skill-07ca92
        </div>
      </div>

      {/* 落位对勾 + 亮框 */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, zIndex: 9 }}
      >
        <g opacity={land}>
          <Draw d={wobbleRect(268, SLOT_Y, 344, 60, seed + 11, 2)} draw={land} color={accent} width={3.5} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 632, top: SLOT_Y - 6, opacity: land, zIndex: 10 }}>
        <svg width={54} height={54} viewBox="0 0 50 50">
          <Draw d={CHECK_PATH} draw={land} color={accent} width={4} />
        </svg>
      </div>
      <div
        style={{
          position: "absolute", left: 690, top: SLOT_Y + 8, fontSize: 24, fontWeight: 900,
          color: accent, letterSpacing: 3, opacity: land, zIndex: 10,
        }}
      >
        已就位
      </div>

      {/* 下方三步 */}
      {STEPS.map((s, i) => {
        const t = Math.min(1, Math.max(0, (stepsT - i * 0.24) * 2.4));
        const y = 1076 + i * 92;
        return (
          <div key={s.n} style={{ position: "absolute", left: 0, top: y, width: 1080, opacity: t }}>
            <div
              style={{
                position: "absolute", left: 128, top: 0, width: 56, height: 56, borderRadius: 28,
                border: `3px solid ${accent}`,
                color: accent, fontSize: 27, fontWeight: 900, lineHeight: "50px", textAlign: "center",
                transform: `scale(${0.6 + 0.4 * backOut(t)})`,
              }}
            >
              {s.n}
            </div>
            <div
              style={{
                position: "absolute", left: 204, top: 8, fontSize: 28, fontWeight: 900,
                color: INK, letterSpacing: 2,
                transform: `translateX(${(1 - easeOut(t)) * 22}px)`,
              }}
            >
              {s.label}
            </div>
            <div
              style={{
                position: "absolute", left: 330, top: 12, fontSize: 24, color: MUTED, letterSpacing: 1,
                transform: `translateX(${(1 - easeOut(t)) * 22}px)`,
              }}
            >
              {s.detail}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export default Scene07;
