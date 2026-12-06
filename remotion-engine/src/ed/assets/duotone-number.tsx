// 02 · Duotone Number：红黑双色调 + 超大数字；细线、单位、刊头元数据压住版面。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, easeInOutCubic, easeOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  EdImage,
  Hairline,
  MaskLines,
  Meta,
  PageNo,
  Rule,
  Stage,
  shotProgress,
} from "../helpers";

export const DuotoneNumber: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const zoom = 1.02 + 0.07 * easeOutCubic(p);
  const numP = easeOutExpo(seg(p, 0.12, 0.58));
  const sweep = easeInOutCubic(seg(p, 0.1, 0.75));
  const lines = (shot.title || "").split("\n").filter(Boolean);

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.16} vignette={0.6}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <EdImage
          src={shot.image}
          filter="grayscale(1) contrast(1.28) brightness(0.72)"
          position="50% 38%"
        />
      </AbsoluteFill>
      {/* 双色调：红版 + 黑版 */}
      <AbsoluteFill style={{ background: accent, mixBlendMode: "multiply", opacity: 0.72 }} />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.12) 38%, rgba(0,0,0,0.88) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(115deg, transparent 38%, rgba(255,255,255,0.20) 50%, transparent 62%)",
          transform: `translateX(${-60 + sweep * 120}%)`,
          mixBlendMode: "screen",
        }}
      />
      <CropMarks color="rgba(255,255,255,0.42)" inset={44} />

      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.62)" size={21}>
          {shot.kicker || "DUOTONE / EDITION"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 128, textAlign: "right" }}>
        <Meta color="rgba(255,255,255,0.42)" size={19}>
          {shot.caption || "NOIR ISSUE 04"}
        </Meta>
      </div>

      <div style={{ position: "absolute", left: 200, top: 330, width: 880 }}>
        <MaskLines
          lines={lines}
          frame={f}
          startAt={6}
          stagger={5}
          size={lines.length > 1 ? 92 : 112}
          color={ED.white}
          font={ED.serifCn}
          weight={600}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 286,
          display: "flex",
          alignItems: "flex-end",
          gap: 22,
        }}
      >
        <EdDisplay
          size={420}
          color={ED.white}
          font={ED.serif}
          weight={600}
          letterSpacing="-0.055em"
          style={{
            transform: `translateY(${(1 - numP) * 38}%)`,
            opacity: 0.25 + 0.75 * numP,
            textShadow: `0 0 90px ${accent}55`,
          }}
        >
          {shot.number || "00"}
        </EdDisplay>
        <div style={{ paddingBottom: 40 }}>
          {shot.unit ? (
            <EdDisplay size={62} color={accent} font={ED.sans} weight={700} letterSpacing="0">
              {shot.unit}
            </EdDisplay>
          ) : null}
        </div>
      </div>

      <div style={{ position: "absolute", left: 200, right: 200, bottom: 236 }}>
        <Hairline color="rgba(255,255,255,0.3)" />
      </div>
      <div
        style={{
          position: "absolute",
          left: 200,
          right: 200,
          bottom: 150,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div style={{ width: 620 }}>
          <Rule frame={f} startAt={18} color="rgba(255,255,255,0.24)" accent={accent} accentWidth={110} />
          <Meta color="rgba(255,255,255,0.66)" size={20} style={{ marginTop: 16 }}>
            {(shot.meta || []).join("   /   ")}
          </Meta>
        </div>
        <PageNo n={shot.caption || "02 / 12"} />
      </div>
    </Stage>
  );
};
