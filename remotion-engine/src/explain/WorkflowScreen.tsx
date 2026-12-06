// WorkflowScreen：真实浏览器录屏 + 全句字幕 + 章节 HUD 的竖屏成片样片。
// ⚠️ 已降级为「调试壳」：它把整页录屏当最终画面，不是可复用镜头。
// 讲解/科普请走 A 路线 DataVideo + visual.kind:"screen" + layout:"full"（FullEvidence），
// 合同见 video-production/references/engine-contract.md §3.2；样片 motion-lab/workflow-demo/final.mp4。
import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  getInputProps,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const MONO = '"Consolas","SFMono-Regular",monospace';
const SANS = '"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif';
const GREEN = "#7CFFB2";
const RED = "#E23A2E";

type Caption = { start: number; dur: number; text: string };
type Chapter = { start: number; end: number; label: string };
type Props = {
  title: string;
  kicker: string;
  video: { src: string };
  voice?: { src: string; volume: number } | null;
  bgm?: { src: string; volume: number } | null;
  captions: Caption[];
  chapters: Chapter[];
  playbackRate?: number;
};

export const SAMPLE_WORKFLOW: Props = {
  title: "我一天做 5 条口播的流水线",
  kicker: "WK49 / WORKFLOW LOG",
  video: { src: "screen/projects/demo/workflow.mp4" },
  captions: [{ start: 0, dur: 3, text: "一下午，5 条口播全部出完。" }],
  chapters: [{ start: 0, end: 3, label: "01 / 项目列表" }],
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const seg = (t: number, a: number, b: number) => clamp((t - a) / Math.max(0.0001, b - a));

const TopBar: React.FC<{ kicker: string }> = ({ kicker }) => (
  <>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: 96,
        background: "#05070B",
        borderBottom: "1px solid rgba(255,255,255,0.10)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 64px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ width: 10, height: 10, background: RED, borderRadius: 99 }} />
        <span style={{ fontFamily: MONO, fontSize: 20, letterSpacing: "0.22em", color: "#fff" }}>{kicker}</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: "0.18em", color: "rgba(255,255,255,0.55)" }}>
        SCREEN RECORDING
      </div>
    </div>
  </>
);

const ChapterChip: React.FC<{ label: string; t: number; start: number }> = ({ label, t, start }) => {
  const e = easeOut(seg(t, start, start + 0.5));
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        bottom: 248,
        display: "flex",
        alignItems: "center",
        gap: 14,
        opacity: e,
        transform: `translateX(${(1 - e) * -20}px)`,
        background: "rgba(4,6,10,0.74)",
        border: "1px solid rgba(255,255,255,0.14)",
        borderLeft: `4px solid ${GREEN}`,
        padding: "10px 16px",
        borderRadius: 4,
      }}
    >
      <div style={{ fontFamily: SANS, fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: "0.02em" }}>{label}</div>
    </div>
  );
};

const CaptionBar: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const active = captions.find((c) => t >= c.start - 0.15 && t < c.start + c.dur + 0.4);
  if (!active) return null;
  const e = easeOut(seg(t, active.start - 0.15, active.start + 0.2));
  const parts = active.text.split(/(\d+(?:\.\d+)?%?)/g);
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 72,
        bottom: 112,
        opacity: e,
        transform: `translateY(${(1 - e) * 16}px)`,
      }}
    >
      <div
        style={{
          background: "rgba(4,6,10,0.86)",
          borderLeft: `4px solid ${GREEN}`,
          border: "1px solid rgba(255,255,255,0.14)",
          borderLeftWidth: 4,
          borderRadius: 6,
          padding: "18px 24px",
          fontFamily: SANS,
          fontSize: 42,
          lineHeight: 1.45,
          fontWeight: 700,
          color: "#fff",
          textShadow: "0 2px 12px rgba(0,0,0,0.65)",
        }}
      >
        {parts.map((p, i) =>
          /^\d/.test(p) ? (
            <span key={i} style={{ color: GREEN }}>
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </div>
    </div>
  );
};

const Progress: React.FC<{ t: number; total: number }> = ({ t, total }) => (
  <div style={{ position: "absolute", left: 64, right: 64, bottom: 48, height: 3, background: "rgba(255,255,255,0.16)", borderRadius: 2 }}>
    <div style={{ height: "100%", width: `${clamp(t / Math.max(0.1, total)) * 100}%`, background: GREEN, borderRadius: 2 }} />
  </div>
);

export const WorkflowScreen: React.FC = () => {
  const raw = getInputProps<Props>();
  const props = raw && Array.isArray(raw.captions) ? raw : SAMPLE_WORKFLOW;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const total = Math.max(0.1, ...props.chapters.map((c) => c.end));
  const chapter = props.chapters.find((c) => t >= c.start && t < c.end) || props.chapters[props.chapters.length - 1];

  return (
    <AbsoluteFill style={{ background: "#05070B", fontFamily: SANS }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 96,
          height: 1824,
          overflow: "hidden",
        }}
      >
        <OffthreadVideo
          src={staticFile(props.video.src)}
          playbackRate={props.playbackRate ?? 1}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "50% 0",
            filter: "brightness(1.04) contrast(1.04)",
          }}
        />
      </div>
      <TopBar kicker={props.kicker} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 520,
          background:
            "linear-gradient(0deg, rgba(4,6,10,0.94) 0%, rgba(4,6,10,0.55) 34%, transparent 100%)",
        }}
      />
      {chapter ? <ChapterChip label={chapter.label} t={t} start={chapter.start} /> : null}
      <CaptionBar captions={props.captions} />
      <Progress t={t} total={total} />
      {props.voice?.src ? <Audio src={staticFile(props.voice.src)} volume={props.voice.volume} /> : null}
      {props.bgm?.src ? <Audio src={staticFile(props.bgm.src)} volume={props.bgm.volume} loop /> : null}
    </AbsoluteFill>
  );
};

export default WorkflowScreen;
