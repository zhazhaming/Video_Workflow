// 整屏证据镜头（P1b+）：把一段真实录屏做成「有镜头运动的讲解画面」。
//
// 为什么单独一个文件：这里是「动效层」的唯一实现——相机关键帧、标注、动能标题、数据带。
// 之前只有一张静态窗口，一条片看下来像 PPT；AduNext 的质感来自**镜头在 UI 上移动 + 标注逐条出现 + 标题逐字落位**。
//
// 数据来自 ScreenSpec：
//   camera: [{t, zoom, cx, cy}]  t=镜内秒；cx/cy 是相机中心在基础裁切框里的归一化位置
//   marks:  [{at, dur, type, rect, text}]  rect 是**源帧归一化**坐标，会跟着相机走
import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ScreenMark, VisualSpec } from "./types";
import { clamp } from "./atmosphere";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,-apple-system,sans-serif';
const MONO = 'Consolas,"SFMono-Regular",Menlo,monospace';

type Item = { label: string; value: number | null };

function parseItems(items?: string[] | null): Item[] {
  return (items ?? []).slice(0, 4).map((raw) => {
    const text = String(raw);
    const idx = text.lastIndexOf("|");
    if (idx < 0) return { label: text, value: null };
    const tail = text.slice(idx + 1);
    if (!/\d/.test(tail)) return { label: text.slice(0, idx), value: null };
    const num = Number(tail.replace(/[^\d.\-]/g, ""));
    return { label: text.slice(0, idx), value: Number.isFinite(num) ? num : null };
  });
}

const easeOut = (p: number) => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
const CAMERA_KEYS_CACHE = new WeakMap<object, { t: number; zoom?: number | null; cx?: number | null; cy?: number | null }[]>();

const easeInOut = (p: number) => {
  const x = clamp(p, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export type Camera = { x: number; y: number; w: number; h: number; zoom: number };

/** 相机：在基础裁切框内做推拉摇移（aspect 恒定，所以窗口不会变形）。 */
export function cameraAt(
  screen: {
    crop?: [number, number, number, number] | null;
    zoom?: number | null;
    camera?: { t: number; zoom?: number | null; cx?: number | null; cy?: number | null }[] | null;
  },
  t: number,
): Camera {
  const [x, y, w, h] = screen.crop || [0, 0, 1, 1];
  const cameraInput = screen.camera;
  let keys = (cameraInput || []).filter((k) => typeof k.t === "number");
  if (cameraInput && typeof cameraInput === "object") {
    const cached = CAMERA_KEYS_CACHE.get(cameraInput);
    if (cached) {
      keys = cached;
    } else {
      keys = [...keys].sort((a, b) => a.t - b.t);
      CAMERA_KEYS_CACHE.set(cameraInput, keys);
    }
  }
  const baseZoom = clamp(Number(screen.zoom ?? 1), 1, 3.2);
  let zoom = baseZoom;
  let cx = 0.5;
  let cy = 0.5;
  if (keys.length > 0) {
    const sorted = keys;
    if (t <= sorted[0].t!) {
      zoom = sorted[0].zoom ?? baseZoom;
      cx = sorted[0].cx ?? 0.5;
      cy = sorted[0].cy ?? 0.5;
    } else if (t >= sorted[sorted.length - 1].t!) {
      const k = sorted[sorted.length - 1];
      zoom = k.zoom ?? baseZoom;
      cx = k.cx ?? 0.5;
      cy = k.cy ?? 0.5;
    } else {
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (t >= a.t! && t <= b.t!) {
          const p = easeInOut((t - a.t!) / Math.max(0.001, b.t! - a.t!));
          zoom = (a.zoom ?? baseZoom) + ((b.zoom ?? baseZoom) - (a.zoom ?? baseZoom)) * p;
          cx = (a.cx ?? 0.5) + ((b.cx ?? 0.5) - (a.cx ?? 0.5)) * p;
          cy = (a.cy ?? 0.5) + ((b.cy ?? 0.5) - (a.cy ?? 0.5)) * p;
        }
      }
    }
  } else {
    // 没有关键帧也要有呼吸：1.00 → 1.05 的极慢推近
    zoom = baseZoom * (1 + 0.05 * clamp(t / 8, 0, 1));
  }
  const z = clamp(zoom, 1, 3.2);
  const cw = w / z;
  const chh = h / z;
  const cx0 = clamp(x + cx * w - cw / 2, 0, Math.max(0, 1 - cw));
  const cy0 = clamp(y + cy * h - chh / 2, 0, Math.max(0, 1 - chh));
  return { x: cx0, y: cy0, w: cw, h: chh, zoom: z };
}

const Chrome: React.FC<{ label: string; h: number }> = ({ label, h }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: h,
      background: "linear-gradient(180deg, #171C24 0%, #12161D 100%)",
      borderBottom: "1px solid rgba(255,255,255,0.08)",
      display: "flex",
      alignItems: "center",
      padding: "0 18px",
      gap: 8,
    }}
  >
    {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
      <div key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c, opacity: 0.9 }} />
    ))}
    <div style={{ marginLeft: 14, fontFamily: MONO, fontSize: 16, letterSpacing: "0.06em", color: "rgba(255,255,255,0.42)" }}>
      {label}
    </div>
  </div>
);

