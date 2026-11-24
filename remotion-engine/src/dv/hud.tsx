// 系列 HUD：左上栏目/集数、右上章节计数 + 顶部章节进度。
// 由 plan.header + plan.chapters 驱动；旧项目没有这两个字段时不渲染（零变化）。
import React from "react";
import { clamp } from "./atmosphere";
import type { ChapterSpec, HeaderSpec } from "./types";

export const DVHud: React.FC<{
  header: HeaderSpec;
  chapters?: ChapterSpec[] | null;
  frame: number;
  fps: number;
  durationInFrames: number;
  accent: string;
  paper: boolean;
}> = ({ header, chapters, frame, fps, durationInFrames, accent, paper }) => {
  const t = frame / fps;
  const list = chapters ?? [];
  let index = 0;
  for (let i = 0; i < list.length; i++) if (t >= list[i].start) index = i;
  const current = list[index];
  const total = list.length;
  const progress = clamp(frame / Math.max(1, durationInFrames), 0, 1);
  const ink = paper ? "rgba(18,20,26,0.92)" : "rgba(255,255,255,0.94)";
  const sub = paper ? "rgba(18,20,26,0.58)" : "rgba(255,255,255,0.62)";
  const shadow = paper ? "0 1px 8px rgba(244,241,232,0.9)" : "0 2px 10px rgba(0,0,0,0.75)";

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 40 }}>
      {/* 顶部轻压暗/提亮，保证 HUD 在任意画面上可读 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 250,
          background: paper
            ? "linear-gradient(180deg, rgba(244,241,232,0.55) 0%, rgba(244,241,232,0) 100%)"
            : "linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 98,
          left: 96,
          right: 96,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <div style={{ width: 7, height: 26, background: accent, borderRadius: 2 }} />
          {header.series ? (
            <span
              style={{
                fontSize: 26,
                fontWeight: 900,
                letterSpacing: 3,
                color: ink,
                textShadow: shadow,
                whiteSpace: "nowrap",
              }}
            >
              {header.series}
            </span>
          ) : null}
          {header.episode ? (
            <span
              style={{
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: 2,
                color: sub,
                border: `1px solid ${paper ? "rgba(18,20,26,0.22)" : "rgba(255,255,255,0.28)"}`,
                borderRadius: 4,
                padding: "2px 8px",
                whiteSpace: "nowrap",
              }}
            >
              {header.episode}
            </span>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          {current?.name ? (
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 1,
                color: sub,
                textShadow: shadow,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: 260,
              }}
            >
              {current.name}
            </span>
          ) : null}
          {total > 0 ? (
            <span style={{ fontSize: 22, fontWeight: 800, color: ink, textShadow: shadow }}>
              {String(index + 1).padStart(2, "0")}
              <span style={{ color: sub, fontWeight: 600 }}> / {String(total).padStart(2, "0")}</span>
            </span>
          ) : null}
          {header.tag ? (
            <span style={{ fontSize: 20, fontWeight: 700, color: accent, opacity: 0.95, whiteSpace: "nowrap" }}>
              {header.tag}
            </span>
          ) : null}
        </div>
      </div>

      {/* 章节进度：总进度 + 章节刻度 */}
      <div
        style={{
          position: "absolute",
          top: 158,
          left: 96,
          right: 96,
          height: 3,
          background: paper ? "rgba(18,20,26,0.14)" : "rgba(255,255,255,0.16)",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div style={{ width: `${progress * 100}%`, height: "100%", background: accent }} />
        {list.map((ch, i) => {
          const left = clamp(ch.start / Math.max(0.01, durationInFrames / fps), 0, 1) * 100;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${left}%`,
                top: 0,
                width: 2,
                height: "100%",
                background: paper ? "rgba(244,241,232,0.95)" : "rgba(8,10,16,0.9)",
                opacity: 0.9,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
