// 06 · Iris Shutter：8 条快门叶片左右错开，露出全幅照片；机械、冷峻、无纸感。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, easeOutCubic, easeOutExpo, seg } from "../theme";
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

export const IrisShutter: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const open = easeOutExpo(seg(p, 0.06, 0.42));
  const zoom = 1.08 - 0.08 * easeOutCubic(p);
  const titleP = easeOutExpo(seg(p, 0.38, 0.62));
  const ring = easeOutCubic(seg(p, 0.04, 0.5));
  const lines = (shot.title || "").split("\n").filter(Boolean);

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.13} vignette={0.5}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <EdImage
          src={shot.image}
          filter="grayscale(0.55) contrast(1.18) brightness(0.86)"
          position="50% 42%"
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 32%, transparent 55%, rgba(0,0,0,0.9) 100%)",
        }}
      />

      {/* 快门叶片 */}
      {Array.from({ length: 8 }).map((_, i) => {
        const dir = i % 2 === 0 ? -1 : 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: i * 240,
              height: 240,
              background: "linear-gradient(180deg,#17171A 0%,#0B0B0D 55%,#111114 100%)",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              transform: `translateX(${dir * open * 112}%)`,
              boxShadow: "inset 0 12px 30px rgba(0,0,0,0.55)",
            }}
          />
        );
      })}

      {/* 光圈环 */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <div
          style={{
            width: 260 + ring * 720,
            height: 260 + ring * 720,
            borderRadius: "50%",
            border: `1.5px solid ${accent}`,
            opacity: 0.75 * (1 - ring),
            boxShadow: `0 0 80px ${accent}44`,
          }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(0deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.52) 26%, transparent 54%)",
        }}
      />

      <CropMarks color="rgba(255,255,255,0.4)" inset={44} />
      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.62)" size={21}>
          {shot.kicker || "SHUTTER / 1/8000"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 116 }}>
        <EdDisplay size={104} color="rgba(255,255,255,0.18)" letterSpacing="-0.04em">
          {shot.number || "06"}
        </EdDisplay>
      </div>

      <div style={{ position: "absolute", left: 64, bottom: 392, width: 930, opacity: titleP }}>
        <Rule frame={f} startAt={16} color="rgba(255,255,255,0.26)" accent={accent} accentWidth={96} />
        <div style={{ marginTop: 24 }}>
          <MaskLines
            lines={lines}
            frame={f}
            startAt={18}
            stagger={4}
            size={lines.length > 1 ? 104 : 132}
            color={ED.white}
            font={ED.serifCn}
            weight={650}
          />
        </div>
        <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontFamily: ED.mono, fontSize: 18, letterSpacing: "0.2em", color: accent }}>
            ● REC
          </span>
          <Meta color="rgba(255,255,255,0.55)" size={18}>
            {shot.title2 || "MECHANICAL / APERTURE"}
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
        }}
      >
        <Meta color="rgba(255,255,255,0.55)" size={19}>
          {(shot.meta || []).join("   /   ")}
        </Meta>
        <PageNo n={shot.caption || "06 / 12"} />
      </div>
    </Stage>
  );
};
