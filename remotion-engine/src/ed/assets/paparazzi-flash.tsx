// 05 · Paparazzi Flash：三次闪光曝光，每次换一个裁切；第三闪后标题盖章。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeOutCubic, easeOutExpo, pulse, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  EdImage,
  MaskLines,
  Meta,
  PageNo,
  Rule,
  Stage,
  shotProgress,
} from "../helpers";

const FLASHES = [0.10, 0.32, 0.56];

export const PaparazziFlash: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  let flash = 0;
  let burst = 0;
  FLASHES.forEach((ft, i) => {
    const e = pulse(seg(p, ft, ft + 0.12), 0.25, 0.75);
    flash = Math.max(flash, e);
    if (p >= ft) burst = i + 1;
  });
  const crop = [
    { x: "50%", y: "42%", s: 1.0 },
    { x: "38%", y: "48%", s: 1.12 },
    { x: "58%", y: "36%", s: 1.05 },
  ][Math.min(2, Math.max(0, burst - 1))];
  const titleP = easeOutExpo(seg(p, 0.62, 0.82));
  const stamp = easeOutExpo(seg(p, 0.66, 0.78));
  const lines = (shot.title || "").split("\n").filter(Boolean);

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.2} vignette={0.45}>
      <AbsoluteFill style={{ transform: `scale(${crop.s})`, transformOrigin: `${crop.x} ${crop.y}` }}>
        <EdImage
          src={shot.image}
          filter="grayscale(0.35) contrast(1.25) brightness(0.82)"
          position={`${crop.x} ${crop.y}`}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 30%, transparent 50%, rgba(0,0,0,0.88) 100%)",
        }}
      />

      {/* 闪光：整屏白 + 中心星芒 */}
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: clamp01(flash) * 0.80 }} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 52% 44%, rgba(255,255,255,${clamp01(flash)}) 0%, rgba(255,255,255,${clamp01(flash) * 0.35}) 18%, transparent 52%)`,
          mixBlendMode: "screen",
        }}
      />

      <CropMarks color="rgba(255,255,255,0.42)" inset={44} />
      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.6)" size={21}>
          {shot.kicker || "EXCLUSIVE / FLASH"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 112 }}>
        <EdDisplay size={112} color="rgba(255,255,255,0.2)" letterSpacing="-0.04em">
          {shot.number || "05"}
        </EdDisplay>
      </div>

      <div style={{ position: "absolute", left: 64, bottom: 400, width: 930 }}>
        <MaskLines
          lines={lines}
          frame={f}
          startAt={20}
          stagger={4}
          size={lines.length > 1 ? 110 : 138}
          color={ED.white}
          font={ED.serifCn}
          weight={700}
        />
        <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              background: accent,
              color: ED.white,
              fontFamily: ED.mono,
              fontSize: 18,
              letterSpacing: "0.22em",
              padding: "8px 14px",
              transform: `rotate(-3deg) scale(${stamp})`,
            }}
          >
            {shot.caption || "EXCLUSIVE"}
          </div>
          <div style={{ opacity: titleP }}>
            <Rule frame={f} startAt={46} color="rgba(255,255,255,0.3)" accent={accent} accentWidth={120} />
          </div>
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
        }}
      >
        <Meta color="rgba(255,255,255,0.55)" size={19}>
          {(shot.meta || []).join("   /   ")}
        </Meta>
        <PageNo n={shot.number ? `${shot.number} / 12` : "05 / 12"} />
      </div>
    </Stage>
  );
};
