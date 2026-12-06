// FourThreeVideo —— 4:3 横屏版（1440×1080），真正重排的横屏字幕与数据场景。
// 与 DataVideo 共用 props / 预混音轨 / 时间轴；场景映射到 fourthree/Scenes43。
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { RenderProps, RenderShot } from "./types";
import { buildDataVideoTimeline, FPS, TRACK_OVERLAP } from "./timeline";
import type { Timeline } from "./timeline";
import { CameraWrap, TransitionIn } from "./motion";
import { DVFadeOut, DVGrain } from "./layers";
import { FONT_STACK, clamp } from "./atmosphere";
import { splitEmphasis } from "./Subtitle";
import { SAMPLE_DATAVIDEO } from "./sample";
import { SCENE43_MAP as SCENE43_TENCENT } from "../gen/tencent-company-2026/fourthree/Scenes43";
import { SCENE43_MAP as SCENE43_ALIBABA } from "../gen/alibaba-company-2026/fourthree/Scenes43";
import { SCENE43_MAP as SCENE43_TOKEN } from "../gen/wk49-ai-token/fourthree/Scenes43";
import { SCENE43_MAP as SCENE43_TRAINING } from "../gen/wk49-ai-training/fourthree/Scenes43";
import type { GenSceneProps } from "../gen/types";
import { buildGenSceneProps } from "./genSceneProps";

/** 4:3 场景映射按 pid 选择（scene.kind = gen:<pid>:<NN>），新增项目在此登记。 */
const SCENE43_MAPS: Record<string, Record<string, React.FC<GenSceneProps>>> = {
  "tencent-company-2026": SCENE43_TENCENT,
  "alibaba-company-2026": SCENE43_ALIBABA,
  "wk49-ai-token": SCENE43_TOKEN,
  "wk49-ai-training": SCENE43_TRAINING,
};

const scene43For = (kind: string | undefined): React.FC<GenSceneProps> | undefined => {
  if (!kind) return undefined;
  const pid = kind.split(":")[1];
  const map = pid ? SCENE43_MAPS[pid] : undefined;
  return map ? map[kind] : undefined;
};

const W = 1440;
const H = 1080;
const ACCENT = "#C8452D";

const Scene43View: React.FC<{
  shot: RenderShot;
  scene: Timeline["scenes"][number];
  index: number;
  accent: string;
}> = ({ shot, scene, index, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durFrames = Math.max(1, Math.round(scene.dur * fps));
  const p = clamp(frame / durFrames, 0, 1);
  const overlap = TRACK_OVERLAP[scene.enter] ?? 16;
  const Scene = scene43For(shot.scene?.kind);
  const marks = scene.lines.map((l) => ({
    start: l.start / Math.max(0.001, scene.dur),
    dur: l.dur / Math.max(0.001, scene.dur),
  }));
  const lines = scene.lines.map((l, lineIndex) => ({
    text: l.text,
    start: l.start,
    dur: l.dur,
    index: lineIndex,
  }));
  const sceneProps: GenSceneProps = buildGenSceneProps({
    shot,
    p,
    accent,
    seed: index * 17 + 3,
    marks,
    lines,
    layout: {
      width: W,
      height: H,
      safe: { x: 64, y: 100, w: 1312, h: 760 },
      subtitle: { top: 820, bottom: 1040 },
      card: { upper: 160, lower: 620, height: 300 },
      hud: { top: 80, left: 64 },
    },
  });
  const palette = shot.scene?.palette ?? shot.colors;

  return (
    <AbsoluteFill style={{ background: palette[0] ?? "#F5EFE4" }}>
      <TransitionIn kind={scene.enter} frames={overlap}>
        <CameraWrap camera={shot.camera || "push"} progress={p} intensity={shot.camIntensity ?? 1}>
          {Scene ? (
            <Scene {...sceneProps} />
          ) : (
            <AbsoluteFill
              style={{
                background: `linear-gradient(150deg, ${palette[0]}, ${palette[1]})`,
              }}
            />
          )}
        </CameraWrap>
      </TransitionIn>
    </AbsoluteFill>
  );
};

const Subtitle43: React.FC<{
  line: Timeline["scenes"][number]["lines"][number];
  localFrame: number;
  look: RenderProps["look"];
  accent: string;
}> = ({ line, localFrame, look, accent }) => {
  const paper = look?.bg === "paper" || look?.mode === "light";
  const ink = look?.ink || "#172337";
  const size = line.text.length > 24 ? 40 : line.text.length > 20 ? 44 : 48;
  const enter = clamp(localFrame / 7, 0, 1);
  const e = enter * enter * (3 - 2 * enter);
  const segments = splitEmphasis(line.text, line.emphasis);
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        bottom: 28,
        display: "flex",
        justifyContent: "center",
        opacity: e,
        transform: `translateY(${(1 - e) * 10}px)`,
      }}
    >
      <div
        style={{
          maxWidth: 1312,
          textAlign: "center",
          fontFamily: FONT_STACK,
          fontWeight: 800,
          fontSize: size,
          lineHeight: 1.28,
          color: paper ? ink : "#ffffff",
          textShadow: paper ? "0 2px 0 rgba(247,240,228,0.95), 0 0 18px rgba(247,240,228,0.9)" : "0 4px 18px rgba(0,0,0,0.55)",
          whiteSpace: "pre-wrap",
        }}
      >
        {segments.map((s, i) => (
          <span key={i} style={{ color: s.hit ? accent : undefined }}>
            {s.text}
          </span>
        ))}
      </div>
    </div>
  );
};

