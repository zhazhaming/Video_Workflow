// 06 · Halftone Collage：黑白照片 + 半调网点 + 套色错位红版；撕纸条错峰压上，标题做成旋转白贴纸。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeInOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  EdImage,
  Meta,
  PageNo,
  Stage,
  shotProgress,
} from "../helpers";

/** 撕纸边缘：固定不规则多边形。 */
const CLIPS = [
  "polygon(0% 2%, 92% 0%, 100% 7%, 95% 16%, 100% 29%, 93% 41%, 100% 54%, 94% 68%, 100% 81%, 93% 92%, 98% 100%, 4% 98%, 0% 89%, 5% 75%, 0% 61%, 5% 47%, 0% 33%, 4% 18%)",
  "polygon(6% 0%, 100% 2%, 97% 12%, 100% 25%, 94% 38%, 100% 52%, 95% 66%, 100% 79%, 96% 90%, 100% 100%, 91% 97%, 2% 99%, 0% 86%, 5% 72%, 0% 58%, 6% 44%, 0% 30%, 4% 15%)",
  "polygon(2% 0%, 96% 2%, 100% 11%, 94% 24%, 100% 37%, 95% 50%, 100% 64%, 93% 77%, 100% 89%, 96% 100%, 3% 97%, 0% 84%, 6% 70%, 0% 56%, 5% 42%, 0% 27%, 3% 13%)",
  "polygon(8% 2%, 100% 0%, 96% 15%, 100% 30%, 95% 45%, 100% 60%, 94% 74%, 100% 88%, 96% 100%, 4% 98%, 0% 83%, 7% 68%, 0% 53%, 5% 38%, 0% 22%)",
];

type Strip = {
  left: number;
  top: number;
  w: number;
  h: number;
  rot: number;
  dir: number;
  tone: string;
  clip: string;
  label: string;
};