export const ScreenPanel: React.FC<{
  spec: VisualSpec;
  accent: string;
  paper: boolean;
  maxW?: number;
  maxH?: number;
  chrome?: boolean;
  /** 镜内秒（相机关键帧用） */
  t?: number;
  /** 已经算好的相机（不传就按 t 现算） */
  cam?: Camera;
  style?: React.CSSProperties;
}> = ({ spec, accent, paper, maxW, maxH, chrome = false, t = 0, cam, style }) => {
  const { fps } = useVideoConfig();
  const screen = spec.screen;
  if (!screen) {
    return (
      <div
        style={{
          width: "100%",
          aspectRatio: "16/9",
          background: paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.06)",
          border: `1px solid ${paper ? "rgba(27,24,21,0.16)" : "rgba(255,255,255,0.14)"}`,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: accent,
          fontFamily: MONO,
          fontSize: 18,
          ...style,
        }}
      >
        SCREEN / missing
      </div>
    );
  }
  const c = cam ?? cameraAt(screen, t);
  const srcW = Math.max(1, screen.srcW || 1920);
  const srcH = Math.max(1, screen.srcH || 1080);
  const cw = Math.max(1, c.w * srcW);
  const ch = Math.max(1, c.h * srcH);
  const aspect = cw / ch;
  let pw: number | null = maxW ?? null;
  let ph: number | null = maxH ?? null;
  if (pw != null && ph != null) {
    if (pw / aspect > ph) pw = ph * aspect;
    else ph = pw / aspect;
  } else if (pw != null) {
    ph = pw / aspect;
  } else if (ph != null) {
    pw = ph * aspect;
  }
  const srcFps = Math.max(1, Number(screen.srcFps || fps));
  const startF = Math.max(0, Math.round((screen.start || 0) * srcFps));
  const endF = screen.end != null ? Math.max(startF + 1, Math.round(screen.end * srcFps)) : undefined;
  const barH = chrome ? 46 : 0;
  return (
    <div
      style={{
        position: "relative",
        width: pw != null ? pw : "100%",
        height: ph != null ? ph + barH : undefined,
        aspectRatio: pw != null && ph != null ? undefined : `${cw} / ${ch}`,
        maxHeight: "100%",
        overflow: "hidden",
        borderRadius: 12,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "#05070B",
        boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04) inset",
        ...style,
      }}
    >
      {chrome ? <Chrome label={screen.label || "video-workflow / 真实操作录屏"} h={barH} /> : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: barH, bottom: 0, overflow: "hidden" }}>
        <OffthreadVideo
          src={staticFile(screen.src)}
          startFrom={startF}
          endAt={endF}
          playbackRate={screen.speed || 1}
          muted
          style={{
            position: "absolute",
            width: `${(srcW / cw) * 100}%`,
            height: `${(srcH / ch) * 100}%`,
            left: `${((-c.x * srcW) / cw) * 100}%`,
            top: `${((-c.y * srcH) / ch) * 100}%`,
            objectFit: screen.fit || "cover",
          }}
        />
      </div>
    </div>
  );
};

