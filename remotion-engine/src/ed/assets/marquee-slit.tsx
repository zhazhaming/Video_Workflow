// 06 · Marquee Slit：全幅底片上开一条横向可见缝，缝外压黑，缝内照片正常显色；
// 上下两条跑马灯反向移动、速度不同，到 HOLD 末 easeOut 停住；OUT 时缝重新合拢。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { EdAssetProps } from "../types";
import { ED, clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, seg } from "../theme";
import { CropMarks, EdDisplay, EdImage, Hairline, Meta, PageNo, Stage, H, W, shotProgress } from "../helpers";

const SLIT_TOP = 740;
const SLIT_H = 400;

/**
 * 匀速巡航 → 后段余弦减速到 0（C1 连续）。half=0.5 时前半段等速、后半段缓停，
 * 到达 1 时刚好停住，不会回弹。
 */
const GAIN_HALF = 0.5;
const GAIN_DEN = GAIN_HALF + (1 - GAIN_HALF) * (2 / Math.PI);
const marqueeGain = (q: number) => {
  const s = clamp01(q);
  if (s <= GAIN_HALF) return s / GAIN_DEN;
  const u = (s - GAIN_HALF) / (1 - GAIN_HALF);
  return (GAIN_HALF + (1 - GAIN_HALF) * (2 / Math.PI) * Math.sin((Math.PI / 2) * u)) / GAIN_DEN;
};

export const MarqueeSlit: React.FC<EdAssetProps> = ({ shot, frame, start, duration, accent }) => {
  const f = frame - start;
  const p = shotProgress(frame, start, duration);

  const isRed = (shot.theme || "dark") === "red";
  const openE = easeOutExpo(seg(p, 0.02, 0.34));
  const exitE = easeInOutCubic(seg(p, 0.84, 1));

  // 缝在 IN 从一条 2px 线张开到 400px，OUT 再合拢；始终以 SLIT_TOP+200 为中线，闭合不回弹。
  const slitH = Math.max(2, SLIT_H * openE * (1 - 0.9 * exitE));
  const slitTop = SLIT_TOP + SLIT_H / 2 - slitH / 2;
  const zoom = 1.1 - 0.06 * easeOutCubic(seg(p, 0, 0.35));

  // 跑马灯：上带 40px/s 向左，下带 26px/s 向右，0.82p 处停住。
  // travel 用 GAIN_DEN 归一，保证“巡航段”的实测速度就是 40 / 26 px/s。
  const secs = Math.max(0.5, duration / 30);
  const span = 0.82;
  const cruise = Math.max(0.2, secs * span);
  const travelU = 40 * cruise * GAIN_DEN;
  const travelL = 26 * cruise * GAIN_DEN;
  const g = marqueeGain(seg(p, 0, span));
  const shiftU = -travelU * g;
  const shiftL = travelL * g;

  const titleText = (shot.title || "EDITORIAL").split("\n").join(" ");
  // 固定重复 8 次（带分隔符），保证两条带子始终宽于画幅。
  const bandStr = Array.from({ length: 8 }, () => titleText).join("   /   ");
  const typeO = easeOutCubic(seg(p, 0.05, 0.3)) * (1 - exitE);

  return (
    <Stage bg={ED.ink} frame={frame} grain={0.14} vignette={0.5}>
      {/* 缝内：整幅照片按画幅坐标固定，只有中间的横条可见 */}
      <AbsoluteFill
        style={{
          clipPath: `inset(${slitTop}px 0 ${Math.max(0, H - slitTop - slitH)}px 0)`,
        }}
      >
        <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
          <EdImage src={shot.image} filter="contrast(1.12) saturate(1.06) brightness(1.02)" position="50% 46%" />
        </AbsoluteFill>
      </AbsoluteFill>

      {/* 缝外压黑 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: Math.max(0, slitTop),
          background: "linear-gradient(180deg,#0A0A0B 0%,#000000 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: slitTop + slitH,
          width: W,
          height: Math.max(0, H - slitTop - slitH),
          background: "linear-gradient(0deg,#0A0A0B 0%,#000000 100%)",
        }}
      />

      {/* 缝上下两条 1px 细线 + 红色短段 */}
      <div
        style={{ position: "absolute", left: 0, top: slitTop - 1, width: W, height: 1, background: "rgba(255,255,255,0.32)" }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: slitTop + slitH,
          width: W,
          height: 1,
          background: "rgba(255,255,255,0.32)",
        }}
      />
      <div style={{ position: "absolute", left: 200, top: slitTop + slitH - 1, width: 120, height: 3, background: accent }} />

      {/* 上跑马灯：白，向左 */}
      <div style={{ position: "absolute", left: 0, top: 296, width: W, height: 118, overflow: "hidden", opacity: typeO }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 12,
            whiteSpace: "nowrap",
            transform: `translateX(${shiftU}px)`,
            fontFamily: ED.serif,
            fontSize: 80,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            lineHeight: 1,
            color: ED.white,
          }}
        >
          {bandStr}
        </div>
      </div>

      {/* 下跑马灯：红，向右 */}
      <div style={{ position: "absolute", left: 0, top: 1244, width: W, height: 118, overflow: "hidden", opacity: typeO }}>
        <div
          style={{
            position: "absolute",
            left: -travelL,
            top: 14,
            whiteSpace: "nowrap",
            transform: `translateX(${shiftL}px)`,
            fontFamily: ED.serif,
            fontSize: 68,
            fontWeight: 400,
            letterSpacing: "-0.01em",
            lineHeight: 1,
            color: isRed ? ED.ink : accent,
          }}
        >
          {bandStr}
        </div>
      </div>

      <CropMarks color="rgba(255,255,255,0.28)" inset={44} />

      {/* 刊头 */}
      <div style={{ position: "absolute", left: 200, top: 132 }}>
        <Meta color="rgba(255,255,255,0.6)" size={21}>
          {shot.kicker || "SLIT / 横缝"}
        </Meta>
      </div>
      <div style={{ position: "absolute", right: 200, top: 108, textAlign: "right" }}>
        <EdDisplay size={112} color="rgba(255,255,255,0.2)" letterSpacing="-0.04em">
          {shot.number || "06"}
        </EdDisplay>
      </div>
      <div style={{ position: "absolute", left: 200, right: 200, top: 190 }}>
        <Hairline color="rgba(255,255,255,0.14)" />
      </div>

      <div style={{ position: "absolute", right: 200, top: slitTop + slitH + 22 }}>
        <Meta color="rgba(255,255,255,0.42)" size={16}>
          SLIT / 35MM
        </Meta>
      </div>

      <div style={{ position: "absolute", left: 200, right: 200, bottom: 196 }}>
        <Hairline color="rgba(255,255,255,0.16)" />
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
        <Meta color="rgba(255,255,255,0.58)" size={18}>
          {(shot.meta || []).join("  /  ") || "MARQUEE / SLIT"}
        </Meta>
        <PageNo n={shot.caption || "06 / 12"} color="rgba(255,255,255,0.58)" />
      </div>
    </Stage>
  );
};
