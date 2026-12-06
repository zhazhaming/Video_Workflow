// Scene04 · 一张俯视木桌 + 桌下抽屉。
// 三态：① 桌面网格（有限容量）被目录纸占满、右侧容量条到顶 → ② 抽屉抽出，露出一叠手册
//       → ③ 其中一本被抽出、摊开翻到「步骤」页（几条横线表示步骤逐步显影）。
// 语义：台面只放目录（frontmatter），正文在抽屉里，真要用才翻开。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK, mixHex, rand } from "../../dv/atmosphere";
import { Watermark } from "../_lib/chrome";
import { Draw, INK, MUTED, PAPER, SHADOW, backOut, easeOut, easeInOut, win, wobbleLine, wobbleRect } from "./ui";

// 画布骨架（1080×1920）
const DX = 96, DY = 420, DW = 888, DH = 470; // 桌面
const GX = 946, GY = 432, GW = 18, GH = 446; // 容量条
const PX = 150, PY = 486, PWd = 340, PHd = 380; // 目录纸
const KX = 232, KY = 978, KW = 616, KH = 232; // 抽屉内腔
const RX = 250, RY = 1000, RW = 580, RH = 200; // 抽屉面板
const BX = 500, BY = 520, BW = 440, BH = 380; // 摊开的手册

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const deskT = win(p, 0.02, 0.12);
  const gridT = win(p, 0.05, 0.2);
  const pageT = win(p, 0.1, 0.24);
  const fullT = win(p, 0.18, 0.28);
  const drawerT = easeOut(win(p, 0.3, 0.48));
  const liftT = easeInOut(win(p, 0.46, 0.68));
  const openT = easeOut(win(p, 0.6, 0.78));
  const stepT = win(p, 0.72, 0.9);

  const bookScale = 0.3 + 0.7 * liftT;
  const bx = -116 * (1 - liftT);
  const by = 425 * (1 - liftT);
  const pageSX = 0.06 + 0.94 * openT;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`,
        fontFamily: FONT_STACK,
        overflow: "hidden",
      }}
    >
      <Watermark text="ai干活 · 技能" light />

      <div style={{ position: "absolute", left: 76, top: 312, opacity: win(p, 0.02, 0.12) }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: INK, letterSpacing: 2 }}>桌子就那么大</div>
        <div style={{ fontSize: 24, color: MUTED, marginTop: 10, letterSpacing: 1 }}>桌面放目录，抽屉放正文</div>
      </div>

      {/* 桌面（木色 + 网格 = 有限容量） */}
      <div
        style={{
          position: "absolute", left: DX, top: DY, width: DW, height: DH,
          background: mixHex(c2, "#D9B487", 0.38),
          borderRadius: 10,
          border: "3px solid rgba(23,20,16,0.72)",
          opacity: deskT,
          transform: `translateY(${(1 - easeOut(deskT)) * 20}px)`,
        }}
      >
        <div
          style={{
            position: "absolute", inset: 6,
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(23,20,16,0.13) 0 1.8px, rgba(0,0,0,0) 1.8px 110px)," +
              "repeating-linear-gradient(0deg, rgba(23,20,16,0.13) 0 1.8px, rgba(0,0,0,0) 1.8px 115px)",
            opacity: gridT,
          }}
        />
        {/* 桌面边界提醒：手绘内框 */}
        <svg width={DW} height={DH} viewBox={`0 0 ${DW} ${DH}`} style={{ position: "absolute", inset: 0 }}>
          <Draw d={wobbleRect(8, 8, DW - 16, DH - 16, seed + 5, 2)} draw={gridT} color="rgba(23,20,16,0.28)" width={2} />
        </svg>
      </div>

      {/* 容量条：从空到满 */}
      <div style={{ position: "absolute", left: GX, top: GY, width: GW, height: GH, opacity: deskT }}>
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: 9,
            border: "2px solid rgba(23,20,16,0.5)",
          }}
        />
        <div
          style={{
            position: "absolute", left: 4, right: 4, bottom: 4,
            height: (GH - 8) * gridT,
            borderRadius: 6,
            background: accent,
            opacity: 0.42 + 0.3 * gridT,
          }}
        />
      </div>
      <div
        style={{
          position: "absolute", left: 868, top: 428, width: 62, height: 38,
          border: `3px solid ${accent}`, borderRadius: 8,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: accent, fontSize: 21, fontWeight: 900, letterSpacing: 2,
          background: "rgba(255,252,244,0.9)", opacity: fullT,
          transform: `scale(${1.3 - 0.3 * fullT}) rotate(-4deg)`,
          zIndex: 6,
        }}
      >
        满
      </div>

      {/* 桌上只放一页目录纸 */}
      <div
        style={{
          position: "absolute", left: PX, top: PY + (1 - easeOut(pageT)) * 44, width: PWd, height: PHd,
          background: PAPER, borderRadius: 8, boxShadow: SHADOW,
          border: "2.5px solid rgba(23,20,16,0.7)",
          opacity: pageT, transform: `rotate(-1deg)`, zIndex: 4,
        }}
      >
        <div style={{ position: "absolute", left: 24, top: 22, fontSize: 30, fontWeight: 900, color: INK, letterSpacing: 3 }}>
          目录
        </div>
        <div style={{ position: "absolute", right: 24, top: 30, fontFamily: MONO_STACK, fontSize: 22, color: accent }}>
          31 条
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: 24, top: 104 + i * 62,
              width: 176 + rand(seed + i * 11) * 92, height: 9, borderRadius: 5,
              background: i === 0 ? accent : "rgba(23,20,16,0.26)",
              opacity: i === 0 ? Math.min(1, pageT * 1.4) : 0.85,
            }}
          />
        ))}
        <div style={{ position: "absolute", left: 24, bottom: 24, fontFamily: MONO_STACK, fontSize: 19, color: MUTED }}>
          一页装得下 31 个
        </div>
      </div>

      {/* 桌子前沿 */}
      <div
        style={{
          position: "absolute", left: DX, top: 890, width: DW, height: 62,
          background: mixHex(c2, "#B98F5E", 0.5),
          borderTop: "3px solid rgba(23,20,16,0.6)",
          opacity: deskT,
        }}
      />

      {/* 抽屉内腔（先画，抽屉面板盖在上面） */}
      <div
        style={{
          position: "absolute", left: KX, top: KY, width: KW, height: KH,
          background: "rgba(23,20,16,0.07)",
          border: "2px dashed rgba(23,20,16,0.28)",
          borderRadius: 8, opacity: deskT,
        }}
      />

      {/* 腔里的一叠手册 */}
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 300 + (i % 2) * 10,
            top: 992 + i * 22,
            width: 300 + (i % 2) * 40,
            height: 20,
            borderRadius: 3,
            background: i === 0 ? mixHex(PAPER, accent, 0.16) : PAPER,
            border: "2px solid rgba(23,20,16,0.62)",
            opacity: deskT * (i === 0 ? Math.max(0, 1 - liftT * 4) : 1),
            transform: `rotate(${i % 2 === 0 ? -0.9 : 1.1}deg)`,
            zIndex: 7,
          }}
        />
      ))}

      {/* 抽屉面板：抽出 */}
      <div
        style={{
          position: "absolute", left: RX, top: RY + drawerT * 74, width: RW, height: RH,
          background: PAPER, borderRadius: 10,
          border: "3px solid rgba(23,20,16,0.74)",
          boxShadow: SHADOW,
          opacity: deskT,
          zIndex: 9,
        }}
      >
        <svg width={RW} height={RH} viewBox={`0 0 ${RW} ${RH}`} style={{ position: "absolute", inset: 0 }}>
          <Draw d={wobbleRect(8, 8, RW - 16, RH - 16, seed + 31, 2)} draw={1} color="rgba(23,20,16,0.3)" width={2} />
        </svg>
        <div
          style={{
            position: "absolute", left: RW / 2 - 92, top: 88, width: 184, height: 16,
            borderRadius: 8, background: "rgba(23,20,16,0.5)",
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, top: 128, textAlign: "center", fontSize: 22, color: MUTED, letterSpacing: 4 }}>
          正文 · 手册
        </div>
      </div>

      {/* 抽出来的那一本：摊开翻到「步骤」页 */}
      <div
        style={{
          position: "absolute", left: BX + bx, top: BY + by, width: BW, height: BH,
          transform: `rotate(${-2.4 * liftT}deg) scale(${bookScale})`,
          transformOrigin: "center center",
          opacity: Math.min(1, liftT * 3.2),
          zIndex: 12,
        }}
      >
        {/* 封面/书脊底 */}
        <div
          style={{
            position: "absolute", inset: 0, background: PAPER, borderRadius: 6,
            border: "2.5px solid rgba(23,20,16,0.8)", boxShadow: SHADOW,
          }}
        />
        {/* 左页 */}
        <div
          style={{
            position: "absolute", left: 8, top: 8, width: 206, height: BH - 16,
            background: "#FFFDF7", border: "2px solid rgba(23,20,16,0.5)", borderRadius: 4,
            transformOrigin: "right center", transform: `scaleX(${pageSX})`,
          }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute", left: 16, top: 40 + i * 52, height: 8, borderRadius: 4,
                width: 110 + rand(seed + i * 7) * 56, background: "rgba(23,20,16,0.26)",
              }}
            />
          ))}
          <div style={{ position: "absolute", left: 16, bottom: 22, fontFamily: MONO_STACK, fontSize: 17, color: MUTED }}>
            …
          </div>
        </div>
        {/* 右页：步骤 */}
        <div
          style={{
            position: "absolute", right: 8, top: 8, width: 206, height: BH - 16,
            background: "#FFFDF7", border: "2px solid rgba(23,20,16,0.5)", borderRadius: 4,
            transformOrigin: "left center", transform: `scaleX(${pageSX})`,
          }}
        >
          <div style={{ position: "absolute", left: 18, top: 20, fontSize: 25, fontWeight: 900, color: INK, letterSpacing: 3 }}>
            步骤
          </div>
          <svg width={206} height={BH - 16} viewBox={`0 0 206 ${BH - 16}`} style={{ position: "absolute", inset: 0 }}>
            <Draw d={wobbleLine(18, 58, 150, 58, seed + 61, 1.4)} draw={openT} color={accent} width={3.5} />
          </svg>
          {[0, 1, 2].map((i) => {
            const st = Math.min(1, Math.max(0, (stepT - i * 0.22) * 2.6));
            return (
              <div key={i} style={{ position: "absolute", left: 18, top: 78 + i * 62, opacity: st }}>
                <div
                  style={{
                    width: 26, height: 26, borderRadius: 13, border: `2.5px solid ${accent}`,
                    color: accent, fontSize: 16, fontWeight: 900, lineHeight: "22px", textAlign: "center",
                    transform: `scale(${0.6 + 0.4 * backOut(st)})`,
                  }}
                >
                  {i + 1}
                </div>
                <div
                  style={{
                    position: "absolute", left: 38, top: 8, height: 8, borderRadius: 4,
                    width: 90 + rand(seed + i * 13 + 3) * 58,
                    background: "rgba(23,20,16,0.3)",
                  }}
                />
              </div>
            );
          })}
          <div
            style={{
              position: "absolute", left: 18, bottom: 26, fontSize: 19,
              color: MUTED, letterSpacing: 2, opacity: stepT,
            }}
          >
            验收标准
          </div>
        </div>
        {/* 书脊 */}
        <div
          style={{
            position: "absolute", left: BW / 2 - 3, top: 10, width: 6, height: BH - 20,
            background: "rgba(23,20,16,0.14)", borderRadius: 3,
            opacity: openT,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export default Scene04;
