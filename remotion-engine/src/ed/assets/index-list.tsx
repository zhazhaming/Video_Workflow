// 04 · Index List：目录页。左栏 01–06 等宽序号，右栏衬线条目 + 右对齐数值，每行底部细线。
// IN：各行错峰 4 帧从 y+28 淡入，首行落定后一条红色短横线扫过；HOLD：整块匀速上漂 52px；
// OUT：版面轻微上抬淡出。巨大的 INDEX 轮廓字压底，右侧留一张低透明度小图。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, easeInOutCubic, easeOutCubic, seg } from "../theme";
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

/** 没有 meta 时的固定 5 条，格式 "标签|数值"。 */
const FALLBACK_ENTRIES = ["条目一|—", "条目二|—", "条目三|—", "条目四|—", "条目五|—"];

const ROW_H = 128;
const LIST_W = 936;
const LIST_TOP = 512;

export const IndexList: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);

  const theme = shot.theme || "dark";
  const isLight = theme === "light";
  const isRed = theme === "red";
  const bg = isRed ? ED.red : isLight ? ED.paper : ED.ink;
  const ink = isLight ? ED.ink : ED.white;
  const muted = isLight ? "rgba(9,9,10,0.52)" : isRed ? "rgba(255,255,255,0.68)" : ED.mutedDark;
  const line = isLight ? ED.lineLight : isRed ? "rgba(255,255,255,0.28)" : ED.lineDark;
  const ghost = isLight ? "rgba(9,9,10,0.10)" : isRed ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.11)";

  const rows = (shot.meta && shot.meta.length > 0 ? shot.meta : FALLBACK_ENTRIES).slice(0, 6);
  const entries = rows.map((rawRow) => {
    const parts = rawRow.split("|");
    return { label: (parts[0] || "").trim(), value: (parts[1] || "").trim() };
  });

  const titleLines = (shot.title || "").split("\n").filter(Boolean);
  const longest = titleLines.reduce((m, l) => Math.max(m, l.length), 1);
  const titleSize = longest > 9 ? 84 : longest > 7 ? 90 : 96;

  // HOLD 期间匀速上漂（不做缓动，保持“匀速漂移”的读数）；OUT 整体上抬淡出。
  const listY = -52 * seg(p, 0.35, 0.8);
  const out = easeInOutCubic(seg(p, 0.84, 1));

  // 首行落定（f≈24）后红线扫过，随后淡掉。
  const sweepX = -150 + easeInOutCubic(seg(f, 24, 40)) * (LIST_W + 150);
  const sweepO = 1 - seg(f, 34, 42);

  return (
    <Stage bg={bg} frame={frame} grain={isLight ? 0.07 : 0.12} vignette={isLight ? 0.13 : 0.5}>
      <AbsoluteFill
        style={{
          background: isLight
            ? "linear-gradient(165deg,#F7F6F1 0%,#E9E6DD 100%)"
            : isRed
              ? "linear-gradient(165deg,#E23A2E 0%,#A8231B 100%)"
              : "linear-gradient(165deg,#101012 0%,#050506 100%)",
        }}
      />
      <CropMarks color={isLight ? "rgba(9,9,10,0.22)" : "rgba(255,255,255,0.3)"} inset={44} />

      <AbsoluteFill style={{ opacity: 1 - 0.45 * out, transform: `translateY(${-16 * out}px)` }}>
        {/* 压底轮廓字 */}
        <div style={{ position: "absolute", left: -18, bottom: 232, pointerEvents: "none" }}>
          <EdDisplay
            size={320}
            color="transparent"
            letterSpacing="-0.05em"
            style={{ WebkitTextStroke: `2px ${ghost}`, WebkitTextFillColor: "transparent" }}
          >
            INDEX
          </EdDisplay>
        </div>

        {/* 右上小图 + 图注 */}
        <div
          style={{
            position: "absolute",
            right: 200,
            top: 150,
            width: 180,
            height: 240,
            overflow: "hidden",
            border: `1px solid ${line}`,
          }}
        >
          <EdImage
            src={shot.image}
            filter="grayscale(1) contrast(1.12) brightness(0.96)"
            opacity={isLight ? 0.26 : 0.34}
            position="50% 42%"
          />
        </div>
        <div style={{ position: "absolute", right: 200, top: 404 }}>
          <PageNo n={shot.number ? `FIG.${shot.number}` : "FIG.01"} color={muted} />
        </div>

        {/* 刊头 */}
        <div style={{ position: "absolute", left: 200, top: 132 }}>
          <Meta color={muted} size={21}>
            {shot.kicker || "INDEX / 目录"}
          </Meta>
        </div>
        <div style={{ position: "absolute", left: 200, top: 182, width: 700 }}>
          <MaskLines
            lines={titleLines}
            frame={f}
            startAt={4}
            stagger={5}
            size={titleSize}
            color={ink}
            font={ED.serifCn}
            weight={600}
            lineHeight={1.04}
          />
        </div>

        <div style={{ position: "absolute", left: 200, right: 200, top: 436 }}>
          <Rule frame={f} startAt={6} color={line} accent={accent} accentWidth={96} />
        </div>
        <div style={{ position: "absolute", left: 200, top: 464 }}>
          <Meta color={muted} size={17}>
            目录 / CONTENTS
          </Meta>
        </div>

        {/* 列表 */}
        <div
          style={{
            position: "absolute",
            left: 200,
            top: LIST_TOP,
            width: LIST_W,
            transform: `translateY(${listY}px)`,
          }}
        >
          <Hairline color={line} />
          {entries.map((e, i) => {
            const rowP = easeOutCubic(seg(f - 8 - i * 4, 0, 16));
            return (
              <div
                key={i}
                style={{
                  position: "relative",
                  height: ROW_H,
                  borderBottom: `1px solid ${line}`,
                  opacity: rowP,
                  transform: `translateY(${(1 - rowP) * 28}px)`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 44,
                    fontFamily: ED.mono,
                    fontSize: 30,
                    letterSpacing: "0.08em",
                    color: muted,
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div
                  style={{
                    position: "absolute",
                    left: 100,
                    right: 218,
                    top: 36,
                    fontFamily: ED.serifCn,
                    fontSize: 56,
                    fontWeight: 500,
                    lineHeight: 1,
                    color: ink,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {e.label}
                </div>
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: 58,
                    fontFamily: ED.mono,
                    fontSize: 26,
                    letterSpacing: "0.02em",
                    color: ink,
                    textAlign: "right",
                  }}
                >
                  {e.value}
                </div>
                {i === 0 && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: -1,
                      height: 2,
                      overflow: "hidden",
                      opacity: Math.max(0, sweepO),
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: 150,
                        height: 2,
                        background: accent,
                        transform: `translateX(${sweepX}px)`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {shot.title2 ? (
          <div
            style={{
              position: "absolute",
              left: 200,
              top: 1332,
              width: 620,
              fontFamily: ED.sans,
              fontSize: 26,
              lineHeight: 1.5,
              letterSpacing: "0.1em",
              color: muted,
            }}
          >
            {shot.title2}
          </div>
        ) : null}

        <div style={{ position: "absolute", left: 200, right: 200, bottom: 196 }}>
          <Hairline color={line} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 200,
            right: 200,
            bottom: 124,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <Meta color={muted} size={18}>
            {(shot.meta || []).slice(0, 3).map((m) => m.replace("|", " · ")).join("  /  ") || "ED. INDEX"}
          </Meta>
          <PageNo n={shot.caption || "04 / 12"} color={muted} />
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
