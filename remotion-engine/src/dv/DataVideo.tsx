// DataVideo 主合成：1080×1920 竖屏口播短视频。
// 时间轴与 backend voice.py mix_line_track 逐帧对齐（见 dv/timeline.ts）。
// 音频优先级：narrationAudio 整轨预混 > 逐句 audio 兜底；两者都无则纯画面。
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
import type { AtmosphereSpec, LookSpec, RenderProps, RenderShot } from "./types";
import { buildDataVideoTimeline, FPS, INTRO_FRAMES, TRACK_OVERLAP } from "./timeline";
import type { Timeline } from "./timeline";
import { FONT_STACK, clamp, rand } from "./atmosphere";
import { SAMPLE_DATAVIDEO } from "./sample";
import { DVAtmosphere, DVGrain, DVProgress, DVVignette, DVFadeOut } from "./layers";
import { CameraWrap, TransitionIn, cameraForLine } from "./motion";
import { DVSubtitle } from "./Subtitle";
import { DVOverlay } from "./Overlays";
import { DVVisual, FullEvidence } from "./visual";
import { ShotTimeline } from "./ShotTimeline";
import { DVHud } from "./hud";
import { DVTitleCard } from "./TitleCard";
import { GEN_SCENES } from "../gen/registry";
import { buildGenSceneProps } from "./genSceneProps";

const DEFAULT_ACCENT = "#FFD166";

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 100000);
}

// ---------- 单镜背景：gen 场景 > 图片 > 渐变 ----------

const GenSceneView: React.FC<{
  kind: string;
  shot: RenderShot;
  progress: number;
  accent: string;
  marks: { start: number; dur: number }[];
  lines: { text: string; start: number; dur: number; index: number }[];
  layout: {
    width: number;
    height: number;
    safe: { x: number; y: number; w: number; h: number };
    subtitle: { top: number; bottom: number };
    card: { upper: number; lower: number; height: number };
    hud: { top: number; left: number };
  };
}> = ({ kind, shot, progress, accent, marks, lines, layout }) => {
  const Comp = GEN_SCENES[kind];
  if (!Comp) return null;
  const sceneProps = buildGenSceneProps({
    shot,
    p: progress,
    accent,
    seed: hashStr(kind) % 9973,
    marks,
    lines,
    layout,
  });
  return <Comp {...sceneProps} />;
};

