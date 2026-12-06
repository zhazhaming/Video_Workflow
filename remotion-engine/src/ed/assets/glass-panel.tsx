// 04 · Glass Panel：全幅黑白照片缓慢推近，中央偏下浮一张毛玻璃卡；卡片落位后一道斜向高光扫过。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  EdImage,
  Hairline,
  Meta,
  PageNo,
  Stage,
  shotProgress,
} from "../helpers";

const CARD_W = 760;
const CARD_TOP = 668;

export const GlassPanel: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);

  // 背景缓慢推近 + 反向视差；0.82p 前收住，HOLD 段不再移动。
  const outP = easeInOutCubic(seg(p, 0.8, 1));
  const drift = easeOutCubic(seg(p, 0, 0.82));
  const zoom = 1.04 - 0.04 * drift + 0.02 * outP;
  const lift = -20 * drift;

  const inP = easeOutExpo(clamp01(f / 26));
  const sweep = easeInOutCubic(clamp01((f - 30) / 30));

  const lines = (shot.title || "").split("\n").filter(Boolean);
  const titleSize = lines.length > 1 ? 72 : 84;

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.14} vignette={0.58}>
      <AbsoluteFill style={{ transform: `translateY(${lift}px) scale(${zoom})` }}>
        <EdImage
          src={shot.image}
          filter="grayscale(0.6) contrast(1.35) brightness(0.72)"
          position="50% 40%"
        />
      </AbsoluteFill>

      {/* 上下压暗 + 卡片背后聚光：保证白字对比 */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.66) 0%, rgba(0,0,0,0.16) 24%, rgba(0,0,0,0.30) 58%, rgba(0,0,0,0.88) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: "radial-gradient(64% 42% at 50% 66%, rgba(0,0,0,0.55) 0%, transparent 72%)",
        }}
      />
      <CropMarks color="rgba(255,255,255,0.34)" inset={44} />

      <div style={{ position: "absolute", left: 200, bottom: 120 }}>
        <Meta color="rgba(255,255,255,0.42)" size={18}>
          ED / GLASS PANEL
        </Meta>
      </div>

      <div
        style={{
          position: "absolute",
          left: (1080 - CARD_W) / 2,
          top: CARD_TOP,
          width: CARD_W,
          padding: "48px 54px 40px",
          borderRadius: 28,
          background: "rgba(255,255,255,0.10)",
          border: "1px solid rgba(255,255,255,0.25)",
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          boxShadow: `0 0 60px ${accent}33, 0 34px 90px rgba(0,0,0,0.55)`,
          overflow: "hidden",
          transform: `translateY(${(1 - inP) * 60 + outP * 96}px) scale(${0.96 + 0.04 * inP - 0.01 * outP})`,
          opacity: inP * (1 - 0.92 * outP),
        }}
      >
        {/* 斜向高光：从左上扫到右下，1s */}
        <div
          style={{
            position: "absolute",
            inset: "-20% -25%",
            background:
              "linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.40) 50%, transparent 60%)",
            transform: `translateX(${-120 + sweep * 240}%)`,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 9, height: 9, background: accent }} />
          <Meta color="rgba(255,255,255,0.74)" size={19}>
            {shot.kicker || "GLASS / PANEL"}
          </Meta>
        </div>

        <div
          style={{
            position: "relative",
            marginTop: 22,
            fontFamily: ED.serifCn,
            fontWeight: 600,
            fontSize: titleSize,
            lineHeight: 1.06,
            letterSpacing: "-0.01em",
            color: ED.white,
            whiteSpace: "pre-wrap",
            textShadow: "0 2px 30px rgba(0,0,0,0.45)",
          }}
        >
          {lines.join("\n")}
        </div>

        <div style={{ position: "relative", margin: "30px 0 24px" }}>
          <Hairline color="rgba(255,255,255,0.28)" />
        </div>

        <div style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 16 }}>
          <EdDisplay
            size={184}
            color={ED.white}
            font={ED.serif}
            weight={600}
            letterSpacing="-0.055em"
            style={{ textShadow: `0 0 70px ${accent}44` }}
          >
            {shot.number || "—"}
          </EdDisplay>
          <div style={{ paddingBottom: 30 }}>
            <EdDisplay size={40} color={accent} font={ED.sans} weight={700} letterSpacing="0.02em">
              {shot.unit || ""}
            </EdDisplay>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            marginTop: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 24,
          }}
        >
          <Meta color="rgba(255,255,255,0.56)" size={18} style={{ flex: 1 }}>
            {(shot.meta || []).join("   /   ")}
          </Meta>
          <PageNo n={shot.caption || "04 / 12"} color="rgba(255,255,255,0.6)" />
        </div>
      </div>
    </Stage>
  );
};
