// Scene07 · 事件日志：命令先落库，断线重连靠回放
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  Check,
  FAINT,
  GREEN,
  HArrow,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const ROWS = [
  { time: "00:00", name: "cmd.accepted", state: "ok" },
  { time: "00:01", name: "run.started", state: "ok" },
  { time: "00:08", name: "checkpoint.saved", state: "ok" },
  { time: "00:09", name: "socket.lost", state: "bad" },
  { time: "00:12", name: "replay → projection", state: "ok" },
];

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const rows = eo(seg(p, 0.03, 0.2));
  const heal = seg(p, 0.42, 0.58);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="EVENT LOG / PROJECTION" x={150} y={272} color={INK_SOFT} />
      <Cap text="RECONNECT" x={930} y={272} align="right" color={RED} />

      <Card x={400} y={760} w={450} h={720} accent={BLUE} stripe={false} opacity={rows} bg="rgba(253,250,244,0.95)">
        <div style={{ position: "absolute", left: 22, right: 22, top: 18, display: "flex", justifyContent: "space-between", fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 3, color: FAINT }}>
          <span>SEQ / EVENT</span>
          <span>STATE</span>
        </div>
        <div style={{ position: "absolute", left: 22, right: 22, top: 42, height: 1, background: `${INK}22` }} />

        {ROWS.map((r, i) => {
          const t = eo(seg(p, 0.04 + i * 0.08, 0.14 + i * 0.08));
          const bad = r.state === "bad";
          return (
            <div
              key={r.name}
              style={{
                position: "absolute",
                left: 22,
                right: 22,
                top: 62 + i * 118,
                opacity: t,
                transform: `translateX(${(1 - t) * -14}px)`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 1, color: FAINT, width: 44 }}>{r.time}</span>
                <span style={{ fontFamily: MONO_STACK, fontSize: 18, letterSpacing: 1, color: bad ? RED : INK }}>{r.name}</span>
                <span style={{ marginLeft: "auto", width: 8, height: 8, borderRadius: 4, background: bad ? RED : GREEN }} />
              </div>
              <div style={{ marginTop: 10, marginLeft: 58, height: 1, background: `${INK}12` }} />
            </div>
          );
        })}

        <div style={{ position: "absolute", left: 16, right: 16, top: 414, borderTop: `2px dashed ${RED}88`, opacity: eo(seg(p, 0.4, 0.5)) }} />
        <div style={{ position: "absolute", right: 20, top: 386, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: RED, opacity: eo(seg(p, 0.4, 0.5)) }}>
          CONNECTION DROPPED
        </div>
        <div style={{ position: "absolute", left: 22, bottom: 18, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>
          COMMIT IN ONE TRANSACTION
        </div>
      </Card>

      <HArrow x1={630} x2={668} y={650} progress={heal} color={GREEN} opacity={0.8} />

      <Card x={770} y={650} w={190} h={300} accent={GREEN} stripe={false} opacity={eo(seg(p, 0.48, 0.64))} bg="rgba(253,250,244,0.97)">
        <div style={{ position: "absolute", left: 18, top: 16, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: INK_SOFT }}>THREAD STATE</div>
        {["files", "diff", "run"].map((k, i) => (
          <div key={k} style={{ position: "absolute", left: 18, top: 74 + i * 62, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 1, color: INK_SOFT }}>
            {k}
          </div>
        ))}
        {[0, 1, 2].map((i) => (
          <Check key={i} x={155} y={82 + i * 62} r={13} t={seg(p, 0.54 + i * 0.05, 0.66 + i * 0.05)} color={GREEN} />
        ))}
        <div style={{ position: "absolute", left: 18, bottom: 14, fontFamily: MONO_STACK, fontSize: 10, letterSpacing: 2, color: FAINT }}>REBUILT</div>
      </Card>

      <div style={{ position: "absolute", left: 675, top: 842, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: GREEN, opacity: heal }}>
        REPLAY → PROJECTION
      </div>

      <div style={{ position: "absolute", left: 150, top: 1200, fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: FAINT, opacity: eo(seg(p, 0.62, 0.8)) }}>
        EVENTS + PROJECTIONS, NOT POLLING
      </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene07;
