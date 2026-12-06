// 04 · Liquid Metal：铬银液态金属背景 + 拱窗照片 + 镜面字；深色、慢速、无纸感。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  EdImage,
  Hairline,
  MaskLines,
  Meta,
  PageNo,
  Stage,
  shotProgress,
} from "../helpers";

const BLOBS = [
  { x: -120, y: 120, s: 900, c: "#C9CBD1", drift: 40 },
  { x: 520, y: 340, s: 760, c: "#5A5E68", drift: -32 },
  { x: 80, y: 980, s: 820, c: "#E23A2E", drift: 26 },
  { x: 620, y: 1240, s: 700, c: "#8C9099", drift: -20 },
];

export const LiquidMetal: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const t = easeInOutCubic(p);
  const word = (shot.title || "NOIR").split("\n").filter(Boolean);
  const reveal = easeOutExpo(seg(p, 0.05, 0.42));
  const sweep = easeInOutCubic(seg(p, 0.3, 0.85));
  const archP = easeOutCubic(seg(p, 0.12, 0.55));

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.15} vignette={0.5}>
      {/* 液态金属：大半径模糊 + 缓慢漂移的金属色团 */}
      <AbsoluteFill style={{ filter: "blur(72px)", transform: "scale(1.25)", opacity: 0.85 }}>
        {BLOBS.map((b, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: b.x,
              top: b.y,
              width: b.s,
              height: b.s,
              borderRadius: "50%",
              background: `radial-gradient(circle at 35% 30%, ${b.c} 0%, ${b.c}55 38%, transparent 70%)`,
              transform: `translate(${Math.sin(t * Math.PI * 2 + i) * b.drift}px, ${Math.cos(t * Math.PI * 1.4 + i) * b.drift}px)`,
            }}
          />
        ))}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(9,9,10,0.25) 0%, transparent 35%, rgba(9,9,10,0.55) 70%, rgba(9,9,10,0.94) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(115deg, transparent 28%, rgba(255,255,255,0.16) 46%, transparent 60%)",
          transform: `translateX(${-70 + sweep * 140}%)`,
          mixBlendMode: "screen",
        }}
      />

      {/* 拱窗照片 */}
      <div
        style={{
          position: "absolute",
          left: 300,
          top: 300,
          width: 480,
          height: 600,
          borderRadius: "240px 240px 0 0",
          overflow: "hidden",
          border: `1px solid ${accent}88`,
          boxShadow: `0 0 90px ${accent}33, inset 0 0 60px rgba(0,0,0,0.45)`,
          transform: `translateY(${(1 - archP) * 34}px) scale(${0.94 + archP * 0.06})`,
          opacity: archP,
        }}
      >
        <EdImage
          src={shot.image}
          filter="grayscale(0.85) contrast(1.15) brightness(0.9)"
          position="50% 38%"
        />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 45%, rgba(9,9,10,0.65) 100%)" }} />
      </div>

      <CropMarks color="rgba(255,255,255,0.35)" inset={44} />
      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.6)" size={21}>
          {shot.kicker || "LIQUID / METAL"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 122 }}>
        <EdDisplay size={104} color="rgba(255,255,255,0.20)" letterSpacing="-0.04em">
          {shot.number || "04"}
        </EdDisplay>
      </div>

      {/* 镜面字 */}
      <div style={{ position: "absolute", left: 64, bottom: 380, width: 950 }}>
        <div
          style={{
            fontFamily: ED.serif,
            fontWeight: 600,
            fontSize: word.length > 1 ? 150 : 196,
            lineHeight: 0.88,
            letterSpacing: "-0.05em",
            background:
              "linear-gradient(180deg,#FFFFFF 0%,#D7DAE0 26%,#6C717C 50%,#F2F3F6 68%,#9A9FA8 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            WebkitTextFillColor: "transparent",
            filter: "drop-shadow(0 3px 0 rgba(0,0,0,0.35))",
            transform: `translateY(${(1 - reveal) * 40}px)`,
            opacity: 0.2 + 0.8 * reveal,
            whiteSpace: "pre-wrap",
          }}
        >
          {word.join("\n")}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 26 }}>
          <Hairline width={86} color={accent} thickness={3} />
          <Meta color="rgba(255,255,255,0.62)" size={20}>
            {shot.title2 || "PRECISION / SURFACE"}
          </Meta>
        </div>
      </div>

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
        <Meta color="rgba(255,255,255,0.55)" size={19}>
          {(shot.meta || []).join("   /   ")}
        </Meta>
        <PageNo n={shot.caption || "04 / 12"} />
      </div>
      <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.5 }}>
        <div
          style={{
            position: "absolute",
            left: 200,
            right: 200,
            top: 194,
            height: 1,
            background: "rgba(255,255,255,0.16)",
            transform: `scaleX(${clamp01(p * 4)})`,
            transformOrigin: "left",
          }}
        />
      </AbsoluteFill>
    </Stage>
  );
};
