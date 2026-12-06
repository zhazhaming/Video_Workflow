// Scene01 · 31 张技能卡从两侧飞入，堆成一面墙；左侧另有一小片手机 App 图标墙（9 格）作对比。
// 三态：① 空墙 + 手机 9 格（0 张）→ ② 纸片两侧涌入，右上角数字 0→31 → ③ 全部落位，最后一张高亮 SKILL.md。
// 卡数固定 31，位置用 (i % 5, floor(i / 5)) 的确定性公式，第 31 张单独落在末行中间；无随机位置。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Glyph, INK, MUTED, PAPER, SHADOW, easeOut, win } from "./ui";

const N = 31;
const WX = 392; // 墙左上角
const WY = 470;
const CW = 110; // 单元格
const CH = 88;
const PW = 96; // 纸片
const PH = 74;

type Slot = { x: number; y: number; fromLeft: boolean };

/** 确定性落位：前 30 张 5 列 6 行，第 31 张落在末行中间。 */
const SLOTS: Slot[] = Array.from({ length: N }, (_, i) => {
  const last = i === N - 1;
  const col = last ? 2 : i % 5;
  const row = last ? 6 : Math.floor(i / 5);
  return {
    x: WX + col * CW + (CW - PW) / 2,
    y: WY + row * CH + (CH - PH) / 2,
    fromLeft: i % 2 === 0,
  };
});

const APPS = ["chat", "film", "sheet", "gear", "doc", "search", "alarm", "slides", "box"] as const;

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const wallT = win(p, 0, 0.08);
  const appT = win(p, 0.03, 0.14);
  const dim = win(p, 0.68, 0.78);
  const hi = win(p, 0.7, 0.8);
  const tagT = win(p, 0.74, 0.86);

  // 数字跟着“落位”走：判定每张卡是否已基本到位
  let count = 0;
  for (let i = 0; i < N; i++) {
    const a = 0.02 + i * 0.0085;
    if (win(p, a, a + 0.075) > 0.55) count++;
  }
  const full = count >= N;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      {/* 左：标题 */}
      <div style={{ position: "absolute", left: 76, top: 318, opacity: win(p, 0.02, 0.12) }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>技能 = 一张张小纸片</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>每张写着一件会干的活</div>
      </div>

      {/* 右：计数 0 → 31（等宽字体） */}
      <div
        style={{
          position: "absolute", right: 76, top: 292, textAlign: "right",
          opacity: win(p, 0.02, 0.1),
        }}
      >
        <div style={{ fontSize: 20, color: MUTED, letterSpacing: 5 }}>技能卡</div>
        <div
          style={{
            fontFamily: MONO_STACK,
            fontSize: 104,
            fontWeight: 900,
            lineHeight: 1.02,
            letterSpacing: 1,
            color: full ? accent : INK,
          }}
        >
          {count}
        </div>
        <div
          style={{
            height: 5, borderRadius: 3, background: accent, marginLeft: "auto", marginTop: 4,
            width: 92 + (count / N) * 46, opacity: 0.85,
          }}
        />
        <div style={{ fontSize: 20, color: MUTED, marginTop: 8, fontFamily: MONO_STACK }}>/ {N}</div>
      </div>

      {/* 墙的底衬 */}
      <div
        style={{
          position: "absolute", left: 366, top: 452, width: 580, height: 656,
          borderRadius: 20,
          background: "rgba(255,252,244,0.34)",
          border: "2px dashed rgba(23,20,16,0.14)",
          opacity: wallT,
        }}
      />

      {/* 31 张纸片：两侧飞入 */}
      {SLOTS.map((s, i) => {
        const a = 0.02 + i * 0.0085;
        const t = win(p, a, a + 0.075);
        if (t <= 0) return null;
        const e = easeOut(t);
        const last = i === N - 1;
        const jitter = (rand(seed + i * 7) - 0.5) * 3.5;
        const dx = (1 - e) * (s.fromLeft ? -660 : 660);
        const dy = (1 - e) * -24;
        const rot = (1 - e) * (s.fromLeft ? -9 : 9) + jitter * 0.5;
        const isHi = last && hi > 0;
        const scale = 0.84 + 0.16 * e + (isHi ? 0.12 * hi : 0);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: s.x,
              top: s.y,
              width: PW,
              height: PH,
              borderRadius: 7,
              background: PAPER,
              border: isHi ? `3px solid ${accent}` : "2px solid rgba(23,20,16,0.18)",
              boxShadow: isHi ? SHADOW : "0 6px 14px rgba(23,20,16,0.10)",
              opacity: Math.min(1, t * 2.6) * (1 - 0.42 * dim),
              transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${scale})`,
              zIndex: last ? 6 : 2,
            }}
          >
            <div
              style={{
                position: "absolute", inset: 9,
                backgroundImage: `repeating-linear-gradient(180deg, rgba(23,20,16,0.17) 0 3px, rgba(0,0,0,0) 3px 11px)`,
                opacity: 0.9,
              }}
            />
            {last ? (
              <div
                style={{
                  position: "absolute", left: 0, right: 0, top: 26, textAlign: "center",
                  fontFamily: MONO_STACK, fontSize: 15, fontWeight: 700, color: accent,
                  letterSpacing: 0.5, opacity: hi,
                }}
              >
                SKILL.md
              </div>
            ) : null}
          </div>
        );
      })}

      {/* 左下：手机 App 图标墙（9 格）作对比 */}
      <div style={{ position: "absolute", left: 96, top: 560, opacity: appT }}>
        <div
          style={{
            width: 228, height: 392, borderRadius: 28, background: PAPER,
            border: "3px solid rgba(23,20,16,0.78)", position: "relative",
            transform: `translateY(${(1 - easeOut(appT)) * 26}px)`,
          }}
        >
          <div
            style={{
              position: "absolute", left: 82, top: 12, width: 64, height: 9,
              borderRadius: 5, background: "rgba(23,20,16,0.5)",
            }}
          />
          <div
            style={{
              position: "absolute", left: 16, top: 100, display: "grid",
              gridTemplateColumns: "56px 56px 56px", gap: 14,
            }}
          >
            {APPS.map((k, i) => (
              <div
                key={k}
                style={{
                  width: 56, height: 56, borderRadius: 13,
                  background: "rgba(255,252,244,0.95)",
                  border: "2px solid rgba(23,20,16,0.16)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                <Glyph kind={k} size={30} color="rgba(23,20,16,0.52)" width={2.2} opacity={0.55 + 0.45 * rand(seed + i)} />
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 14, textAlign: "center", fontSize: 23, color: MUTED, letterSpacing: 2 }}>
          手机 App · 9 格
        </div>
      </div>

      {/* 落点标注：最后一张就是 SKILL.md */}
      <div style={{ position: "absolute", left: 366, top: 1118, width: 600, textAlign: "center", opacity: tagT }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 36, fontWeight: 900, color: accent, letterSpacing: 2 }}>
          SKILL.md
        </div>
        <div style={{ fontSize: 22, color: MUTED, marginTop: 8, letterSpacing: 1 }}>
          每张纸片里头，都躺着这么一份
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Scene01;
