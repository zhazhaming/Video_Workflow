// 03 · Photo Fill Type：照片填进巨型衬线字，像杂志封面标题；字内图像缓慢横移。
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, easeOutCubic, easeOutExpo, seg } from "../theme";
import {
  CropMarks,
  EdDisplay,
  Hairline,
  Meta,
  PageNo,
  Rule,
  Stage,
  shotProgress,
} from "../helpers";

export const PhotoFill: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);
  const reveal = easeOutExpo(seg(p, 0.04, 0.42));
  const drift = easeOutCubic(p);
  const words = (shot.title || "NOIR").split("\n").filter(Boolean);
  const src = shot.image ? staticFile(shot.image) : "";
  const big = words.length > 1 ? 250 : 360;

  return (
    <Stage bg={ED.paper} frame={frame} grain={0.07} vignette={0.12}>
      <AbsoluteFill style={{ background: "linear-gradient(160deg,#F6F4EF 0%,#E7E3D9 100%)" }} />
      <CropMarks color="rgba(9,9,10,0.28)" inset={44} />
      <div style={{ position: "absolute", left: 200, top: 130 }}>
        <Meta color={ED.mutedLight} size={21}>
          {shot.kicker || "PHOTO / TYPE"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 122, textAlign: "right" }}>
        <EdDisplay size={112} color="rgba(9,9,10,0.16)" letterSpacing="-0.04em">
          {shot.number || "03"}
        </EdDisplay>
      </div>

      <div
        style={{
          position: "absolute",
          left: 58,
          right: 58,
          top: 520,
          display: "flex",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            fontFamily: ED.serif,
            fontWeight: 600,
            fontSize: big,
            lineHeight: 0.86,
            letterSpacing: "-0.045em",
            textAlign: "center",
            backgroundImage: src ? `url("${src}")` : undefined,
            backgroundColor: ED.ink,
            backgroundSize: "cover",
            backgroundPosition: `${50 + drift * 8}% 50%`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            WebkitTextFillColor: "transparent",
            transform: `translateY(${(1 - reveal) * 26}px) scale(${0.96 + 0.04 * reveal})`,
            filter: "contrast(1.06) saturate(0.92)",
            opacity: 0.15 + 0.85 * reveal,
            whiteSpace: "pre-wrap",
          }}
        >
          {words.join("\n")}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 200,
          right: 200,
          bottom: 330,
        }}
      >
        <Rule frame={f} startAt={20} color="rgba(9,9,10,0.18)" accent={accent} accentWidth={92} />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginTop: 22,
            gap: 30,
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <div
              style={{
                fontFamily: ED.serifCn,
                fontSize: 34,
                lineHeight: 1.4,
                color: ED.ink,
                fontWeight: 600,
              }}
            >
              {shot.title2 || ""}
            </div>
            <Meta color="rgba(9,9,10,0.52)" size={19} style={{ marginTop: 16 }}>
              {(shot.meta || []).join("   /   ")}
            </Meta>
          </div>
          <PageNo n={shot.caption || "03 / 12"} color="rgba(9,9,10,0.5)" />
        </div>
      </div>

      <div style={{ position: "absolute", left: 200, right: 200, bottom: 244 }}>
        <Hairline color="rgba(9,9,10,0.14)" />
      </div>
      <div
        style={{
          position: "absolute",
          left: 200,
          bottom: 120,
          fontFamily: ED.mono,
          fontSize: 18,
          letterSpacing: "0.2em",
          color: "rgba(9,9,10,0.42)",
        }}
      >
        {shot.unit || "PHOTOGRAPHED IN SHENZHEN"}
      </div>
    </Stage>
  );
};