// ---------- 标注层：跟随相机的高亮 / 聚光 / 标签 ----------

const MarkLayer: React.FC<{
  marks: ScreenMark[];
  cam: Camera;
  t: number;
  accent: string;
  width: number;
  height: number;
}> = ({ marks, cam, t, accent, width, height }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {marks.map((m, i) => {
        const dur = m.dur ?? 2.4;
        const age = t - m.at;
        if (age < 0 || age > dur + 0.5) return null;
        const inP = easeOut(age / 0.32);
        const outP = 1 - easeOut((age - dur) / 0.5);
        const a = Math.min(inP, outP);
        if (a <= 0.001) return null;
        const rect = m.rect || [0, 0, 1, 1];
        // 标注只画在相机视野内：先把矩形裁到视口，再换算成窗口坐标，避免溢出成“整条绿带”
        const rx0 = Math.max(rect[0], cam.x);
        const ry0 = Math.max(rect[1], cam.y);
        const rx1 = Math.min(rect[0] + rect[2], cam.x + cam.w);
        const ry1 = Math.min(rect[1] + rect[3], cam.y + cam.h);
        if (rx1 <= rx0 || ry1 <= ry0) return null;
        const left = ((rx0 - cam.x) / cam.w) * width;
        const top = ((ry0 - cam.y) / cam.h) * height;
        const w = ((rx1 - rx0) / cam.w) * width;
        const h = ((ry1 - ry0) / cam.h) * height;
        if (left > width + 40 || top > height + 40 || left + w < -40 || top + h < -40) return null;
        const color = m.color || accent;
        if (m.type === "spotlight") {
          return (
            <AbsoluteFill key={i} style={{ opacity: a * 0.72 }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: Math.max(0, top) }} />
              <div style={{ position: "absolute", left: 0, top: top + h, right: 0, bottom: 0, background: "#04060A" }} />
              <div style={{ position: "absolute", left: 0, top, width: Math.max(0, left), height: h, background: "#04060A" }} />
              <div style={{ position: "absolute", left: left + w, top, right: 0, height: h, background: "#04060A" }} />
              <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: Math.max(0, top), background: "#04060A" }} />
            </AbsoluteFill>
          );
        }
        if (m.type === "chip") {
          const chipH = 38;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 16,
                top: 14,
                opacity: a,
                transform: `translateY(${(1 - inP) * -10}px)`,
                background: color,
                color: "#07110C",
                fontWeight: 900,
                fontSize: 19,
                letterSpacing: "0.02em",
                padding: "0 13px",
                height: chipH,
                display: "flex",
                alignItems: "center",
                gap: 8,
                borderRadius: 6,
                boxShadow: `0 8px 22px ${color}44`,
                whiteSpace: "nowrap",
                fontFamily: FONT,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: 99, background: "#07110C", opacity: 0.55 }} />
              {m.text || ""}
            </div>
          );
        }
        // highlight / underline：边框 + 角标
        return (
          <div key={i} style={{ position: "absolute", left, top, width: w, height: h, opacity: a }}>
            <div
              style={{
                position: "absolute",
                inset: -6,
                border: `3px solid ${color}`,
                borderRadius: 10,
                boxShadow: `0 0 0 1px rgba(0,0,0,0.5), 0 0 28px ${color}66`,
                transform: `scale(${0.98 + 0.02 * inP})`,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: -6,
                background: `${color}14`,
                borderRadius: 10,
              }}
            />
            {m.type === "underline" ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: -14,
                  height: 6,
                  width: w * inP,
                  background: color,
                  borderRadius: 3,
                  boxShadow: `0 0 18px ${color}88`,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- 动能标题：逐字落位 + 强调色下划线 ----------

const KineticTitle: React.FC<{
  text: string;
  t: number;
  start?: number;
  size?: number;
  top?: number;
  color?: string;
  accent: string;
  width: number;
}> = ({ text, t, start = 0.06, size = 62, top = 140, color = "#fff", accent, width }) => {
  const chars = Array.from(text);
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        top,
        width,
        fontSize: size,
        fontWeight: 900,
        lineHeight: 1.08,
        letterSpacing: "-0.03em",
        color,
        maxHeight: 180,
        display: "flex",
        flexWrap: "wrap",
      }}
    >
      {chars.map((c, i) => {
        const p = easeOut((t - start - i * 0.022) / 0.34);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              whiteSpace: "pre",
              opacity: p,
              transform: `translateY(${(1 - p) * 26}px)`,
            }}
          >
            {c}
          </span>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: -14,
          height: 5,
          width: 96 * easeOut((t - start - 0.18) / 0.4),
          background: accent,
          borderRadius: 3,
          opacity: 0.9,
        }}
      />
    </div>
  );
};

