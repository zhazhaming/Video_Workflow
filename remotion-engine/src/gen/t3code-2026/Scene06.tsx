// Scene06 · 每个线程一个 worktree：分支图 + diff + 一键 PR
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  FAINT,
  GREEN,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const TREES = [
  { name: "WT 01", branch: "feat/auth", x: 330 },
  { name: "WT 02", branch: "fix/api", x: 560 },
  { name: "WT 03", branch: "docs/cli", x: 790 },
];

const DIFF = [
  { sign: "+", text: "approve button · permission gate", color: GREEN },
  { sign: "-", text: "old prompt · no checkpoint", color: RED },
  { sign: "+", text: "worktree 02 · diff ready", color: GREEN },
];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const draw = eo(seg(p, 0.02, 0.28));
  const diff = eo(seg(p, 0.3, 0.45));
  const active = 1;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="GIT WORKTREES" x={150} y={272} color={INK_SOFT} />
      <Cap text="ONE PER THREAD" x={930} y={272} align="right" color={RED} />

      <div style={{ position: "absolute", left: 200, top: 860, width: 680, height: 2, background: `${INK}33` }} />
      <div style={{ position: "absolute", left: 200, top: 860, width: 680 * draw, height: 2, background: BLUE, opacity: 0.55 }} />
      {[260, 410, 560, 710, 850].map((x) => (
        <div key={x} style={{ position: "absolute", left: x, top: 853, width: 10, height: 10, borderRadius: 5, background: BLUE, opacity: 0.4 * draw }} />
      ))}

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {TREES.map((t, i) => {
          const on = i === active;
          return (
            <path
              key={t.name}
              d={`M ${t.x} 860 C ${t.x} 780 ${t.x} 680 ${t.x} 604`}
              fill="none"
              stroke={on ? RED : BLUE}
              strokeWidth={on ? 3 : 2}
              strokeDasharray={320}
              strokeDashoffset={320 * (1 - eo(seg(p, 0.06 + i * 0.06, 0.3 + i * 0.06)))}
              opacity={on ? 0.8 : 0.38}
            />
          );
        })}
      </svg>

      {TREES.map((t, i) => {
        const on = i === active;
        const t0 = eo(seg(p, 0.03 + i * 0.04, 0.12 + i * 0.04));
        return (
          <Card key={t.name} x={t.x} y={530} w={190} h={140} opacity={t0} scale={0.94 + 0.06 * t0} accent={on ? RED : BLUE}>
            <div style={{ position: "absolute", left: 18, top: 16, fontFamily: MONO_STACK, fontSize: 22, fontWeight: 700, letterSpacing: 2, color: on ? RED : INK }}>
              {t.name}
            </div>
            <div style={{ position: "absolute", left: 18, top: 52, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 1, color: FAINT }}>{t.branch}</div>
            <div style={{ position: "absolute", left: 18, top: 84, right: 18, height: 3, background: `${INK}12` }} />
            <div style={{ position: "absolute", left: 18, top: 98, right: 18, height: 3, background: `${INK}0E` }} />
            <div style={{ position: "absolute", left: 18, bottom: 12, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: on ? RED : FAINT }}>
              {on ? "ACTIVE · DIFF READY" : "IDLE"}
            </div>
          </Card>
        );
      })}

      <Card x={560} y={1040} w={660} h={230} accent={BLUE} stripe={false} opacity={diff} bg="rgba(253,250,244,0.96)">
        <div style={{ position: "absolute", left: 22, top: 14, display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>DIFF / THREAD 42</span>
          <span style={{ padding: "2px 8px", borderRadius: 999, background: `${GREEN}14`, color: GREEN, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1 }}>+128 −36</span>
        </div>
        {DIFF.map((d, i) => {
          const t = eo(seg(p, 0.34 + i * 0.04, 0.44 + i * 0.04));
          return (
            <div
              key={d.text}
              style={{
                position: "absolute",
                left: 22,
                right: 22,
                top: 50 + i * 30,
                display: "flex",
                gap: 10,
                opacity: t,
                fontFamily: MONO_STACK,
                fontSize: 15,
                color: d.color,
              }}
            >
              <span style={{ width: 14 }}>{d.sign}</span>
              <span style={{ color: INK_SOFT }}>{d.text}</span>
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            right: 20,
            bottom: 18,
            padding: "10px 20px",
            borderRadius: 9,
            background: RED,
            color: "#FBF6EC",
            fontFamily: MONO_STACK,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: 2,
            transform: `scale(${1 + 0.03 * Math.sin(p * 14) * (diff > 0 && diff < 1 ? 1 : 0)})`,
          }}
        >
          COMMIT & PR
        </div>
        <div style={{ position: "absolute", left: 22, bottom: 20, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>
          REVIEW BEFORE MERGE
        </div>
      </Card>

      <div style={{ position: "absolute", left: 150, top: 1236, fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: FAINT, opacity: eo(seg(p, 0.62, 0.8)) }}>
        CHECKPOINT = HIDDEN GIT REF
      </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene06;