const SceneBackdrop: React.FC<{
  shot: RenderShot;
  progress: number;
  accent: string;
  paper: boolean;
  paperBg: string;
  paperBg2: string;
  marks: { start: number; dur: number }[];
  lines: { text: string; start: number; dur: number; index: number }[];
  layout: {
    width: number;
    height: number;
    safe: { x: number; y: number; w: number; h: number };
    subtitle: { top: number; bottom: number };
    card: { upper: number; lower: number; height: number };
    hud: { top: number; left: number };
  };
}> = ({ shot, progress, accent, paper, paperBg, paperBg2, marks, lines, layout }) => {
  const scene = shot.scene;
  // gen 场景必须已在 registry 注册；未注册的 kind（AI 幻觉/历史遗留）回退图片/渐变
  if (scene?.kind && scene.kind.startsWith("gen:") && GEN_SCENES[scene.kind]) {
    return (
      <GenSceneView
        kind={scene.kind}
        shot={shot}
        progress={progress}
        accent={accent}
        marks={marks}
        lines={lines}
        layout={layout}
      />
    );
  }
  const [c1, c2] = shot.colors;
  if (shot.image) {
    const fx = clamp(shot.focal?.[0] ?? 0.5, 0, 1);
    const fy = clamp(shot.focal?.[1] ?? 0.5, 0, 1);
    const drift = (progress - 0.5) * 2.4;
    return (
      <AbsoluteFill>
        <img
          src={staticFile(shot.image)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: `${fx * 100}% ${fy * 100}%`,
            transform: `scale(1.08) translateY(${drift}%)`,
          }}
        />
        {/* 轻压暗保证字幕可读 */}
        <AbsoluteFill style={{ background: "rgba(0,0,0,0.18)" }} />
        {/* 批次二 M8 出处角标：真实图片必须能回答「这张图哪来的」 */}
        {shot.source ? (
          <div
            style={{
              position: "absolute",
              right: 36,
              bottom: 380,
              fontSize: 20,
              fontWeight: 600,
              color: "rgba(255,255,255,0.82)",
              background: "rgba(0,0,0,0.34)",
              padding: "6px 14px",
              borderRadius: 8,
            }}
          >
            {shot.source}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }
  const a = paper ? paperBg : c1;
  const b = paper ? paperBg2 : c2;
  const spotSeed = hashStr(shot.lines[0]?.id ?? "s");
  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${a} 0%, ${b} 100%)` }}>
      {/* 低饱和强调色光斑，避免纯渐变单调 */}
      {[0, 1].map((i) => {
        const x = 16 + rand(spotSeed + i) * 68;
        const y = 14 + rand(spotSeed + i + 5) * 66;
        const pul = 0.5 + 0.5 * Math.sin(progress * Math.PI * 2 + i * 2.4);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: 560,
              height: 560,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${accent}${Math.round(8 + pul * 10).toString(16)} 0%, transparent 70%)`,
              filter: "blur(6px)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- 单镜 ----------

const SceneView: React.FC<{
  shot: RenderShot;
  sceneIndex: number;
  timeline: Timeline;
  look: LookSpec | null;
  accent: string;
  paper: boolean;
  paperBg: string;
  paperBg2: string;
  bodyFont: string;
  displayFont: string;
  pulseOn: boolean;
  safe: number;
}> = ({ shot, sceneIndex, timeline, look, accent, paper, paperBg, paperBg2, bodyFont, displayFont, pulseOn, safe }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = timeline.scenes[sceneIndex];
  // 整屏证据（P1b）：这一镜由 FullEvidence 接管场景层——不缩安全画幅、不显示镜标签、
  // 不吃纸色底，字幕仍然压在最上层。它是一等公民，不是“卡片放大”。
  const visual = shot.visual;
  const isFullEvidence = !!visual && visual.layout === "full";
  // 章节底色：light=纸感深墨，dark=暗场白字；缺省跟全局 look（旧项目零变化）。
  const shotPaper = isFullEvidence
    ? false
    : shot.surface === "dark"
      ? false
      : shot.surface === "light"
        ? true
        : paper;
  const shotInk = shotPaper ? look?.ink || "#1B1B22" : "#FFFFFF";
  const shotLook: LookSpec | null =
    shotPaper === paper
      ? look
      : { ...(look ?? {}), mode: shotPaper ? "light" : "dark", bg: shotPaper ? "paper" : "dark" };
  const durFrames = Math.round(scene.dur * fps);
  const progress = clamp(frame / Math.max(1, durFrames), 0, 1);
  const enter = scene.enter;
  const overlapFrames = TRACK_OVERLAP[enter] ?? 16;

  // 每句字幕的时间窗（镜内相对帧）：出现到下一句开始（末句到句尾+留白）
  const lineWindows = scene.lines.map((l, li) => {
    const startF = Math.round(l.start * fps);
    const next = scene.lines[li + 1];
    const endF = next
      ? Math.round(next.start * fps)
      : Math.round((l.start + l.dur + 0.25) * fps);
    return { line: l, startF, endF };
  });
  const activeIndex = lineWindows.findIndex((w) => frame >= w.startF && frame < w.endF);
  const activeLine = activeIndex >= 0 ? lineWindows[activeIndex] : null;

  // 逐句“呼吸”：每句开头 8 帧一次 0.8% 的推近，随后缓出回位。
  // 它不替换运镜，只是让 8s 长镜里每 2~3s 有一点画面事件（P1）。
  const lineT = activeLine ? clamp((frame - activeLine.startF) / 9, 0, 1) : 1;
  const lineEase = lineT * lineT * (3 - 2 * lineT);
  const linePulse = pulseOn ? 1 + 0.008 * (1 - lineEase) : 1;

  // 镜内节奏脉冲（可选，motionPulse 控制）：即使一场戏里没有新字幕，也每 5 秒给一次 0.8% 的推近。
  // 它不是切镜规则——分镜点由 plan 决定；脉冲只负责镜头内的节奏。
  // P2：props.motionPulse=false 时完全关闭，交给 plan 的真实画面事件。
  const beatAge = frame % Math.max(1, Math.round(5 * fps));
  const beatPulse = pulseOn ? 1 + 0.008 * (1 - clamp(beatAge / 9, 0, 1)) : 1;

  // 画面事件卡（visual）：镜内 at/dur 决定出现窗口；缺省在镜头的 12% 处出现。
  const visualAt = clamp(visual?.at ?? 0.12, 0, 0.9);
  const visualDur = clamp(
    visual?.dur ?? Math.min(4.2, Math.max(1.2, scene.dur * 0.55)),
    1.0,
    Math.max(1.0, scene.dur - 0.2),
  );
  const visualStartF = Math.round(visualAt * durFrames);
  const visualFrames = Math.round(visualDur * fps);
  const visualActive = !!visual && frame >= visualStartF && frame < visualStartF + visualFrames;

  // 逐句时间窗（归一化到本镜），交给 gen 场景做“事件驻留”的数据游标。
  const marks = scene.lines.map((l) => ({
    start: l.start / Math.max(0.001, scene.dur),
    dur: l.dur / Math.max(0.001, scene.dur),
  }));
  // P2：把台词与安全区交给 gen 场景，场景可跟旁白推进、主动避开字幕/卡片带
  const genLines = scene.lines.map((l, idx) => ({
    text: shot.lines[idx]?.text ?? "",
    start: l.start,
    dur: l.dur,
    index: idx,
  }));
  const genLayout = {
    width: 1080,
    height: 1920,
    safe: { x: 185, y: 300, w: 710, h: 1160 },
    subtitle: { top: 1400, bottom: 1860 },
    card: { upper: 372, lower: 1056, height: 420 },
    hud: { top: 170, left: 72 },
  };

  const grade = shot.grade;
  const filter = [
    grade?.contrast != null ? `contrast(${grade.contrast})` : "contrast(1.06)",
    grade?.saturate != null ? `saturate(${grade.saturate})` : "saturate(1.05)",
    grade?.brightness != null ? `brightness(${grade.brightness})` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const tintOpacity = grade?.tintOpacity ?? 0.14;

  const camera = cameraForLine(shot, activeIndex >= 0 ? activeIndex : 0, sceneIndex);
  const intensity = shot.camIntensity ?? 1;
  const atmo: AtmosphereSpec | null = shot.atmosphere ?? look?.atmosphere ?? null;

  return (
    // 安全画幅：整镜（含背景/字幕/标签）缩到中央，被平台全屏裁掉的正好是纸色边框。
    // 外层铺同色系渐变，缩放后四边不会露出突兀底色。
    <AbsoluteFill
      style={{
        filter,
        background: shotPaper
          ? `linear-gradient(158deg, ${shot.colors[0]} 0%, ${shot.colors[1]} 100%)`
          : "linear-gradient(158deg, #0B0E14 0%, #161B26 100%)",
      }}
    >
      {/* 边框区域也吃一层同参数调色罩，避免安全画幅出现明暗接缝 */}
      {!isFullEvidence ? (
        <AbsoluteFill
          style={{
            background: shot.colors[1],
            mixBlendMode: "soft-light",
            opacity: tintOpacity,
          }}
        />
      ) : null}

      {/* 整屏证据不缩安全画幅：它就是 1080×1920 的舞台；普通镜头仍按 safe 缩到中央 */}
      <AbsoluteFill style={{ transform: `scale(${isFullEvidence ? 1 : safe})`, transformOrigin: "50% 50%" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${linePulse * beatPulse})`,
          transformOrigin: "50% 50%",
        }}
      >
        <TransitionIn kind={enter} frames={overlapFrames}>
          {/* 实底放在 TransitionIn 内部：dissolve 时跟着淡入（能看见上一镜），
              slide/zoom/whip 时不透明（盖住上一镜，避免双标题重影）。 */}
          <AbsoluteFill style={{ background: shotPaper ? shot.colors[0] : "#0B0E14" }} />
          {isFullEvidence && visual ? (
            <FullEvidence
              spec={visual}
              accent={accent}
              paper={false}
              font={bodyFont}
              t={frame / fps}
              shotDur={scene.dur}
            />
          ) : (
            <CameraWrap camera={camera} progress={progress} intensity={intensity}>
              <SceneBackdrop
                shot={shot}
                progress={progress}
                accent={accent}
                paper={shotPaper}
                paperBg={paperBg}
                paperBg2={paperBg2}
                marks={marks}
                lines={genLines}
                layout={genLayout}
              />
            </CameraWrap>
          )}
          {/* 调色罩：整屏证据是“屏幕”，不套纸色柔光 */}
          {!isFullEvidence ? (
            <AbsoluteFill
              style={{
                background: shot.colors[1],
                mixBlendMode: "soft-light",
                opacity: tintOpacity,
              }}
            />
          ) : null}
        </TransitionIn>
      </div>

      {/* 暗场章节：压暗场景但保留字幕/标签的对比度（不改变场景组件源码） */}
      {!shotPaper && !isFullEvidence ? <AbsoluteFill style={{ background: "rgba(6,8,14,0.28)" }} /> : null}

      {/* 整屏证据自带舞台与压暗，不再叠氛围/浮层/旧镜标签，避免“两套标题打架” */}
      {!isFullEvidence ? <DVAtmosphere spec={atmo} frame={frame} /> : null}

      {!isFullEvidence && shot.overlay && <DVOverlay spec={shot.overlay} accent={accent} />}

      {/* 镜头标签（year / label）：图片镜头也显示——ComfyUI 插画无水印，label 有米白小板保证可读 */}
      {!isFullEvidence && (shot.year || shot.label) && (
        <div
          style={{
            position: "absolute",
            top: 170,
            left: 72,
            display: "flex",
            alignItems: "center",
            gap: 14,
            zIndex: 30,
            opacity: interpolate(frame, [4, 16], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {shot.year ? (
            <span
              style={{
                background: accent,
                color: "#14141c",
                fontWeight: 900,
                fontSize: 34,
                borderRadius: 10,
                padding: "6px 18px",
              }}
            >
              {shot.year}
            </span>
          ) : null}
          {shot.label ? (
            <span
              style={{
                color: shotPaper ? "rgba(20,17,15,0.9)" : "rgba(255,255,255,0.92)",
                fontWeight: 700,
                fontSize: 34,
                textShadow: shotPaper ? "0 2px 10px rgba(244,241,232,0.9)" : "0 2px 10px rgba(0,0,0,0.6)",
                // 图片镜头：标签下垫米白小板（插画顶部常是深色区域，墨字会被吃掉）
                ...(shotPaper && shot.image
                  ? {
                      background: "rgba(244,239,230,0.9)",
                      borderRadius: 10,
                      padding: "5px 16px",
                      border: "1px solid rgba(27,24,21,0.14)",
                      boxShadow: "0 6px 18px rgba(27,24,21,0.2)",
                      textShadow: "none",
                    }
                  : {}),
              }}
            >
              {shot.label}
            </span>
          ) : null}
        </div>
      )}

      {/* 画面事件卡：数据/对比/关键词，压在背景之上、字幕之下 */}
      {visualActive && visual && visual.layout !== "full" ? (
        <DVVisual
          spec={visual}
          accent={accent}
          paper={shotPaper}
          age={frame - visualStartF}
          // gen 场景的标题/主体多在上半部：有 scene 时卡片下移，避免盖住场景标题
          placement={shot.scene ? "lower" : "upper"}
          font={bodyFont}
          inkColor={shotInk}
        />
      ) : null}

      {/* 镜内编排层（P1-A2）：timeline 元素压在背景/事件卡之上、字幕之下；
          shot.timeline 缺省时整层不渲染，老 props 行为零变化 */}
      {shot.timeline?.length ? (
        <ShotTimeline items={shot.timeline} frame={frame} fps={fps} shotStartFrame={0} />
      ) : null}

      {/* 当前句字幕 */}
      {activeLine && (
        <div style={{ position: "absolute", inset: 0, zIndex: 200, pointerEvents: "none" }}>
          <DVSubtitle
            key={activeLine.line.id}
            line={activeLine.line}
            look={shotLook}
            accent={accent}
            font={bodyFont}
            entering={interpolate(
              frame,
              [activeLine.startF, activeLine.startF + 7],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )}
            age={frame - activeLine.startF}
            plate={!!shot.image && shotPaper}
          />
        </div>
      )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Studio 预览样例（无 --props 时）见 dv/sample.ts ----------

// ---------- 主组件 ----------

export const DataVideo: React.FC<RenderProps> = () => {
  const raw = getInputProps<RenderProps>();
  const props: RenderProps =
    raw && Array.isArray(raw.shots) && raw.shots.length > 0 ? raw : SAMPLE_DATAVIDEO;
  const timeline = useMemo(() => buildDataVideoTimeline(props), [props]);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const look = props.look ?? null;
  const paper = look?.bg === "paper" || look?.mode === "light";
  const accent = look?.accent || DEFAULT_ACCENT;
  // P2：look 的字体/纸色真正生效；缺省保持旧行为
  const bodyFont = look?.typography?.body || FONT_STACK;
  const displayFont = look?.typography?.display || bodyFont;
  const paperBg = look?.palette?.[0] || "#f4efe6";
  const paperBg2 = look?.palette?.[1] || "#e7dfcf";
  const pulseOn = props.motionPulse !== false;
  const sfxOn = props.sfx !== false;
  const grainOpacity = clamp(props.grainOpacity ?? 0.05, 0, 0.28);
  const vignette = look?.vignette ?? 0.8;
  const intro = props.titleCard !== false;
  // 安全画幅（抖音全屏 cover 会裁左右约 13%）：0.6~1，1 = 旧行为。
  const safe = clamp(props.safeScale ?? 1, 0.6, 1);
  // HUD 跟随当前章节底色：暗场章节用白字，否则沿用全局 look（旧项目无 chapters 时不变）。
  const now = frame / fps;
  const curChapter = (props.chapters ?? []).find((c) => now >= c.start && now < c.end);
  const hudPaper = curChapter?.surface ? curChapter.surface !== "dark" : paper;

  // 整屏证据镜头：系列 HUD 让位（否则栏目名会压在证据标题上，两套标题打架）
  const activeShotIndex = (() => {
    let idx = -1;
    props.shots.forEach((_, i) => {
      const sc = timeline.scenes[i];
      const from = Math.round((timeline.offset + sc.start) * FPS);
      const to =
        i + 1 < props.shots.length
          ? Math.round((timeline.offset + timeline.scenes[i + 1].start) * FPS)
          : durationInFrames;
      if (frame >= from && frame < to) idx = i;
    });
    return idx;
  })();
  const hudHidden =
    activeShotIndex >= 0 && props.shots[activeShotIndex]?.visual?.layout === "full";

  return (
    <AbsoluteFill style={{ background: paper ? paperBg : "#0b0b10", fontFamily: bodyFont }}>
      {/* 整轨预混旁白：从 0 开始播放（轨道内部已含 offset 静音头） */}
      {props.narrationAudio ? (
        <Audio
          src={staticFile(props.narrationAudio.src)}
          volume={props.narrationAudio.volume ?? 1}
        />
      ) : (
        /* 逐句兜底：预混失败时按同一时间轴逐句播放 */
        props.shots.map((shot, i) => {
          const scene = timeline.scenes[i];
          return scene.lines.map((l) =>
            l.audio ? (
              <Sequence
                key={l.id}
                from={Math.round((timeline.offset + scene.start + l.start) * FPS)}
                durationInFrames={Math.ceil(l.dur * FPS) + FPS}
              >
                <Audio src={staticFile(l.audio)} />
              </Sequence>
            ) : null,
          );
        })
      )}

      {/* BGM：音量 + 首尾淡入淡出 */}
      {props.bgm ? (
        <Audio
          src={staticFile(props.bgm.src)}
          volume={(f) => {
            const base = clamp(props.bgm?.volume ?? 0.75, 0, 1.4);
            const fi = interpolate(f, [0, fps * 1.2], [0, 1], { extrapolateRight: "clamp" });
            const fo = interpolate(
              f,
              [durationInFrames - fps * 2.2, durationInFrames - fps * 0.3],
              [1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            );
            return base * fi * fo;
          }}
        />
      ) : null}

      {/* 片头音效 */}
      {sfxOn && intro ? (
        <>
          <Sequence from={0} durationInFrames={Math.round(fps * 2.0)}>
            <Audio src={staticFile("sfx/impact.wav")} volume={0.85} />
          </Sequence>
          <Sequence from={Math.round(fps * 2.0)} durationInFrames={Math.round(fps * 2.0)}>
            <Audio src={staticFile("sfx/riser.wav")} volume={0.5} />
          </Sequence>
        </>
      ) : null}

      {/* 场景序列（重叠进入，后者压前者） */}
      {props.shots.map((shot, i) => {
        const scene = timeline.scenes[i];
        const fromF = Math.round((timeline.offset + scene.start) * FPS);
        const next = timeline.scenes[i + 1];
        const nextFrom = next
          ? Math.round((timeline.offset + next.start) * FPS)
          : durationInFrames;
        const nextOverlap = next ? (TRACK_OVERLAP[next.enter] ?? 16) : 0;
        const ownOverlap = TRACK_OVERLAP[scene.enter] ?? 16;
        // 本镜至少活到“下一镜完成入场”，填掉拍点吸附造成的几十毫秒空黑。
        const durF = Math.min(
          durationInFrames - fromF,
          Math.max(
            Math.round(scene.dur * FPS) + ownOverlap,
            nextFrom + nextOverlap - fromF,
          ),
        );
        return (
          <Sequence key={`shot-${i}`} from={fromF} durationInFrames={durF}>
            <SceneView
              shot={shot}
              sceneIndex={i}
              timeline={timeline}
              look={look}
              accent={accent}
              paper={paper}
              paperBg={paperBg}
              paperBg2={paperBg2}
              bodyFont={bodyFont}
              displayFont={displayFont}
              pulseOn={pulseOn}
              safe={safe}
            />
          </Sequence>
        );
      })}

      {/* 转场音效：本镜 enter 重叠开始时触发 */}
      {sfxOn
        ? props.shots.map((shot, i) => {
            if (i === 0) return null;
            const scene = timeline.scenes[i];
            const fromF = Math.round((timeline.offset + scene.start) * FPS);
            const kind = scene.enter;
            const sfxName = kind === "flash" ? "impact" : kind === "cut" ? null : "whoosh";
            if (!sfxName) return null;
            return (
              <Sequence key={`sfx-${i}`} from={fromF} durationInFrames={Math.round(FPS * 1.4)}>
                <Audio src={staticFile(`sfx/${sfxName}.wav`)} volume={0.55} />
              </Sequence>
            );
          })
        : null}

      {/* 高潮点音效 */}
      {sfxOn
        ? props.shots.map((shot, i) => {
            if (!shot.sfxMoment) return null;
            const scene = timeline.scenes[i];
            const fromF = Math.round((timeline.offset + scene.start + scene.dur * 0.55) * FPS);
            const name = ["impact", "riser", "whoosh"].includes(shot.sfxMoment)
              ? shot.sfxMoment
              : "impact";
            return (
              <Sequence key={`moment-${i}`} from={fromF} durationInFrames={Math.round(FPS * 1.6)}>
                <Audio src={staticFile(`sfx/${name}.wav`)} volume={0.6} />
              </Sequence>
            );
          })
        : null}

      {/* 系列 HUD：栏目/集数 + 章节计数 + 顶部章节进度（plan.header 驱动） */}
      {props.header && !hudHidden ? (
        <AbsoluteFill style={{ transform: `scale(${safe})`, transformOrigin: "50% 50%" }}>
          <DVHud
            header={props.header}
            chapters={props.chapters}
            frame={frame}
            fps={fps}
            durationInFrames={durationInFrames}
            accent={accent}
            paper={hudPaper}
          />
        </AbsoluteFill>
      ) : null}

      {/* 片头标题序列（同样套安全画幅，片头底色与纸色一致，缩放后无接缝） */}
      {intro ? (
        <Sequence
          from={0}
          durationInFrames={Math.max(INTRO_FRAMES, Math.round(timeline.offset * FPS))}
        >
          <AbsoluteFill style={{ background: paper ? paperBg : "#0b0b10" }}>
            <AbsoluteFill style={{ transform: `scale(${safe})`, transformOrigin: "50% 50%" }}>
              <DVTitleCard
                title={props.title}
                kicker={props.kicker}
                accent={accent}
                paper={paper}
                font={displayFont}
              />
            </AbsoluteFill>
          </AbsoluteFill>
        </Sequence>
      ) : null}

      {/* 全局质感层 */}
      <DVVignette strength={vignette} />
      <DVGrain opacity={grainOpacity} />
      <DVProgress progress={frame / durationInFrames} color={accent} />
      <DVFadeOut frames={Math.round(fps * 0.7)} color={paper ? paperBg : "#0b0b10"} />
    </AbsoluteFill>
  );
};
