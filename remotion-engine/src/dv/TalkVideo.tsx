// TalkVideo：B 路线（真人口播 + 自动包装）。
// 输入是「一段已经归一化的竖屏口播视频 + 整轨旁白 + 绝对时间轴字幕/卡片」，
// 画面事件不靠剪辑，靠：4.5 秒一次推近脉冲、换章落章标、plan.visual 定时数据卡。
import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { TalkProps, VisualSpec } from "./types";
import { SAMPLE_TALK } from "./sample";
import { FONT_STACK, clamp } from "./atmosphere";
import { DVFadeOut, DVGrain, DVProgress, DVVignette } from "./layers";
import { DVSubtitle } from "./Subtitle";
import { DVTitleCard } from "./TitleCard";
import { DVVisual } from "./visual";
import { DVHud } from "./hud";
import { activeCard, activeChapter, activeLine } from "./talk";

const DEFAULT_ACCENT = "#FFD166";

const ChapterChip: React.FC<{
  label: string;
  year?: string | null;
  accent: string;
  paper: boolean;
  opacity: number;
}> = ({ label, year, accent, paper, opacity }) => (
  <div
    style={{
      position: "absolute",
      top: 182,
      left: 96,
      display: "flex",
      alignItems: "center",
      gap: 14,
      opacity,
      zIndex: 30,
    }}
  >
    {year ? (
      <span
        style={{
          background: accent,
          color: "#14141c",
          fontWeight: 900,
          fontSize: 32,
          borderRadius: 10,
          padding: "5px 16px",
        }}
      >
        {year}
      </span>
    ) : null}
    {label ? (
      <span
        style={{
          color: paper ? "rgba(20,17,15,0.92)" : "rgba(255,255,255,0.94)",
          fontWeight: 800,
          fontSize: 34,
          letterSpacing: 1,
          textShadow: paper ? "0 2px 10px rgba(244,241,232,0.9)" : "0 3px 14px rgba(0,0,0,0.75)",
        }}
      >
        {label}
      </span>
    ) : null}
  </div>
);

