// 镜内编排层（P1-A2）：一个镜头里排 3~5 个元素，各自 出场 → 停留 → 离场。
// 为什么需要它：一镜只有一个卡就是 PPT 感；元素按秒级时间轴依次登场/退场才有“编排”。
// 纯渲染：进度全部由 frame 推出（无 Math.random / Date / 网络），未知 el 返回 null（不崩）。
// 坐标是镜头内容层坐标（1080×1920，已随 DataVideo 的安全画幅缩放）。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { TimelineItem } from "./types";
import { envelope, ease, progressOf, type EaseName } from "./ease";
import type { ParallaxLayer } from "./primitives";
import {
  CountUp,
  LayerParallax,
  MaskReveal,
  PathGrow,
  SoftDepth,
  WordCascade,
  clamp01,
} from "./primitives";

export type ShotTimelineProps = {
  items: TimelineItem[];
  /** 本镜内的相对帧（Sequence 内的 useCurrentFrame，从 0 起） */
  frame: number;
  fps: number;
  /** 本镜在全片时间轴上的起始帧；镜内相对帧 = frame - shotStartFrame */
  shotStartFrame: number;
};

// 进场占整段生命的前 18%，离场占后 22%，中间 60% 是稳定停留（够人读完）。
const ENTER_RATIO = 0.18;
const EXIT_RATIO = 0.22;
const RISE = 18; // 进场位移 px（只给内容元素，铺满画面的原语不动）

/** el 别名 → 原语。统一小写并去掉分隔符后比对（"WordCascade"/"word-cascade" 都命中）。 */
const EL_MAP: Record<string, string> = {
  count: "count",
  countup: "count",
  number: "count",
  stat: "count",
  path: "path",
  pathgrow: "path",
  line: "path",
  flow: "path",
  mask: "mask",
  maskreveal: "mask",
  title: "mask",
  lines: "mask",
  cascade: "cascade",
  wordcascade: "cascade",
  words: "cascade",
  keyword: "cascade",
  parallax: "parallax",
  layerparallax: "parallax",
  layers: "parallax",
  depth: "depth",
  softdepth: "depth",
  focus: "depth",
};

const normKind = (el: unknown): string => {
  const key = String(el ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return EL_MAP[key] ?? "";
};

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const bool = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : undefined);
const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const strList = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined;

/** 原语本体：p 由时间轴算好，这里只做类型收窄 + 必要兜底（缺必填字段就不渲染）。 */
const renderEl = (
  kind: string,
  p: number,
  easeName: EaseName,
  P: Record<string, unknown>,
  boxW: number,
  boxH: number,
): React.ReactNode => {
  switch (kind) {
    case "count": {
      const to = num(P.to);
      if (to === undefined) return null; // 缺 to 会渲染成 NaN，宁可不显示
      return (
        <CountUp
          p={p}
          to={to}
          from={num(P.from)}
          prefix={str(P.prefix)}
          suffix={str(P.suffix)}
          decimals={num(P.decimals)}
          color={str(P.color)}
          size={num(P.size)}
          mono={bool(P.mono)}
          align={str(P.align) as "left" | "center" | "right" | undefined}
          settle={bool(P.settle)}
          easeName={easeName}
        />
      );
    }
    case "path": {
      const points = Array.isArray(P.points) ? (P.points as [number, number][]) : undefined;
      if (!points || points.length < 2) return null;
      return (
        <PathGrow
          p={p}
          points={points}
          width={boxW}
          height={boxH}
          color={str(P.color)}
          headColor={str(P.headColor)}
          strokeWidth={num(P.strokeWidth)}
          easeName={easeName}
          headSize={num(P.headSize)}
          dashed={bool(P.dashed)}
        />
      );
    }
    case "mask": {
      const text = str(P.text);
      const lines = strList(P.lines) ?? (text ? text.split("\n") : undefined);
      if (!lines || lines.length === 0) return null;
      return (
        <MaskReveal
          p={p}
          lines={lines}
          splitWords={bool(P.splitWords)}
          color={str(P.color)}
          accent={str(P.accent)}
          size={num(P.size)}
          weight={num(P.weight)}
          lineHeight={num(P.lineHeight)}
          easeName={easeName}
          staggerSec={num(P.staggerSec)}
          align={str(P.align) as "left" | "center" | undefined}
          serif={bool(P.serif)}
        />
      );
    }
    case "cascade": {
      const text = str(P.text);
      const words = strList(P.words) ?? (text ? text.split(/\s+/).filter(Boolean) : undefined);
      if (!words || words.length === 0) return null;
      return (
        <WordCascade
          p={p}
          words={words}
          color={str(P.color)}
          accent={str(P.accent)}
          accentFrom={num(P.accentFrom)}
          size={num(P.size)}
          weightFrom={num(P.weightFrom)}
          weightTo={num(P.weightTo)}
          staggerSec={num(P.staggerSec)}
          easeName={easeName}
          spaced={bool(P.spaced)}
          align={str(P.align) as "left" | "center" | undefined}
        />
      );
    }
    case "parallax": {
      const layers = Array.isArray(P.layers) ? (P.layers as ParallaxLayer[]) : undefined;
      if (!layers || layers.length === 0) return null;
      return (
        <LayerParallax
          p={p}
          layers={layers}
          width={boxW}
          height={boxH}
          range={num(P.range)}
          axis={str(P.axis) as "x" | "y" | undefined}
          background={str(P.background)}
        />
      );
    }
    case "depth": {
      const bg = str(P.bg);
      if (!bg) return null;
      return (
        <SoftDepth
          p={p}
          bg={bg}
          fg={str(P.fg)}
          width={boxW}
          height={boxH}
          blur={num(P.blur)}
          focusAt={num(P.focusAt)}
          easeName={easeName}
          vignette={num(P.vignette)}
          fgScale={num(P.fgScale)}
        />
      );
    }
    default:
      return null; // 未知 el：不崩、不占位
  }
};

