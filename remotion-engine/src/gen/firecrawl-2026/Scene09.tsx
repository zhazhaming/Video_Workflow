// Scene09 · 承诺：整站抓下来 → 一堆 Markdown → 交给 AI 回答细节
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Arrow,
  Check,
  Chip,
  FAINT,
  FileCard,
  GREEN,
  INK,
  INK_SOFT,
  Label,
  Paper,
  Rule,
  Stage,
  TextLine,
  eo,
  seg,
} from "./ui";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

const NODES = [
  { x: 70, y: 120 },
  { x: 160, y: 70 },
  { x: 150, y: 200 },
  { x: 240, y: 130 },
  { x: 250, y: 250 },
  { x: 90, y: 280 },
  { x: 200, y: 330 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [0, 5],
  [5, 6],
  [4, 6],
];

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.1));
  const site = eo(seg(p, 0.05, 0.28));
  const files = eo(seg(p, 0.12, 0.45));
  const chat = eo(seg(p, 0.08, 0.3));
  const answer = eo(seg(p, 0.55, 0.78));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="WHAT IT GIVES YOU" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="WHOLE SITE → MARKDOWN → AI" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={330} color={accent} progress={enter} opacity={0.7} />

        {/* 站点 */}
        <div style={{ position: "absolute", left: 130, top: 410, width: 330, height: 470, borderRadius: 12, background: "#FFFDF8", border: `1.5px solid ${INK}2A`, boxShadow: `0 20px 44px ${INK}18`, opacity: enter }}>
          <div style={{ height: 42, borderBottom: `1px solid ${INK}14`, display: "flex", alignItems: "center", padding: "0 14px", gap: 8 }}>
            <div style={{ display: "flex", gap: 5 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 7, height: 7, borderRadius: 50, background: i === 0 ? accent : `${INK}22` }} />
              ))}
            </div>
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 12, color: FAINT, letterSpacing: 1 }}>docs.example.com</div>
          </div>
          <svg width={330} height={420} style={{ position: "absolute", left: 0, top: 48 }}>
            {EDGES.map(([i, j], k) => {
              const on = clamp(seg(p, 0.08 + k * 0.015, 0.3 + k * 0.015));
              return <line key={k} x1={NODES[i].x} y1={NODES[i].y} x2={NODES[j].x} y2={NODES[j].y} stroke={on > 0.4 ? accent : INK} strokeOpacity={on > 0.4 ? 0.4 : 0.12} strokeWidth={on > 0.4 ? 2 : 1.2} />;
            })}
          </svg>
          {NODES.map((n, i) => {
            const on = clamp((site - i * 0.035) * 8);
            return (
              <div key={i} style={{ position: "absolute", left: n.x - 7, top: 48 + n.y - 7, width: 14, height: 14, borderRadius: i === 0 ? 4 : 50, background: on > 0 ? accent : "#FFFDF8", border: `2px solid ${on > 0 ? accent : INK}55`, opacity: clamp(0.3 + on * 0.7) }} />
            );
          })}
          <div style={{ position: "absolute", left: 16, bottom: 14, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: FAINT, letterSpacing: 1 }}>整站 50 页文档</div>
        </div>

        <Arrow x1={466} y1={660} x2={500} y2={660} progress={files} color={accent} width={2.4} />

        {/* Markdown 文件 */}
        <div style={{ position: "absolute", left: 506, top: 470, width: 176, opacity: files }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 700, color: INK_SOFT, letterSpacing: 2, marginBottom: 10 }}>pages/</div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: "absolute", top: 34 + i * 58 }}>
              <FileCard x={0} y={0} i={i} text={`guide-${String(i + 1).padStart(2, "0")}.md`} t={clamp((files - i * 0.12) * 2)} />
            </div>
          ))}
        </div>

        <Arrow x1={688} y1={660} x2={720} y2={660} progress={chat} color={GREEN} width={2.4} />

        {/* AI 问答 */}
        <div style={{ position: "absolute", left: 726, top: 410, width: 238, height: 470, borderRadius: 14, background: "#FFFDF8", border: `1.5px solid ${INK}33`, boxShadow: `0 20px 44px ${INK}18`, opacity: chat, overflow: "hidden" }}>
          <div style={{ height: 44, borderBottom: `1px solid ${INK}12`, display: "flex", alignItems: "center", padding: "0 14px", gap: 8 }}>
            <div style={{ width: 9, height: 9, borderRadius: 50, background: GREEN }} />
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 12, letterSpacing: 2, color: INK_SOFT }}>AI · KNOWLEDGE</div>
          </div>
          <div style={{ position: "absolute", left: 14, top: 64, width: 178, padding: "10px 12px", borderRadius: 10, background: `${INK}08`, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: INK_SOFT, lineHeight: 1.5 }}>
            第 3 章讲了什么？
          </div>
          <div style={{ position: "absolute", left: 14, top: 132, right: 14, padding: "12px 12px", borderRadius: 10, background: `${GREEN}10`, border: `1px solid ${GREEN}33`, opacity: answer }}>
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: INK, lineHeight: 1.6 }}>它先讲安装，再讲抓取。</div>
            <TextLine x={0} y={54} w={160} h={6} color={INK} opacity={0.28} />
            <TextLine x={0} y={68} w={130} h={6} color={INK} opacity={0.18} />
            <Check x={176} y={20} size={10} t={answer} />
          </div>
          <div style={{ position: "absolute", left: 14, bottom: 16, right: 14, height: 40, borderRadius: 8, border: `1px solid ${INK}18`, background: `${INK}03` }} />
        </div>

        <div style={{ position: "absolute", left: 140, top: 920, display: "flex", gap: 10, opacity: chat }}>
          <Chip text="整站抓取" x={0} y={0} size={13} color={INK_SOFT} bg={`${INK}08`} t={1} />
          <Chip text="干净 Markdown" x={104} y={0} size={13} color="#FFFDF8" bg={accent} t={1} />
          <Chip text="喂给 AI" x={250} y={0} size={13} color={INK_SOFT} bg={`${INK}08`} t={1} />
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene09;
