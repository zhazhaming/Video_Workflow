// 05 · Contact Sheet：3×2 接触印相。六格同一张底片的不同裁切（固定六个 background-position），
// 细边框与裁切标记先出、图像后淡入，错峰 4 帧；选中格红框 + SELECT 标签；整组在 HOLD 轻微上移。
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, easeInOutCubic, easeOutCubic, seg } from "../theme";
import {
  CropMarks,
  Hairline,
  MaskLines,
  Meta,
  PageNo,
  Rule,
  Stage,
  W,
  shotProgress,
} from "../helpers";

const CELL_W = 280;
const CELL_H = 360;
const GAP = 18;
const COLS = 3;
const GROUP_W = COLS * CELL_W + (COLS - 1) * GAP;
const LEFT = (W - GROUP_W) / 2;
const TOP = 384;

/** 固定六个裁切位置，模拟同一卷底片的不同取景（不用随机）。 */
const POS = ["12% 88%", "86% 18%", "48% 50%", "18% 24%", "82% 76%", "62% 8%"];

export const ContactSheet: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);

  const isRed = (shot.theme || "dark") === "red";
  const img = shot.image ? `url("${staticFile(shot.image)}")` : undefined;
  const img2 = shot.image2 ? `url("${staticFile(shot.image2)}")` : undefined;
  const n = parseInt((shot.number || "").replace(/[^0-9]/g, ""), 10);
  const sel = Number.isFinite(n) && n >= 1 && n <= 6 ? n - 1 : 2;

  const groupY = -10 * easeInOutCubic(seg(p, 0.35, 0.8));
  const out = easeInOutCubic(seg(p, 0.86, 1));

  const lines = (shot.title || "").split("\n").filter(Boolean);
  const titleSize = lines.length > 1 ? 76 : 86;
  const titleTop = 1192;
  const titleH = lines.length * titleSize * 1.05;
  const ruleTop = titleTop + titleH + 30;

  const markColor = "rgba(9,9,10,0.42)";

  return (
    <Stage bg={ED.paper} frame={frame} grain={0.05} vignette={0.12}>
      <AbsoluteFill style={{ background: "linear-gradient(170deg,#F8F7F3 0%,#E9E7DF 100%)" }} />
      {/* 极淡玫瑰色径向光 */}
      <AbsoluteFill
        style={{ background: "radial-gradient(66% 44% at 84% 8%, rgba(226,58,46,0.10), transparent 70%)" }}
      />
      <CropMarks color="rgba(9,9,10,0.2)" inset={44} />

      <AbsoluteFill style={{ opacity: 1 - 0.32 * out, transform: `translateY(${groupY}px)` }}>
        {/* 六格印相 */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const col = i % COLS;
          const row = Math.floor(i / COLS);
          const x = LEFT + col * (CELL_W + GAP);
          const y = TOP + row * (CELL_H + GAP);
          const t0 = 4 + i * 4;
          const bp = easeOutCubic(seg(f - t0, 0, 10)); // 边框 / 裁切标记
          const ip = easeOutCubic(seg(f - t0 - 5, 0, 18)); // 图像淡入
          const isSel = i === sel;
          const frameColor = isSel ? accent : markColor;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: y, width: CELL_W, height: CELL_H }}>
              <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "rgba(9,9,10,0.06)" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage: i % 2 === 1 && img2 ? img2 : img,
                    backgroundSize: "cover",
                    backgroundPosition: POS[i],
                    backgroundRepeat: "no-repeat",
                    opacity: ip,
                    filter: "saturate(0.92) contrast(1.14) brightness(0.98)",
                    transform: `scale(${1.03 - 0.03 * ip})`,
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  border: `${isSel ? 2 : 1}px solid ${frameColor}`,
                  clipPath: `inset(0 0 ${Math.max(0, (1 - bp) * 100)}% 0)`,
                  opacity: bp,
                }}
              />
              <CropMarks
                color={isSel ? accent : markColor}
                inset={-9}
                arm={15}
                thickness={1.2}
                opacity={bp}
              />
              <div
                style={{
                  position: "absolute",
                  left: 8,
                  top: 8,
                  padding: "3px 7px",
                  background: "rgba(9,9,10,0.55)",
                  fontFamily: ED.mono,
                  fontSize: 14,
                  letterSpacing: "0.16em",
                  color: "rgba(255,255,255,0.92)",
                  opacity: ip,
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </div>
              {isSel && (
                <div
                  style={{
                    position: "absolute",
                    left: 8,
                    bottom: 8,
                    padding: "4px 8px",
                    background: accent,
                    fontFamily: ED.mono,
                    fontSize: 13,
                    letterSpacing: "0.22em",
                    color: isRed ? ED.ink : ED.white,
                    opacity: ip,
                  }}
                >
                  SELECT
                </div>
              )}
            </div>
          );
        })}

        {/* 刊头 */}
        <div style={{ position: "absolute", left: 200, top: 132 }}>
          <Meta color={ED.mutedLight} size={21}>
            {shot.kicker || "CONTACT SHEET / 选片"}
          </Meta>
        </div>
        <div style={{ position: "absolute", right: 200, top: 138, textAlign: "right" }}>
          <Meta color="rgba(9,9,10,0.4)" size={16}>
            6 FRAMES · 35MM
          </Meta>
        </div>
        <div style={{ position: "absolute", left: 200, right: 200, top: 190 }}>
          <Hairline color="rgba(9,9,10,0.16)" />
        </div>

        {/* 标题 */}
        <div style={{ position: "absolute", left: 200, top: titleTop, width: 780 }}>
          <MaskLines
            lines={lines}
            frame={f}
            startAt={14}
            stagger={5}
            size={titleSize}
            color={ED.ink}
            font={ED.serifCn}
            weight={600}
            lineHeight={1.05}
          />
        </div>
        <div style={{ position: "absolute", left: 200, right: 200, top: ruleTop }}>
          <Rule frame={f} startAt={18} color="rgba(9,9,10,0.18)" accent={accent} accentWidth={104} />
        </div>
        <div style={{ position: "absolute", right: 200, top: ruleTop + 2, textAlign: "right" }}>
          <Meta color="rgba(9,9,10,0.42)" size={16}>
            {`SELECT ${String(sel + 1).padStart(2, "0")}`}
          </Meta>
        </div>

        {shot.title2 ? (
          <div
            style={{
              position: "absolute",
              left: 200,
              top: ruleTop + 28,
              width: 640,
              fontFamily: ED.sans,
              fontSize: 25,
              lineHeight: 1.5,
              letterSpacing: "0.08em",
              color: ED.mutedLight,
            }}
          >
            {shot.title2}
          </div>
        ) : null}

        <div style={{ position: "absolute", left: 200, right: 200, bottom: 196 }}>
          <Hairline color="rgba(9,9,10,0.14)" />
        </div>
        <div
          style={{
            position: "absolute",
            left: 200,
            right: 200,
            bottom: 128,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <Meta color="rgba(9,9,10,0.5)" size={18}>
            {(shot.meta || []).join("  /  ") || "CONTACT SHEET"}
          </Meta>
          <PageNo n={shot.caption || "05 / 12"} color="rgba(9,9,10,0.5)" />
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
