// Scene05 · 一个线程里换代理：Claude / Codex / Cursor 中途交接
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  FAINT,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  SERIF_STACK,
  Stage,
  eo,
  seg,
} from "./ui";

const AGENTS = [
  { name: "CLAUDE CODE", sub: "sonnet · opus", tag: "ACTIVE" },
  { name: "CODEX", sub: "gpt-5 · codex-mini", tag: "READY" },
  { name: "CURSOR", sub: "agent · composer", tag: "READY" },
];

const YS = [470, 650, 830];

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const active = p < 0.42 ? 0 : p < 0.72 ? 1 : 2;
  const hand1 = seg(p, 0.34, 0.42) * (1 - seg(p, 0.48, 0.56));
  const hand2 = seg(p, 0.64, 0.72) * (1 - seg(p, 0.78, 0.86));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="ONE THREAD / MANY AGENTS" x={150} y={272} color={INK_SOFT} />
      <Cap text="HANDOFF" x={930} y={272} align="right" color={RED} />

      {AGENTS.map((a, i) => {
        const on = i === active;
        const t = eo(seg(p, 0.02 + i * 0.04, 0.12 + i * 0.04));
        return (
          <React.Fragment key={a.name}>
            <Card
              x={500}
              y={YS[i]}
              w={540}
              h={130}
              opacity={t * (on ? 1 : 0.55)}
              scale={(on ? 1.02 : 0.985) * (0.98 + 0.02 * t)}
              accent={on ? RED : BLUE}
            >
              <div style={{ position: "absolute", left: 26, top: 20, fontFamily: SERIF_STACK, fontSize: 31, fontWeight: 700, letterSpacing: 1, color: on ? INK : INK_SOFT }}>
                {a.name}
              </div>
              <div style={{ position: "absolute", left: 27, top: 68, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
                {a.sub}
              </div>
              <div
                style={{
                  position: "absolute",
                  right: 24,
                  top: 42,
                  padding: "8px 14px",
                  borderRadius: 999,
                  background: on ? `${RED}12` : `${BLUE}0C`,
                  color: on ? RED : INK_SOFT,
                  fontFamily: MONO_STACK,
                  fontSize: 13,
                  letterSpacing: 2,
                }}
              >
                {on ? "ACTIVE" : "READY"}
              </div>
              <div style={{ position: "absolute", left: 26, right: 26, bottom: 16, display: "flex", gap: 8 }}>
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} style={{ height: 4, flex: k === 0 ? 2 : 1, background: on ? `${RED}55` : `${INK}12`, borderRadius: 2 }} />
                ))}
              </div>
            </Card>
            <div style={{ position: "absolute", left: 812, top: YS[i], width: 14, height: 14, marginTop: -7, borderRadius: 8, background: on ? RED : "transparent", border: `2px solid ${on ? RED : BLUE}`, opacity: t }} />
          </React.Fragment>
        );
      })}

      <div style={{ position: "absolute", left: 819, top: 430, width: 1.5, height: 420, background: `${BLUE}33` }} />
      <div style={{ position: "absolute", left: 819, top: 430, width: 1.5, height: (YS[active] - 430) + 8, background: RED, opacity: 0.5 }} />

      {[[0, hand1], [1, hand2]].map(([i, t]) => (
        <div key={String(i)} style={{ opacity: t as number }}>
          <div style={{ position: "absolute", left: 500, top: YS[i as number] + 68, width: 2, height: 56, background: RED }} />
          <div
            style={{
              position: "absolute",
              left: 494,
              top: YS[i as number] + 116,
              width: 0,
              height: 0,
              borderLeft: "7px solid transparent",
              borderRight: "7px solid transparent",
              borderTop: `10px solid ${RED}`,
            }}
          />
        </div>
      ))}

      <div style={{ position: "absolute", left: 150, top: 1130, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: FAINT, opacity: eo(seg(p, 0.45, 0.65)) }}>
        SWITCH MID-THREAD · CONTEXT STAYS
      </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene05;