export const FullEvidence: React.FC<{
  spec: VisualSpec;
  accent: string;
  paper?: boolean;
  font?: string;
  /** 镜内秒（相机/标注/入场都按它走）；不传则用帧号推 */
  t?: number;
  /** 镜长秒（底部播放头用） */
  shotDur?: number;
  captionReserve?: number;
}> = ({ spec, accent, paper = false, font, t, shotDur = 6, captionReserve = 520 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = t ?? frame / fps;
  const kind = String(spec.kind || "screen");
  const items = parseItems(spec.items);
  const kicker = spec.label || "";
  const title = spec.title || "";
  const screen = kind === "screen" ? spec.screen : null;
  const cam = screen ? cameraAt(screen, now) : null;

  const variant = (spec.variant || "hero") as "hero" | "screen" | "number";
  const isScreen = variant === "screen";
  const isNumber = variant === "number";
  const stageBottom = 1920 - captionReserve;
  const hasTitle = !!title;
  const metricsH = items.length > 0 && !isScreen ? 92 : 0;
  const panelTop = isScreen ? 0 : isNumber ? 620 : hasTitle ? 322 : 224;
  const pw = isScreen ? 1000 : 936;
  const panelH = isScreen
    ? Math.min(1560, stageBottom + 40)
    : Math.max(240, stageBottom - panelTop - metricsH - 24);
  // 高度按裁切比例算，短窗口时把标题-窗口空档压到 ≤220
  let ph = 420;
  if (screen) {
    const cw = Math.max(1, cam!.w * (screen.srcW || 1920));
    const ch = Math.max(1, cam!.h * (screen.srcH || 1080));
    ph = Math.min(panelH - (isScreen ? 0 : 46), pw / (cw / ch));
  }
  const winH = ph + (isScreen ? 0 : 46);
  const padTop = isScreen ? 0 : Math.max(0, Math.min(220, (panelH - winH) / 2));
  const panelY = panelTop + padTop;
  const metricsY = isScreen ? Math.min(stageBottom - metricsH + 10, winH - 150) : panelY + winH + 26;

  // 入场：窗口从 0.96 抬升 + 淡入，标题逐字落位，数据带错峰
  const winIn = easeOut((now - 0.02) / 0.55);
  const headIn = easeOut(now / 0.4);

  return (
    <AbsoluteFill style={{ background: "#06080C", fontFamily: font || FONT }}>
      {/* 舞台底：网格 + 顶部柔光（跟着相机中心轻微漂移，像有光源） */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          opacity: 0.9,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(720px 520px at ${26 + (cam ? cam.x * 60 : 30)}% ${18 + (cam ? cam.y * 30 : 20)}%, ${accent}1F 0%, transparent 62%)`,
        }}
      />
      {/* screen 版式：录屏铺满，标题压在上面，需要一层压暗保证可读 */}
      {isScreen ? (
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to bottom, rgba(4,6,10,0.94) 0%, rgba(4,6,10,0.78) 14%, rgba(4,6,10,0.18) 26%, rgba(4,6,10,0) 34%)",
          }}
        />
      ) : null}
      {/* kicker */}
      {kicker ? (
        <div
          style={{
            position: "absolute",
            left: 72,
            top: isScreen ? 66 : isNumber ? 448 : 100,
            display: "flex",
            alignItems: "center",
            gap: 14,
            opacity: headIn,
            transform: `translateX(${(1 - headIn) * -18}px)`,
          }}
        >
          <div style={{ width: 44 * headIn, height: 4, background: accent, borderRadius: 2 }} />
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: "0.22em", color: "rgba(255,255,255,0.62)" }}>
            {kicker}
          </div>
        </div>
      ) : null}

      {/* number 版式：一个大数字先立住结论，再给证据窗口 */}
      {isNumber && items.length > 0
        ? (() => {
            const raw = items[0].label;
            const mm = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(raw);
            const target = mm ? parseFloat(mm[2]) : 0;
            const k = easeOut((now - 0.12) / 0.7);
            const num = mm ? (Number.isInteger(target) ? Math.round(target * k) : (target * k).toFixed(1)) : null;
            const p = easeOut((now - 0.05) / 0.4);
            return (
              <div
                style={{
                  position: "absolute",
                  left: 72,
                  top: 176,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 24}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 150,
                    fontWeight: 900,
                    color: accent,
                    lineHeight: 0.98,
                    letterSpacing: "-0.045em",
                    fontVariantNumeric: "tabular-nums",
                    textShadow: `0 0 60px ${accent}33`,
                  }}
                >
                  {mm ? num : raw}
                </div>
                <div style={{ fontSize: 34, fontWeight: 800, color: "#fff", marginTop: 12, letterSpacing: "0.01em" }}>
                  {mm ? mm[3] : ""}
                </div>
              </div>
            );
          })()
        : null}

      {hasTitle ? (
        <KineticTitle
          text={title}
          t={now}
          accent={accent}
          size={isScreen ? 54 : isNumber ? 46 : 62}
          top={isScreen ? 96 : isNumber ? 500 : 140}
          width={isNumber ? 936 : isScreen ? 900 : 936}
        />
      ) : null}

      {/* 证据窗口：入场 + 相机运动 */}
      <div
        style={{
          position: "absolute",
          left: 72,
          top: panelY,
          width: 936,
          height: winH,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: winIn,
          transform: `translateY(${(1 - winIn) * 26}px) scale(${0.965 + 0.035 * winIn})`,
          transformOrigin: "50% 40%",
        }}
      >
        <div style={{ position: "relative", width: pw, height: winH }}>
          <ScreenPanel
            spec={spec}
            accent={accent}
            paper={false}
            maxW={pw}
            maxH={ph}
            chrome={!isScreen}
            t={now}
            cam={cam ?? undefined}
            style={isScreen ? { borderRadius: 0, border: "none", boxShadow: "none" } : undefined}
          />
          {/* 标注层裁剪在窗口内：高亮框永远不会溢出到画面外 */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: isScreen ? 0 : 46,
              height: ph,
              overflow: "hidden",
              borderRadius: isScreen ? 0 : "0 0 12px 12px",
            }}
          >
            {screen ? (
              <>
                <MarkLayer
                  marks={(screen.marks || []) as ScreenMark[]}
                  cam={cam!}
                  t={now}
                  accent={accent}
                  width={pw}
                  height={ph}
                />
                {/* 入场高光扫过：一眼“这条是动态的” */}
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    background: `linear-gradient(104deg, transparent 34%, ${accent}26 47%, rgba(255,255,255,0.16) 51%, transparent 64%)`,
                    transform: `translateX(${-130 + 260 * easeOut((now - 0.12) / 0.95)}%)`,
                    opacity: 1 - clamp((now - 1.15) / 0.35, 0, 1),
                    mixBlendMode: "screen",
                    pointerEvents: "none",
                  }}
                />
              </>
            ) : null}
          </div>
          {screen?.focus ? (
            <div
              style={{
                position: "absolute",
                right: 22,
                bottom: 22,
                width: 300,
                height: 220,
                padding: 8,
                borderRadius: 14,
                background: "rgba(6,8,12,0.92)",
                border: `2px solid ${accent}`,
                boxShadow: `0 16px 42px rgba(0,0,0,0.65), 0 0 24px ${accent}55`,
                zIndex: 4,
              }}
            >
              <ScreenPanel
                spec={{
                  ...spec,
                  screen: { ...screen, crop: screen.focus },
                }}
                accent={accent}
                paper={false}
                maxW={284}
                maxH={204}
                t={now}
              />
              <div
                style={{
                  position: "absolute",
                  left: 14,
                  top: 12,
                  fontFamily: MONO,
                  fontSize: 13,
                  color: "#fff",
                  background: `${accent}DD`,
                  padding: "3px 7px",
                  borderRadius: 4,
                }}
              >
                DETAIL
              </div>
            </div>
          ) : null}
          {/* 底部播放头：让“这段是播的”可感知 */}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "rgba(255,255,255,0.08)" }}>
            <div
              style={{
                width: `${clamp(now / Math.max(0.6, shotDur), 0, 1) * 100}%`,
                height: "100%",
                background: accent,
                boxShadow: `0 0 12px ${accent}88`,
              }}
            />
          </div>
        </div>
      </div>

      {/* 浮层大数字：压在窗口下沿，给这一镜一个“motion graphic”锚点 */}
      {!isNumber && !isScreen && items.length > 0
        ? (() => {
            const raw = items[0].label;
            const mm = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(raw);
            const p = easeOut((now - 0.95) / 0.45);
            if (p <= 0.001) return null;
            const target = mm ? parseFloat(mm[2]) : 0;
            const k = easeOut((now - 1.0) / 0.75);
            const num = mm ? (Number.isInteger(target) ? Math.round(target * k) : (target * k).toFixed(1)) : null;
            return (
              <div
                style={{
                  position: "absolute",
                  left: 44,
                  top: panelY + winH - 122,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 14}px) scale(${0.88 + 0.12 * p})`,
                  transformOrigin: "0% 100%",
                  background: "rgba(6,8,12,0.94)",
                  borderLeft: `6px solid ${accent}`,
                  borderRadius: 12,
                  padding: "12px 22px 14px",
                  boxShadow: "0 22px 54px rgba(0,0,0,0.62)",
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 15, letterSpacing: "0.2em", color: "rgba(255,255,255,0.5)" }}>
                  {(mm && mm[1].trim()) || "KEY METRIC"}
                </div>
                <div style={{ fontSize: 60, fontWeight: 900, color: "#fff", lineHeight: 1.06, fontVariantNumeric: "tabular-nums" }}>
                  {mm ? (
                    <>
                      {num}
                      <span style={{ fontSize: 26, marginLeft: 8, color: accent }}>{mm[3]}</span>
                    </>
                  ) : (
                    raw
                  )}
                </div>
              </div>
            );
          })()
        : null}

      {/* 数据带：错峰出现，数字有强调色 */}
      {isScreen && items.length > 0 ? (
        <AbsoluteFill
          style={{
            top: metricsY - 40,
            height: 190,
            background: "linear-gradient(to bottom, rgba(4,6,10,0) 0%, rgba(4,6,10,0.86) 55%, rgba(4,6,10,0.96) 100%)",
          }}
        />
      ) : null}
      {items.length > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 72,
            right: 72,
            top: metricsY,
            display: "flex",
            gap: 18,
          }}
        >
          {items.slice(1).map((it, i) => {
            const p = easeOut((now - 0.75 - i * 0.12) / 0.4);
            // 数字滚动：把 items 里第一个数字在 0.7s 内数上去（“38.7 秒/条”这种才有动感）
            const m = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(it.label);
            let text = it.label;
            if (m) {
              const target = parseFloat(m[2]);
              const k = easeOut((now - 0.9 - i * 0.12) / 0.75);
              const val = Number.isInteger(target) ? Math.round(target * k) : (target * k).toFixed(1);
              text = `${m[1]}${val}${m[3]}`;
            }
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  borderTop: "1px solid rgba(255,255,255,0.18)",
                  paddingTop: 14,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 14}px)`,
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 800, color: i === 0 ? accent : "#fff", fontVariantNumeric: "tabular-nums" }}>
                  {text}
                </div>
                {it.value != null ? (
                  <div style={{ fontFamily: MONO, fontSize: 16, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>
                    {it.value}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 底部压暗：字幕压在任何证据上都读得清 */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(6,8,12,0) 60%, rgba(6,8,12,0.75) 78%, rgba(6,8,12,0.96) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