const ActiveSubtitle43: React.FC<{
  timeline: Timeline;
  look: RenderProps["look"];
  accent: string;
}> = ({ timeline, look, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const global = frame / fps;
  const local = global - timeline.offset;
  const scene = timeline.scenes.find((s) => local >= s.start && local < s.start + s.dur);
  if (!scene) return null;
  const inScene = local - scene.start;
  const line = scene.lines.find((l, i) => {
    const next = scene.lines[i + 1];
    const end = next ? next.start : l.start + l.dur + 0.25;
    return inScene >= l.start && inScene < end;
  });
  if (!line) return null;
  const localFrame = Math.round((inScene - line.start) * fps);
  return <Subtitle43 line={line} localFrame={localFrame} look={look} accent={accent} />;
};

export const FourThreeVideo: React.FC<RenderProps> = () => {
  const raw = getInputProps<RenderProps>();
  const props: RenderProps = raw && Array.isArray(raw.shots) && raw.shots.length > 0 ? raw : SAMPLE_DATAVIDEO;
  const timeline = useMemo(() => buildDataVideoTimeline(props), [props]);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const look = props.look ?? null;
  const paper = look?.bg === "paper" || look?.mode === "light";
  const accent = look?.accent || ACCENT;
  const grain = clamp(props.grainOpacity ?? 0.04, 0, 0.12);

  return (
    <AbsoluteFill style={{ width: W, height: H, background: paper ? "#F5EFE4" : "#0B0B10", fontFamily: FONT_STACK }}>
      {props.narrationAudio ? (
        <Audio src={staticFile(props.narrationAudio.src)} volume={props.narrationAudio.volume ?? 1} />
      ) : null}
      {props.bgm ? (
        <Audio
          src={staticFile(props.bgm.src)}
          volume={(f) => {
            const base = clamp(props.bgm?.volume ?? 0.55, 0, 1.4);
            const fi = interpolate(f, [0, fps * 1.2], [0, 1], { extrapolateRight: "clamp" });
            const fo = interpolate(f, [durationInFrames - fps * 2.2, durationInFrames - fps * 0.3], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return base * fi * fo;
          }}
        />
      ) : null}

      {props.shots.map((shot, i) => {
        const scene = timeline.scenes[i];
        const fromF = Math.round((timeline.offset + scene.start) * fps);
        const next = timeline.scenes[i + 1];
        const nextFrom = next ? Math.round((timeline.offset + next.start) * fps) : durationInFrames;
        const nextOverlap = next ? (TRACK_OVERLAP[next.enter] ?? 16) : 0;
        const ownOverlap = TRACK_OVERLAP[scene.enter] ?? 16;
        const durF = Math.min(
          durationInFrames - fromF,
          Math.max(Math.round(scene.dur * fps) + ownOverlap, nextFrom + nextOverlap - fromF),
        );
        return (
          <Sequence key={`shot43-${i}`} from={fromF} durationInFrames={durF}>
            <Scene43View shot={shot} scene={scene} index={i} accent={accent} />
          </Sequence>
        );
      })}

      <ActiveSubtitle43 timeline={timeline} look={look} accent={accent} />
      <DVGrain opacity={grain} />
      <DVFadeOut frames={Math.round(fps * 0.7)} color={paper ? "#F5EFE4" : "#0B0B10"} />
    </AbsoluteFill>
  );
};

export const FOUR_THREE_SIZE = { width: W, height: H, fps: FPS };
