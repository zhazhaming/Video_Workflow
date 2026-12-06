// 杂志编辑风合成：shots 顺序播放，每镜自带 asset；音频只走 BGM/旁白。
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  getInputProps,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { EdProps, EdShot } from "./types";
import { ED, themeInk, themePaper } from "./theme";
import { ED_ASSETS } from "./registry";
import { SAMPLE_ED } from "./sample";

export const edShotFrames = (shot: EdShot, fps: number) =>
  Math.max(1, Math.round(shot.durationSec * fps));

export const edTotalFrames = (shots: EdShot[], fps: number) =>
  shots.reduce((acc, s) => acc + edShotFrames(s, fps), 0);

const ShotView: React.FC<{
  shot: EdShot;
  index: number;
  start: number;
  duration: number;
  frame: number;
  accent: string;
}> = ({ shot, index, start, duration, frame, accent }) => {
  const Asset = ED_ASSETS[shot.asset] || ED_ASSETS["split-columns"];
  const theme = shot.theme || "dark";
  return (
    <AbsoluteFill style={{ background: themePaper(theme), color: themeInk(theme) }}>
      <Asset
        shot={shot}
        frame={frame}
        start={start}
        duration={duration}
        theme={theme}
        accent={shot.theme === "red" ? ED.white : accent}
      />
      {/* 镜号水印：整本杂志的页码感 */}
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 64,
          fontFamily: ED.mono,
          fontSize: 17,
          letterSpacing: "0.26em",
          color: theme === "light" ? "rgba(9,9,10,0.34)" : "rgba(255,255,255,0.38)",
        }}
      >
        NOIR / {String(index + 1).padStart(2, "0")}
      </div>
    </AbsoluteFill>
  );
};

export const EditorialVideo: React.FC = () => {
  const raw = getInputProps<EdProps>();
  const props: EdProps = raw && Array.isArray(raw.shots) && raw.shots.length > 0 ? raw : SAMPLE_ED;
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const accent = props.accent || ED.red;

  const plan = useMemo(() => {
    let cursor = 0;
    return props.shots.map((shot, i) => {
      const duration = edShotFrames(shot, fps);
      const start = cursor;
      cursor += duration;
      return { shot, i, start, duration };
    });
  }, [props.shots, fps]);

  return (
    <AbsoluteFill style={{ background: ED.ink }}>
      {plan.map(({ shot, i, start, duration }) => (
        <Sequence key={shot.id || i} from={start} durationInFrames={duration}>
          <ShotView shot={shot} index={i} start={start} duration={duration} frame={frame} accent={accent} />
        </Sequence>
      ))}

      {props.bgm?.src ? <Audio src={staticFile(props.bgm.src)} volume={props.bgm.volume} /> : null}
      {props.voice?.src ? <Audio src={staticFile(props.voice.src)} volume={props.voice.volume} /> : null}
    </AbsoluteFill>
  );
};
