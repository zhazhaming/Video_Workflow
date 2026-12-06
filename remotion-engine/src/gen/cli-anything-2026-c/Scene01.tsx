import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(0.0001, b - a));
const ease = (x: number) => x * x * (3 - 2 * x);

const INK = "#1B1B22";
const PAPER = "#FFFDF7";
const SOFT = "rgba(27,24,21,0.16)";

const SourceNode: React.FC<{ x: number; y: number; on: number; accent: string }> = ({ x, y, on, accent }) => (
  <g transform={`translate(${x},${y})`} opacity={on}>
    <rect width={190} height={170} rx={16} fill={PAPER} stroke={SOFT} strokeWidth={2} />
    <path d="M 34 34 H 118 L 148 64 V 138 H 34 Z" fill="none" stroke={INK} strokeWidth={3} opacity={0.72} />
    <path d="M 118 34 V 64 H 148" fill="none" stroke={accent} strokeWidth={3} opacity={0.9} />
    <rect x={52} y={82} width={62} height={5} rx={2.5} fill={INK} opacity={0.28} />
    <rect x={52} y={96} width={82} height={5} rx={2.5} fill={INK} opacity={0.2} />
    <rect x={52} y={110} width={48} height={5} rx={2.5} fill={accent} opacity={0.55} />
  </g>
);

const CliNode: React.FC<{ x: number; y: number; on: number; accent: string; p: number }> = ({ x, y, on, accent, p }) => {
  const blink = 0.35 + 0.65 * Math.abs(Math.sin(p * 18));
  return (
    <g transform={`translate(${x},${y})`} opacity={on}>
      <rect width={190} height={170} rx={16} fill="#18211E" stroke={accent} strokeWidth={3} />
      <path d="M 34 56 L 58 80 L 34 104" fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={76} y={74} width={66} height={6} rx={3} fill="#F1E8D8" opacity={0.7} />
      <rect x={76} y={90} width={44} height={6} rx={3} fill="#F1E8D8" opacity={0.4} />
      <rect x={34} y={128} width={122} height={4} rx={2} fill="#F1E8D8" opacity={0.16} />
      <rect x={34} y={140} width={86} height={4} rx={2} fill={accent} opacity={blink * 0.75} />
      <circle cx={160} cy={22} r={5} fill={accent} opacity={0.8} />
    </g>
  );
};

const AppNode: React.FC<{ x: number; y: number; on: number; accent: string }> = ({ x, y, on, accent }) => (
  <g transform={`translate(${x},${y})`} opacity={on}>
    <rect width={190} height={170} rx={16} fill={PAPER} stroke={SOFT} strokeWidth={2} />
    <rect width={190} height={34} rx={16} fill={accent} opacity={0.16} />
    <circle cx={18} cy={17} r={4} fill={accent} opacity={0.9} />
    <circle cx={32} cy={17} r={4} fill={accent} opacity={0.45} />
    <rect x={18} y={54} width={62} height={54} rx={6} fill={accent} opacity={0.2} stroke={accent} strokeWidth={2} />
    <rect x={92} y={54} width={80} height={54} rx={6} fill={INK} opacity={0.06} />
    <rect x={18} y={122} width={154} height={26} rx={5} fill={accent} opacity={0.24} />
    <rect x={18} y={122} width={96} height={26} rx={5} fill={accent} opacity={0.5} />
  </g>
);

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const a = ease(seg(p, 0.02, 0.18));
  const b = ease(seg(p, 0.1, 0.28));
  const c = ease(seg(p, 0.18, 0.36));
  const line1 = ease(seg(p, 0.06, 0.22));
  const line2 = ease(seg(p, 0.24, 0.42));
  const pulseT = (p * 1.35) % 1;
  const pulseX = 395 + pulseT * 290;
  const pulseY = 990 + Math.sin(p * Math.PI * 2) * 8;

  return (
    <AbsoluteFill>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="flowGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity={0.18} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </radialGradient>
          <pattern id="dotGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill={INK} opacity="0.16" />
          </pattern>
        </defs>

        <rect x={150} y={790} width={790} height={460} fill="url(#dotGrid)" opacity={0.75} />
        <rect x={120} y={930} width={840} height={260} fill="url(#flowGlow)" opacity={0.9} />

        <g stroke={INK} strokeOpacity={0.08} strokeWidth={1}>
          <line x1={150} y1={790} x2={930} y2={790} />
          <line x1={150} y1={1250} x2={930} y2={1250} />
          <line x1={150} y1={790} x2={150} y2={1250} />
          <line x1={930} y1={790} x2={930} y2={1250} />
        </g>

        <line x1={395} y1={990} x2={445} y2={990} stroke={accent} strokeWidth={3} opacity={0.35 + line1 * 0.55} />
        <line x1={635} y1={990} x2={685} y2={990} stroke={accent} strokeWidth={3} opacity={0.35 + line2 * 0.55} />
        <path d="M 430 980 L 444 990 L 430 1000" fill="none" stroke={accent} strokeWidth={3} opacity={0.4 + line1 * 0.5} />
        <path d="M 670 980 L 684 990 L 670 1000" fill="none" stroke={accent} strokeWidth={3} opacity={0.4 + line2 * 0.5} />

        <SourceNode x={205} y={905} on={a} accent={accent} />
        <CliNode x={445} y={905} on={b} accent={accent} p={p} />
        <AppNode x={685} y={905} on={c} accent={accent} />

        <circle cx={pulseX} cy={pulseY} r={5} fill={accent} opacity={0.85} />
        <circle cx={pulseX} cy={pulseY} r={15} fill="none" stroke={accent} strokeWidth={1.5} opacity={0.3} />

        <g opacity={0.5}>
          <line x1={205} y1={1160} x2={875} y2={1160} stroke={accent} strokeWidth={1.2} strokeDasharray="2 8" />
          <circle cx={205} cy={1160} r={2.5} fill={accent} />
          <circle cx={540} cy={1160} r={2.5} fill={accent} />
          <circle cx={875} cy={1160} r={2.5} fill={accent} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export default Scene01;
