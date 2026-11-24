// B 路线（TalkVideo）时间轴：绝对秒 → 当前字幕/章节/卡片。
// 与 backend/tools/build_talk_props.py 的 props 结构一一对应；时长以音频实测为准。
import type { TalkCard, TalkChapter, TalkLine, TalkProps } from "./types";

export const TALK_FPS = 30;

export function talkDurationSec(props: TalkProps): number {
  const lastLine = (props.lines ?? []).reduce(
    (acc, l) => Math.max(acc, (l.start ?? 0) + (l.durationSec ?? 0)),
    0,
  );
  const lastCard = (props.cards ?? []).reduce((acc, c) => Math.max(acc, c.end ?? 0), 0);
  const lastChapter = (props.chapters ?? []).reduce((acc, c) => Math.max(acc, c.end ?? 0), 0);
  const base = Math.max(props.durationSec || 0, lastLine, lastCard, lastChapter);
  return Math.max(2, base + 0.25);
}

export function activeLine(lines: TalkLine[], t: number): TalkLine | null {
  let hit: TalkLine | null = null;
  for (const line of lines) {
    if (line.start <= t && t < line.start + Math.max(0.35, line.durationSec) + 0.25) {
      hit = line;
    }
  }
  return hit;
}

export function activeChapter(chapters: TalkChapter[], t: number): TalkChapter | null {
  if (!chapters.length) return null;
  if (t < chapters[0].start) return chapters[0];
  for (const ch of chapters) {
    if (t >= ch.start && t < ch.end) return ch;
  }
  return chapters[chapters.length - 1];
}

export function activeCard(cards: TalkCard[], t: number): TalkCard | null {
  for (const card of cards) {
    if (t >= card.start && t < card.end) return card;
  }
  return null;
}
