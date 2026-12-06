// 01 · Split Columns：全幅照片切成 4 条竖幅错峰升起，宋体标题逐行从遮罩里出来。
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
  W,
  shotProgress,
} from "../helpers";

export const SplitColumns: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const scale = 1.055 - 0.055 * easeOutCubic(p);
  const cols = [0, 1, 2, 3];
  const colP = (i: number) => easeOutExpo(seg(p, 0.02 + i * 0.055, 0.34 + i * 0.055));
  const lines = (shot.title || "").split("\n").filter(Boolean);

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.13} vignette={0.52}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        {cols.map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              clipPath: `inset(0 ${(3 - i) * 25}% 0 ${i * 25}%)`,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                transform: `translateY(${(1 - colP(i)) * 102}%)`,
              }}
            >
              <EdImage
                src={shot.image}
                filter="grayscale(1) contrast(1.18) brightness(0.78)"
                position="50% 42%"
              />
            </div>
          </div>
        ))}
      </AbsoluteFill>

      {/* 栏缝细线 */}
      {[25, 50, 75].map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${x}%`,
            width: 2,
            background: "rgba(0,0,0,0.55)",
            opacity: 0.8,
          }}
        />
      ))}

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.58) 0%, transparent 26%, transparent 48%, rgba(0,0,0,0.9) 88%)",
        }}
      />
      <CropMarks color="rgba(255,255,255,0.38)" inset={44} />

      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color={ED.mutedDark} size={21}>
          {shot.kicker || "NOIR / EDITORIAL"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 112, textAlign: "right" }}>
        <EdDisplay size={128} color="rgba(255,255,255,0.22)" letterSpacing="-0.04em">
          {shot.number || "01"}
        </EdDisplay>
      </div>

      <div style={{ position: "absolute", left: 200, bottom: 388, width: 900 }}>
        <Rule
          frame={f}
          startAt={14}
          color="rgba(255,255,255,0.34)"
          accent={accent}
          accentWidth={96}
          style={{ marginBottom: 26 }}
        />
        <MaskLines
          lines={lines}
          frame={f}
          startAt={16}
          stagger={5}
          size={lines.length > 1 ? 104 : 128}
          color={ED.white}
          font={ED.serifCn}
          weight={600}
          lineHeight={1.02}
        />
        {shot.title2 && (
          <div
            style={{
              marginTop: 20,
              fontFamily: ED.sans,
              fontSize: 27,
              letterSpacing: "0.14em",
              color: "rgba(255,255,255,0.72)",
            }}
          >
            {shot.title2}
          </div>
        )}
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
        <Meta color="rgba(255,255,255,0.6)" size={19}>
          {(shot.meta || []).join("  /  ")}
        </Meta>
        <PageNo n={shot.caption || "01 / 12"} />
      </div>
      {/* 顶部刊头线 */}
      <div style={{ position: "absolute", left: 200, right: 200, top: 190 }}>
        <Rule frame={f} startAt={0} duration={18} color="rgba(255,255,255,0.20)" accent={accent} accentWidth={56} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: W }} />
    </Stage>
  );
};
