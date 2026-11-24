// Scene02 · 账单：token 0 元，订阅自带
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Cap,
  Card,
  Chip,
  FAINT,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  SERIF_STACK,
  Stamp,
  Stage,
  eo,
  seg,
} from "./ui";

const ROWS: { label: string; value: string; note: string }[] = [
  { label: "MODEL TOKENS", value: "0", note: "not resold" },
  { label: "SUBSCRIPTION", value: "YOURS", note: "claude / codex" },
  { label: "LICENSE", value: "MIT", note: "fork it" },
  { label: "REMOTE MACHINES", value: "3", note: "free tier" },
];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const cardIn = eo(seg(p, 0.01, 0.1));
  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="INVOICE / T3 CODE" x={150} y={272} color={INK_SOFT} />
      <Cap text="NO TOKENS SOLD" x={930} y={272} align="right" color={RED} />

      <Card x={560} y={700} w={620} h={700} scale={0.94 + 0.06 * cardIn} opacity={cardIn} accent={RED}>
        <div style={{ position: "absolute", left: 40, top: 38, fontFamily: SERIF_STACK, fontSize: 46, fontWeight: 700, color: INK, letterSpacing: 2 }}>
          T3 CODE
        </div>
        <div style={{ position: "absolute", left: 42, top: 96, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 4, color: FAINT }}>
          OPEN-SOURCE CONTROL PLANE
        </div>
        <div style={{ position: "absolute", left: 40, right: 40, top: 134, height: 1, background: `${INK}22` }} />

        {ROWS.map((r, i) => {
          const t = seg(p, 0.04 + i * 0.045, 0.14 + i * 0.045);
          return (
            <div
              key={r.label}
              style={{
                position: "absolute",
                left: 42,
                right: 42,
                top: 164 + i * 78,
                opacity: eo(t),
                transform: `translateY(${(1 - eo(t)) * 12}px)`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontFamily: MONO_STACK, fontSize: 21, letterSpacing: 2, color: INK_SOFT }}>{r.label}</span>
                <span style={{ fontFamily: MONO_STACK, fontSize: 30, fontWeight: 700, color: i === 0 ? RED : INK }}>{r.value}</span>
              </div>
              <div style={{ marginTop: 4, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>{r.note}</div>
            </div>
          );
        })}

        <div style={{ position: "absolute", left: 42, right: 42, top: 488, height: 2, background: INK, opacity: 0.5 }} />
        <div style={{ position: "absolute", left: 42, top: 512, fontFamily: MONO_STACK, fontSize: 18, letterSpacing: 3, color: INK_SOFT }}>
          TOTAL DUE
        </div>
        <div
          style={{
            position: "absolute",
            right: 42,
            top: 496,
            fontFamily: SERIF_STACK,
            fontSize: 84,
            fontWeight: 700,
            lineHeight: 1,
            color: RED,
            transform: `scale(${0.8 + 0.2 * eo(seg(p, 0.32, 0.45))})`,
            transformOrigin: "right center",
          }}
        >
          ¥0
        </div>
        <div style={{ position: "absolute", left: 42, right: 42, top: 604, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 2, color: FAINT }}>
          YOU STILL PAY YOUR PROVIDER
        </div>
      </Card>

      <div style={{ opacity: eo(seg(p, 0.45, 0.6)) }}>
        <Chip text="BRING YOUR OWN SUBSCRIPTION" x={540} y={1080} color={RED} bg="rgba(200,69,45,0.08)" border={`${RED}66`} size={20} />
      </div>

      <Stamp text="NOT FOR SALE" x={810} y={1180} size={38} rotate={8} t={seg(p, 0.42, 0.56)} color={RED} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene02;
