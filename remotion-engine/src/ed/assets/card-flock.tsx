// 05 · Card Flock：六张照片卡从画外错峰飞入，叠成扇形；红色装订线从卡堆顶部穿出，标题随后在首卡上升起。
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeInOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  Hairline,
  MaskLines,
  Meta,
  PageNo,
  Stage,
  shotProgress,
} from "../helpers";

const CARD_W = 300;
const CARD_H = 420;
const CENTER_X = 540;
const CENTER_Y = 900;

/** 画外入场位置（固定数组，Math.sin 只用于呼吸）。 */
const ENTRY = [
  { x: -560, y: -340, r: -26 },
  { x: 580, y: -280, r: 24 },
  { x: -620, y: 150, r: 18 },
  { x: 600, y: 240, r: -16 },
  { x: -500, y: 520, r: -12 },
  { x: 520, y: -200, r: 14 },
];

/** 落位后的扇形堆叠偏移。 */
const REST = [
  { x: -88, y: -104, r: -10 },
  { x: 64, y: -66, r: 7 },
  { x: -42, y: -22, r: -4.5 },
  { x: 32, y: 24, r: 3.5 },
  { x: -14, y: 66, r: -2 },
  { x: 0, y: 0, r: 0 },
];

/** 同一张照片的六种固定裁切。 */
const CROPS = ["16% 22%", "54% 16%", "78% 44%", "28% 64%", "64% 80%", "46% 48%"];

const FRONT_LAND = 5 * 4 + 30;

export const CardFlock: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const outP = easeInOutCubic(seg(p, 0.8, 1));
  const src = shot.image ? staticFile(shot.image) : "";
  const lines = (shot.title || "").split("\n").filter(Boolean);

  // 首卡落位 6f 后标题才上升；呼吸只在 HOLD 段，±0.5°。
  const breathT = clamp01((f - FRONT_LAND - 2) / 24);
  const breath = Math.sin(Math.max(0, f - FRONT_LAND - 2) / 34) * 0.5 * breathT;
  const bindingP = easeOutExpo(clamp01((f - 54) / 26));

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.14} vignette={0.6}>
      <AbsoluteFill
        style={{
          background: "radial-gradient(62% 46% at 50% 40%, rgba(255,255,255,0.10) 0%, transparent 70%)",
        }}
      />
      <CropMarks color="rgba(255,255,255,0.3)" inset={44} />

      {/* 背景大号数字：填补卡堆上方的留白 */}
      <div
        style={{
          position: "absolute",
          left: 58,
          top: 236,
          fontFamily: ED.serif,
          fontWeight: 600,
          fontSize: 320,
          lineHeight: 0.8,
          letterSpacing: "-0.06em",
          color: "rgba(255,255,255,0.055)",
        }}
      >
        {shot.number || "05"}
      </div>

      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.55)" size={20}>
          ED / CARD FLOCK
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 126, textAlign: "right" }}>
        <Meta color="rgba(255,255,255,0.3)" size={17}>
          SIX FRAMES
        </Meta>
      </div>

      {/* 红色装订线：从卡堆顶部穿出，末端圆点；随线升高上移 */}
      <div
        style={{
          position: "absolute",
          left: 586,
          top: 402,
          width: 24,
          height: 226,
          transform: "rotate(-9deg)",
          transformOrigin: "50% 100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        <div
          style={{
            width: 11,
            height: 11,
            borderRadius: "50%",
            background: accent,
            opacity: bindingP * (1 - outP),
            marginBottom: 2,
          }}
        />
        <div style={{ width: 2, height: bindingP * 196 * (1 - outP), background: accent, opacity: 0.92 }} />
      </div>

      <AbsoluteFill style={{ perspective: 1400, transformStyle: "preserve-3d" }}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const e = easeOutExpo(clamp01((f - i * 4) / 30));
          const x = ENTRY[i].x + (REST[i].x - ENTRY[i].x) * e;
          const y = ENTRY[i].y + (REST[i].y - ENTRY[i].y) * e;
          const r = ENTRY[i].r + (REST[i].r - ENTRY[i].r) * e + (i === 5 ? breath : 0);
          const s = 0.86 + 0.14 * e;
          // OUT：整堆微微收拢并上浮，让切点有动势
          const gx = x * (1 - 0.10 * outP);
          const gy = y * (1 - 0.10 * outP) - outP * 32;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: CENTER_X - CARD_W / 2,
                top: CENTER_Y - CARD_H / 2,
                width: CARD_W,
                height: CARD_H,
                transform: `translate3d(${gx}px, ${gy}px, 0) rotate(${r}deg) scale(${s})`,
                transformStyle: "preserve-3d",
                zIndex: i,
                opacity: clamp01(e * 1.4),
                borderRadius: 3,
                border: "1px solid rgba(255,255,255,0.2)",
                boxShadow: "0 44px 90px rgba(0,0,0,0.72), 0 6px 18px rgba(0,0,0,0.5)",
                backgroundColor: ED.ink2,
                backgroundImage: src ? `url("${src}")` : undefined,
                backgroundSize: "320% 320%",
                backgroundPosition: CROPS[i],
                backgroundRepeat: "no-repeat",
              }}
            >
              {/* 顶部压暗 + 卡号 */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(0,0,0,0.52) 0%, transparent 34%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  ...(i === 5 ? { right: 14 } : { left: 14 }),
                  top: 12,
                  fontFamily: ED.mono,
                  fontSize: 15,
                  letterSpacing: "0.2em",
                  color: "rgba(255,255,255,0.62)",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </div>

              {i === 5 && (
                <>
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.12) 32%, rgba(0,0,0,0.18) 56%, rgba(0,0,0,0.86) 100%)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      padding: "22px 24px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 7, height: 7, background: accent }} />
                      <Meta color="rgba(255,255,255,0.84)" size={15}>
                        {shot.kicker || "CARD / FLOCK"}
                      </Meta>
                    </div>
                    <div>
                      <div style={{ marginBottom: 10 }}>
                        <Hairline color="rgba(255,255,255,0.4)" />
                      </div>
                      <MaskLines
                        lines={lines}
                        frame={f}
                        startAt={FRONT_LAND + 6}
                        stagger={5}
                        duration={24}
                        size={62}
                        color={ED.white}
                        font={ED.serifCn}
                        weight={600}
                        lineHeight={1.08}
                      />
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-end",
                          justifyContent: "space-between",
                          marginTop: 12,
                        }}
                      >
                        <Meta color="rgba(255,255,255,0.74)" size={18}>
                          {shot.unit || "SIX FRAMES"}
                        </Meta>
                        <Meta color="rgba(255,255,255,0.46)" size={13}>
                          FRAME {shot.number || "05"}
                        </Meta>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          left: 200,
          right: 200,
          bottom: 120,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <Meta color="rgba(255,255,255,0.55)" size={18}>
          {(shot.meta || []).join("   /   ")}
        </Meta>
        <PageNo n={shot.caption || "05 / 12"} />
      </div>
    </Stage>
  );
};
