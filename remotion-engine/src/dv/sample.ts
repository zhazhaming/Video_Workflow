// Studio 预览 / 兜底示例 props（无 --props 输入时使用）
import type { RenderProps, TalkProps } from "./types";

export const SAMPLE_DATAVIDEO: RenderProps = {
  title: "示例视频",
  kicker: "60 秒看懂",
  shots: [
    {
      year: "2026",
      label: "开篇",
      colors: ["#141b3a", "#2a3a6a"],
      lines: [{ id: "s01_0", text: "这是渲染引擎的示例画面", durationSec: 2.4, pauseAfter: 0.5 }],
      tail: 0.6,
      atmosphere: { kind: "stars", opacity: 0.5 },
    },
    {
      colors: ["#3a1f2b", "#6a2a3a"],
      lines: [{ id: "s02_0", text: "在网页端新建项目即可出片", durationSec: 2.4, pauseAfter: 0.4 }],
      tail: 0.6,
      enterTransition: "zoom",
      overlay: { kind: "counter", value: 42, unit: "%", label: "示例计数浮层" },
    },
  ],
  bgm: null,
  titleCard: true,
};

export const SAMPLE_MOTIONSHOW: RenderProps = {
  title: "MotionShow 示例",
  shots: [
    {
      colors: ["#f4efe6", "#e7dfcf"],
      lines: [{ id: "s01_0", text: "轻量版式逐句展示", durationSec: 2.2, pauseAfter: 0.35 }],
      tail: 0.6,
      enterTransition: "slide",
    },
    {
      colors: ["#141b3a", "#2a3a6a"],
      lines: [{ id: "s02_0", text: "适合知识干货与工具盘点", durationSec: 2.2, pauseAfter: 0.35 }],
      tail: 0.6,
      enterTransition: "dissolve",
    },
  ],
  titleCard: false,
};

// TalkVideo 的 Studio 占位：video.src 为空时渲染渐变底，只演示字幕/卡片/章标。
export const SAMPLE_TALK: TalkProps = {
  kind: "talk",
  route: "b",
  composition: "TalkVideo",
  title: "真人口播示例",
  kicker: "B 路线 · 自动包装",
  titleCard: false,
  durationSec: 8.4,
  video: { src: "", fit: "cover", startSec: 0, muted: true },
  narrationAudio: null,
  lines: [
    { id: "s01_0", text: "这是真人口播的自动包装层", start: 0.2, durationSec: 2.6 },
    { id: "s01_1", text: "字幕按真实音频对齐", start: 3.0, durationSec: 2.4 },
  ],
  chapters: [
    { shot: 1, label: "开场", year: "2026", start: 0, end: 5.6 },
    { shot: 2, label: "落地", year: "", start: 5.6, end: 8.4 },
  ],
  cards: [
    { kind: "stat", start: 1.1, end: 4.6, title: "自动包装", value: 12, unit: "次/分钟" },
    { kind: "keyword", start: 6.0, end: 8.2, title: "画面事件", items: ["数据卡", "章标", "推近"] },
  ],
  look: { mode: "dark", bg: "dark", accent: "#FFD166", subtitleStyle: "bold", vignette: 0.45 },
  safeScale: 0.8,
  grainOpacity: 0.04,
  bgm: null,
  sfx: true,
};