const TimelineNode: React.FC<{
  item: TimelineItem;
  frame: number;
  fps: number;
  shotStartFrame: number;
  /** 同镜内的序号：未指定 y 时用它自动错开，避免多个元素叠在同一位置 */
  index: number;
}> = ({ item, frame, fps, shotStartFrame, index }) => {
  const kind = normKind(item.el);
  if (!kind) return null;

  const at = item.at > 0 ? item.at : 0;
  const dur = item.dur > 0 ? item.dur : 1;
  // 局部进度：镜内相对帧 → 该元素自己的 0~1
  const p = progressOf(frame - shotStartFrame, fps, at, dur);
  const easeName = (item.ease as EaseName) || "softOut";
  // 三段式存在度：进场 → 停留 → 离场。p 到头即回 0，元素自然消失（不会“留在画面上”）。
  const presence = envelope(p, {
    inRatio: ENTER_RATIO,
    outRatio: EXIT_RATIO,
    inEase: easeName,
    outEase: "softIn",
  });
  if (presence <= 0.004) return null; // 窗口之外不挂载（省渲染、避免 0 透明层挡事件）

  const P = (item.props ?? {}) as Record<string, unknown>;
  const boxW = num(P.width) ?? item.w ?? 1080;
  const boxH = num(P.height) ?? 1920;
  // 铺满画面的原语（parallax/depth）走整幅定位，其余默认水平居中、垂直 32% 高度
  const isFill = kind === "parallax" || kind === "depth";
  const x = num(item.x);
  const y = num(item.y);
  const centered = !isFill && x === undefined;
  const rise = isFill ? 0 : (1 - ease(easeName, clamp01(p / ENTER_RATIO))) * RISE;

  const style: React.CSSProperties = {
    position: "absolute",
    left: isFill ? (x ?? 0) : (x ?? "50%"),
    top: isFill ? (y ?? 0) : (y ?? `${28 + Math.min(index, 4) * 14}%`),
    width: isFill ? boxW : item.w ?? undefined,
    height: isFill ? boxH : undefined,
    opacity: presence,
    transform: `translate3d(${centered ? "-50%" : "0"}, ${rise}px, 0)`,
    willChange: "transform, opacity",
  };

  return <div style={style}>{renderEl(kind, p, easeName, P, boxW, boxH)}</div>;
};

/**
 * 镜内编排层：铺满一镜的绝对定位容器，按 item 的 at/dur 逐个挂载元素。
 * 未知 el / 缺必填字段 / 不在窗口内 → 返回 null，绝不让 props 里的手误打断渲染。
 */
export const ShotTimeline: React.FC<ShotTimelineProps> = ({
  items,
  frame,
  fps,
  shotStartFrame,
}) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {items.map((item, i) => (
        <TimelineNode
          key={`${item.el}-${item.at}-${i}`}
          item={item}
          frame={frame}
          fps={fps}
          shotStartFrame={shotStartFrame}
          index={i}
        />
      ))}
    </AbsoluteFill>
  );
};