export const TalkVideo: React.FC<TalkProps> = () => {
  const raw = getInputProps<TalkProps>();
  const props: TalkProps = raw && raw.video && Array.isArray(raw.lines) ? raw : SAMPLE_TALK;
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const look = props.look ?? null;
  const paper = look?.bg === "paper" || look?.mode === "light";
  const accent = look?.accent || DEFAULT_ACCENT;
  const safe = clamp(props.safeScale ?? 1, 0.6, 1);
  const grain = clamp(props.grainOpacity ?? 0.045, 0, 0.28);
  const chapter = activeChapter(props.chapters ?? [], t);
  const line = activeLine(props.lines ?? [], t);
  const card = activeCard(props.cards ?? [], t);

  // 4.5 秒一次微推近 + 章节内缓慢推进：口播不剪，也要让画面「活着」。
  const beatFrames = Math.max(1, Math.round(4.5 * fps));
  const beatAge = frame % beatFrames;
  const beatPunch = 1 + 0.009 * (1 - clamp(beatAge / 9, 0, 1));
  const span = chapter ? Math.max(0.8, chapter.end - chapter.start) : 1;
  const chP = chapter ? clamp((t - chapter.start) / span, 0, 1) : 0;
  const punch = 1.028 + 0.022 * chP + (beatPunch - 1);

  const intro = props.titleCard !== false;
  const introFrames = Math.min(Math.round(1.4 * fps), Math.max(1, durationInFrames - 2));

  const chapterOpacity = chapter
    ? interpolate(t - chapter.start, [0, 0.45], [0, 1], { extrapolateRight: "clamp" })
    : 0;

  const spec: VisualSpec | null = card
    ? {
        // TalkCard.kind 是自由字符串（B 路线卡片合同），落到 VisualSpec 时收窄；
        // 未知 kind 在 DVVisual 里会走 default 分支（只显示 label），不会崩。
        kind: card.kind as VisualSpec["kind"],
        title: card.title ?? null,
        label: card.label ?? null,
        value: card.value ?? null,
        unit: card.unit ?? null,
        from: card.from ?? null,
        to: card.to ?? null,
        items: card.items ?? null,
        // 批次二 M7/M8：真实素材卡字段透传（quote 引用卡 / cutaway 照片截图卡）
        image: card.image ?? null,
        source: card.source ?? null,
        author: card.author ?? null,
      }
    : null;

  const cover = (props.video.fit || "cover") === "cover";

  return (
    <AbsoluteFill style={{ background: paper ? "#f4efe6" : "#07070b", fontFamily: FONT_STACK }}>
      {/* 旁白整轨：与字幕共用同一条音频，天然对齐；视频层静音，避免双声 */}
      {props.narrationAudio ? (
        <Audio
          src={staticFile(props.narrationAudio.src)}
          volume={props.narrationAudio.volume ?? 1}
        />
      ) : null}

      {props.bgm ? (
        <Audio
          src={staticFile(props.bgm.src)}
          volume={(f) => {
            const base = clamp(props.bgm?.volume ?? 0.4, 0, 1.4);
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

      {/* 真人画面：cover=满屏裁切；blur=上下模糊补边（横屏素材） */}
      {!props.video?.src ? (
        // Studio 无素材时的占位：只演示包装层，不请求不存在的文件
        <AbsoluteFill
          style={{
            background: "linear-gradient(160deg, #1b2340 0%, #0c0f1c 60%, #241a22 100%)",
          }}
        />
      ) : cover ? (
        <AbsoluteFill style={{ transform: `scale(${punch})`, transformOrigin: "50% 42%" }}>
          <OffthreadVideo
            src={staticFile(props.video.src)}
            startFrom={Math.round((props.video.startSec ?? 0) * fps)}
            muted={props.video.muted !== false}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </AbsoluteFill>
      ) : (
        <>
          <AbsoluteFill
            style={{ transform: "scale(1.18)", filter: "blur(28px)", opacity: 0.92 }}
          >
            <OffthreadVideo
              src={staticFile(props.video.src)}
              startFrom={Math.round((props.video.startSec ?? 0) * fps)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>
          <AbsoluteFill style={{ background: "rgba(0,0,0,0.26)" }} />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
            <div style={{ width: "100%", transform: `scale(${punch})`, transformOrigin: "50% 45%" }}>
              <OffthreadVideo
                src={staticFile(props.video.src)}
                startFrom={Math.round((props.video.startSec ?? 0) * fps)}
                muted={props.video.muted !== false}
                style={{ width: "100%", height: "auto", display: "block" }}
              />
            </div>
          </AbsoluteFill>
        </>
      )}

      {/* 底部压暗：保证字幕在浅色衣服/亮背景上也可读 */}
      <AbsoluteFill
        style={{
          background: "linear-gradient(180deg, rgba(0,0,0,0) 52%, rgba(0,0,0,0.52) 100%)",
        }}
      />

      {/* 系列 HUD（可选）：给了 plan.header 才显示；有 HUD 时不再重复章标 */}
      {props.header ? (
        <AbsoluteFill style={{ transform: `scale(${safe})`, transformOrigin: "50% 50%" }}>
          <DVHud
            header={props.header}
            chapters={(props.chapters ?? []).map((c) => ({
              name: c.label || `第 ${c.shot} 章`,
              start: c.start,
              end: c.end,
            }))}
            frame={frame}
            fps={fps}
            durationInFrames={durationInFrames}
            accent={accent}
            paper={paper}
          />
        </AbsoluteFill>
      ) : null}

      {/* 包装层：章标 / 数据卡 / 字幕（整体吃安全画幅缩放） */}
      <AbsoluteFill style={{ transform: `scale(${safe})`, transformOrigin: "50% 50%" }}>
        {!props.header && chapter && (chapter.label || chapter.year) ? (
          <ChapterChip
            label={chapter.label}
            year={chapter.year}
            accent={accent}
            paper={paper}
            opacity={chapterOpacity}
          />
        ) : null}

        {spec ? (
          <DVVisual
            spec={spec}
            accent={accent}
            paper={paper}
            age={(t - (card?.start ?? 0)) * fps}
            placement="lower"
          />
        ) : null}

        {line ? (
          <DVSubtitle
            key={line.id}
            line={{
              id: line.id,
              text: line.text,
              start: line.start,
              dur: line.durationSec,
              emphasis: line.emphasis,
            }}
            look={look}
            accent={accent}
            entering={interpolate(t - line.start, [0, 0.22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            age={(t - line.start) * fps}
            plate={paper}
          />
        ) : null}
      </AbsoluteFill>

      {/* 片头：只在最前面 1.4s，压在人像上 */}
      {intro ? (
        <Sequence from={0} durationInFrames={introFrames}>
          <AbsoluteFill style={{ background: paper ? "#f4efe6" : "#0b0b10" }}>
            <AbsoluteFill style={{ transform: `scale(${safe})`, transformOrigin: "50% 50%" }}>
              <DVTitleCard title={props.title} kicker={props.kicker} accent={accent} paper={paper} />
            </AbsoluteFill>
          </AbsoluteFill>
        </Sequence>
      ) : null}

      <DVVignette strength={look?.vignette ?? 0.45} />
      <DVGrain opacity={grain} />
      <DVProgress progress={frame / durationInFrames} color={accent} />
      <DVFadeOut frames={Math.round(fps * 0.7)} color={paper ? "#f4efe6" : "#0b0b10"} />
    </AbsoluteFill>
  );
};