export const HalftoneCollage: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const outP = easeInOutCubic(seg(p, 0.8, 1));
  const lines = (shot.title || "").split("\n").filter(Boolean);
  const meta = shot.meta || [];

  const strips: Strip[] = [
    {
      left: 118,
      top: 318,
      w: 120,
      h: 720,
      rot: -3.4,
      dir: -1,
      tone: "#E23A2E",
      clip: CLIPS[0],
      label: shot.kicker || "HALFTONE / CUT",
    },
    {
      left: 408,
      top: 262,
      w: 110,
      h: 820,
      rot: 1.8,
      dir: 1,
      tone: "#09090A",
      clip: CLIPS[1],
      label: meta[0] || "GRAIN 9PX",
    },
    {
      left: 760,
      top: 356,
      w: 100,
      h: 680,
      rot: 3.2,
      dir: 1,
      tone: "#F3F2EE",
      clip: CLIPS[2],
      label: meta[1] || "OFFSET 08 / 06",
    },
  ];

  const stickerIn = easeOutExpo(clamp01((f - 14) / 26));
  // HOLD 段极慢：0.6° 旋转 + 4px 漂移
  const g = easeInOutCubic(seg(p, 0.34, 0.9));
  const number = shot.number || "07";

  return (
    <Stage bg={ED.paper} frame={frame} grain={0.12} vignette={0.18}>
      <AbsoluteFill style={{ background: "linear-gradient(165deg,#FBF9F4 0%,#E7E4DA 100%)" }} />

      <AbsoluteFill style={{ transform: "scale(1.03)" }}>
        <EdImage
          src={shot.image}
          filter="grayscale(1) contrast(1.9) brightness(0.95)"
          position="50% 42%"
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(243,242,238,0.12) 0%, rgba(243,242,238,0.02) 42%, rgba(243,242,238,0.20) 100%)",
        }}
      />

      {/* 半调网点：黑版 */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${ED.ink} 1.2px, transparent 1.6px)`,
          backgroundSize: "9px 9px",
          mixBlendMode: "multiply",
          opacity: 0.38,
        }}
      />
      {/* 半调网点：红版套色错位 */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${accent} 1.2px, transparent 1.6px)`,
          backgroundSize: "9px 9px",
          transform: "translate(8px, 6px)",
          mixBlendMode: "multiply",
          opacity: 0.26,
        }}
      />

      <CropMarks color="rgba(9,9,10,0.26)" inset={44} />

      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color={ED.mutedLight} size={20}>
          HALFTONE / COLLAGE
        </Meta>
      </div>

      {/* 拼贴组：HOLD 时整组缓慢微转 */}
      <AbsoluteFill
        style={{
          transform: `rotate(${0.6 * g}deg) translateY(${4 * g - outP * 20}px)`,
          transformOrigin: "50% 55%",
        }}
      >
        {strips.map((s, i) => {
          const e = easeOutExpo(clamp01((f - 6 - i * 5) / 26));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: s.left,
                top: s.top,
                width: s.w,
                height: s.h,
                background: s.tone,
                clipPath: s.clip,
                mixBlendMode: (s.tone === "#F3F2EE" ? "normal" : "multiply") as "normal" | "multiply",
                transform: `translateX(${(1 - e) * s.dir * 520 + outP * s.dir * 460}px) rotate(${s.rot + (1 - e) * s.dir * 3 + outP * s.dir * 2}deg)`,
                opacity: clamp01(e * 1.8) * 0.94,
                boxShadow: "10px 14px 30px rgba(9,9,10,0.18)",
              }}
            >
              <div style={{ position: "absolute", left: 14, top: 18, right: 12 }}>
                <div
                  style={{
                    fontFamily: ED.mono,
                    fontSize: 14,
                    lineHeight: 1.5,
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    color: s.tone === "#F3F2EE" ? "rgba(9,9,10,0.58)" : "rgba(255,255,255,0.78)",
                    wordBreak: "break-word",
                  }}
                >
                  {s.label}
                </div>
                <div
                  style={{
                    marginTop: 10,
                    width: 32,
                    height: 2,
                    background: s.tone === "#F3F2EE" ? ED.ink : ED.white,
                    opacity: 0.55,
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* 标题贴纸 */}
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 1090,
            width: 640,
            padding: "38px 42px 34px",
            background: ED.white,
            transform: `translateY(${(1 - stickerIn) * 40 - outP * 46}px) rotate(${-2 - 1.5 * (1 - stickerIn)}deg)`,
            boxShadow: "8px 8px 0 rgba(9,9,10,0.12), 0 26px 60px rgba(9,9,10,0.22)",
            opacity: stickerIn * (1 - outP),
          }}
        >
          <Meta color="rgba(9,9,10,0.5)" size={17} style={{ marginBottom: 16 }}>
            {shot.kicker || "COLLAGE / CUT"}
          </Meta>
          <div
            style={{
              fontFamily: ED.serifCn,
              fontWeight: 600,
              fontSize: lines.length > 1 ? 72 : 84,
              lineHeight: 1.05,
              letterSpacing: "-0.01em",
              color: ED.ink,
              whiteSpace: "pre-wrap",
              overflowWrap: "break-word",
            }}
          >
            {lines.join("\n")}
          </div>
          {shot.title2 && (
            <div
              style={{
                marginTop: 14,
                fontFamily: ED.sans,
                fontSize: 26,
                letterSpacing: "0.08em",
                color: "rgba(9,9,10,0.6)",
              }}
            >
              {shot.title2}
            </div>
          )}

          {/* 红色方块角标 */}
          <div
            style={{
              position: "absolute",
              right: -26,
              top: -26,
              width: 92,
              height: 92,
              background: accent,
              transform: "rotate(3deg)",
              boxShadow: "6px 6px 0 rgba(9,9,10,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <EdDisplay
              size={number.length > 3 ? 30 : 40}
              color={ED.white}
              font={ED.serif}
              weight={600}
              letterSpacing="-0.03em"
            >
              {number}
            </EdDisplay>
          </div>
        </div>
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
        <Meta color={ED.mutedLight} size={18}>
          {shot.unit || "CMYK / 04"}
        </Meta>
        <PageNo n={shot.caption || "06 / 12"} color="rgba(9,9,10,0.5)" />
      </div>
    </Stage>
  );
};
